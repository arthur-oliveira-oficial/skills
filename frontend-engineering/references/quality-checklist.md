# Quality checklist

Run for substantial implementations. For local styling or copy, use the [quick pass](browser-quick.md) and the affected checks only. If several answers are "no", iterate before finishing. Mark items that cannot apply (e.g. hydration or 1000+ items on a static page) as N/A instead of skipping them silently. For audits, use the sections as a scan list, not as a gate.

## Contents
- Design
- UX and states
- Worst-case data
- Forcing states
- Concurrent edits
- Account transitions
- Responsiveness
- Accessibility
- Browser evidence
- Code

## Design

- [ ] Does it look designed for this product rather than generated for any product?
- [ ] First glance (on the rendered screenshot): what do you see first, is it the most important thing, and what is the one next action?
- [ ] Is the primary action obvious without being loud? At most one primary action per screen.
- [ ] One strong colour moment: saturated colour reserved for status and the primary action, decorative accents neutralised.
- [ ] Identify a pair that belongs together and a competing neighbor. With zoom and a wrapping title, does each value remain visually and semantically paired with its label or unit? Check alignment after wrapping. For instance, each amount and its billing unit should share a clear axis within their own offer, even if the unit moves below the amount. Align comparable values and repeat conventions by role. Reduce competing emphasis, then recheck contrast, reading and focus order with and without imagery.
- [ ] No dead or oversized areas (boxes much bigger than their content); related items closer than unrelated ones; repeated rows align (icons, titles, trailing actions in fixed-width slots, even when a slot is empty).
- [ ] Nothing changes size on loading, label swaps, selection, or content swaps (`interface-guidelines.md`, Feedback and states).
- [ ] Check selected and inactive text against the project type roles. Compare bounding boxes, wrapping and sibling positions before and after selection with a long label. Record specification drift and actual displacement separately. A specified weight change with stable geometry is valid.
- [ ] Is the hierarchy still readable in grayscale? (check: `eval "document.documentElement.style.filter='grayscale(1)'"`, then screenshot; reload afterwards)
- [ ] Are there unnecessary gradients, pills, cards, shadows, or icons? Can any decorative element be removed without losing meaning?
- [ ] Are components reused because they fit, not because they exist?
- [ ] No dated patterns: shadows on every card, cards nested in cards, headings at 700+ weight with wide tracking, several competing accent colours, neon/glass/glowing gradients as the base of product UI (marketing only; `visual-direction.md`, Product vs. showcase), mixed icon sets, 16px admin tables with heavy frames.
- [ ] Does the result feel calm, intentional, and production-ready?
- [ ] If DESIGN.md exists: does every visual value map to a token/rule?

## UX and states

- [ ] Loading, empty, error, success, disabled, and partial states represented? For new screens, every group of [screen-states.md](screen-states.md) marked applies / doesn't apply / open.
- [ ] Shared or live data: changed-while-viewing and already-done-by-someone-else handled (or "doesn't apply" with the reason).
- [ ] Acknowledge input immediately. For requests that can take seconds, show accessible progress and check the waiting message around 2 s. Describe only the last known state. Force it with a delayed route or a server delay. A request to a server on `localhost` is still a network request (the app may be deployed, or the database may stall): it applies. Only operations with no request at all (pure client state) → "doesn't apply" with the reason.
- [ ] Errors say what happened and how to fix it; user input preserved?
- [ ] Destructive actions confirmed or undoable?
- [ ] Every screen has a next step or recovery path?

## Worst-case data

- [ ] For pasted values distinguish interpretable input from opaque identifiers. Resolve ambiguity before submission. For every affected field compare expected and actual values at paste, serialization, committed storage, fresh reload and display. Test a trim-only field with internal spaces alongside two opaque codes differing by one space. Check DOM text separately from visual whitespace collapse.
- [ ] Very long text, names without spaces, more verbose languages (German).
- [ ] Lists with 0, 1, and 1000+ items.
- [ ] Huge or negative numbers, currencies and dates in another locale.
- [ ] Missing images or odd aspect ratios.
- [ ] Slow network and network failure (force with `network route <url> --abort` or `set offline on`; see Forcing states).

## Forcing states

