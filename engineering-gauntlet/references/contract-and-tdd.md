# Behavioral contract and TDD

## Contents
- Contract before code
- Executable examples (Given/When/Then)
- Invariants
- Critical flow acceptance matrix
- Characterize existing behavior
- Red → Green → Refactor
- Small slices
- Regression first (bugs)
- Common rationalizations
- No test infrastructure
- When not to force TDD

## Contract before code

Write a short change contract before editing production code:

- **Scope** and explicit **non-goals**.
- **Observable outcomes** (external inputs/outputs, persisted effects, emitted events).
- **Input equivalence.** Define accepted representations per field. Preserve opaque identifiers exactly, including significant whitespace. An ambiguous date without a known convention needs clarification or explicit confirmation of the interpreted month and day. Test both interpretations and trace input, payload, stored value and reload.
- **Usability claims** where relevant. Separate observed interface state, service effect and [assumptions about understanding](discovery.md#evaluate-a-user-task). For an interrupted submission, distinguish gesture feedback, receipt and confirmed outcome. Preserve the last verified state, surface uncertainty and reconcile the same intent under the authorized account before retry.
- **Failure behavior** (validation, rejection, dependency error, timeout).
- **Operational promises** when relevant. Name the affected journey, representative load or interruption, acceptable outcome and [how to measure it](verification-and-evidence.md#architecture-fitness-functions).
- **Compatibility constraints** (public APIs, persisted formats, older clients).

Review ambiguities, then implement **only** the behavior the contract covers.

Avoid: starting from a vague request and discovering requirements while changing code.
Prefer: short contract → review ambiguities → implement.

## Executable examples

Important flows as Given/When/Then examples that become acceptance tests. Cover success, failure, repetition, boundaries, and authorization, in domain language.

```gherkin
Scenario: cancel an order that has already shipped
  Given an order with status "shipped"
  When the customer requests cancellation
  Then the request is rejected with "ORDER_ALREADY_SHIPPED"
  And the status remains "shipped"
```

Avoid: "Support cancellation correctly."
Prefer: concrete examples for the happy path, important failures, repetition, and permissions.

## Invariants

Separate input preconditions, invariants that must hold at each committed change, and outcomes allowed to settle later. For each invariant specify the owner, data and revision it covers, writers and enforcement point. For a delayed promise, specify the deadline or open target, observation and repair path. Examples include idempotency, conservation of the total balance across a transfer, access restricted to authorized data, ordering and uniqueness.

Each invariant has a **verification method** (property test, database constraint, concurrency test, runtime assertion). Test retries of one intent separately from [distinct edits affecting a shared limit](domain-modeling.md#protect-the-invariant). Before coding, give each rule a valid witness, a forbidden outcome and its scope. Use [generated inputs](property-based-testing.md) for broad domains and [formal verification](formal-verification.md) for critical symbolic or temporal properties.

## Critical flow acceptance matrix

For high-risk flows or substantial changes to shared durable state, identify all affected entry points before selecting tests. Include creation, updates, transitions, deletion, retries, workers and status lookup where applicable. Trace the public action to the owner, write transaction, receipt and client recovery. Decide separately for each write whether it can be replayed, its authorization and revision scope, atomic effect and identity, expiry, rejection and recovery after a lost reply. If replay is unsupported, specify the safe reconciliation action instead.

Use one compact matrix for the affected guarantees (in a plan, test inventory or evidence report). Example for a shared order workflow:

| Invariant | Entry point and owner | Allowed witness | Forbidden outcome / schedule | Evidence |
|---|---|---|---|---|
| Same creation intent has one durable order | Create API, database | First creation commits | Drop reply, replay same intent, including expiry | Count primary records; verify receipt and separate new intent |
| Stale edit cannot replace winner | Update API and editor | Current revision saves | Two writers; loser edits again after conflict without resolution | Original precondition, unchanged winner and retained draft |
| Private operation belongs to initiating account | Status and replay API | Owner retrieves result | Peer in shared team, outsider, unauthenticated actor use same ID | Allowed/denied requests and zero unauthorized effects |
| Accepted work can recover | Worker and database | Effect then acknowledgement | Terminate after effect, before acknowledgement; restart | Persisted effect count, identity and terminal state |

Adapt the rows to the actual contract. Include distinct operations even if they use the same storage or worker. Attach named cases, commands and PASS/FAIL/NOT VERIFIED per requirement after execution. One layer may establish an invariant only at its own boundary. For cross-client flows, assign backend effect/authorization to engineering, rendered state and interaction to frontend, and installed lifecycle/durable local state to mobile. Share the same initial data, intent and expected result where feasible. Each skill can exercise its applicable boundary if the others are unavailable. Small unrelated changes need only the short contract.

For each critical rule ask what plausible wrong implementation could still pass the selected tests. Add a discriminating case, including a composition of transitions when that is where the violation occurs. Do this before implementation and revisit with the reviewer before claiming completion.

## Characterize existing behavior

For a structural change, capture what callers observe today through the public interface. Control time and external inputs. Include a representative success, failure and relevant side effects. A passing first run establishes a baseline. Confirm the intended cases ran using the [test report](verification-and-evidence.md#verification-before-completion).

Derive the boundary from the actual rule. Exercise the closest valid input before it, the boundary itself and the closest valid input after it. For dates, use the relevant calendar and time zone. If inclusion of today is disputed, record the actual dates and ask for the policy before changing behavior. Keep these examples even with generated tests.

Move one responsibility or input type at a time. Compare the same observations after each move. Revisit [extractions that hide call order](architecture.md#complexity-budget). Keep any authorized behavior change separate and demonstrate its failing case first.

## Red → Green → Refactor

1. **Red:** write a minimal test for one behavior. **Run it** and confirm it fails **for the expected reason** (not an import or syntax error).
2. **Green:** write the smallest code that makes it pass. Run again.
3. **Refactor:** clean up without adding behavior, keeping everything green.

Name the behavior. Arrange independent inputs, act through the caller's interface and assert observable results. Several assertions can describe one outcome. Keep tests fast, repeatable and self-checking. Use real code and restrict mocks to unavoidable boundaries. Set a timeout for subprocesses and servers, and a non-default port for servers from the first run.

When a new guard passes immediately, distinguish recording observed behavior from proving an agreed rule. Before counting such a test as evidence that it detects a violation, show it failing on the previous defect or a plausible [isolated mutation](verification-and-evidence.md#mutation-testing). Keep critical negative controls even when characterization tests pass.

**Discriminating tests for calculations.** For arithmetic, rounding, dates, and boundaries, list the plausible wrong implementations (floor vs. round vs. ceil, half-up vs. half-even, rounding per line item vs. once on the total, `<` vs. `<=`, inclusive vs. exclusive ranges, time zones) and pick inputs where each one gives a different result from the chosen rule. A test that passes for two different rules does not pin the behavior.

**Money.** Work in integer minor units (cents) and integer rates (basis points) where possible. Floating-point `amount * percent / 100` can land just below a `.5` half-case (`1500 * 33.3 / 100` → `499.49999999999994`), so rounding goes the wrong way; prefer integer arithmetic (`Math.round(amount * bps / 10000)` with integer `bps`, or a decimal library) and test a half-case. Any fix that changes amounts charged forces a rounding policy (nearest/half-up, half-even, truncate, in whose favor): that is a business decision unless the project already defines it. State it explicitly and test it. If the repository and user have not settled the policy, ask one focused question with your proposed default. Keep the affected calculation pending and continue independent work as described in [discovery.md](discovery.md). `Math.round` rounds halves toward +infinity: for negative amounts (refunds) compute on the absolute value and reapply the sign, and test a negative half-case. Check that the amount **displayed** (formatters, receipts, emails) equals the amount **charged** for the same inputs; a mismatch is a bug even when each path is "correct". Keep the public signature: convert the rate to integer basis points inside the function. Only a change to the signature itself goes under **Decisions needed**. With `ceil`/`floor`, float noise just above or below an integer moves a whole cent (`375 * 8.8 / 100` → `33.000000000000004`, `ceil` → 34): test a fractional rate with no exact binary form. Before fixing, establish the rate's domain (integer only? how many decimals?) from the repo, else ask together with the rounding question; reject out-of-domain rates rather than rounding them silently.

## Small slices

Split work into independently testable behavior increments instead of one huge patch. Prefer **vertical slices** (one end-to-end scenario) over horizontal phases ("all the database, then all the API").

- Each slice has one primary outcome.
- Focused tests run for every slice.
- The patch stays reviewable.

## Regression first (bugs)

1. Reproduce the symptom through the existing entry point before editing, when feasible.
2. If existing coverage misses a meaningful regression, add a focused test and confirm it fails for the reported reason. An existing failing test or a repeatable reproduction may already prove the defect.
3. Fix the cause and repeat the same check. Keep a new regression test when it adds lasting coverage.

Keep the original red run. If a repeat is needed, reproduce the pre-fix behavior in a [disposable copy](verification-and-evidence.md#mutation-testing) containing the new test. Reverse only the known fix there. A diff against the index can include unrelated work or omit staged changes.

## Common rationalizations

| Excuse | Reality |
|---|---|
| "Too simple to test" | Simple code breaks; the test takes seconds. |
| "I'll test after" | Keep the failing run for a change. For a late regression test, replay the defect in isolation and confirm the relevant assertion fails. |
| "I already tested manually" | Record the steps, environment, inputs and observed outcome. Repeatable browser or device checks can verify a user journey. Cover changed logic separately where needed. |
| "Deleting working code is wasteful" | The time is already spent; keeping untrusted code costs more. |
| "I need to explore first" | Fine — but throw away the exploration and restart with a test. |
| "It's hard to test" | A sign of a bad interface. Improve the design. |
| "The existing code has no tests" | Add tests to the code you are changing (no infrastructure: next section). |

## No test infrastructure

If a persistent test is warranted, use the runtime's zero-dependency runner if one exists (`node --test`, `python -m unittest`, `go test`, `cargo test`) and add the test next to the code. Otherwise a reproduction script in the host scratch directory, shown failing then passing, with test tooling proposed under **Decisions needed**. Never add a test dependency unasked. In discovery, state this choice in the design.

## When not to force TDD

For low-risk changes, prefer the existing test or a repeatable check at the affected boundary. Configuration can be checked through the effective setting or command, text in the rendered view, and visual changes in the browser. Add tests when requested, required by the repo, or when they cover a meaningful gap.
