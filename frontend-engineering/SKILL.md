---
name: frontend-engineering
description: "Build, redesign, audit and verify web interfaces with any rendering model or framework, including plain HTML and server templates. Use for frontend technology selection, pages, dashboards, components, responsive UI, accessibility, performance, interaction design, partial failures, browser QA, usability studies, visual hierarchy, design systems, DESIGN.md and web print/PDF output. Includes React, Next.js, Astro, htmx, Alpine.js and Vite guidance. Também para ajustar telas, layout e usabilidade."
license: MIT
metadata:
  version: "2.22.0"
---

# Frontend Engineering

Build interfaces that look designed for **this** product, not generated for any product. The goal is not maximum decoration: it is a clear visual point of view, strong hierarchy, excellent interaction, responsive behavior, accessible semantics, and production-quality code.

Respond in the language of the user's messages (Brazilian Portuguese if undeterminable), including report headings; persisted artifacts (comments, commits, docs, identifiers) follow the repository's language. Preserve the product's language, terminology, and i18n. Match reply length to the user's, except the final report: only what the reader must act on (≤ 8 Evidence rows, related checks grouped; tests as counts with the path).

Test list and detail independently, including reselection and process termination. Exercise shared sessions, immediate reload and out-of-order reads. Validate accessibility output before trusting a pass. Guard stored drafts as well as the visible view against late replies. [Verification checks](references/browser-verification.md#session-and-draft-checks).

## Order of precedence

On conflict, follow this order:

1. The user's explicit request.
2. The project's DESIGN.md, if present (tokens > prose; location in step 1).
3. Coherent conventions already in the repository.
4. This skill and its references.

Compliance, security, consent, and the user's ability to complete the task override any aesthetic preference. Non-negotiable rules constrain outcomes (no overflow at 320px, keyboard access, no fabricated claims of your own), not technique: a desktop-first codebase keeps its convention.

## Routing

For a new visual identity, substantial redesign, or public-facing site, apply the [design practices](references/design-sources.md) to the brief, page plan, and visual review.

Identify the mode and read **only** the references it needs:

| Request | Mode | Read |
|---|---|---|
| Create, validate, export, or import a `DESIGN.md`; audit design-system drift | Design system | [design-md.md](references/design-md.md) |
| Any frontend change when a DESIGN.md exists | Apply design system | [apply-design-md.md](references/apply-design-md.md) |
| Lost edits, stale writes, multi-tab forms or conflicts | Data integrity | [Concurrent edits](references/quality-checklist.md#concurrent-edits) and [operation outcomes](references/screen-states.md#operation-outcomes) |
| Authenticated views, account switches, delayed or failed loads after navigation | Session isolation | [Account transitions](references/quality-checklist.md#account-transitions) |
| Ambiguous visual grouping, typography or hierarchy | Layout | [Design checks](references/quality-checklist.md#design) |
| Modal focus, stacking or keyboard escape | Accessibility | [Active modal checks](references/browser-verification.md#keyboard-and-focus) |
| Direct links, orientation or lost visitors | Navigation | [Direct entry](references/browser-verification.md#direct-entry) |
| Component consolidation or inconsistent patterns | Design system | [Pattern inventory](references/design-md.md#pattern-inventory) and [composition checks](references/apply-design-md.md#new-or-changed-components) |
| Participant studies or conversion claims | UX evaluation | [Evidence for usability](references/ux-laws.md#evidence-for-usability) and [comparing options](references/proposals.md#comparing-options-with-participants) |
| New or shared control, token or global style, with or without DESIGN.md | Shared components | [Component rules](references/apply-design-md.md#new-or-changed-components) and [Changing a shared piece](references/apply-design-md.md#changing-a-shared-piece) |
| Astro islands, htmx fragments, Alpine state, Hono HTML or standalone Vite | Stack | [HTML interactions](references/html-interactions.md) |
| React state, Next.js routes or React build and styling integrations | Stack | [React with Vite or Next.js](references/react.md) |
| New screen, page, component, or app | Build | [visual-direction.md](references/visual-direction.md), [interface-guidelines.md](references/interface-guidelines.md), [responsive-layout.md](references/responsive-layout.md), [screen-states.md](references/screen-states.md). Read [react.md](references/react.md) only for applicable React decisions. |
| Options, alternatives, variations, "I don't like it", "rethink this" | Proposals | [proposals.md](references/proposals.md), plus the Build or Redesign references |
| Action labels that change a promise, ambiguous business terms or field normalization | Contract | [Action meaning and field values](references/interface-guidelines.md#action-meaning-and-field-values), [Operation outcomes](references/screen-states.md#operation-outcomes) |
| Lost replies, receipts, delayed confirmation, uncertain writes, retries, related edits, stale or partial data | Recovery | [Operation outcomes](references/screen-states.md#operation-outcomes), [failure checks](references/quality-checklist.md#forcing-states) |
| "Which states are missing?", "is this ready for dev?" | States | [screen-states.md](references/screen-states.md) |
| Improve existing UI | Redesign | [visual-direction.md](references/visual-direction.md), [ux-laws.md](references/ux-laws.md), [responsive-layout.md](references/responsive-layout.md) |
| UI bug | Debug | Reproduce, isolate the cause, fix and repeat. Use [quick checks](references/browser-quick.md) for local visual issues. For behavior, verify [requests and effects](references/quality-checklist.md#forcing-states) and [browser behavior](references/browser-verification.md). Apply `engineering-gauntlet` debugging when available. |
| Injected failures, unexpected HTTP errors or duplicate requests | Verify | [Errors, console, network](references/browser-verification.md#errors-console-network) |
| Slow page, layout shift, heavy bundle | Performance | Measure the affected route with its own tools and [browser-verification.md](references/browser-verification.md) (vitals) |
| Dark mode, motion | Theme/motion | [visual-direction.md](references/visual-direction.md) (Color, Motion); [browser-verification.md](references/browser-verification.md) (Color scheme) |
| Review a frontend diff or PR | Review | [quality-checklist.md](references/quality-checklist.md) as a scan list, [interface-guidelines.md](references/interface-guidelines.md); findings P0/P1/P2 as in UX audit |
| Copy/microcopy preserving actor, effect and commitment, trivial style tweak | Trivial | [Content](references/interface-guidelines.md#content-and-accessibility). Check consumers before changing a shared translation. Quick check if rendered |
| Audit usability, flow, conversion, friction | UX audit | [ux-laws.md](references/ux-laws.md); [browser-verification.md](references/browser-verification.md) when the app can run |
| Audit accessibility (WCAG, keyboard, screen reader, contrast) | A11y audit | [interface-guidelines.md](references/interface-guidelines.md), [browser-verification.md](references/browser-verification.md) (axe and its blind spots), [quality-checklist.md](references/quality-checklist.md) (Accessibility) |
| Mobile, tablet, desktop layouts, breakpoints, touch vs. pointer | Responsive | [responsive-layout.md](references/responsive-layout.md). Measure overflow on both sides of affected breakpoints. For overlays, check actual clicks and keyboard actions at those widths. |
| Forms, interactions, a11y, fine details | Polish | [interface-guidelines.md](references/interface-guidelines.md) |
| Web-generated PDF, print stylesheet, or printable preview | Print verification | [print-verification.md](references/print-verification.md) |
| Browser check of a small change | Quick check | [browser-quick.md](references/browser-quick.md) |
| Full browser pass or exploratory QA | Browser verification | [browser-verification.md](references/browser-verification.md) |
| Before completing substantial implementation work | QA | [quality-checklist.md](references/quality-checklist.md) |

Choose the primary route and read supporting references only for behavior the task touches. Reuse prior findings on follow-ups and deliver one report.

**For new screens and substantial flows.** Apply the requirements relevant to the supported states and features. For localized copy and styling that preserve the action and its meaning, use the quick pass and check the affected state or breakpoint. Report just the change, checks, screenshot counts and verification gaps. Skip the full checklist, new-screen matrix and architecture review.

1. For a public-facing site with no existing theme, derive the palette and type roles from its subject and content using the [design practices](references/design-sources.md). For other work with no DESIGN.md or theme, use the [visual direction defaults](references/visual-direction.md#defaults-when-the-project-has-none).
2. Identify the [screen states](references/screen-states.md) that affect the journey. Exercise applicable loading, empty, error, and recovery states plus [critical transitions](references/screen-states.md#critical-transitions), and explain omissions that matter to acceptance.
3. Stable controls: a loading button keeps its width and accessible name; keep selection geometry stable and follow the specified type roles.
4. For a flow that deletes data, offer undo when the project can safely restore it. Confirm irreversible deletion.
5. Run the relevant automated checks. For filtered runs confirm the intended cases executed and passed on the right target. A file-level pass alone is inconclusive. Keep repeatable automated browser journeys for new or changed critical data/auth/recovery flows where existing coverage misses the risk, using the existing runner or a scripted browser check. Exercise the real API and compare effects where in scope.
6. Use the full browser matrix for new screens and substantial flow changes. Check supported themes, keyboard, accessibility, overflow and layout stability as applicable. Verify the named role and state for authenticated flows.
7. Report with a **States** section and "screenshots: N taken, N looked at".

For an audit, review or diagnosis only, leave project files untouched and keep evidence outside the project. Stop at the plan for a planning request. For implementation, record existing changes and staged files first. Leave edits unstaged unless the user authorizes staging or committing. Compare `git diff --cached` before and after verification, preserving even partially staged edits. Keep [browser evidence](references/browser-verification.md#evidence-and-recording) out of Git.

## Workflow

Copy and track for substantial work:

```
- [ ] 1. Inspect the repository and DESIGN.md; capture a baseline
- [ ] 2. Frame the UX (user, task, primary action, states)
- [ ] 3. Set the visual direction (short brief)
- [ ] 4. Build semantic, responsive structure
- [ ] 5. Compose from existing primitives
- [ ] 6. Polish typography, spacing, surfaces, states
- [ ] 7. Run applicable project checks and verify in the browser
- [ ] 8. Run the quality checklist and report
```

**1. Inspect.** For consequential wording, trace the actual action and the evidence that permits the claim. For each affected role verify the rendered label and computed accessible name against its actual authority, especially with shared translations. Read applicable project instructions. Trace the route to its template or component, assets, styles and tokens. Identify the owning module's manifest, resolved dependencies, build scripts and CI target where present. Resolve conflicting lockfiles or stale instructions against the actual entry point, build and deployed runtime. Follow the relevant contract, translations and shared consumers as needed. Never speculate about unopened code. DESIGN.md: `docs/design/DESIGN.md`, else at the root or under `docs/`; one found elsewhere is canonical (no duplicate). Substantial change to existing UI that can run: capture a baseline before the first edit (375 and 1440 screenshots, `a11y --json`, `vitals --json` in `<abs>/baseline/`; see [browser-verification.md](references/browser-verification.md)). Small change: none ("baseline: not captured").

**Choose the implementation.** Honor explicit choices, including restrictions on libraries and client scripts. Preserve the existing renderer, language, tooling and design system for maintenance. A migration assessment compares the existing approach and alternatives, costs and rollback without making changes.

For a new project with an open choice, check hosting, content updates, indexing, interaction and shared state, performance budget and team maintenance. Choose the simplest fit and explain one material trade-off.

- Static content can use HTML and CSS or generated pages. Verify emitted files, direct links and delivery on the target host. For a zero-script requirement, inspect output and requests and exercise the page with scripts disabled.
- For request-time data, consider server templates and progressive enhancement. Keep shareable navigation and form behavior intact. Add isolated scripts for local interactions when useful.
- For substantial client state or offline interaction, compare a client application with narrower enhancements. Check initial transfer, rendering and navigation on representative devices. Select tools, styling and component libraries independently.

Read only the matching guides. For an unlisted stack use its own conventions and checks, keeping the same behavior, accessibility and browser evidence. For uncertain APIs, match official documentation to the resolved version and confirm with local code, a build or a browser probe. Offline, identify what remains unverified.

**2. Frame the UX.** Determine product type, primary user and job-to-be-done, the screen's primary action, information hierarchy, appropriate density, required trust level, and the applicable states. For a new screen or flow, use [screen-states.md](references/screen-states.md). Ask only about unresolved choices that materially change the flow or scope.

**3. Visual direction.** Write a 6-item internal brief (mood, visual anchor, density, surface strategy, typography, interaction character). Details in [visual-direction.md](references/visual-direction.md). If DESIGN.md exists, the direction comes from it.

**4–6. Build.** Structure and responsiveness before decoration. Respect the project's responsive conventions. For new layouts, start with small screens and add space where the content needs it. Reuse existing components, tokens, validation, state, and translations.

**7. Validate.** Run the relevant repository checks. For authenticated flows, confirm the actual route, environment, user role, test data and UI state before recording evidence. Then verify in a real browser with `agent-browser`: small change → [browser-quick.md](references/browser-quick.md); otherwise the full pass in [browser-verification.md](references/browser-verification.md) (for either CLI pass, load `agent-browser skills get core` once before driving the browser), with screenshots as evidence (absolute paths). Close the session and stop any server you started by its own PID (keep `$!` when you start it, or `lsof -ti tcp:<your port>`); never `pkill`, `killall`, or a name pattern, which also kills other projects' servers. If the `agent-browser` CLI is missing, use the host's browser tools (agent-browser MCP, built-in browser) and name them; with no browser tool or an app that cannot run, list the checks as **NOT VERIFIED**; never claim a pass you did not run.

**8. Report.** For substantial work, keep these parts even when the host prefers short final messages: the checks with results, the **States** section for new screens, "screenshots: N taken, N looked at", and **Not verified**. With `engineering-gauntlet` active, use its report, browser checks as Evidence rows. Otherwise: files changed, design decisions and why (follow the [documentation scope](references/apply-design-md.md#required-workflow)), shared pieces changed and the screens they affect, what the quality checklist made you fix before showing, UX laws that drove a change, checks run with `PASS`/`FAIL` and the command, open items and risks, then **Not verified**. Either way, new screens or flows get a **States** section (one line per catalogue group: applies / doesn't apply with reason / open / checked; format in [screen-states.md](references/screen-states.md)), and identify the actual evidence source for each check (input, DOM, network, console or stub). For secondhand observations use “reported” and leave unknown methods unspecified. A branch only stubbed or untested (4xx, 2xx with no backend) goes under **Not verified**, not into a pass total. Rerun invalid measurements in the changed area.

## Non-negotiable rules

- **Scope:** do only what was asked or is clearly necessary. Do not rewrite architectures, restyle unrelated screens, or add libraries (components, icons, CSS, animation, state) without real need.
- **Mobile-first:** no horizontal scrolling at 320px; important features do not disappear on mobile; tablet and desktop are deliberate enhancements (size classes in [responsive-layout.md](references/responsive-layout.md)).
- **Accessibility is a design constraint, not a final audit:** semantic HTML, keyboard, visible focus, labels, accessible names, contrast, `prefers-reduced-motion`. Never rely on color alone.
- **Pointer targets.** Aim for 44 × 44 CSS px on important touch controls. For a WCAG 2.2 AA audit, measure the clickable area and evaluate the applicable 2.5.8 exceptions. [Target size guidance](references/interface-guidelines.md#mobile-and-touch)
- **Real states:** loading, empty, error, and success are part of the design, not an afterthought.
- **Honesty:** do not invent logos, testimonials, metrics, awards, "most popular" badges, or conversion lifts. No dark patterns (false urgency, fabricated scarcity, fake progress, hidden cancellation, pre-checked opt-ins). Prices: when showing a per-month equivalent of an annual plan, also show the total actually billed.
- **Missing content, links, and data.** Use neutral copy or omit unconfirmed facts. In a review draft, list open items and visibly mark provisional content only where permitted. If placeholders are forbidden, omit missing assets or use confirmed text. Treat a public preview as publication. Keep transactions unavailable when the price, policy or destination is unresolved. Never invent facts or URLs. Resolve or remove provisional content before publication.
- **Open decisions.** Check existing rules first. Use visible, reversible assumptions for presentation. Ask a focused question when a missing rule affects money, eligibility, permissions, retention, the public contract or an external destination. Continue independent work and keep the dependent behavior pending even after a general “go ahead”. For example, build the checkout form while leaving unresolved totals and charging unavailable. Verify claims with the user or use neutral copy.
- **Tokens, not literals:** use theme variables and semantic tokens; never replace tokens with hard-coded approximations.
- **Sensitive data:** never in `localStorage`.

## Specific modes

**Redesign.** Do not rewrite everything. Fix the 3–5 highest-impact problems (unclear hierarchy, weak spacing rhythm, excessive cards, inconsistent radii, low contrast, mechanical responsiveness, weak empty/loading states, cluttered actions) in order of impact, preserving behavior. A fix that changes a shared piece follows "Changing a shared piece" in [apply-design-md.md](references/apply-design-md.md). The user rejects the direction ("I don't like it") → [proposals.md](references/proposals.md), not tweaks.

**Landing page.** Establish audience, value proposition, proof, objections, and conversion action before layout. Avoid the generic hero → logo cloud → 3 cards → testimonials → pricing sequence unless the content calls for it. Choose an opening visual that demonstrates the promise. For asset selection and responsive crops, use [Visual direction](references/visual-direction.md#choosing-the-opening-visual).

When evaluating design alternatives, agree on a decision rule before testing. For example, block a variant with severe task errors, compare unassisted completion among safe options and use preference only as a tie-breaker. Keep an inconclusive outcome available. Before changing a shared control, trace its imports and wrappers to every screen even without DESIGN.md. Identify the affected consumers in the plan, update existing documentation and verify wording and actions per role.

Explain irreversible consequences before confirmation. For uncertain writes, test a failure before dispatch separately from losing the reply after a committed write. At layout transitions measure clipping on both edges and scroll width on either side of the breakpoint and at it, including transient states.

For even a small label edit, verify visible text and the computed accessible name against the intended action. For every dashboard flow, perform a concrete interaction with known data and verify its result. For example, select an open-items filter, check the expected row IDs and total, then verify URL, direct reload and Back when the filter is shareable. Record the input and outcome separately from build results.

**Dashboard / SaaS.** Task completion and information scent over spectacle: clear active navigation, a useful title and action area, sensible defaults, search/filter when needed, contextual actions near the object they affect, responsive data representation. Do not wrap every metric in a floating card.

**UX / a11y audit.** Separate technical execution from discovery and comprehension. Agent runs can reveal friction. Claims about people require observations of people. For each finding, include the screen or file, preconditions, reproduction steps, expected and observed results, evidence, relevant heuristic or WCAG criterion, recommendation and effort. Sort by priority. P0 blocks the task, exposes data or affects compliance. P1 covers WCAG A/AA failures or major friction. P2 covers polish. Leave project files untouched. Verify findings in a browser when possible. Use `agent-browser skills get dogfood` only for multi-page apps or flows. Label checks `PASS`, `FAIL` or `NOT VERIFIED` and offer to implement the P0/P1 fixes.

## Working with engineering and mobile skills

On navigation or account change, invalidate old reads, including queued errors and loading updates. Remove prior-account views and dependent actions synchronously at the session boundary before starting the new load. Exercise a delayed, failed and successful new load, including late old results. Account-scoped storage alone cannot prove rendered isolation. For consequential writes, distinguish a rejected request from a lost confirmation. Keep the same intent during recovery and require evidence of the stored result before declaring success. If `mobile-engineering` is available, coordinate installed app behavior with it, including native clients, PWAs and TWAs. Verify the web route, installed journey and backend effect separately in one report. If a companion is absent, perform applicable checks directly or state the gap.

For changed input transformations, pricing or permission logic, use the installed `engineering-gauntlet` property-based and formal verification routes as applicable. Check the enforcing backend separately where in scope. A hidden button alone cannot establish authorization.

This skill leads web interface work. For medium/high-risk changes (auth, payments, data, critical flows), also load `engineering-gauntlet` if installed and apply its gates; without it, these suffice: behavioral contract, focused regression checks, reproducible evidence. State which gates you applied. Static pages with no test infrastructure: scripted browser checks run red-then-green count as the tests.
