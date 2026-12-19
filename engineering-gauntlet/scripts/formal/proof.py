"""Check counterexample queries over a shared symbolic domain."""
import json

from z3 import Not, Solver, get_version_string, sat, unsat


def prove(inputs, assumptions, properties, *, cases=None, timeout_ms=5000):
    """Return 0 for proof, 1 for a violation, 2 for missing evidence."""
    if not inputs or not properties or timeout_ms <= 0:
        raise ValueError("Supply inputs, named obligations and a positive timeout")

    solver = Solver()
    solver.set(timeout=timeout_ms)
    solver.add(*assumptions)
    print(f"Z3 {get_version_string()}")

    def check(name, condition, expect):
        solver.push()
        solver.add(condition)
        result = solver.check()
        evidence = {"check": name, "result": str(result)}
        if result == sat:
            model = solver.model()
            evidence["inputs"] = {
                str(x): str(model.eval(x, model_completion=True)) for x in inputs
            }
        elif result != unsat:
            evidence["reason"] = solver.reason_unknown()
        solver.pop()
        code = 0 if result == expect else 1 if result == sat else 2
        evidence["status"] = ("PASS", "FAIL", "NOT VERIFIED")[code]
        print(json.dumps(evidence, sort_keys=True))
        return code

    if check("domain", True, sat):
        return 2
    for name, guard in (cases or {}).items():
        if check("reachable " + name, guard, sat):
            return 2
    results = [check(name, Not(prop), unsat) for name, prop in properties.items()]
    return 1 if 1 in results else max(results)
