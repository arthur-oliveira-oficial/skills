# Screen states

A screen is not designed until every state it can be in is designed; the happy path is one of many. Use this catalogue in step 2 (Frame the UX) of a new screen, flow, or component, a redesign, or "which states are missing?". Adapted from diego3g/design-skills (MIT).

## Contents
- How to use the catalogue
- Data
- System
- Activity
- People
- Interaction
- Operation outcomes
- Rules for every state
- Making states reviewable in code

## How to use the catalogue

Walk every group and mark each item one of three ways:

- **applies**, with one line on what the screen shows;
- **doesn't apply**, with the reason ("single-user app: no someone-else states");
- **open question**, listed under the report's open items.

Write the list before coding. For a complex shared or live screen, surface material open decisions with the scope and continue independent work. Either way, the final report carries it as a **States** section: one line per group (Data, System, Activity, People, Interaction). For Interaction, reference the component matrix and summarize any layout or content change. For each group, report the states that apply, those that don't with the reason, and the open ones, and which were checked in the browser. Example: `System — applies: first load, couldn't load, offline, deleted in another tab; doesn't apply: changed by someone else (single user); open: none; checked: all but offline (NOT VERIFIED)`. The examples use an invented bakery's orders screen.

## Data

| State | When it applies | Example |
|---|---|---|
| Default | Always | Today's 14 orders, mixed statuses |
| Empty · first time | The person never had data here | "No orders yet. Share your order link" + Copy link |
| Empty · filtered to nothing | A search or filter hides everything | "No orders match 'croissant'" + Clear filter |
| One item | Lists, tables, grids | A single order: does the layout still look intentional? |
| Few | Lists | 3 orders, space left below |
| Many / overflow | Any list that can grow | 60 orders: scrolling, sticky header, pagination or "Show all (60)" |
| Very long text | Names, titles, notes, numbers | "Maria Fernanda de Albuquerque Santos", R$ 1.234.567,89, a 400-character note |
| Missing optional fields | Optional data | An order with no phone and no note |

## System

