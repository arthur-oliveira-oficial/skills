# Architecture decisions

Use when choosing a style, changing data ownership, splitting deployments, adding a critical dependency or revisiting a costly decision. Keep reversible local changes on the normal implementation path. For an assessment, give the recommendation in the reply and leave the system unchanged.

## Map the boundary

1. Identify the business outcome, hard constraints and a short list of explicit and implied qualities. Highlight up to three that distinguish the alternatives. Define where each applies, under what load or failure, and who experiences it. Separate known targets from proposed measurements.
2. Walk one real workflow from actor to persisted result. Assign responsibilities and invariants to [logical components](architecture.md#executable-boundaries). Then map deployable units, stores, queues, teams and recovery owners. A component can stay in the same process.
3. When a model crosses team or system boundaries, [map current meanings and translations](domain-modeling.md#map-contexts). Separate the observed map from proposed changes. Identify which capability differentiates the product and what must be consistent at commit.
4. Identify the architectural quantum for each promise. Look for cohesive behavior that can be deployed independently with its necessary data and dependencies. Check for coordinated releases, shared schema changes and synchronous waits that constrain isolation. Ask what remains usable if each dependency stalls.
5. Choose a C4 context view for users and external systems, a container view for deployments and data, a component view for internal rules, or a sequence for ordering. Use a title, labeled arrows and a legend. Mark sync calls, durable boundaries and acknowledgements explicitly. Distinguish observed behavior from proposed changes.

Example diagram for a proposed checkout path. Arrows show flow, brackets name the boundary.

```text
Buyer -> Orders [synchronous request]
Orders -> Store [one transaction commits order and notification intent]
Orders -> Buyer [order receipt, possibly lost in transit]
Worker -> Store [claim pending intent with recoverable lease]
Worker -> Mail provider [send using stable delivery identity]
Worker -> Store [record confirmed result or need for reconciliation]
```

## Compare viable options

Include the existing design when feasible. Compare the same qualities for each option, including what gets worse. Use logical ownership and consistency requirements to constrain deployment options. For each option, check how storage and communication uphold those rules. Revisit the partition if they cannot. Check team capacity, infrastructure, cost and compatibility. Consider intermediate choices when only one step needs isolation.

| Style | When to evaluate it | What to challenge |
|---|---|---|
| Layers | Small application organized by technical responsibilities | Which layer crossings enforce policy? Trace pass-through requests and check allowed dependencies. |
| Modular monolith | Cohesive domain modules can share a deployment | Look for cycles, writes across ownership boundaries and coordinated changes. Measure whether shared scaling or releases hurt. |
| Pipeline | Ordered, one-way transformations | Test each filter contract and restart after malformed input. Repeated back-and-forth calls suggest a different shape. |
| Microkernel | Stable core with independently changing extensions | Check core churn, plugin contracts, version compatibility and cross-plugin dependencies. |
| Service-based | Broad domains need separate deployment with manageable integration | Examine schema ownership, shared database contention and release coordination. |
| Event-driven | Several consumers react independently to a completed fact | Measure lag, replay safety and incomplete workflows. Test out-of-order delivery and unavailable consumers. |
| Space-based | Measured bursts overwhelm a central store and in-memory processing is viable | Bound memory, test collisions, loss and synchronization delay. A local cache alone does not justify this style. |
| Orchestrated SOA | Existing heterogeneous systems need centralized integration | Trace the impact of contract changes and business rules accumulating in a shared bus. |
| Microservices | Independent deployment, fault isolation or scaling pays for operating separate domains | Inspect chatty calls, cross-service transactions, duplicated data and actual release autonomy. Revisit boundaries before adding a saga. |

**Patterns.** Use ports and adapters to isolate changing integrations. Consider sidecars for common operational concerns only when their deployment and debugging costs fit. Split read and write models (CQRS) when their needs differ enough to justify synchronization and stale reads. Check the delay until a write becomes visible. A service split alone gives no reason to split a web interface.

**Communication.** If the caller needs an immediate authoritative answer, budget the synchronous path for deadlines and failure. If delay is acceptable, assign ownership of eventual completion. Account for outages, latency, bandwidth, access boundaries, routing changes, different operators, transport cost and protocol compatibility. For shared behavior, compare a stable library's release coupling with the availability and operational costs of a service. Review the decision when volatility changes.

## Decision record

Use the project's ADR convention. For a material decision without one, give a concise record in the requested deliverable. Create files only within the authorized scope. Label hypotheses and proposals accurately. Preserve earlier decisions and link replacements in both directions.

- **Title and status** — name the choice and indicate proposed, accepted or superseded. Record approval only when observed.
- **Context** — outcome, constraints, evidence, scope and viable alternatives.
- **Decision** — what changes and why the preferred option fits the priorities.
- **Consequences** — benefits, costs, new failure modes, rollout and recovery.
- **Compliance** — a [fitness function](verification-and-evidence.md#architecture-fitness-functions) that detects drift.
- **Notes** — owner, evidence, review trigger and related decisions. Keep unknowns explicit.

For each handoff in the decision record, describe the crash window, durable owner and observable recovery. If a process dies after committing but before publishing, a direct notification may disappear. Interrupt there and inspect both the business record and pending work after restart. Repeat after publication to test duplicate delivery.

**Example proposal.** One team runs checkout and email in one deployment. Orders must survive mail outages and notices may arrive later. Keep domain modules together and persist an outbox entry with each order. A direct post-commit send leaves a crash window. Separate services would add release and network costs while leaving the need for durable delivery intact. The worker introduces lag and possible repeated sends. Test provider outage, worker restart after send and recovery against persisted orders. Track oldest pending notice. Propose a measurable review trigger, for example checkout p95 above its agreed target in two comparable peak windows with worker load implicated. Confirm the threshold with the owner. Independent release needs can also justify review. Verify [delivery guarantees](backend.md#delivery-and-recovery) before promising a single email.

## Review with the team

Identify [risk by boundary](risk-and-review.md#architectural-risk), including who responds to an incident. State the strongest objection in the affected team's terms. Show the smallest test that could overturn the recommendation. If business priorities conflict, describe the user impact, cost and remaining decision in plain language. For staged rollout, name the rollback owner and specify what stops exposure immediately, what metric to compare with baseline and over which concrete observation window. For example, revert on any confirmed incorrect charge and compare latency over two comparable peaks before expanding. Label proposed gates and windows until agreed. Keep checklists short, automate stable checks and revisit assumptions when operational evidence changes.

For AI dependencies, separate provider-specific behavior from the domain. Compare releases against representative examples and known failure cases, including incomplete responses and unintended effects. Verify the recommendation against project evidence before recording a decision.
