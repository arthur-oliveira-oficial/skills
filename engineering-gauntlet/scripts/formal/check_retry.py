"""Verify safety, reachability of success and a deliberate concurrency defect."""
import os
from pathlib import Path
import subprocess
import tempfile


def run_tlc(jar, config, expected_violation=None):
    with tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp)
        (directory / "Retry.cfg").write_text(config)
        source = Path(__file__).with_name("Retry.tla")
        (directory / source.name).write_bytes(source.read_bytes())
        run = subprocess.run(
            ["java", "-XX:+UseParallelGC", "-cp", jar, "tlc2.TLC",
             "-workers", "1", "-config", "Retry.cfg", source.name],
            cwd=directory, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, timeout=90,
        )
    print(run.stdout)
    if expected_violation:
        message = f"Invariant {expected_violation} is violated"
        return run.returncode != 0 and message in run.stdout
    completed = "Model checking completed. No error has been found"
    return run.returncode == 0 and completed in run.stdout


if __name__ == "__main__":
    jar = Path(os.environ["TLA2TOOLS_JAR"]).resolve(strict=True)
    config = Path(__file__).with_name("Retry.cfg").read_text()
    print("Atomic commit", flush=True)
    if not run_tlc(jar, config):
        raise SystemExit("Atomic safety check failed. Inspect the output above.")

    # A counterexample to 'nothing happened' witnesses a successful commit.
    print("Expected first effect", flush=True)
    witness = config.replace("AtMostOnce", "NoEffectYet")
    if not run_tlc(jar, witness, "NoEffectYet"):
        raise SystemExit("Missing first-effect witness.")

    print("Expected race", flush=True)
    mutant = config.replace("Atomic = TRUE", "Atomic = FALSE")
    if not run_tlc(jar, mutant, "AtMostOnce"):
        raise SystemExit("Missing duplicate-effect counterexample.")
    print("PASS atomic model, first effect and expected race")
