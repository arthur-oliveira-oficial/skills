# Risk and review

## Contents
- Classify risk first
- Architectural risk
- Human review for high impact
- Separate agent roles
- Adversarial review
- Two-axis code review

## Classify risk first

Before implementing, set the level and the gates. Factors:

| Factor | Question |
|---|---|
| Security/privacy | Does it touch auth, authorization, secrets, personal data? |
| Money | Billing, payments, balances, prices? |
| Data | Can it lose or corrupt data? Is there a migration? |
| Concurrency | Retries, parallel jobs, race conditions? |
| Public contract | Does it change an API, event, schema, or persisted format? |
| Reversibility | Can a deploy undo it? Does it need a backfill? |
| Blast radius | How many users/systems are affected if it fails? |

Levels: **High** — any of auth/authorization, secrets or personal data, money, possible data loss, destructive or irreversible migration. **Medium** — none of those, but a public contract change, concurrency/retries, a reversible migration, or a failure reaching many users. **Low** — everything else.

Concurrency with no high-risk factor remains medium. It still requires targeted human review of interleavings, redelivery and recovery. Record pending review explicitly. A successful automated run cannot satisfy this gate.

Criteria: level stated; factors listed; gates derived from the level (table in `SKILL.md`).

Anti-pattern: the same lightweight process for changing a label and for payment logic.

Use risk and reach to select checks, including for a one-line change. Use size to plan the work. Report checks that cannot run under **Not verified** or **Decisions needed**.

For critical calculations and policies, review whether the [proof](formal-verification.md) admits intended inputs and covers each required outcome. For concurrent effects, compare modeled atomic steps to actual transaction boundaries. Request a concrete [differential check](property-based-testing.md) when code and model are separate.

## Architectural risk

For a decision spanning owners, place each failure on the relevant [diagram](architecture-decisions.md#map-the-boundary). Assess one characteristic at a time. In a team risk storming session collect judgments independently, compare disagreements before agreeing on the exposure, then assign mitigations and costs. Label individual analysis as provisional.

Keep [business differentiation](domain-modeling.md#focus-the-investment) separate from harm. A generic payment integration still carries payment risk.

For prioritization, score impact first, then likelihood, each from 1 to 3. Treat unknown likelihood as provisionally 3 and name the measurement needed. Products 1–2 are low, 3–4 medium, 6 or 9 high. Identify who owns the business decision and who measures the risk. Give a concrete observation window (e.g. the next two peaks), evidence, trend and residual risk. Mark unconfirmed owners and windows as proposals. This ranking never lowers required review or the risk floor above.

## Human review for high impact

Require targeted human review for: security, authorization, payments, destructive migrations, privacy, concurrency, and irreversible behavior. The human inspects the contract, threat assumptions, rollback plan, and critical paths — not the whole diff generically.

- Critical paths identified in the report.
- Rollback considered.
- Human approval recorded for high risk.

Automated tests are not complete proof for high-impact changes.

## Separate agent roles

When risk justifies it, use separate roles or isolated sessions: specification, implementation, testing, architecture, and verification. Each role has a narrow objective and produces artifacts another role can inspect.

- Distinct outputs per role.
- The verifier is not the sole implementer.
- Shared constraints are consistent across roles.

## Adversarial review

When authorized, give a read-only independent reviewer the contract, scoped diff and checklist. With local changes capture HEAD, the index entries for affected paths (`git ls-files --stage -- <paths>`), unstaged content and new files before and after review. Compare against the pre-task baseline to separate prior edits. Supply new text files directly or use `git diff --no-index -- /dev/null <file>` on POSIX (exit 1 indicates differences). Keep the index untouched. If attribution is uncertain, report it. A matching status summary alone cannot establish unchanged content.

If independent review is unavailable, run a self-review and report "independent review: NOT VERIFIED". For high-risk release, disclose the missing review and follow the project's review or waiver policy. Continue authorized local checks. Review for the following issues.

- missing or partially met requirements, checked against the [critical flow matrix](contract-and-tdd.md#critical-flow-acceptance-matrix), including adjacent write endpoints and alternate sequences (for example an edit made after a conflict, or a switch of account while the new read fails); inspect actual requests and persisted effects before accepting a green suite
- incorrect assumptions
- security/authorization gaps
- data-integrity failures
- race conditions and idempotency
- compatibility breaks
- weak tests (would they pass with the wrong implementation?)
- unhandled error paths
- scope that shouldn't be in the change

Findings map to the contract or risks; unresolved ones are reported. Don't hand your conclusion to the reviewer — it tends to confirm it.

## Two-axis code review

Compare committed work with `git diff <base>...HEAD`. For local work use the scoped evidence above. Evaluate two independent axes and preserve their rankings.

**Standards** — cite the applicable rule when a change violates a documented convention. For a design concern, point to the concrete scenario it makes harder to read, change or test. Check names against effects, responsibilities against reasons to change and duplication against the policy each copy represents. Use the [complexity budget](architecture.md#complexity-budget) for size and cohesion. Keep comments explaining a constraint, safety warning, license or compatibility choice. Flag stale explanations and dead code in scope.

Without a violated requirement, standard or demonstrated consequence, label a preference as a suggestion. Give the smallest useful alternative. A method's length alone does not justify blocking a change.

For a user-facing failure, separate symptom, plausible mechanism, alternative explanation and the check that would distinguish them. A wrong item may reflect a missed target or a stale ID. A correct tap with an unexpected result may reflect misleading wording. State what observation would change the recommendation before choosing a fix.

**Spec** — does it implement what the issue/spec asked for? Missing or partial requirements, scope creep, implementation that looks wrong.

Keeping them separate stops one axis from masking the other: code can follow every standard and implement the wrong thing.

Additional checklist (only what's relevant): business rules; invariants; types and input validation; authorization; data integrity/migrations; concurrency; error handling; performance; test quality; observability and sensitive-data leaks in logs; compatibility; rollout/rollback; cleanup of flags and temporary code; accidental weakening of gates.

For each finding include file and line, violated requirement, severity (blocking / important / minor), preconditions, reproduction steps, expected and observed results, and a proposed fix. Mark inferred behavior explicitly. Label each check `PASS`, `FAIL` or `NOT VERIFIED` and explain any evidence gap.

For an audit, preserve the worktree and index. Record the exact reported symptom separately from direct observations. Inventory supplied captures, verify their build and inspect an authorized redacted copy outside the project. Distinguish evidence known to exist from evidence you could inspect. State the expected result and reproduction sequence even when execution is blocked. A repeated visual confirmation alone cannot establish duplicate server effects.
