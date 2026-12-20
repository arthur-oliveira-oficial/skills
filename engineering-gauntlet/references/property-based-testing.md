# Property-based and differential testing

Use when combinations outgrow a useful example table. Keep the named regression examples. Prefer the project's runner and language. The table gives examples. For other stacks, reuse the existing harness with deterministic boundary tables, a seeded generator or an independent reference implementation. Preserve failing inputs and state what the check covers.

| Stack | Generated cases | For symbolic obligations where useful |
|---|---|---|
| TypeScript | fast-check | Z3 model with explicit JS numeric limits |
| Python | Hypothesis | Z3 or CrossHair for supported code |
| Rust | proptest | Kani with bounds, or Verus |
| Java | jqwik | OpenJML |
| Kotlin | Kotest | Z3 model |
| Swift | SwiftCheck | Z3 model |

1. Derive properties from the contract. Pair conservation with exact debit and credit, round trips with known outputs, and idempotency with an observable first effect. Identify a deliberately wrong implementation that each property must reject.
2. Generate valid inputs by construction. For a transfer generate a positive amount and a nonnegative remainder, then sum them for the balance. Cover boundary values explicitly. Exercise invalid inputs separately against the rejection contract. Check that filtering, mocks and skipped branches do not erase meaningful cases.
3. Call the production entry point. For differential tests compute the expected result independently, using a simpler reference, trusted library or executable model. Compare outputs, errors and observable side effects after normalizing units, rounding and ordering. For state machines generate action sequences and compare after each step. For shared edits and recovery, include action variants that occur after a rejected write (further input, refresh, reload, retry, explicit resolution), account switches during failed or delayed reads, and separate legitimate intents. Preserve named deterministic regressions for the highest-risk sequences. Avoid calling the production helper from the oracle. For a [shared policy](domain-modeling.md#protect-the-invariant), compare selection and validation against independent examples at the same revision and time. Generate edits to different items and check the total after each commit.
4. Run with reproducible settings in CI. Record tool version, command, example budget and replay data (seed and path or minimized inputs). Run broader randomized checks when useful. Generated agreement samples the domain. It cannot establish equivalence for every input.
5. Shrink a failure, replay it directly, distinguish a production defect from a faulty oracle, then keep the confirmed case in a deterministic regression. Verify red before fixing and green afterward. Follow the [mutation procedure](verification-and-evidence.md) for high-impact rules.

Use the [transfer tests](../scripts/formal/test_transfer.py) as a template. Replace the demonstration operation with the real entry point. Use a separate test environment for side effects. For exact critical rules and concurrent state, see [formal verification](formal-verification.md).
