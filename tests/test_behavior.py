"""Regression checks for blind collection and evidence validation, without model calls."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "behavior.py"


class Behavior(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.folder = self.base / "run"

    def invoke(self, action, *arguments, expected=0):
        result = subprocess.run([sys.executable, "-I", "-B", SCRIPT, action, self.folder, *arguments],
                                capture_output=True, text=True, timeout=20)
        self.assertEqual(result.returncode, expected, result.stderr + result.stdout)
        return result.stdout

    def test_default_suite_is_blind_and_preserves_previous_runs(self):
        self.invoke("prepare")
        cases = json.loads((self.folder / "run.json").read_text())["cases"]
        self.assertEqual(set(cases), {"X1", "Z1", "M2", "Z11", "T17", "T18"})
        for name in cases:
            self.assertEqual(set(json.loads((self.folder / f"{name}.json").read_text())), {"id", "prompt"})
        self.invoke("prepare", expected=2)
        self.invoke("review", expected=2)
        self.assertFalse((self.folder / "review").exists())

    def test_all_prompts_and_rubrics_are_runnable(self):
        self.invoke("prepare", "all")
        ids = set()
        coverage = json.loads((SCRIPT.parents[1] / "tests/skill-coverage.json").read_text())
        for group in coverage.values():
            for cases in group.values():
                ids.update(cases.split())
        for key in ids:
            (self.folder / "answers" / f"{key}.md").write_text("Example")
        self.invoke("review")
        reviews = [json.loads(f.read_text()) for f in (self.folder / "review").glob("*.json")]
        self.assertEqual({r["id"] for r in reviews if r["criterion"]}, ids)

    def test_reject_unknown_or_duplicate_selection(self):
        for args in [("UNKNOWN",), ("X1", "X1"), ("all", "Z1")]:
            self.invoke("prepare", *args, expected=2)

    def test_missing_unsubstantiated_and_stale_reviews_never_pass(self):
        self.invoke("prepare", "Z1")
        answer = self.folder / "answers/Z1.md"
        answer.write_text("Hold the retry until reconciled.")
        self.invoke("review")
        target = self.folder / "grades" / next((self.folder / "review").iterdir()).name
        self.invoke("score", expected=2)
        for status, evidence, code in [
            ("PASS", "invented", 2), ("PASS", " ", 2), ("OK", "Hold", 2),
            ("NOT VERIFIED", "Hold", 2), ("FAIL", "Hold", 1), ("PASS", "Hold", 0)
        ]:
            target.write_text(json.dumps(dict(status=status, evidence=evidence, reason="Test grade")))
            self.invoke("score", expected=code)
        answer.write_text("Hold nothing. Submit now.")
        self.invoke("score", expected=2)

    def test_runner_processes_receive_separate_inputs_and_propagate_failure(self):
        adapter = self.base / "test adapter"
        adapter.write_text("""#!/usr/bin/env python3
import json, sys
data = json.load(sys.stdin)
if 'criterion' in data:
    print(json.dumps(dict(status='FAIL', evidence=data['answer'], reason='Missing reconciliation')))
else:
    assert set(data) == {'id', 'prompt'}
    print('Try again immediately.')
""")
        adapter.chmod(0o700)
        self.invoke("prepare", "Z1", "--runner", adapter)
        self.invoke("review", "--runner", adapter)
        self.assertIn("Z1 FAIL", self.invoke("score", expected=1))
        self.folder = self.base / "different"
        self.invoke("prepare", "Z1", "--runner", self.base / "missing", expected=2)


if __name__ == "__main__":
    unittest.main()