Items above without a command are judgment items: say how you checked them (code read, fixture data) or mark them `NOT VERIFIED`. To force states in the browser (undo afterwards with `network unroute`, `set offline off`, and a reload, or force them in a separate `--session`):
- Record a clean control, the exact injected failure and an unmodified recovery run using the [network checks](browser-verification.md#errors-console-network). Distinguish a successful empty result from an unavailable source or an [uncertain operation](screen-states.md#operation-outcomes).
- Reproduce each symptom independently. For spacing, compare computed gaps and bounding boxes at the reported width and state before and after. For a repeated action, introduce controlled latency. Try one activation, rapid repeats and keyboard submission. Count handlers, requests and persisted effects separately before and after the fix. Screenshots can show spacing while missing a duplicate write.
- Network failure: `agent-browser network route "<api-url>" --abort`. Offline: `agent-browser set offline on`. Fail the optional source alone and verify primary actions still work.
- For writes in a disposable fixture, block dispatch before sending (zero server requests), then reject a delivered request before persistence (zero writes), then drop the response after commit using a test server or proxy. Verify counts on both sides. Reload and open another tab, recover the original intent and count stored effects. For repeatable purchases, additionally place a deliberate second valid test order (identical contents only if the contract permits). Count persisted orders at each checkpoint. Expect zero for rejection, one immediately after commit, still one after recovery or safe replay, and two after the separate valid purchase. For non-repeatable transitions use the contract’s expected effect count, including a legitimate rejection. For cross-client recovery, exercise both a web reload and a separate installed process restart. A browser abort or stub alone cannot prove the server committed. Report untested persistence separately.
- For a shared limit, have two clients edit different items from one revision. With two items of 400 and cap 1,000, setting each to 550 must never persist 1,100. Try both arrival orders. Verify the losing draft, actual committed total, updated views and an allowed resolution exactly at 1,000 with two items of 500. Repeat with an unfamiliar domain, asymmetric starting values and a different cap. Derive expected totals independently at one unit below, exactly at and one above the limit. Reverse arrival order and challenge a guard that checks only the edited record.
- Where eligibility matters, compare the list and action below, at and above the boundary for allowed and blocked users. Recheck after a rule changes. Test a provider receipt without completion, later confirmation, unknown status and an older update. Assert the [claims and actions](screen-states.md#operation-outcomes) in each state.
- Empty/long/1000+ data: a fixture, mock, or the app's seed; never edit production data.
- No backend or endpoint exists: implement loading and error, no success screen; the 2xx branch follows a redirect if present, else shows one neutral status line, and is listed as `NOT VERIFIED`.

## Concurrent edits

1. Seed an authorized disposable record at revision 7. Open two tabs on that same revision, type distinct values A and B, then save A before B. Reset and reverse. Repeat with overlapping requests held at a server barrier. Track each tab's base, visible input, serialized body, precondition, response, rendered state and an independent committed read after each write. Redact sensitive fields.
2. For optimistic concurrency, atomically check permission and the original record or aggregate revision with the update and revision advance. For [If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1) send the original strong ETag verbatim. A weak tag cannot match and * only checks existence. Expect 412 for a failed precondition on a distinct edit. For a body version or domain conflict use the documented contract (often 409). Exercise missing preconditions too. A stale writer must leave revision 8 and the winner intact.
3. Hold the losing draft separately from refreshed data, show base, current and proposed values, and announce the conflict. Let the user compare, explicitly merge or discard. Recheck permission, validate and condition the resolved save on the reviewed revision. Race it again and retain the proposal on another conflict. Before any explicit resolution, continue typing in the losing editor, refresh its record and reload, then attempt the ordinary Save again. The stored draft must retain its original base revision through each step. Assert the outgoing original precondition (or no request when blocked), the same winner and revision in the primary store, and the retained proposal. Only a reviewed resolution or authorized merge can move the base. Confirm convergence after reload. Never retry automatically with a newer token. A lost confirmation follows the operation recovery path.
4. Isolate one fault at a time. First establish a single-writer baseline. Hold other tabs and background writers idle without losing drafts, then verify no intervening write occurred before reading from the primary. Compare the rendered value with the origin response under normal caching and with HTTP cache and service worker bypassed separately. A stale cached response alone implicates caching. A fresh response with old UI, or input differing from the intended payload, points to client state or serialization. A successful write missing from a fresh primary read suggests persistence failure. A stale second write that commits only when the guard is removed exposes lost-update risk. Without authoritative access mark persistence NOT VERIFIED.

## Account transitions

For affected authenticated workflows, seed distinct private values, drafts and pending intents for A and B. Switch directly or sign out/in through the normal UI. Hold the new account's response, verify the previous account's detail/list, status, focusable actions and accessible tree are cleared or neutral immediately, then fail the new load. Assert its own actionable error with no stale fields or private messages. Repeat with success, and release the old successful response, error and finalizer both during and after the new load. Repeat for a peer in the same organization and an isolated organization where both exist. Verify current data remains usable; hiding all results would also fail.

Inspect local draft/queue ownership, outbound account and object IDs, and the authorized server record. Confirm zero replay under B and recovery when A returns under the retention policy. If the app can expose previous content through Back, reload or another tab, exercise those entry points. Keep a repeatable automated browser test with explicit waits/barriers for these critical transitions, using the project's harness or scripted checks.

## Responsiveness

- [ ] When an embedded control disappears, compare it alone and in its host at the same available width. Vary container width independently of viewport and try short, long and unbroken content. At each transition verify the action's computed accessible name, focus and keyboard activation. Isolate the smallest failing layer and recheck other consumers before changing shared behavior.
- [ ] Require no horizontal page scrolling or clipped controls at 320px. For each breakpoint b, record viewport width, scrollWidth − clientWidth, and the left and right bounds of controls at b−1, b and b+1 CSS pixels. A positive difference identifies horizontal overflow even when a screenshot looks correct. For theme changes repeat on the affected surface under [light and dark preferences](browser-verification.md#color-scheme-and-reduced-motion). Check real pointer and keyboard activation during loading and after it settles.
- [ ] Checked at every size in the Responsive sizes list of `browser-verification.md` (the single minimum; small changes: the sizes in `browser-quick.md`).
- [ ] Each size class uses the right navigation and layout pattern (apps: bottom bar / rail / sidebar, sequential / two-pane; content sites: a top nav that wraps or collapses).
- [ ] Rotation and live resize preserve state, scroll, and form input (check: fill a field, `set viewport` to the swapped width/height, confirm value and scroll).
- [ ] No hover-only actions; works with `pointer: coarse` and with mouse/keyboard on tablet (hover-only: code search per `browser-verification.md`; verify the media query in a [touch-enabled session](browser-verification.md#input-modality-and-touch) or on a device, else `NOT VERIFIED`).
- [ ] Content width capped on large screens; no stretched lines or cards.
- [ ] 200% zoom and reflow at 320 CSS px without loss of content.
- [ ] Dialogs, sheets, and sticky elements fit the viewport.
- [ ] Floating elements never cover content: with each toast, banner, or sticky/fixed bar visible, scroll to the end of the list and screenshot; the last item is fully readable and clickable. Fix by reserving space (bottom padding equal to the floating element's height plus a gap), not by shrinking the element.
- [ ] Content taller than the viewport: the default state captured with `screenshot --full` and enough data to scroll; backgrounds, sidebars, and dividers reach the end of the page (`min-h-dvh` or a `sticky` sidebar, not `h-screen` on a container whose content can grow).
- [ ] Small pointer targets assessed using their actual hit region, spacing and applicable [WCAG exceptions](interface-guidelines.md#mobile-and-touch).

## Accessibility

- [ ] Every flow keyboard-operable; visible focus and logical order. For critical transitions (conflict, uncertainty, failed load, account change and recovery), complete the applicable journey using only keyboard, inspect focus destination, live announcement semantics, accessible error/next action and disabled controls. Repeat with 200% browser zoom and enlarged default text where supported. A viewport resize or automated axe result alone does not prove zoom, announcements or assistive technology; report those separately.
- [ ] Visible labels on all inputs (placeholder is not a label — axe does not catch this); accessible names on all controls.
- [ ] `lang` and `<meta charset>` declared; actions are `<button>`, not clickable `<div>`s.
- [ ] WCAG AA contrast.
- [ ] State does not depend on color alone.
- [ ] `prefers-reduced-motion` respected in custom animations.

## Browser evidence

- [ ] Browser pass run with `agent-browser` or the host's browser tools (`browser-quick.md` for small changes, otherwise the standard pass in `browser-verification.md`) (or each skipped check declared `NOT VERIFIED` with the reason).
- [ ] Screenshots: the report states "screenshots: N taken, N looked at" and the two numbers match; a screenshot you did not look at is not evidence, so do not take it. Saved per required size with absolute paths, and confirmed to exist; older captures of the changed area retaken or listed as stale; video for multi-step flows (or "not recorded" with the reason).
- [ ] Browser session closed and any server you started stopped.
- [ ] No uncaught exceptions or hydration warnings. Report unexpected failed requests and duplicates in every phase. Account for the induced response separately and verify a clean rerun.
- [ ] `a11y` shows no new serious/critical violations (no baseline: absolute results, "baseline: not captured").
- [ ] `vitals` CLS ≤ 0.1 and not worse than baseline on changed routes.

## Code

- [ ] `"use client"` only where needed (Next.js).
- [ ] Remove dead code, unused imports and debug output. Check draft content against project restrictions and list outstanding decisions. No unresolved placeholders in release content.
- [ ] No unjustified new dependencies.
- [ ] Report applicable lint, type, test and build checks with their exact commands. Separate checks that do not apply from checks that could not run. Verify static output directly when there is no build.
