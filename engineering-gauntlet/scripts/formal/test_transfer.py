import json
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

from hypothesis import given, settings, strategies as st
from z3 import Int, sat, unknown

from proof import prove
from transfer import transfer, verify


def ledger(a, b, v):
    # Independent reference: apply the debit, recover the other balance from total.
    remaining = a - v
    return remaining, (a + b) - remaining


class TransferChecks(unittest.TestCase):
    @settings(max_examples=300, derandomize=True, database=None)
    @given(st.integers(min_value=1), st.integers(min_value=0), st.integers(min_value=0))
    def test_against_ledger(self, amount, remainder, target):
        source = amount + remainder
        actual = transfer(source, target, amount)
        self.assertEqual(actual, ledger(source, target, amount))
        self.assertEqual(transfer(*reversed(actual), amount), (target, source))

    def test_full_balance_regression(self):
        self.assertEqual(transfer(1, 0, 1), (0, 1))

    def test_proof(self):
        self.assertEqual(verify(), 0)

    def test_double_credit(self):
        self.assertEqual(verify(lambda a, b, v: (a - v, b + 2 * v)), 1)

    def test_no_op(self):
        self.assertEqual(verify(lambda a, b, v: (a, b)), 1)

    def test_weakened_spec_misses_no_op(self):
        a, b = Int("a"), Int("b")
        left, right = a, b
        self.assertEqual(prove([a, b], [a > 0, b >= 0],
                               {"total only": left + right == a + b}), 0)

    @patch("proof.Solver")
    def test_unknown_is_inconclusive(self, solver):
        instance = solver.return_value
        instance.check.side_effect = [sat, unknown]
        instance.reason_unknown.return_value = "timeout"
        x = Int("x")
        self.assertEqual(prove([x], [], {"positive": x > 0}), 2)

    def test_empty_domain(self):
        x = Int("x")
        self.assertEqual(prove([x], [x > 0, x <= 0], {"positive": x > 0}), 2)

    def test_unreachable_case(self):
        x = Int("x")
        self.assertEqual(prove([x], [x > 0], {"positive": x > 0},
                               cases={"zero": x == 0}), 2)

    def test_process_reports_proof_violations_and_invalid_scope_distinctly(self):
        prelude = "from proof import prove\nfrom z3 import Int\nx = Int('x')\n"
        for arguments, code, status in [
            ("[x], [x > 0], {'positive': x > 0}", 0, "PASS"),
            ("[x], [x >= 0], {'positive': x > 0}", 1, "FAIL"),
            ("[x], [x > 0, x < 0], {'positive': x > 0}", 2, "NOT VERIFIED"),
            ("[], [], {'positive': x > 0}", 2, "NOT VERIFIED"),
            ("[x], [], {}", 2, "NOT VERIFIED"),
            ("[x], [], {'positive': x > 0}, timeout_ms=0", 2, "NOT VERIFIED"),
            ("[x], [], {'': x > 0}", 2, "NOT VERIFIED"),
            ("[x], [], {'positive': x}", 2, "NOT VERIFIED"),
        ]:
            with self.subTest(arguments=arguments):
                command = prelude + f"raise SystemExit(prove({arguments}))"
                result = subprocess.run(
                    [sys.executable, "-B", "-c", command], cwd=Path(__file__).parent,
                    capture_output=True, text=True, timeout=15,
                )
                self.assertEqual(result.returncode, code, result.stderr)
                evidence = json.loads(result.stdout.splitlines()[-1])
                self.assertEqual(evidence["status"], status)
                if code == 1:
                    self.assertEqual(evidence["inputs"], {"x": "0"})


if __name__ == "__main__":
    unittest.main(buffer=True)
