"""Check counterexample queries over a shared symbolic domain."""
from collections.abc import Mapping
import json

from z3 import Not, Solver, get_version_string, is_bool, is_expr, sat, unsat


def invalid_scope(reason):
    print(json.dumps({"check": "scope", "status": "NOT VERIFIED", "reason": reason}))
    return 2


def predicate(value):
    return isinstance(value, bool) or is_bool(value)


def prove(inputs, assumptions, properties, *, cases=None, timeout_ms=5000):
    """Return 0 for proof, 1 for a violation, 2 for missing evidence."""
    try:
        inputs, assumptions = tuple(inputs), tuple(assumptions)
    except TypeError:
        return invalid_scope("Supply iterables of inputs and assumptions")
    if not inputs or not all(is_expr(x) for x in inputs):
        return invalid_scope("Supply symbolic inputs")
    if type(timeout_ms) is not int or timeout_ms <= 0:
        return invalid_scope("Supply a positive integer timeout in milliseconds")
    if not all(predicate(item) for item in assumptions):
        return invalid_scope("Assumptions must be Boolean")
    if cases is None:
        cases = {}
    if not isinstance(properties, Mapping) or not properties or not isinstance(cases, Mapping):
        return invalid_scope("Supply a nonempty obligation mapping and optional guard mapping")
    for group in (properties, cases):
        if any(not isinstance(name, str) or not name.strip() or not predicate(item)
               for name, item in group.items()):
            return invalid_scope("Each obligation and guard needs a name and a Boolean expression")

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
    for name, guard in cases.items():
        if check("reachable " + name, guard, sat):
            return 2
    results = [check(name, Not(prop), unsat) for name, prop in properties.items()]
    return 1 if 1 in results else max(results)
