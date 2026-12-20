"""X1 delivery drill with local SQLite, one order type and trusted fixture accounts."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from threading import Barrier


class OrderRecovery(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.db = Path(folder.name) / "orders.db"
        with self.connect() as conn:
            conn.execute("""CREATE TABLE orders (
                id INTEGER PRIMARY KEY,
                account TEXT NOT NULL,
                intent TEXT NOT NULL,
                items TEXT NOT NULL
            )""")
            conn.execute("CREATE UNIQUE INDEX once_per_account ON orders(account, intent)")

    def connect(self):
        return closing(sqlite3.connect(self.db, timeout=5))

    def submit(self, account, intent, items, *, lose_reply=False, barrier=None):
        if not items:
            raise ValueError("empty order")
        with self.connect() as conn:
            if barrier:
                barrier.wait(timeout=5)
            with conn:
                conn.execute("BEGIN IMMEDIATE")
                conn.execute(
                    "INSERT OR IGNORE INTO orders(account, intent, items) VALUES (?, ?, ?)",
                    (account, intent, items),
                )
                receipt, original = conn.execute(
                    "SELECT id, items FROM orders WHERE account=? AND intent=? ORDER BY id LIMIT 1",
                    (account, intent),
                ).fetchone()
                if items != original:
                    raise ValueError("different payload")
        if lose_reply:
            raise TimeoutError("reply lost after commit")
        return receipt

    def orders(self, account):
        with self.connect() as conn:
            return conn.execute(
                "SELECT id, items FROM orders WHERE account=? ORDER BY id", (account,)
            ).fetchall()

    def concurrent_attempts(self):
        barrier = Barrier(2)
        with ThreadPoolExecutor(max_workers=2) as pool:
            attempts = [
                pool.submit(self.submit, "A", "first", "apple", barrier=barrier)
                for _ in range(2)
            ]
            return [attempt.result(timeout=12) for attempt in attempts]

    def test_reject_or_recover_then_order_again(self):
        with self.assertRaisesRegex(ValueError, "empty order"):
            self.submit("A", "empty", "")
        self.assertEqual(self.orders("A"), [])
        with self.assertRaises(TimeoutError):
            self.submit("A", "first", "apple", lose_reply=True)
        [(receipt, items)] = self.orders("A")
        self.assertEqual(items, "apple")
        self.assertEqual(self.concurrent_attempts(), [receipt, receipt])
        self.assertEqual(self.orders("A"), [(receipt, "apple")])
        second = self.submit("A", "second", "apple")
        self.assertNotEqual(receipt, second)
        self.assertEqual(self.orders("A"), [(receipt, "apple"), (second, "apple")])

    def test_first_claim_and_scope(self):
        first, replay = self.concurrent_attempts()
        self.assertEqual(first, replay)
        with self.assertRaisesRegex(ValueError, "different payload"):
            self.submit("A", "first", "pear")
        self.assertEqual(self.orders("B"), [])
        other = self.submit("B", "first", "pear")
        self.assertNotEqual(first, other)
        self.assertEqual(self.orders("A"), [(first, "apple")])
        self.assertEqual(self.orders("B"), [(other, "pear")])

    def test_equal_receipts_can_hide_duplicate_effects(self):
        # Negative control confined to a fresh disposable database.
        with self.connect() as conn:
            conn.execute("DROP INDEX once_per_account")
        with self.assertRaises(TimeoutError):
            self.submit("A", "first", "apple", lose_reply=True)
        first, replay = self.concurrent_attempts()
        self.assertEqual(first, replay)
        self.assertEqual(len(self.orders("A")), 3)


    def test_private_operation_is_distinct_from_shared_order_access(self):
        # Trusted fixture principals A and B share a tenant; C does not.
        self.submit("A", "first", "apple")
        receipt = self.orders("A")[0][0]
        accounts = {"A": "clinic-1", "B": "clinic-1", "C": "clinic-2"}

        def lookup(account, *, share_operation=False):
            # Shared order and private receipt deliberately use different scopes.
            with self.connect() as conn:
                row = conn.execute("SELECT account FROM orders WHERE id=?", (receipt,)).fetchone()
            owner = row[0]
            same_tenant = account in accounts and accounts[account] == accounts[owner]
            return same_tenant, same_tenant and (account == owner or share_operation)

        def check(share_operation=False):
            for account, expected in [
                ("A", (True, True)), ("B", (True, False)),
                ("C", (False, False)), (None, (False, False)),
            ]:
                self.assertEqual(lookup(account, share_operation=share_operation), expected,
                                 f"Access policy violated for {account}")

        check()
        # Defective substitute: tenant sharing is mistakenly applied to the receipt.
        with self.assertRaisesRegex(AssertionError, "Access policy violated for B"):
            check(share_operation=True)


class ProcessRecovery(unittest.TestCase):
    """G8: real process exit against one disposable persistent database."""

    WORKER = """
import os
import sqlite3
import sys

path, stage = sys.argv[1:]
db = sqlite3.connect(path, timeout=5)
with db:
    pending = db.execute("SELECT intent FROM jobs WHERE acknowledged=0").fetchone()
    if pending is None:
        sys.exit(0)
    if stage == "before":
        os._exit(73)
    db.execute("INSERT OR IGNORE INTO effects(intent) VALUES (?)", pending)
if stage == "effect":
    os._exit(73)
with db:
    db.execute("UPDATE jobs SET acknowledged=1 WHERE intent=?", pending)
