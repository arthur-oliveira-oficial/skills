"""Check safety, progress, recovery, positive witnesses and three defective protocols."""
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
        if expected_violation == "Recovery":
            named = "Temporal property Recovery was violated" in run.stdout
            # Older TLC reports only a generic temporal violation. Accept that
            # diagnostic only when the run isolated Recovery as its sole property.
            legacy = ("PROPERTY Recovery" in config.splitlines()
                      and "Temporal properties were violated" in run.stdout)
            return run.returncode != 0 and (named or legacy)
        return run.returncode != 0 and f"Invariant {expected_violation} is violated" in run.stdout
    completed = "Model checking completed. No error has been found"
    return run.returncode == 0 and completed in run.stdout


if __name__ == "__main__":
    jar = Path(os.environ["TLA2TOOLS_JAR"]).resolve(strict=True)
    config = Path(__file__).with_name("Retry.cfg").read_text()
    print("Atomic commit", flush=True)
    if not run_tlc(jar, config):
        raise SystemExit("Atomic safety check failed. Inspect the output above.")

    for invariant in ("NoEffectYet", "NoRecoveredReplay"):
        print("Expected witness", invariant, flush=True)
        if not run_tlc(jar, config + f"INVARIANT {invariant}\n", invariant):
            raise SystemExit(f"Missing witness for {invariant}")

    for flag in ("Atomic", "Durable", "Restart"):
        print("Expected defect without", flag, flush=True)
        mutant = config.replace(f"{flag} = TRUE", f"{flag} = FALSE")
        expected = "AtMostOnce"
        if flag == "Restart":
            # Isolate recovery, allowing a stuck worker to stutter forever.
            mutant = mutant.replace("PROPERTIES Progress Recovery", "PROPERTY Recovery\nCHECK_DEADLOCK FALSE")
            expected = "Recovery"
        if not run_tlc(jar, mutant, expected):
            raise SystemExit(f"Missing {expected} counterexample for {flag}")
    print("PASS safety, progress, recovery, witnesses and negative controls")
