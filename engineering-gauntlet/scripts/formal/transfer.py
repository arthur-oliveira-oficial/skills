"""Example implementation and independent balance specification in minor units."""
from z3 import Ints

from proof import prove


def transfer(source, target, amount):
    return source - amount, target + amount


def verify(operation=transfer):
    a, b, v = Ints("source target amount")
    left, right = operation(a, b, v)
    return prove(
        [a, b, v],
        [a >= 0, b >= 0, v > 0, v <= a],
        {
            "conservation": left + right == a + b,
            "debit": a - left == v,
            "credit": right - b == v,
            "available balance": left >= 0,
        },
        cases={"full balance": v == a, "partial": v < a},
    )


if __name__ == "__main__":
    raise SystemExit(verify())