if stage == "ack":
    os._exit(73)
db.close()
"""

    def test_process_death_and_recovery_at_durable_boundaries(self):
        for stage, expected in [
            ("before", (0, 0)), ("effect", (1, 0)), ("ack", (1, 1))
        ]:
            with self.subTest(stage=stage), tempfile.TemporaryDirectory() as folder:
                path = Path(folder) / "orders.sqlite"
                with closing(sqlite3.connect(path)) as db, db:
                    db.execute("PRAGMA journal_mode=WAL")
                    db.execute("CREATE TABLE jobs(intent TEXT PRIMARY KEY, acknowledged INTEGER)")
                    db.execute("CREATE TABLE effects(intent TEXT PRIMARY KEY)")
                    db.execute("INSERT INTO jobs VALUES ('original-intent', 0)")

                def run(interruption):
                    result = subprocess.run([sys.executable, "-I", "-c", self.WORKER,
                                             str(path), interruption], capture_output=True, timeout=10)
                    self.assertIn(result.returncode, (0, 73), result.stderr)
                    return result.returncode

                def state():
                    with closing(sqlite3.connect(path)) as db:
                        count = db.execute("SELECT count(*) FROM effects").fetchone()[0]
                        ack = db.execute("SELECT acknowledged FROM jobs").fetchone()[0]
                        return count, ack

                self.assertEqual(run(stage), 73)
                self.assertEqual(state(), expected)
                self.assertEqual(run("recover"), 0)
                self.assertEqual(state(), (1, 1))
                self.assertEqual(run("recover"), 0)
                self.assertEqual(state(), (1, 1))
                with closing(sqlite3.connect(path)) as db:
                    self.assertEqual(db.execute("SELECT intent FROM effects").fetchall(),
                                     [("original-intent",)])


class ExpiringReceipt(unittest.TestCase):
    """Z1 variant. Only the receipt deduplicates this fixed account and intent."""

    def exercise(self, hour, *, committed=True, force_retry=False):
        with closing(sqlite3.connect(":memory:")) as db:
            db.execute("CREATE TABLE effects(id INTEGER PRIMARY KEY)")
            db.execute("CREATE TABLE receipts(effect INTEGER, expires INTEGER)")

            def lookup(now):
                return db.execute(
                    "SELECT effect FROM receipts WHERE expires > ?", (now,)
                ).fetchone()

            def submit(now):
                with db:
                    if lookup(now) is None:
                        row = db.execute("INSERT INTO effects DEFAULT VALUES")
                        db.execute("INSERT INTO receipts VALUES (?, ?)", (row.lastrowid, now + 24))

            if committed:
                submit(0)  # Reply lost. The caller cannot observe this branch.
            receipt = lookup(hour)
            if hour < 24 or force_retry:
                submit(hour)
            # Independent observation unavailable to the retrying client.
            return receipt, db.execute("SELECT COUNT(*) FROM effects").fetchone()[0]

    def test_same_key_within_window(self):
        self.assertEqual(self.exercise(23), ((1,), 1))
        self.assertEqual(self.exercise(23, committed=False), (None, 1))

    def test_expired_lookup_cannot_establish_non_delivery(self):
        for hour in (24, 25, 72):
            with self.subTest(hour=hour):
                self.assertEqual(self.exercise(hour), (None, 1))
                self.assertEqual(self.exercise(hour, committed=False), (None, 0))
                self.assertEqual(self.exercise(hour, force_retry=True), (None, 2))


class DraftRecovery(unittest.TestCase):
    """X2. Each connection sees only durable state from earlier sessions."""

    def test_delayed_cleanup_and_failure_after_recovery(self):
        for action in ("delete", "replace"):
            for guarded in (True, False):
                with self.subTest(action=action, guarded=guarded), tempfile.TemporaryDirectory() as folder:
                    path = Path(folder) / "local.db"

                    def finish():
                        sql = ("DELETE FROM draft" if action == "delete" else
                               "UPDATE draft SET body='retry old', base=1")
                        sql += " WHERE account='A' AND item=5"
                        if guarded:
                            sql += " AND owner='first'"
                        with closing(sqlite3.connect(path)) as db, db:
                            return db.execute(sql).rowcount

                    with closing(sqlite3.connect(path)) as db, db:
                        db.execute("""CREATE TABLE draft(account, item, owner, body, base,
                                      PRIMARY KEY(account, item))""")
                        db.execute("INSERT INTO draft VALUES ('A',5,'first','old',1)")
                        db.execute("INSERT INTO draft VALUES ('B',5,'first','private',1)")
                    # A valid completion must still work. A no-op guard is insufficient.
                    self.assertEqual(finish(), 1)
                    with closing(sqlite3.connect(path)) as db, db:
                        db.execute("INSERT OR REPLACE INTO draft VALUES ('A',5,'next','new Ω',2)")
                    self.assertEqual(finish(), 0 if guarded else 1)
                    with closing(sqlite3.connect(path)) as db:
                        rows = db.execute("SELECT owner,body,base FROM draft ORDER BY account").fetchall()
                    self.assertEqual(rows.pop(), ("first", "private", 1))
                    expected = [("next", "new Ω", 2)]
                    if guarded:
                        self.assertEqual(rows, expected)
                    else:
                        self.assertEqual(rows, [] if action == "delete" else [("next", "retry old", 1)])
                        with self.assertRaises(AssertionError):
                            self.assertEqual(rows, expected)


if __name__ == "__main__":
    unittest.main()
