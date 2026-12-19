"""D9. Distinct edits from one revision, one order cap, integer amounts."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
import sqlite3
import tempfile
from threading import Barrier
import unittest


class OrderLimit(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.db = Path(directory.name) / "purchase.db"
        with self.connect() as db:
            db.executescript("""
                CREATE TABLE purchase (
                    id INTEGER PRIMARY KEY, cap INTEGER NOT NULL, revision INTEGER NOT NULL
                );
                CREATE TABLE item (
                    purchase_id INTEGER NOT NULL, line TEXT NOT NULL,
                    amount INTEGER NOT NULL, revision INTEGER NOT NULL,
                    PRIMARY KEY (purchase_id, line)
                );
                INSERT INTO purchase VALUES (1, 1000, 0);
                INSERT INTO item VALUES (1, 'A', 400, 0), (1, 'B', 400, 0);
            """)

    def connect(self):
        return closing(sqlite3.connect(self.db, timeout=5))

    def snapshot(self, db, line):
        return db.execute("""
            SELECT p.revision, i.revision, i.amount, p.cap,
                   (SELECT sum(amount) FROM item WHERE purchase_id=p.id)
            FROM purchase p JOIN item i ON i.purchase_id=p.id
            WHERE p.id=1 AND i.line=?
        """, (line,)).fetchone()

    def save(self, db, line, amount, base, *, line_only=False):
        order_rev, line_rev, old, cap, previous_total = base
        with db:
            # Both clients finish reading before either starts its write transaction.
            db.execute("BEGIN IMMEDIATE")
            if line_only:
                # Deliberate defect. The other line may have changed since this preview.
                if previous_total - old + amount > cap:
                    return "over cap"
            else:
                claimed = db.execute("""
                    UPDATE purchase SET revision=revision+1 WHERE id=1 AND revision=?
                """, (order_rev,))
                if claimed.rowcount != 1:
                    return "conflict"
            result = db.execute("""
                UPDATE item SET amount=?, revision=revision+1
                WHERE purchase_id=1 AND line=? AND revision=?
            """, (amount, line, line_rev))
            if result.rowcount != 1:
                db.rollback()
                return "conflict"
            if not line_only:
                current_cap, total = self.snapshot(db, line)[-2:]
                if total > current_cap:
                    db.rollback()
                    return "over cap"
            return "saved"

    def exercise(self, first, amount, *, line_only=False):
        second = "B" if first == "A" else "A"
        with self.connect() as a, self.connect() as b:
            left = self.snapshot(a, first)
            right = self.snapshot(b, second)
            self.assertEqual(left, (0, 0, 400, 1000, 800))
            self.assertEqual(left, right)
            self.assertEqual(self.save(a, first, amount, left, line_only=line_only), "saved")
            outcome = self.save(b, second, amount, right, line_only=line_only)
            if line_only:
                self.assertEqual(outcome, "saved")
            else:
                self.assertEqual(outcome, "conflict")
                fresh = self.snapshot(b, second)
                self.assertEqual(fresh, (1, 0, 400, 1000, 400 + amount))
                # Explicit review and a fresh submission, never an automatic merge.
                expected = "saved" if amount == 500 else "over cap"
                self.assertEqual(self.save(b, second, amount, fresh), expected)
        with self.connect() as reader:
            if line_only:
                self.assertEqual(self.snapshot(reader, second)[-1], 1100)
            elif amount == 500:
                for line in (first, second):
                    self.assertEqual(self.snapshot(reader, line), (2, 1, 500, 1000, 1000))
            else:
                self.assertEqual(self.snapshot(reader, first), (1, 1, 550, 1000, 950))
                self.assertEqual(self.snapshot(reader, second), (1, 0, 400, 1000, 950))

    def test_excess_a_first(self):
        self.exercise("A", 550)

    def test_excess_b_first(self):
        self.exercise("B", 550)

    def test_exact_cap_a_first(self):
        self.exercise("A", 500)

    def test_exact_cap_b_first(self):
        self.exercise("B", 500)

    def test_line_only_a_first(self):
        self.exercise("A", 550, line_only=True)

    def test_line_only_b_first(self):
        self.exercise("B", 550, line_only=True)

    def test_cap_change_invalidates_preview(self):
        with self.connect() as client, self.connect() as admin:
            base = self.snapshot(client, "A")
            with admin:
                admin.execute("UPDATE purchase SET cap=900, revision=revision+1 WHERE id=1")
            self.assertEqual(self.save(client, "A", 550, base), "conflict")
            fresh = self.snapshot(client, "A")
            self.assertEqual(fresh, (1, 0, 400, 900, 800))
            self.assertEqual(self.save(client, "A", 550, fresh), "over cap")
        with self.connect() as reader:
            self.assertEqual(self.snapshot(reader, "A"), (1, 0, 400, 900, 800))

    def test_simultaneous_submissions(self):
        ready = Barrier(2)

        def submit(line):
            with self.connect() as db:
                base = self.snapshot(db, line)
                ready.wait(timeout=5)
                return self.save(db, line, 550, base)

        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertCountEqual(pool.map(submit, "AB", timeout=12), ["saved", "conflict"])
        with self.connect() as db:
            self.assertEqual(self.snapshot(db, "A")[-1], 950)


if __name__ == "__main__":
    unittest.main()
