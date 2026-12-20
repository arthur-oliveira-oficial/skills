# Discovery and authorization

Find out what the person actually wants, and why, before building. The first guess about what someone wants is usually thinner than it feels.

## Contents
- When to use and when to skip
- What needs a decision
- Handling the first message
- Conversation rules
- Evaluate a user task
- Playback
- Approaches
- Design doc
- Builder check
- Red flags

## When to use and when to skip

Use for new features, components, behavior changes, integrations, and non-trivial refactors where intent, scope, or approach is open.

When adding a capability to an existing system (auth, multi-tenancy, permissions, billing), the first open question is usually the **data and ownership model** (who owns what, who may see it, what happens to existing data), because it changes the schema and every route.

A clear implementation request or complete spec is enough to start. If project evidence later contradicts a rule, reopen only that decision. Describe [two cases that distinguish the meanings](domain-modeling.md#discover-the-decision), identify who can settle it and keep independent work moving. Start the authorized working-tree changes and local checks. A request for diagnosis, a plan, or review calls for that deliverable.

## What needs a decision

- For reversible implementation choices, choose the repository convention or a reasonable default and record material assumptions.
- When a missing product rule changes money, permissions, data retention, or the public contract, ask one focused question and continue the parts independent of that decision. A complete existing spec can supply the rule.
- For a destructive or external action, identify the exact target and effect. Use explicit authorization already given for that action. If authorization or the target is missing, continue local analysis, preparation, or checks while the operation waits.
- If nobody can answer during the run, keep any consequential unresolved behavior out of the implementation. Record the decision needed and finish the authorized, independent work.

## Handling the first message

For a detailed request, read the relevant code and start if the contract is settled. For a vague request, inspect the repository first and ask about the unresolved choice that would change the result. Present options only when the trade-off matters.

## Conversation rules

- Look at the repository and existing context first; never ask what they already answer.
- Ask only questions whose answer changes the build; otherwise state a proposed default with your reasoning so they can correct it. Dependent questions one at a time; independent ones may be batched (max 3, each with your proposed default). After about three product questions on a change, move the remaining items into the design as proposals.
- Get the person describing goals before offering options. Once the "why" is clear, offer concrete choices with trade-offs and a recommendation.
- Make the "how it gets built" calls (language, library, storage) yourself when the person focuses on outcomes, and label each as your call.
- Cover goals, non-goals, anti-goals (what must not happen), prior art, current state, and the details they care about — without reading them out as a script.
- Plain language; no process jargon.

## Evaluate a user task

Use DECIDE when uncertainty about people's behavior could change the decision. Keep routine edits on the usual verification path.

1. **Determine the goal.** Identify the decision, intended audience and context. For a disputed step, check current workarounds and interruptions.
2. **Explore the questions.** Separate finding a control, understanding its consequence and completing the task. For example, can first-time buyers find proof of payment without help?
3. **Choose the method.** Inspect for likely obstacles. Observe first attempts for discovery. Ask neutral follow-ups for interpretation. Compare these with technical traces for execution. A sketch can test wording and sequence, a clickable prototype can test navigation, and an instrumented build can test focus, timing and service effects where connected. Name simulated behavior and unsupported conclusions.
4. **Identify practical constraints.** Pilot the task with representative fictitious data. Give the goal without naming or pointing at the control. Match data and fidelity across alternatives, vary order where learning could bias results and withhold the team's preference.
5. **Decide how to handle ethics.** Work within authorization for recruitment and observation. Obtain consent for participation and separately for recording. Minimize collected data and agree on access and deletion. For optional choices check whether declining, leaving and changing a saved choice are accessible and honored after return. After opt-out, also verify pending reminders are suppressed at dispatch and no new delivery is scheduled.
6. **Evaluate, interpret and present.** Record first action, stopping point and outcome. Log each hint actually given, when it occurred and what happened before and after it. Report unassisted and assisted completion separately. Before explaining, ask what changed and what is still pending. Compare observed behavior, stated expectations and recorded effects. Report the sessions actually observed and which finding would change the decision. Report automated completions separately from human performance. A count of successes does not supply a denominator or prove unaided discovery.

For interrupted submissions, compare what people recognize on return with what the service recorded. Preserve platform conventions. Test resume and a separate process restart. For each, identify the account, object, last verified state and next safe action. Count persisted effects for the same intent before and after recovery, even when the UI shows only one result.

For conversion, define eligible starts, outcome, unit, window and comparison. Check exposure, event loss, duplicate counts and traffic mix across cohorts. Compare like populations and check for concurrent changes. A before/after count alone cannot identify a cause. A causal claim needs a credible design such as randomized assignment. Check informed choice and the cost of opting out separately from uptake.

## Playback

For complex work, summarize the intended outcome and any material assumptions when that helps the user catch a mismatch. Identify commitments that still require authorization.

## Approaches

For a [structural decision](architecture-decisions.md), translate the business goal into explicit and implied capabilities. Break down “never lose orders at peak” into throughput, durability and recovery under interruption. Identify the few qualities that distinguish the options and keep mandatory constraints separate. Use evidence from the project and flag missing targets. Ask only when the answer could change the outcome.

Two or three genuinely different approaches, each with trade-offs (complexity, risk, cost, reversibility, fit with the existing code), and one recommendation with the reason. Not a menu that steers toward a predetermined answer.

## Design doc

- **Small change:** a short doc in the conversation covering the agreed points.
- **Small but high risk** (auth, money, migration): cover risks, verification, review and recovery in the conversation. Create a file only if requested.
- **Project:** a full doc as `<feature-slug>-design.md` in the path the user names, else the repository's existing plans/specs/ADR folder; with neither, ask before creating `docs/plan-implementation/`. Never staged or committed unless the user asks.

Contents:
- intent and why
- goals, non-goals, anti-goals
- constraints
- approaches considered, trade-offs, chosen approach
- decided details
- what the implementer may decide alone

Several independent projects → agree on an order and run discovery for one at a time.

## Builder check

For a substantial design that benefits from independent review, use an authorized reviewer to read it as the implementer would and list its questions. If delegation is unavailable, review the design from the implementer’s perspective. Sort them:
- answered by existing context → add to the doc
- minor → decide, mark as your call
- need the person → ask in one message (max 3, each with your proposed default), most important first; the rest become proposals

## Red flags

- Acting on a material unresolved requirement or outside the authorized scope.
- Asking questions the repository already answers.
- Filling in defaults silently instead of marking them as proposals.
- Treating vague enthusiasm as approval.
- Treating authorization for a prototype as authorization to ship it.
