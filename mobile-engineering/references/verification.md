# Verify the mobile journey

Choose checks that exercise the changed behavior. Use the app's existing test harness, scheme, build variant and device targets. Record the OS, device or simulator, action and observed outcome. A simulator can exercise navigation and layout. A permission simulation can verify the UI response. Confirm actual camera capture, haptics, sustained frame rate or a particular fold posture on representative hardware before claiming device behavior. If unavailable, identify the exact unverified operation.

| Change | Exercise | Observable result |
| --- | --- | --- |
| List, detail or navigation | Select a record after scrolling, open its detail, change window size and return via system navigation. | The record keeps its identity. Back reaches the expected destination. The list resumes at the expected position. |
| Input or async save | Open the keyboard on the last field, enter a long value, submit twice during latency, then simulate a definite transient failure and retry when safe. For uncertain writes use [durable operations](#durable-operations). | The action stays reachable, pending feedback appears, edits survive failure and one intended save completes. |
| Search and filters | Send two searches and deliver the older response last. Apply a filter with no matches, then clear it. | The newest query owns the results. The empty state has an exit. Clearing restores the appropriate result set. |
| Screen-owned subscription or read | [Leave and reopen](#leaving-and-reopening-a-screen) with a result already queued. | Only the current screen publishes results. Old resources are released. |
| A custom control or overlay | Navigate using VoiceOver on iOS or TalkBack on Android. Open, operate and dismiss the overlay. | Label, role and state are spoken. Background controls are unreachable while modal. Focus returns to a meaningful control. |
| Gesture or compact row actions | For swipe-to-archive, archive another item through an onscreen action. With a screen reader, locate and invoke the action on a third item. Tap near the edges of adjacent controls. | Each path archives the intended item once. The neighboring control stays idle. Focus after removal lands on a meaningful item or the empty state. |
| Adaptive or expressive layout | Try compact and expanded windows, enlarged text, dark mode and reduced motion as applicable. Scroll to the last action. | Text and controls remain reachable, contrast holds over moving content and the user can finish with motion reduced. |
| State that must survive interruption | Background and resume. Separately recreate the Android activity or terminate and relaunch when persistence is part of the contract. | Check transient, saved and durable values against their specified lifetimes. Report which interruption was exercised. |

For filtered tests, confirm the intended case ID actually ran on the expected build variant and destination. Report skips separately. If output shows only a successful build or file, inspect the detailed report or rerun without the filter. Leave the case unverified until identified.

For a shared framework, use its own runner to check shared logic, screen state and error handling. Test platform bindings separately on the affected installed builds, including permission changes, backgrounding and reentry when relevant. A host-only build cannot prove that the shared UI or a hardware integration works. Follow only applicable examples below.

For Android projects using Gradle, discover the app's variant tasks with `./gradlew :app:tasks --all` (substitute the actual module). For a plain debug variant, use `./gradlew :app:testDebugUnitTest` for local tests and `./gradlew :app:connectedDebugAndroidTest` for instrumentation on intended connected targets. Check reports for executed cases and skips.

For Swift, use the target's Swift Testing or XCTest suite and run the affected UI flow on an eligible destination. See [Xcode builds and tests](xcode.md).

For [React Native testing](https://reactnative.dev/docs/testing-overview), use component tests for user-visible states and callbacks. For [Expo](expo.md), record the SDK, client type, build identity and update runtime when relevant. Report diagnostics, bundling, native compilation and device interaction separately. Use a native build on each affected OS for navigation, system Back, the keyboard, native modules and screen-reader behavior. Report unavailable targets and the checks actually completed.

## Intent and orientation

Trace the intended action, the target that received it, the active mode and the result on the device and at the service. If intent is unknown, keep the diagnosis tentative. A repeated tap alone cannot tell you why someone tried again.

| Observation | Change to try | Check |
|---|---|---|
| Intended action, adjacent item affected | Check hit areas, spacing and stable IDs through reorder. | Tap both sides of the boundary and use the accessible alternative. Check which record changed, effect count and where focus lands. |
| Intended item, different expected consequence | Clarify the verb, affected object and finality. Offer recovery only if supported. | Show the actual label without coaching. Ask where the item will go before use. Compare the prediction with the persisted result and repeat with the revised wording. |
| Tap opens in one mode and selects in another | Show and announce the active mode, selection count, item state and way out. | Interrupt a selection and return by notification. Check the restored or cleared mode against the contract. Verify the first tap, exit and a subsequent ordinary tap. No silent batch action or retargeting. |

For either kind of mistake, exercise the actual recovery path. If reversal is supported, restore the affected item, reopen and verify its identity, persisted state and untouched neighbors. Otherwise check that the consequence is clear before acting and no unavailable undo is promised.

For interrupted submissions test [resume and process restart separately](design-sources.md#compare-tasks-across-platforms), counting stored effects for each. On return by link, notification or relaunch, recheck access before showing details. Verify with enlarged text and TalkBack or VoiceOver that the account, object, saved work, last confirmed outcome and next safe action are identifiable. For pending work check the [visible and announced outcome](#durable-operations) before offering another submission.

For an authorized observation, give the goal without teaching the gesture. Record the first attempt and any help. Ask what changed and what remains before explaining the interface. Report the person's interpretation separately from device and service evidence.

## Leaving and reopening a screen

Identify who owns the subscription, request and result. A shared service can outlive the screen. Detach that observer without stopping other consumers. Check the actual lifecycle boundary, such as Android Activity recreation with a surviving ViewModel, an Apple view identity change or a reopened [React Native search](react-native.md#build-a-shared-flow).

1. Pause an old read with a controllable fake or barrier. Leave A, reopen as B and start another read, even with the same query. Invalidate A's authority to publish and release its resources. An already queued callback may still arrive.
2. Fail A while B loads. Neither the error nor A's finalizer may change B's progress. Repeat with A succeeding and failing after B completes. Assert B's own result immediately and again after each late callback. In the failure branch, require B's error and applicable recovery action to remain visible. Suppressing every error would hide the defect. For a capture flow, distinguish cancellation, permission denial and a result for an earlier asset.
3. Verify cleanup independently of the rendered result. Observe cancellation of the screen-owned read when supported and measure listener removal separately. Count active registrations, published values and triggered actions. For one screen-owned listener expect one during B after setup settles, one action per valid event and zero listeners after final exit. Repeat entry and exit. For asynchronous handles use the [plugin checks](capacitor.md#verify-the-native-boundary).
4. In an installed PWA, resume a stale tab and check its old result cannot overwrite the current record. Reconcile [durable operations](#durable-operations) independently. Discarding a screen callback never cancels an already submitted write.

## Durable operations

Apply only to flows with durable writes or a promise of recovery. Identify the owner and lifetime of a draft, queued intent, accepted work, unconfirmed outcome, confirmed effect, rejection and conflict. Derive transitions from the actual API and storage contract. A lost reply can follow a commit.

Trace each change in the visible and spoken status. Acknowledge the tap immediately. A local ID alone leaves delivery unknown. Only an acknowledgment from the service permits “Request received”. If the connection drops after that receipt, keep completion unknown until the same authorized account can reconcile the original request. Test late success and rejection separately, including which next actions the app enables.

- Persist the minimum permitted operation identity, account, base revision and recovery data before sending when resumption is promised. Distinguish the target (order and line), action ID and revision covering the rule. Include the applicable policy or quote version when the contract uses one. Bind callbacks to their originating session and intent. Resolve status through an authorized lookup or a verified replay-safe API. Never automatically resend an uncertain effect without a valid guarantee. Explain unresolved recovery to the user.
- Reuse the same identity for one intent across restarts and retries. A separate intentional order gets a new identity even with identical items. In a controlled fixture, drop the first reply after commit, restart and explicitly replay the same authorized payload and key within the guarantee. Count persisted effects at commit, after replay and after a distinct intentional order (1 → 1 → 2). Repeat after expiry with a missing receipt. Keep the original intent unresolved, suspend resend and reconcile with the business authority. Absence alone cannot prove non-delivery. Mark server effects unverified if only client evidence exists.
- On logout, detach observers, invalidate stale callbacks, clear disposable account caches and stop that account's deliveries. Never display, merge or replay A's data under B. Follow established retention and deletion rules for pending work separately. When policy is missing, block the affected behavior, isolate existing pending work from other sessions and flag the decision before introducing retention or discarding data. Reconcile only after authenticating the correct account.

| Interruption to reproduce in an isolated environment | Evidence to collect |
|---|---|
| Disconnect before sending, close the process and restart | An allowed draft survives. A queued write stays visibly pending. Reconnect and verify its identity and result. |
| Drop the response after the server commits, terminate, then interrupt reconciliation itself | Relaunch twice. Confirm the same intent, one effect and durable terminal state. A definitive rejection preserves editable input and causes zero effects. |
| While offline edit the same record on another device | Compare base and server versions. With no local edit refresh from the server. With divergent edits preserve both versions for resolution under the approved policy. Recheck the final value on both devices. |
| Switch A to B and deliver A's late result last | Check B's screen, cache, queue and notifications. Confirm no cross-account effect, then verify A's recovery when permitted. |
| Deliver a callback twice or an old version last | Correlate by account, operation and revision. Count persisted effects. A late result cannot regress the active view. |

Distinguish background/resume, activity recreation, real process termination and version upgrade. Record exactly which interruption was tested. Use an approved fixture for side effects.

## Related edits and policy changes

On reconnect or process restart, restore only permitted data for the authenticated account. Check [delivery status](#durable-operations) before treating an action as new.

- **Proven unsent.** Recheck access and applicable terms before dispatch. Require authorization and validation at the server when committing. If permission was revoked, stop automatic delivery and indicate that it was never sent without revealing restricted details. Follow the retention policy. If a new price or scope needs consent, pause for review.
- **Possibly sent.** Look up the original outcome through an authorized channel first. Revocation cannot establish that the earlier action failed. If access is denied, isolate the work, suspend retries and explain the unresolved outcome safely. Never replay under another account. Reuse an operation ID only for the same authorized intent and input the API recognizes as equivalent.
- **Different records, shared limit.** Start with two items of 400 under a cap of 1,000. Change one to 550 offline while another client changes the other to 550. Test both arrival orders. Each preview fits but the merged 1,100 violates the limit. Require an atomic check over the order. Preserve the permitted proposal and show the confirmed 950 separately. Test two changes to 500 as well. Re-evaluate against the current revision and allow 1,000 after review or a merge authorized by policy. Verify both clients converge and check persisted totals separately. Repeat with an unfamiliar domain, asymmetric starting values and a different cap. Derive expected totals independently at one unit below, exactly at and one above the limit. Reverse arrival order and challenge a guard that checks only the edited record.

## Release compatibility

Select the combinations the product supports. Record binary, runtime or worker, API and local schema versions for each. Test supported older clients against the new service and the new client against existing local data, including a pending operation. Rehearse an interrupted migration, restart and recovery from an already migrated store in a disposable copy. Test a clean install separately.

Decode a response with a new state on an older binary. Check its meaning as well as its shape. Show an unavailable or last verified state, withhold dependent actions and ensure a later edit cannot overwrite an unknown value with a default. Test an old notification after an account switch. Treat the link as a reference, validate its account and current access, and fetch fresh details before displaying them. For a flow spanning authorities, separate request receipt, confirmed cancellation, refund approval and settlement. Order events only within each source by its own reliable revision. On stale, unknown or conflicting evidence withhold unsupported actions and refresh from the relevant authority. Check stale responses and [account isolation](#durable-operations).

When an update changes units, read the source version explicitly. Test interrupted migration and a second run. For example, 2 kg must remain 2,000 g after both runs. Preserve the original identity and permitted payload data for reconciliation under the retention policy. Require a defined precision and rounding rule. Replay a converted representation only if the API recognizes it as the same authorized intent. A changed commitment requires fresh review and a separate intent after resolving any previous attempt.

For rollback, verify what older code can still read and write. If incompatible, identify a compatible forward fix or approved recovery path before rollout. Pausing distribution limits future exposure. It cannot undo an installed binary, an already delivered update or a local migration. Test recovery on those clients too. Name the signal, observation window and owner for pausing expansion. Separate local validation, upload, review, approval, rollout and observed availability. A request to prepare a release ends before remote actions unless those are authorized.
