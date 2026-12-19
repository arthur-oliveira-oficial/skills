# Executing a plan

Carry out a plan in one session or delegate independent work when authorized.

## Contents
- Choosing the mode
- Setup: workspace and baseline
- Ledger
- Inline execution
- Subagent-driven execution
- Model selection
- Autonomy rules

## Choosing the mode

Use the current session for tightly coupled work and ordinary low-risk changes. If delegation is authorized, assign genuinely independent slices or an independent review of critical behavior. Choose the number of agents from the number of independent outputs. Each worker receives the relevant contract, paths, verification command, and write scope.

## Setup: workspace and baseline

1. Use a feature branch by default for commits. Follow an explicitly requested destination branch when permitted. Isolate concurrent writers in separate worktrees. Coordinate shared files through the integrating session.
2. Record the starting revision and relevant pre-existing changes. Establish a focused baseline and widen it when the change crosses shared contracts or the release requires it.
3. For a shared ledger resolve `git rev-parse --path-format=absolute --git-common-dir` in the target checkout. Outside Git or without a writable common directory use the host scratch directory and retain its absolute path.
4. Read the relevant plan and spec. Resolve material conflicts early and continue independent work.

## Ledger

For work spanning sessions or worktrees, keep a compact ledger outside the tracked tree, shared by all worktrees: `<common-dir>/gauntlet/<feature-slug>-ledger.md` (absolute path, resolved once as in Setup). Writes there denied: use the host scratch directory and say so. Never commit it.

```markdown
# Ledger: <feature>
Base commit: <sha>

| Task | Status | Commit | Review | Notes |
|---|---|---|---|---|
| TASK-01.1 | done | a1b2c3d | spec PASS, quality PASS | |
| TASK-01.2 | in progress | | | |

## Rulings
- R1 (TASK-01.2): chose cursor pagination over offset — spec silent; offset breaks on inserts. Risk: low.
```

On resumption, use the checkpoint and current Git state. For a handoff, include the target outcome, revision, verified results, and the exact remaining action.

## Inline execution

For each slice, implement the stated behavior and run the focused verification command. Update the ledger if the work spans sessions. Use the authorized commit strategy at delivery. Escalate review depth based on risk, following [risk-and-review.md](risk-and-review.md).

## Subagent-driven execution

1. Identify independent work and give each worker a bounded brief with the base revision, spec excerpt, paths, expected evidence, and side-effect limits. Use separate worktrees for concurrent writes. Keep edits to shared files or dependent work sequential.
2. Inspect each diff against the contract and rerun relevant checks. Group related low-risk slices into one review; use an independent reviewer for critical slices or when required. Fix findings before integrating.
3. Integrate the slices, run checks against the combined state, and follow [delivery.md](delivery.md). Merge, push, and deployment follow their own authorization boundaries.

## Model selection

Use a model appropriate to the role and the tools available. Start with the standard model for routine implementation and focused review. Reserve more reasoning effort for architecture, cross-system investigation, or genuinely difficult verification.

## Autonomy rules

Continue through authorized work. Ask about a material decision or side effect only if the existing request and project rules leave it unresolved. While that step waits, finish the independent work. Record assumptions and remaining blockers in the handoff.
