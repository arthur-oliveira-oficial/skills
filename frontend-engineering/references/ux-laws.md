# UX laws and heuristics

Treat each principle as a **design hypothesis**, never a blind rule. Every intervention needs an observed problem and a demonstrable benefit.

## Contents
- Audit/improvement workflow
- Evidence for usability
- The seven cognitive laws
- Other useful laws
- Nielsen's 10 heuristics
- Forbidden dark patterns
- Conflict resolution
- Response format

## Workflow

1. **Inspect** stack, routes, components, tokens, validation, tests, and accessibility conventions.
2. **Scope the real journey:** user, goal, critical steps. Consider loading, error, empty, success, mobile, and desktop. Open scope → a few high-impact improvements, not a redesign.
3. **Evaluate the seven laws.** For each: observed symptom, component/flow, and intervention — or **N/A** with a reason. Do not invent friction.
4. **Prioritize:** task blockers > accessibility/errors > decision clarity > progression/orientation > visual differentiation.
5. **Implement** in the existing code (unless audit only). Fix the actual interaction, not just colors. Cohesive, reversible change.
6. **Validate** with lint, types, tests, build, and the browser verification pass (`agent-browser`; see `browser-verification.md`) at least at one mobile and one desktop width. For audits of a running **multi-page app or flow**, the `dogfood` workflow (`agent-browser skills get dogfood`) produces screenshot/video evidence per issue; for a single screen, use the standard pass and targeted checks instead.
7. **Report** (format at the end).

## Evidence for usability

Distinguish an automated path, an inspection and an observed participant session. A known sequence of clicks verifies execution under those conditions. It supplies hypotheses about how people will find or interpret the action. For an authorized session, give a realistic goal without naming the control. Record first action, assistance and completion. Ask what changed before explaining the screen. Compare the answer with the actual result. Use [neutral comparisons](proposals.md#comparing-options-with-participants) for alternatives.

For a wrong choice, check the intended item, actual hit target, active mode and expected effect. Test spacing when someone misses the target and wording when the right control had an unexpected meaning. Change one factor at a time. If intent is unknown, report competing explanations.

For conversion, define eligible starts, outcome, unit, window and comparison. Check traffic mix, changes to event collection, missing and duplicate events. A raw count or a handful of sessions cannot establish a causal lift. Compare like cohorts and state what the design supports. Compare visibility, wording, steps and effort to accept, decline, defer and leave. Reopen and check the saved choice, how to change it and whether previously scheduled reminders honor revocation. Preserve informed choice when simplifying options.

## The seven cognitive laws

| Principle | Diagnostic question | Typical intervention |
|---|---|---|
| **Fitts** | Is the target small, crowded, or far from the action? | Enlarge the real interactive area; add spacing; bring the action closer to its context. |
| **Hick** | Too many choices without hierarchy? | Group by intent; emphasize the primary action; search/filter for large lists; reveal advanced options on demand. |
| **Zeigarnik** | Is there an interrupted task whose state matters? | Show real pending items; allow resuming; indicate the next step; distinguish "saved" from "submitted". |
| **Jakob** | Do controls or flows break established expectations? | Familiar patterns, semantic HTML, alignment with the current design system. |
| **Goal gradient** | Does the person know how much is left? | **Truthful** progress: current step, total, clear completion. |
| **Von Restorff** | Is the crucial action/information lost visually? | Priority contrast via text, shape, weight, and spacing; use emphasis sparingly. |
| **Miller** | Does the UI require memorizing data or reading dense blocks? | Semantic grouping (headings, `fieldset`/`legend`); redisplay data near the decision. |

Rules:
- Do not apply all seven on the same screen.
- Miller is not a hard 7-item limit; it is about meaningful grouping.
- No law requires a wizard: compare grouping on one page versus splitting into steps based on the real flow.
- Simplifying choices must not sacrifice essential secondary functions.
- Zeigarnik does not justify storing personal data in `localStorage`; use the project's approved persistence.

## Other useful laws

- **Doherty threshold:** treat 400 ms as a heuristic. Measure response to input, feedback during delay and [confirmed effect](screen-states.md#operation-outcomes) separately. A fast acknowledgment cannot establish success.
- **Tesler (conservation of complexity):** complexity does not disappear; use defaults or autocomplete for predictable work and make incorrect inferences easy to detect and correct.
- **Proximity / common region (Gestalt):** related items close together or in the same container; unrelated ones separated.
- **Peak-end rule:** care for the most intense moment and the end of the flow (confirmation, success, error).
- **Aesthetic-usability effect:** attractive interfaces feel easier — which can hide problems in testing; do not mistake visual praise for usability.
- **Postel's law:** accept equivalent forms within the [field contract](interface-guidelines.md#action-meaning-and-field-values). Preserve significant whitespace. Resolve ambiguous dates with an explicit interpretation confirmed before submission.

## Nielsen's 10 heuristics

Use as a complementary lens in audits:

1. Visibility of system status.
2. Match between the system and the real world (the user's language).
3. User control and freedom (undo, exit, cancel).
4. Consistency and standards.
5. Error prevention.
6. Recognition rather than recall.
7. Flexibility and efficiency of use (shortcuts for experts).
8. Aesthetic and minimalist design.
9. Help users recognize, diagnose, and recover from errors.
10. Contextual help and documentation.

## Forbidden dark patterns

False urgency; fabricated scarcity; invented progress; extra steps to retain users; cancellation hidden or harder than signup; confirmshaming ("No, I'd rather pay more"); pre-checked opt-ins; costs revealed only at the end; trick questions with double negatives.

## Conflict resolution

1. Compliance, security, consent, and task success.
2. Predictability (Jakob) and motor ease (Fitts).
3. Choice clarity (Hick), grouping (Miller), and hierarchy (Von Restorff).
4. Resumption (Zeigarnik) and progress (goal gradient), when there is a real finite journey.

## Response format

**Implementation:** what changed, where, why (law + real problem), validations run, open items. Cite only the laws that drove a change.

**Audit:** findings labeled P0/P1/P2 (scale in SKILL.md) — screen/file, evidence, law or heuristic, recommendation, effort. No code edits. Cover all seven laws: the violated ones inside the findings, the rest in one closing line ("N/A: Zeigarnik, goal gradient — single short screen"). Compliance and legal findings (consent and privacy under LGPD/GDPR, consumer law such as CDC on misleading offers, accessibility law) go first in priority with the rule cited, flagged as **needs legal review** — never stated as a legal conclusion. Claims like countdowns or "only N left" are checked against the code or by observing over time, not taken at face value.

Never claim a conversion lift without measurement; present impact as a hypothesis and suggest how to measure it. End an audit by offering to implement the P0/P1 fixes.
