# Formal verification

Choose the smallest model that answers the actual question. Use existing project tools first. Optional example dependencies belong in an isolated environment. Routine UI, copy and styling need no solver. When a useful model cannot be built, run the applicable negative, generated and integration checks and report the specific gap.

## Define obligations before implementation

- Map each requirement to inputs, state, preconditions, transitions, forbidden outcomes and observable success. Base the specification on the accepted contract independently of the implementation. Keep disputed rules explicit.
- Show at least one legal input, and reach each relevant conditional branch under the assumptions. Check success is reachable as well as absence of bad outcomes. Reject empty domains and assumptions that encode the desired answer. For access control exercise both allow and deny cases across tenant and account ownership boundaries, including peers sharing a tenant. Map selected obligations to the [acceptance matrix](contract-and-tdd.md#critical-flow-acceptance-matrix); verify each affected operation through its runtime entry point. A one-intent model cannot establish idempotency for other write routes or account isolation unless those transitions and predicates are explicitly modeled.
- Trace each symbol or action to a code path. Match units, integer bounds, overflow, rounding, nulls, error handling and transaction boundaries. Use bit vectors when fixed-width wraparound is intended. An unbounded integer model alone says nothing about floating point or machine overflow.
- Prefer verifying the actual function when operations preserve symbolic semantics. Otherwise label the proof as model-only and [compare the model with production](property-based-testing.md) including every confirmed counterexample. Preserve integration tests for persistence and external effects.

## SMT with Z3

For calculations, limits, permission predicates and other precise rules, adapt [transfer.py](../scripts/formal/transfer.py) with [proof.py](../scripts/formal/proof.py). Pass all symbolic inputs, shared assumptions, named Boolean obligations and relevant reachability guards to `prove`. Include rejected inputs in separate queries. Use solver expressions such as `If` instead of Python branching on symbolic values.

1. Check assumptions and each guard for satisfiability. Require SAT with witnesses. A missing witness invalidates the intended scope.
2. Query assumptions AND the negation of each property separately. UNSAT establishes that obligation under those assumptions. SAT provides a counterexample. Save concrete inputs, replay on the implementation, and keep a regression for confirmed defects. If replay disagrees, resolve model drift before claiming coverage.
3. Propagate the result with `raise SystemExit(prove(...))`. The helper returns 0 for complete success, 1 for a demonstrated violation and 2 for inconclusive or invalid scope. Missing inputs, empty obligations and invalid timeouts produce a scope diagnostic with `NOT VERIFIED`. Unknown, timeout, missing tools and incomplete runs also count as NOT VERIFIED. Inspect the evidence for each obligation. A generic process error without a counterexample cannot establish a violation.
4. Challenge the specification in isolation. Mutate the implementation, then weaken an obligation and check which bad behavior escapes. Conservation alone admits a no-op. Restore exact debit and credit and verify that both a no-op and duplicate credit fail. Confirm source restoration per [mutation testing](verification-and-evidence.md).

## State exploration with TLA+ and TLC

For retries, synchronization and ordering, adapt [Retry.tla](../scripts/formal/Retry.tla) and [Retry.cfg](../scripts/formal/Retry.cfg). Define initial state, actions, terminal states, safety invariants and finite bounds. Model interleavings at actual read/write boundaries. Include crashes, restarts, delayed delivery or conflicting offline edits when the contract requires them. Define progress separately with explicit fairness assumptions if required.

The fixture has two workers handling the same authorized intent and payload. Observe and Commit interleave. Commit atomically checks uniqueness against a durable business record and stores one effect. Expire drops only the temporary key guarantee. A replay must still reconcile against the durable record. Without that record or another reliable receipt, stop for reconciliation after expiry. This model cannot justify retrying an ambiguous external call.

Each worker may crash once before commit or while awaiting acknowledgement. Recovery restarts observation. One reply can disappear independently, one completed request can return and expiry can occur once in any order after persistence. Weak fairness for each worker's enabled normal steps and finite disruptions support eventual stable completion and recovery from every down state. Safety checks count effects and prohibit confirmation before persistence. No clock, arbitrary outages, account changes, distinct payloads, unbounded workers or remote transactions are modeled.

[check_retry.py](../scripts/formal/check_retry.py) requires a complete search plus witnesses for a first effect and completion after crashes, loss, expiry and replay. Removing the atomic recheck permits two stale observations to commit. Removing durable identity permits a duplicate after expiry. Disabling restart violates recovery (only this control allows deadlocked stuttering to isolate the temporal violation).

Map the [delivery drill](backend.md#delivery-and-recovery) to the real states before adapting the example. A local commit, external send and acknowledgement can fail independently. Model lost replies and two distinct intents with identical input when relevant. A safety invariant can hold while work stays pending forever. Check progress under the stated recovery assumptions separately.

Run TLC on the target module and configuration. Keep deadlock checking on, inspect warnings, state counts, bounds and completion. Reject unexpected deadlocks, empty exploration and truncated searches. Save any failing trace and reproduce the schedule with controlled barriers in an integration test. Confirm each atomic step against the implementation. For an at-most-once rule also verify a successful first effect independently.

## Run and report

From this skill's `scripts/formal` directory, use the relevant commands only. Use a temporary Python environment and set `TLA2TOOLS_JAR` to the absolute path of a trusted TLC jar for the state example.

```sh
(
set -e
python -m pip install -r requirements.txt
python transfer.py
python test_transfer.py -v
python check_retry.py
)
```

For target CI, run the adapted obligations and tests against the current revision with pinned tools, timeouts and nonzero failure propagation. Keep intentionally failing controls separate from production checks. Archive sanitized logs and replay inputs even on failure. Required inconclusive checks must block a clean result. Never count bundled examples as evidence for a target application.

Report each selected obligation with scope (code, model or bounded states), assumptions, command, version, result, witness or trace path, and uncovered behavior. Use PASS only within the stated scope, FAIL for a demonstrated violation, and NOT VERIFIED for missing evidence.
