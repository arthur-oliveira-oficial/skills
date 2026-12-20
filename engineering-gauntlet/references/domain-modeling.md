# Domain modeling

Use when a term changes meaning, a rule spans records, policies disagree or a model no longer explains real behavior. Start with the affected case. A simple name and color form usually needs the existing validation, persistence path and a save/read check. Stop there when the rule is local and clear.

## Discover the decision

1. Ask someone who knows the work to narrate a real case if project evidence leaves a consequential choice open. Identify actor, verb, object, result and a nearly identical case with a different outcome. Keep independent work moving.
2. Trace those words through the interface, application call, public test and stored fact. Build a **ubiquitous language** within the team and context. Translate product copy and legacy field names deliberately. A method named `approve` that only requests review deserves investigation.
3. Look for duplicated conditions, repeated exceptions or a definition that fails one case. Sketch an alternative, try it through the public API and describe both outcomes to a domain expert. Update naming, examples and diagrams together where affected. Preserve published contracts through a compatible transition.
4. Use established analysis patterns as hypotheses. For example, separate a posting from the account it affects only if the distinction explains a real transaction. Keep the counterexample that justified the change. Compare the cost of continuing with the old model against migration and coordination costs.

## Choose the smallest model

| Question | Design response |
|---|---|
| What stays the same across changes? | Track an **entity** by identity within its scope. A line number may only identify an item within one order. An operation ID links retries of one intent. A revision identifies the state observed. Confirm which identification scheme applies before sharing IDs across systems. |
| Can an equivalent value replace it? | Model a **value object** by its relevant attributes and units. Prefer immutable replacement. An address can be a shipping value in one context and an identified service location in another. A database key alone settles neither. |
| Where does the decision live? | Put behavior with the entity or value it concerns. A stateless **domain service** can express an operation with no natural owner. The application coordinates authorization, loading and delivery. Adapters translate external data. Keep the decision testable without a screen. |
| How does an object enter the system? | Use normal construction for simple values. A **factory** can create a complete valid aggregate when assembly is complex. A **repository** can retrieve a root for changes when callers need collection-like access. Read-only projections may query directly. Avoid generating wrappers per table. |
| What recurs? | Give a yes/no criterion a name (**Specification**) or select among actual business algorithms (**Strategy/Policy**). Start with a function. Compose criteria or treat parts and wholes uniformly (**Composite**) only where the same operation and rules apply. |

Use intention-revealing operations. Separate pure previews from commands with effects. State preconditions and postconditions. Keep independent calculations small, return values in the same domain when composition is valid and test units, rounding and conservation. Split modules along concepts that change independently.

**Reopen versus buy again.** Reconstitution keeps the original identity, captured prices and history without charging, allocating new identity or sending creation events. Handle incompatible historical data under an explicit recovery policy. Repurchase starts a separate intent. Carry only permitted inputs into a new draft. Leave unresolved pricing and charging pending until the pricing rule and required consent are known.

## Protect the invariant

Name the smallest unit whose rules must hold when a write commits (**aggregate**). Identify its entry point for changes (**root**), members, lifecycle and all writers, including imports, background tasks and offline synchronization. Route mutations through the rule. Check what happens on deletion and which independently owned records must survive. A read graph can span several such units.

**Purchase order drill.** A cap of 1,000 covers two items of 400. Two clients read the same revision and each changes a different item to 550. Each preview totals 950. Both writes together would total 1,100 despite unique operation IDs and distinct lines. Repeat with an unfamiliar domain, asymmetric starting values and a different cap. Derive expected totals independently at one unit below, exactly at and one above the limit. Reverse arrival order and challenge a guard that checks only the edited record.

- Serialize the authoritative check and write, for example with a conditional order revision and a fresh sum in one transaction. Include changes to the cap. Verify every writer participates. A catalog update must respect agreed historical pricing.
- Test both orders of arrival. Under a strict revision check the second write conflicts at 950. Retain the permitted proposal, refresh and re-evaluate. Reject the excess without partial writes. Read back the committed revision and total independently, then refresh both clients and assert that each converges to that revision and total without a second write. With two proposals of 500, allow 1,000 after an authorized review or a proven safe merge. Measure avoidable conflicts before widening locks.
- Test the [real database](databases.md#driver-and-transaction-tests) with independent connections. Read persisted totals and revisions. Use line-only checks as a negative control. [Duplicate delivery](backend.md#delivery-and-recovery) is a separate failure mode.
- For a promise allowed to settle later, name its owner, acceptable delay, observation and repair path. If an intermediate violation is forbidden, redesign the boundary or coordinate the write before accepting it.

**List versus command.** For a rule such as “within cap and unblocked”, compare the real query and decision at the same instant, actor, revision and policy. Use independently expected cases below, at and above the limit, blocked and unblocked. Check nulls, precision, scopes and time zones where applicable. Then change state after listing and require a fresh decision at commit. Preserve intentional differences in visibility and eligibility.

## Map contexts

A **bounded context** is where one model and vocabulary hold. Sketch the current relationships first. For each contact name the producer, consumer, owners, local meanings, identifier mapping, units, translated facts, missing information and evidence. Keep proposed changes separate. A [deployment diagram](architecture-decisions.md#map-the-boundary) shows a different concern. Multiple contexts can run together and several clients can use one model.

**Example.** Sales means a current contract by “active customer”. Support means an open ticket. Find the readers and writers of the old flag. Test customers satisfying each definition alone, both and neither. Derive separate facts from authoritative sources, flag missing history, migrate consumers compatibly and verify before retiring the flag. Separate deployment needs operational evidence.

| Relationship | Use when | Check |
|---|---|---|
| Continuous Integration | One model evolves together | Merge frequently and run common examples to detect drift in language and behavior. |
| Shared Kernel | Teams can coordinate a small shared part of the model | Bound the shared code or schema, agree changes and run both suites. |
| Customer/Supplier | The upstream team can negotiate requirements | Agree examples with consumers and run them upstream. |
| Conformist | The supplier dictates a model that fits locally | Document the dependency and test acceptable constraints. |
| Anticorruption Layer | Incoming concepts distort local decisions | Translate only needed operations, including errors, unknowns and lossy mappings. |
| Separate Ways | Independent solutions serve the need | Confirm the journey works without integration. |
| Open Host Service and Published Language | Several consumers need stable access | Define the protocol and shared vocabulary. Check overlapping client versions. |

For example, a carrier's `accepted` can mean receipt of a cancellation request. Only its subsequent confirmation establishes canceled delivery. Refund decisions and settlement require their own financial evidence. Exercise unknown, delayed and out-of-order updates without enabling unsupported actions. Order only within a source with a reliable sequence. If events conflict without one, query the authority and keep dependent actions disabled until reconciled.

## Focus the investment

Identify the **core domain** by the capability that differentiates the product. State its value in a sentence, highlight the relevant decisions and deliver a small working slice early. Separate generic subdomains and cohesive technical mechanisms when that clarifies the core. A proprietary mechanism may itself be the differentiator. Isolate or abstract the core further only when it reduces real change costs. Keep [risk controls](risk-and-review.md#architectural-risk) for high-impact supporting functions.

For larger systems, check whether the team can predict where a change belongs. Use a shared metaphor or responsibility layers if they clarify dependencies. Separate configurable rule definitions from operations they govern when those evolve independently. Reserve pluggable components for stable concepts with proven variants. Revisit the structure with implementers and domain experts when examples contradict it. Record the problem, forces, choice, cost and a test that could overturn it.
