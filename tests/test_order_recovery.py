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


if __name__ == "__main__":
    unittest.main()