| State | When it applies | Example |
|---|---|---|
| First load | Data comes from somewhere | Skeleton in the final layout |
| Refresh | Data updates while visible | The list stays; a small "Updating…" appears; no full skeleton |
| Couldn't load | Any fetch | "Couldn't load today's orders." + Try again |
| Offline | Online apps | Keep the last data, "Offline since 10:31", queue or block actions |
| Partly failed | Several sources or items | 13 orders loaded, 1 failed inline with Retry |
| Optional service unavailable | Independent data sources | Keep orders usable and retry only recommendations. If a required total is missing, block confirmation and explain why. |
| Unconfirmed write | Reply missing after submission | “We can’t confirm your order yet.” Check status for this operation. |
| Slow | Operations that can take seconds | Acknowledge input immediately. For a prolonged wait update progress around 2 s if still pending. |
| Changed while viewing | Shared or live data | "This order changed. Review again." |
| Already done by someone else | More than one person acts on the same thing | "Ana already marked this ready at 9:12" (the server's 409/412 answer, not a generic error) |
| Expired | Links, sessions, approvals, offers | "This link expired. Ask for a new one." |

## Activity

| State | When it applies | Example |
|---|---|---|
| In progress | Long or background work | A step list: done ✓, now (spinner), next ○ |
| Waiting on someone else | Approvals, replies | "Waiting for the customer" |
| Finished just now | After an action | "Marked ready" with Undo |
| Undo window | Reversible actions | The toast's time limit, and what shows when the undo itself fails |
| Paused (by choice) vs failed | Anything that can stop | "Paused" (neutral, Resume) vs "Couldn't print the label" (danger, Try again) |

## People

| State | When it applies | Example |
|---|---|---|
| Role / permission | More than one kind of user | A cashier sees orders but not totals; a hidden action vs a disabled one with the reason |
| First time vs returning | Onboarding, empty accounts | A first-day checklist vs the daily view |
| Pending approval | Something another person must confirm | "Waiting for the owner's OK" |

## Interaction

Normal · hover · pressed · focus (keyboard) · disabled · loading · selected, per interactive piece. They come from the component's states matrix (`apply-design-md.md`), not redrawn per screen. On the screen, only handle the ones that change layout or content: a loading button, a selected row that opens details.

## Operation outcomes

For each critical action identify the authoritative owner, local draft or optimistic copy, invalidation signal and evidence that permits success. Distinguish accepted but pending work, confirmed completion, definite rejection, version conflict and unknown outcome. A lost response can follow a successful commit. Explain before confirmation when an effect is irreversible. Stopping streamed updates only ends observation. Tell users the operation may continue and offer cancellation only if the service supports it.

Check the visible and announced state at each transition. A pressed control acknowledges the gesture. Wait for service acknowledgment before claiming that a request arrived. If the connection drops then, show “Request received. Offline. Completion unknown.” Keep only facts the active account may see. Reconcile the original intent under the same authorized account before offering another submission. Test late confirmation and rejection separately.

Separate the request result, the object's current state and the next permitted action. A carrier's `accepted` may only acknowledge a cancellation request. Keep the last confirmed delivery state until cancellation is confirmed. Refund approval and payment each require evidence from the financial owner. For unfamiliar codes, keep the last verified information labeled as such, refresh and withhold actions that depend on the unknown state.

Apply revisions within the source and object that issued them. A preview can guide input. Recheck eligibility against the authoritative state at submission. When separate edits affect one limit, use the revision covering the whole rule. Preserve the allowed proposal on conflict and show the current total. Require atomic validation at the owner and an approved merge or explicit review before applying a revised proposal.

- Track the same operation across retries, reloads and tabs using the API's account-scoped mechanism. Recheck server status on return. Ignore old versions and responses for a previous account. Protect sensitive values from browser storage and URLs.
- After a lost confirmation preserve the edit and show uncertainty. Offer status lookup or a replay only when the API guarantees it is safe with the same identity. If neither exists, explain the recovery path and flag the missing contract. Check the deduplication scope and expiry. After expiry, an empty lookup can mean a discarded receipt. Hold resubmission, keep the outcome unknown and reconcile with durable records and any provider under the original authorized account. Escalate if the effect or pending work cannot be ruled out. A separate intentional purchase gets a new identity even for identical items.
- On rejection, restore the authoritative view while retaining editable input. On conflict, show the current version and the user's edit for resolution. After confirmation reconcile list, detail and counters, including another open tab. Verify [before and after persistence](quality-checklist.md#forcing-states).

## Critical transitions

For affected shared data, authentication or durable writes, list transitions that change a user's permitted next action. A screenshot of each steady state cannot prove these transitions. Use distinctive fixture values and compare visible and announced status, enabled actions, actual request, stored draft and server outcome at the checkpoints.

| Starting state | Stimulus | Required observation |
|---|---|---|
| Conflict with retained input | Continue editing, refresh and save without explicit resolution | Original revision remains; save is blocked or rejected; newer committed value stays unchanged |
| Conflict reviewed against current revision | Another writer wins before the reviewed save | New conflict retains the proposal and requires another resolution |
| Private content visible for A | Switch to B; hold B's load, then fail it | Neutral loading/error immediately; no A fields, list, announcements or actions under B |
| B loading or loaded | Deliver A's late success, failure and finalizer | B's own state, progress and error remain correct |
| Unknown write outcome | Reload, reconnect or repeat action | Original intent reconciled before a further effect; no unsupported success |

Choose only applicable transitions and use the [concurrent edit and account checks](quality-checklist.md#concurrent-edits) in the running app. Keep fault/recovery evidence separate from clean execution.

## Rules for every state

- **Realistic, messy data:** build the main state with the most complex realistic case (long names, many items, mixed statuses), not the tidiest. Short tidy data hides truncation and wrapping bugs.
- **A way out:** every state offers the action that resolves it and says who does it ("Ask an admin to enable exports"). A dead end becomes a support ticket.
- **Failure is worded as failure:** "Couldn't save", never "Stopped" or "Paused", which read as someone's choice.
- **Banner vs inline:** a whole-app problem (offline, maintenance, billing) goes in a top banner; a problem with one item goes inline on that item.
- **One empty-state piece** across the product, with variants, not a bespoke one per screen.
- **No layout shift between states:** same widths and heights when loading, refreshing, swapping labels, or failing.
- **Assume more than one person** uses shared data unless the product is single-user.

## Making states reviewable in code

Each applicable state must be reachable on demand, so it can be checked and screenshotted:

- with Storybook (or similar) in the project: one story per state;
- otherwise: fixtures or mocks per state, or the forcing commands in `quality-checklist.md` (Forcing states);
- never by editing production data.

Name evidence as `<screen>-<state>-<width>.png` (`orders-empty-filtered-375.png`), and list in the report which states were checked and which are `NOT VERIFIED`. One screenshot per non-default state is enough (the evidence budget in `browser-verification.md`, Responsive sizes); the full size matrix is only for the default state.
