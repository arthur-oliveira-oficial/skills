---
name: engineering-gauntlet
description: "Plan, implement, debug, review or deliver software changes in any language or stack. Use for technical specifications, technology selection, architecture decisions and ADRs, domain-driven design (DDD), backend APIs, migrations, auth, payments, reliability, usability and conversion evidence, test selection, property-based testing, formal verification (Z3, TLA+), legacy refactoring, CI, PRs and agent instructions. Includes language and framework guides for specific tasks. Também para escolher tecnologias, modelar regras de negócio, corrigir bugs, revisar código e publicar alterações. Frontend leads visual-only work."
license: MIT
metadata:
  version: "2.21.0"
---

# Engineering Gauntlet

The human owns intent and acceptance. AI may generate and refactor code, but **completion requires reproducible evidence**.

Respond in the language of the user's messages (Brazilian Portuguese only when it cannot be determined), including report headings; keep commands, code, and identifiers as they are. Persisted artifacts (commits, PR text, docs, code comments) follow the repository's language. Match reply length to the user's; the final report holds only what the reader must act on (Evidence ≤ 8 rows, related checks grouped; tests as counts + path; details in the evidence directory).

Check nested history for private fields and compare entire effects on replay. Bind edits to the initiating account and verify the durable actor across shared credentials. A late completion may change only the operation it owns. [Verification checks](references/verification-and-evidence.md#verification-before-completion).

## Iron laws

1. **Investigate before claiming.** Never speculate about code you have not opened; read it before answering or proposing changes.
2. **Behavior before code.** Without an observable contract, there is no way to know when it is done.
3. **Match verification to the change.** Reproduce bugs before fixing when feasible. Add a regression test when existing coverage would miss a meaningful failure. Existing checks or a repeatable reproduction can prove small changes. See [contract-and-tdd.md](references/contract-and-tdd.md).
4. **No fix without a root cause.** Fixing a symptom is a failure.
5. **Evidence before assertions.** No "should work" or "probably passes". Run the check, inspect its outcome and limit each claim to the evidence.
6. **Never weaken a gate** (threshold, assertion, lint, type, skipped test) to make a change pass.
7. **Minimal scope.** Only what was asked or is clearly necessary. No "while I'm here" refactors, abstractions for hypothetical requirements, error handling for impossible scenarios, or docstrings on code you didn't touch.
8. **Respect the authorized scope.** Confirm the exact target before destructive actions and obtain authorization for external effects. Use authorization already given for the same action and target, subject to host and repository rules. Preserve unrelated work and keep checks intact.

## Establish the implementation context

- Honor explicit choices and scope. Keep the existing stack for maintenance. Compare a proposed migration with retaining the current implementation using the same criteria, including compatibility, transition cost and rollback. An assessment alone authorizes no edits.
- Trace the affected entry point to its owning module. Check its manifest, resolved dependencies, toolchain pins, scripts or wrapper and the corresponding CI job and deployment target. Distinguish package manager, compiler, test runner and production runtime. Resolve conflicting signals against the actual build or execution path before changing dependencies. A root lockfile or neighboring service alone is weak evidence.
- For open choices, compare viable options against workload, operational constraints, team experience, performance and maintenance. Recommend the simplest fit, state the trade-off and test the assumption most likely to change the choice.
- Use a specialist reference only for a decision involving that technology. With no matching guide, retain the same observable contract, architecture boundaries, domain invariants, idiomatic code review and risk-based verification. Derive commands from the project. Prove the intended test ran and exercise the affected runtime boundary. Report unavailable checks.
- When an API or compatibility detail is uncertain, consult official documentation or release notes for the resolved version. Check local source, types and a focused [dependency test](references/backend.md#dependency-behavior). Offline, use available evidence and name remaining uncertainty. Keep independent work moving.

## Routing

| Situation | Read |
|---|---|
| Usability, task discovery, comprehension or conversion claims | [Plan an evaluation](references/discovery.md#evaluate-a-user-task) and [match evidence to the claim](references/verification-and-evidence.md#verification-before-completion) |
| Material ambiguity in intent, behavior, or destination | [discovery.md](references/discovery.md) |
| Feature, behavior change, refactor | [contract-and-tdd.md](references/contract-and-tdd.md), [verification-and-evidence.md](references/verification-and-evidence.md) |
| Legacy refactoring, preserving behavior | [Characterize existing behavior](references/contract-and-tdd.md#characterize-existing-behavior) |
| Filtered tests, skipped cases or ambiguous results | [Verification before completion](references/verification-and-evidence.md#verification-before-completion) |
| Bug, failing test, regression | [debugging.md](references/debugging.md), then [contract-and-tdd.md](references/contract-and-tdd.md) (focused regression checks; money and calculation rules) and, for high risk, the mutation section of [verification-and-evidence.md](references/verification-and-evidence.md) |
| UI/visual bug | [Debugging](references/debugging.md) with matching browser captures for visual symptoms. For actions, data or logic also [reproduce the behavior](references/contract-and-tdd.md#regression-first-bugs) and verify the effect. |
| Performance problem | [debugging.md](references/debugging.md) (Performance): before/after measurement with the same command; no red test required |
| Go APIs with Fiber or Gin | [go-http.md](references/go-http.md) |
| Symfony, Laravel, Slim 4 or FrankenPHP workers | [php.md](references/php.md) |
| .NET builds, ASP.NET Core endpoints or integration tests | [dotnet.md](references/dotnet.md) |
| SQLite persistence, WAL, checkpoints or Litestream replication and recovery | [sqlite.md](references/sqlite.md) |
| TypeScript configuration, Bun runtime, Hono routes and JSX, or Nitro server presets | [typescript-bun-hono.md](references/typescript-bun-hono.md) |
| Python applications, FastAPI, packaging, asyncio or test discovery | [python.md](references/python.md) |
| PostgreSQL or MariaDB plans, indexes, DDL or transactions | [databases.md](references/databases.md) |
| Prisma or Drizzle schemas, generated clients and migrations | [orm.md](references/orm.md) |
| Kotlin/JVM, Kotlin Multiplatform, coroutine cancellation, Flow or Kotlin plugin compatibility | [kotlin.md](references/kotlin.md) |
| SwiftPM, Package.swift, Swift language mode or Apple platform conditions | [swift-packages.md](references/swift-packages.md) |
| SDK upgrades or unexpected library behavior | [Dependency behavior](references/backend.md#dependency-behavior) |
| Consumer shutdown or worker restart | [Consumer shutdown](references/operations.md#consumer-shutdown) |
| Dependency upgrade, config/CI change, one-off script | Exercise the changed behavior and affected checks ([verification-and-evidence.md](references/verification-and-evidence.md)) |
| Domain modeling, conflicting rules, entity identity or invariants across records | [Domain modeling](references/domain-modeling.md) |
| Conflicting terminology, context boundaries or translations between systems | [Map contexts](references/domain-modeling.md#map-contexts) |
| Architecture choices, deployment or data ownership, architectural fitness functions, ADRs | [Architecture decisions](references/architecture-decisions.md) |
| Unconfirmed writes, duplicate delivery, distributed workflows, new or changed durable writes, authorization | [Delivery and recovery](references/backend.md#delivery-and-recovery) |
| Module design, interfaces, boundaries, complexity | [architecture.md](references/architecture.md) |
| API, database, migration, queues, auth, integrations | [backend.md](references/backend.md); for private resources apply the [authorization matrix](references/backend.md#delivery-and-recovery) |
| Many input combinations, transformations, edge cases, differential testing | [property-based-testing.md](references/property-based-testing.md) |
| Critical arithmetic, access policy, concurrency, worker crashes, retries after key expiry, offline reconciliation, or explicit proof request | [formal-verification.md](references/formal-verification.md) for SMT and model checking |
| Risk classification, human review, code review, adversarial review | [risk-and-review.md](references/risk-and-review.md) |
| Request for an implementation plan, spec, PRD, backlog, or to break down work | [implementation-plan.md](references/implementation-plan.md) |
| Execute a plan, delegate independent work, or resume from a checkpoint | [execution.md](references/execution.md) |
| Deploy, migrate, or verify a remote service | [operations.md](references/operations.md) |
| Respond to code review feedback, scoped commit with mixed edits, finish a branch (merge, PR, keep, discard) | [delivery.md](references/delivery.md) |
| Writing prompts, skills, AGENTS.md/CLAUDE.md, orchestrating subagents | [prompts-and-agents.md](references/prompts-and-agents.md) |

Reuse earlier findings on follow-ups. Recheck when the module or target changes.

Question only: answer after reading the code. Review only: findings per [risk-and-review.md](references/risk-and-review.md); edit and commit nothing. Trivial edit: do it, run the relevant check, one-line report.

If `frontend-engineering` is installed, it leads web interface work (its workflow and browser evidence); apply this skill on top only for medium/high risk or logic, data, auth, or money. Purely visual changes need browser evidence, not a red test. Browser checks use `agent-browser` ([verification-and-evidence.md](references/verification-and-evidence.md)).

For installed apps, `mobile-engineering` leads device behavior and updates. For a PWA or TWA combine its installed checks with frontend browser evidence. Coordinate around one operation and one report. On reentry, distinguish what each client may show and repeat. Discard stale reads and callbacks. A client may issue a fresh lookup scoped to its active authorized session. Recheck access before showing late results, even when a display number matches. For writes, reconcile the same intent under the original authorized account before retrying, including after restart. For interrupted submissions, test web reload and installed process restart. In a controlled test, replay the write with the same account, input and key within its guarantee. Verify persisted effects after commit, after replay and after a new deliberate submission (1 → 1 → 2 for repeatable valid effects; use the contract’s expected count for terminal or constrained transitions). If a companion skill is absent, exercise its affected boundary directly and identify missing evidence.

## Default workflow

Scale depth to **risk** (not just size). Size, for deciding whether a plan is needed:

- **Small:** one behavior, a few files, done in one sitting (a bug fix, a field, a validation). Keep the contract in the report. For high risk, cover failure modes, verification, independent review and recovery in the conversation. Write a plan file only on request.
- **Medium:** several behaviors or modules, or a new endpoint/screen. Short plan in the conversation or the host's plan mechanism (no file unless asked).
- **Large:** a feature spanning layers, a migration, or work for several sessions/agents. Full plan executed per [execution.md](references/execution.md).

Inspect the execution path, define the observable result, implement the smallest complete change, and verify it. Use a short plan for multi-step work and a checkpoint for work that spans sessions ([execution.md](references/execution.md)).

**Architecture.** For complex business rules, identify the responsible model and what must hold at commit. Keep routine CRUD on the local contract and test path. When the change affects deployment, data ownership, shared contracts or failure isolation, name the driving qualities, compare viable options with their costs and specify a check and a reason to revisit the decision. Keep local edits on the short path.

**Discovery.** A clear implementation request or complete spec is enough to begin authorized local work. Ask before the part that depends on a missing business rule, unresolved destination, or consequential scope choice. Continue independent work while the decision is pending. Authorization for local work does not authorize production changes. [Discovery](references/discovery.md)

**User outcomes.** Automated success shows execution under the tested conditions. Claims about what people discover or understand require observations of people. Keep untested assumptions explicit and continue independently verifiable work.

Before proposing a service split, separate the meaning and owner of each business fact from deployment. Justify keeping or separating processes by release cadence, failure isolation and operating cost. For legacy changes, check local conventions and preserve the public behavior at the boundary and on both adjacent values or days, using the business clock. Distinguish a characterization test from an approved rule.

For asynchronous delivery, explain what survives a crash after business commit but before publication. Exercise that gap. During rollout stop intake, verify no new work starts and bound the wait for in-flight work. Force interruption at the deadline and restart the consumer in separate runs before the effect, after the effect but before acknowledgement, and after acknowledgement. Verify that acknowledged work stays complete. Trace the same message ID across attempts, recording delivery, acknowledgement and external receipts separately. For concurrency, include targeted human review even at medium risk.

**Baseline.** Inspect the files, tests, and entry points involved. Before changing code, record relevant pre-existing changes and reproduce the reported behavior where feasible. Establish a broader baseline when a shared boundary or deployment is at risk.

| Risk and reach | Evidence |
|---|---|
| Local and low risk | Exercise the changed behavior and run the relevant existing checks. |
| Changed behavior or shared contract | Add boundary or regression coverage where existing tests leave a meaningful gap. Run the affected suites and checks. Review the diff against the contract. |
| Auth, money, data loss, destructive migration, or broad impact | Verify invariants and negative cases. Run the broader suite and independent review where available, and attempt a targeted mutation check for critical logic when it adds evidence. For release, verify rollback and any required authorization. |

**Critical flows.** For high-risk behavior, inventory every affected write and authorization boundary, then map the invariants to executable acceptance checks using [the contract matrix](references/contract-and-tdd.md#critical-flow-acceptance-matrix). Test failure and recovery sequences across the actual boundaries. Review the matrix adversarially before completion and keep one evidence report across the participating skills. A known violation of a required invariant is FAIL even when the existing suite is green.

Select complementary checks before implementation. L1 examples cover ordinary behavior. Add L2 generated cases for broad domains, L3 targeted mutations for fragile rules, L4 symbolic checks for precise critical invariants, or L5 state exploration when ordering matters. Apply relevant checks directly, without a mandatory sequence. Keep visual changes on the browser or device path. Record limits or missing evidence for selected checks.

Use [verification-and-evidence.md](references/verification-and-evidence.md) for test scope and [risk-and-review.md](references/risk-and-review.md) for review. Report required checks that could not run.

## Delivery

Leave local changes unstaged unless staging or committing is authorized. Preserve the user's index during verification and review. Use a feature branch by default. If the user specifies the default branch and repository/host rules permit it, use the specified branch and confirm the remote, upstream and outgoing scope before any authorized push. Stage only your intended changes and preserve unrelated work. Follow [delivery.md](references/delivery.md) for the action requested.

## Final report format

```markdown
## Summary
What changed and why (1–3 sentences).
Risk: <low|medium|high> (factors). Root cause: <bug fixes>. Human approval: <quote (and date if the environment provides it) | pending | n/a>.

## Evidence
| Command or observation | Result |
|---|---|
| `pnpm test` | PASS: 142 passed, 0 failed |
| `pnpm lint` | PASS: exit 0 |
| `pnpm build` | FAIL: see below |
| mutation check | NOT VERIFIED: no isolated test environment |

Regression evidence when applicable: observed before and checked again after the fix.
Browser (web changes): `agent-browser` flow PASS, screenshots in `<absolute evidence directory for this checkout or review>`, no new `errors` versus baseline.

## Decisions needed
Business or product choices you made as assumptions and the human must confirm (rounding policy, defaults, copy, URLs), and pending approvals. Omit if none.

## Not verified
Skipped checks and why.

## Residual risk
Assumptions, uncovered areas, recommended monitoring.
```

This format is for the final report of a change (results are the words PASS / FAIL / NOT VERIFIED; no emoji); follow-up replies answer what was asked. Small low-risk change: three lines (what changed, command and result, not verified).

## Red flags — stop and go back

- Several changes bundled before running tests.
- A test that passed on the first run and you don't know why.
- Third failed fix → revisit assumptions and boundaries with evidence before another edit.
- Hard-coding values to satisfy specific test cases; if a test looks wrong, say so.
- Trusting a subagent's success report without checking the diff.
- Treating agreement on a proposal as authorization for a separate production action.
- Agreeing with review feedback before verifying it against the code.
