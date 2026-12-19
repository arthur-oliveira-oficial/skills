"""X1 delivery drill with local SQLite, one order type and trusted fixture accounts."""
import sqlite3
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


if __name__ == "__main__":
    unittest.main()
