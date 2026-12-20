# Applying DESIGN.md to code

Treat the project's DESIGN.md as the canonical visual specification for every frontend change, below the user's explicit request (SKILL.md precedence). Apply its tokens and guidance without inventing conflicting styles.

## Required workflow

1. **Before** editing, locate it: `docs/design/DESIGN.md`, else `DESIGN.md` at the root or under `docs/`. One found elsewhere is canonical; do not create a duplicate.
2. Read the whole file: front matter and Markdown, including custom sections.
3. Inspect the stack, theme/token configuration, shared components, and relevant styling conventions.
4. Build a task-local mapping: colors, typography, spacing, layout, elevation, shapes, components, states, responsive behavior, and applicable do's/don'ts.
5. Implement through the existing design-system layer: tokens, theme variables, utilities, and reusable components instead of duplicated literals.
6. Verify the changed interface against DESIGN.md. Run the available tests, lint, types, build, or visual checks.
7. Report rules applied, checks run, and any mismatch or ambiguity.
8. Keep local exceptions and pre-existing drift in the report. Leave DESIGN.md untouched unless documentation changes are in scope. When maintaining the specification, append approved design decisions to an existing **Decisions log** (`- YYYY-MM-DD — decision — why`) and move resolved **Open questions** into the relevant section.

If DESIGN.md changes during the task, read it again before finishing.

## Missing or invalid specification

- **Missing** (only when the user explicitly asked to apply DESIGN.md): stop before visual decisions and report that the canonical specification does not exist. Do not infer the brand from unrelated code or create the file without a request. Offer to create it from the current theme.
- **Invalid** (YAML, references, duplicate sections): identify the exact problem before implementing. Apply only valid, unambiguous rules when doing so cannot create inconsistency.
- **Internal conflict:** front-matter tokens are normative; prose gives context. Any remaining contradiction → surface it, do not choose silently.
- **Request conflicts with DESIGN.md:** the explicit request wins (SKILL.md precedence). Apply the requested scope and report the conflict. Change the specification only when requested. Clarify only a material ambiguity in scope or effect.

## Implementation rules

- Preserve the framework and styling approach; translate DESIGN.md into CSS variables, Tailwind theme, theme objects, or native equivalents.
- Reuse existing semantic tokens when they represent the correct value. Update the central token layer when a shared mapping is missing and scope justifies it.
- Cover all relevant states: default, hover, focus, active, disabled, loading, error, selected.
- When shipped values differ from DESIGN.md, identify the expected and actual values. Keep existing shared values during unrelated work, such as a label correction. Report the discrepancy. For an explicit alignment task, apply the specification at the authorized source and [check the affected consumers](#changing-a-shared-piece).
- Use a sanctioned variant or semantic token for a scoped difference. Avoid arbitrary literals and page-level token overrides. If a new role is needed, identify its consumers and use the project's extension mechanism within scope.
- Apply typography completely: family, size, weight, line-height, letter-spacing, and features.
- Maintain responsiveness and accessibility: contrast, visible focus, text scaling, target size, semantics, reduced motion.
- Keep scope contained: do not restyle unrelated screens just because they diverge; report pre-existing divergence separately.
- Do not replace semantic tokens with hard-coded approximations.
- Do not edit DESIGN.md to make the implementation "pass" unless the user asks to change the design system.

## New or changed components

Applies with or without DESIGN.md. Adapted from diego3g/design-skills (MIT).

- **Reuse first:** share stable appearance and interaction when consumers change for the same reason. Keep finality, validation and authorization with the flow that owns each policy. For shared loading controls keep the action name stable and announce progress through a status region. Test what a screen reader announces during immediate and delayed confirmation, including wrapped labels. Record the shared states and each consumer’s completion rule in the existing component documentation or stories.
- **Composition.** Compare the control alone, inside its container and in a representative page. Vary relevant conditions independently (long heading, missing image, limited role, empty result, compact width). Verify the accessible name, keyboard path, focus and action in context. If search disappears only in a compact header, isolate the layout constraint before changing the input. Fix the smallest level that explains all failures and retest other consumers. No prescribed folder hierarchy.
- **States matrix** for every new or changed interactive component: rows are variants, columns are normal · hover · pressed · focus · disabled · loading · selected. Every cell is implemented or "n/a" with a reason. Make it reviewable as one story per variant with every state, or one fixture page; with neither, list the matrix in the report. Informational pieces (status pill, stat tile) have **data states** instead: success, warning, error, paused, empty.
- **Component index:** when the project keeps one and its update is in scope, update its row in the same change: piece · where its states are shown · code location · status (`built`, `loading state missing`).

## Changing a shared piece

A shared piece is a token, a component, or a global style used in more than one place.

1. Before editing, identify which consumers should change together. With or without DESIGN.md, search imports, classes and tokens with `rg`, trace re-exports and wrappers to their call sites and map each use to a screen.
2. Match the requested scope to that list. An exact value specifies a result. It grants no additional reach. For a single screen, use an appropriate existing variant or an allowed scoped extension. If the only solution changes unrelated flows, name them and ask about that expansion while continuing independent work.
3. When the request covers the whole variant, edit its shared definition once. Report affected screens. Preserve independent policies even when appearances coincide. Use the [pattern inventory](design-md.md#pattern-inventory) for consolidation.
4. Verify affected screens (at least a screenshot each at one width), including long labels, focus and loading where applicable. For a scoped change, check that consumers outside scope stayed unchanged.

## Verification checklist

- [ ] DESIGN.md read before editing when present.
- [ ] Every visual value introduced maps to a token or explicit rule (check: grep the diff for hex/`rgb(`/`px` literals and arbitrary Tailwind values like `[#…]`).
- [ ] Components and theme infrastructure reused.
- [ ] Interaction states and responsiveness match the specification; new or changed interactive components have a states matrix.
- [ ] Shared pieces changed: affected places listed and checked.
- [ ] Accessibility considered.
- [ ] Repository checks run; skipped/failed ones reported.
- [ ] Ambiguities and pre-existing divergence visible in the final report.
