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

    def test_variants_cover_every_case_and_change_the_question(self):
        self.invoke("prepare", "all", "--variations")
        originals = self.folder
        self.folder = self.base / "base"
        self.invoke("prepare", "all")
        ids = json.loads((self.folder / "run.json").read_text())["cases"]
        for key in ids:
            original = json.loads((self.folder / f"{key}.json").read_text())
            variant = json.loads((originals / f"{key}.json").read_text())
            self.assertTrue(variant["prompt"].startswith(original["prompt"] + "\nVariation: "))
            self.assertEqual(set(variant), {"id", "prompt"})

    def test_removed_failure_or_mismatched_inventory_never_passes(self):
        self.invoke("prepare", "CC01", "D9")
        for key in ("CC01", "D9"):
            (self.folder / f"answers/{key}.md").write_text(f"Case {key}")
        self.invoke("review")
        for path in (self.folder / "review").iterdir():
            key = json.loads(path.read_text())["id"]
            verdict = dict(status="FAIL" if key == "D9" else "PASS", evidence=key, reason="Control")
            (self.folder / "grades" / path.name).write_text(json.dumps(verdict))
        self.invoke("score", "--expect", "CC01", "D9", expected=1)
        self.invoke("score", "--expect", "all", expected=2)
        manifest = self.folder / "run.json"
        value = json.loads(manifest.read_text())
        del value["cases"]["D9"]
        manifest.write_text(json.dumps(value))
        self.invoke("score", expected=2)

    def test_changed_revision_duplicate_keys_and_extra_files(self):
        self.invoke("prepare", "G1")
        manifest = self.folder / "run.json"
        saved = manifest.read_text()
        (self.folder / "answers/G1.md").write_text("Valid answer")
        for invalid in (saved.replace('"cases":', '"cases": {}, "cases":'),
                        json.dumps(dict(json.loads(saved), base="other"))):
            manifest.write_text(invalid)
            self.invoke("review", expected=2)
        manifest.write_text(saved)
        extra = self.folder / "answers/G2.md"
        extra.write_text("Unexpected")
        self.invoke("review", expected=2)
        extra.unlink()
        self.invoke("review")
        review = next((self.folder / "review").iterdir())
        grade = self.folder / "grades" / review.name
        grade.write_text(json.dumps(dict(status="PASS", evidence="Valid", reason="Fixture")))
        self.invoke("score")
        extra = grade.with_name("stale.json")
        extra.write_text(grade.read_text())
        self.invoke("score", expected=2)
        extra.unlink()
        review.write_text("{}")
        self.invoke("score", expected=2)

    def test_mixed_index_example(self):
        result = subprocess.run(["sh", SCRIPT.parents[1] / "engineering-gauntlet/scripts/mixed-index.sh"],
                                capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("PASS candidate", result.stdout)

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
