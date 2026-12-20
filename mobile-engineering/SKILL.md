---
name: mobile-engineering
description: "Build, review and test native, cross-platform and installed web apps across mobile toolchains. Use for Android and iOS journeys, mobile technology selection, accessibility, lifecycle, offline sync, conflict recovery, native integrations, PWA and TWA updates, installed client compatibility, device checks, signing and release readiness. Includes Kotlin, SwiftUI, React Native, Expo, Capacitor, Xcode and adb guidance. Também para telas, fluxos e depuração de aplicativos móveis."
license: MIT
metadata:
  version: "1.21.0"
---

# Mobile engineering

Start with the user's task and its entry and exit points. For example, a person filtering trips must be able to see which filters apply, inspect a trip, and return to the same results. Use this journey to choose components and decide what to test.

1. Inspect the nearest comparable feature, design tokens, navigation owner, supported OS versions and build commands. In a mixed app, trace the actual entry point to the module that renders the screen. Keep existing frameworks and dependencies where they fit.
2. For design or critique, tie each proposal to a user action, a platform convention and an observable outcome. For implementation, carry the chosen interaction through navigation, data ownership, accessibility and recovery. Match the deliverable to the request.
3. Plan the states that change the user's next action. On a search screen, for example, distinguish the first visit, an empty result, a refresh of visible data and a failed request. Specify what a dismissal, retry or Back does to entered data.
4. Verify the affected journey through the app's normal entry point. Name the platform, configuration and result for each check. Distinguish a preview, a build, an automated interaction and an on-device observation in the report. An automated path establishes what worked under test. Claims about discoverability or understanding need observations of people attempting the task.

For a review, audit or diagnosis, leave the project untouched. Save redacted evidence outside the project in a temporary directory. For planning alone, stop at the plan. For implementation, preserve existing staged and unstaged edits, compare the index before and after and leave changes unstaged unless authorized. Get separate authorization for delivery. Never include credentials, user data or signing material in shared logs.

Report each check as PASS, FAIL or NOT VERIFIED with target, method, observed result and remaining risk. For each finding include the build, initial conditions, steps to reproduce, expected and actual result, evidence and recommended fix. A missing device or unavailable service leaves the affected claim NOT VERIFIED.

For durable drafts and queued work, define the [data lifetime and evidence](references/verification.md#local-persistence-and-lifecycle) before choosing storage. Bind replaceable reads to the current screen and request. Verify the current error appears and survives stale callbacks. Check read cancellation and listener removal separately. Closing a screen can end its observation while a purchase continues. For durable changes, track the same operation across retries and restarts. Compare counts at the service after the first commit, after recovery and after a distinct intended submission. Include web reload and installed process restart when both clients are affected. After a lost reply, reconcile status before a new attempt. Test same-key replay under a valid guarantee. A missing receipt after expiry leaves the outcome unresolved. Isolate accounts throughout the transition: clear the preceding account’s visible details and dependent actions before starting a new load; verify slow, failed and successful loads and late responses. A queued action that provably never left the device needs current permission and a check of the affected business rules before dispatch. When rules for money, permissions, conflicts or retention are missing, continue independent work and leave consequential choices pending. Preparation, remote builds, uploads, review submission and release have distinct effects. Act within the authorized target and scope.

For changed calculations, payments, offline queues or concurrent sync, use the installed `engineering-gauntlet` property-based and formal verification routes as applicable. Include retries, process restarts and duplicate delivery where relevant. Keep device checks. If unavailable, exercise boundary cases and replay failures directly and state any unverified guarantees.

For installed PWAs and TWAs lead install, update, offline and system navigation checks. Coordinate the browser route with `frontend-engineering` and persistent effects with `engineering-gauntlet` when available. Without either, test the relevant boundary directly or state the gap. Deliver a single report separating client observations from server evidence.

For plugin lifecycle checks, verify which plugin and version the installed binary actually loads. Reproduce on that installed client, including registration, removal and late delivery. On return, verify the visible mode and the spoken mode separately, including changes in selection. For saved preferences, check ordinary close and reopen before testing process loss or reinstallation. Verify the stored value and the resulting behavior in each case.

For an installed web upgrade, check whether surfaces share draft storage. Exercise distinct edits from one revision in both save orders across activation, restart and reconnection. Verify conflict handling without silent overwrites or account leakage. For queued edits, test a background refresh before dispatch using the [restart checks](references/verification.md#durable-operations).

Distinguish reload, app termination and storage guarantees. Test the last input at the promised durability boundary, including conflicts and account changes. Fence background cleanup by durable operation identity across restarts. [Verification checks](references/verification.md#local-persistence-and-lifecycle).

## Identify the mobile stack

Honor the requested technology and preserve the current stack for maintenance. A migration assessment compares the current solution with alternatives, including data compatibility, cost and rollback, without editing the app. For an open choice, compare platform coverage, native SDK access, offline needs, team experience, performance and maintenance. Recommend a fit and validate the riskiest integration on each target before relying on it.

Trace the journey through shared code, plugins and the native host. Resolve the owning module's manifest, dependencies, toolchain and build variant against its CI job and installed binary. A native wrapper or a lockfile elsewhere in the workspace cannot identify the UI framework by itself. Resolve conflicts using the actual build and entry point.

Read only the guide for the affected layer. With an unlisted framework, use its project scripts and test harness, keep domain rules independent of UI adapters and apply the same [journey checks](references/verification.md). Test relevant native boundaries. For hardware-dependent features, say what a mock or simulator established and what still requires the target device. For uncertain API or OS support, check official documentation for the resolved SDK and target versions, local bindings and a focused build or runtime probe. Offline, state which claims local evidence supports and what still needs verification.

## Choose the relevant guide

For branded mobile UI, a visual redesign, or a public-facing page delivered as a PWA or TWA, apply the [design practices](references/design-sources.md). Review native screens on the device or simulator and web routes in the browser.

| When working on | Read |
| --- | --- |
| Wrong taps, unexpected selection, gesture discovery or disorientation after return | [Intent and orientation](references/verification.md#intent-and-orientation) |
| Reminders, opt-outs, autoplay or leaving a draft | [Voluntary exit](references/app-interactions.md#voluntary-exit) |
| Shared components or cross-platform consistency | [Compare tasks](references/design-sources.md#compare-tasks-across-platforms) |
| Late callbacks, overlapping reads or subscriptions across navigation | [Leaving and reopening a screen](references/verification.md#leaving-and-reopening-a-screen) |
| Offline writes, ambiguous replies, account changes or conflicting edits | [Durable operations](references/verification.md#durable-operations) |
| Related edits, permissions or prices changing while offline | [Related edits and policy changes](references/verification.md#related-edits-and-policy-changes) |
| Unfamiliar states or old notifications after account changes | [Release compatibility](references/verification.md#release-compatibility) |
| API compatibility, schema upgrades or rollback across installed versions | [Release compatibility](references/verification.md#release-compatibility) |
| Kotlin, Compose, Material 3, Views, foldables or Android Back | [Android implementation](references/android.md) |
| Swift, SwiftUI, UIKit, iPhone or iPad navigation | [Apple implementation](references/apple.md) |
| Xcode schemes, SDKs, simulator destinations, Swift Testing or XCTest | [Xcode builds and tests](references/xcode.md) |
| ManagedAppDistribution, managed app catalogs or assignments | [Managed App Distribution](references/managed-app-distribution.md) |
| React Native screens, navigation, component kits or native modules | [React Native implementation](references/react-native.md) |
| Expo SDK, development builds, Expo Go, config plugins, Prebuild or EAS Update | [Expo workflow](references/expo.md) |
| Capacitor apps and their asset sync, plugins or WebView behavior | [Capacitor](references/capacitor.md) |
| Installable web apps on Android or iOS, offline behavior and service worker updates | [PWA implementation](references/pwa.md) |
| Android packaging of a web app, signing or unexpected browser chrome | [Trusted Web Activity](references/twa.md) |
| Android Studio, running on a physical Android phone over USB or collecting Logcat evidence | [Android USB testing](references/android-usb.md) |
| Android wireless debugging, pairing, reconnection or multiple adb targets | [Android Wi-Fi testing](references/android-wifi.md) |
| Play Console, signing an AAB, testing tracks or Google Play policy review | [Google Play release](references/google-play.md) |
| Xcode on a physical iPhone, archiving, TestFlight or App Store Review | [Xcode and App Store release](references/app-store.md) |
| A 2026 visual direction, current mobile UI/UX trends or a reference-led redesign | [2026 mobile design patterns](references/mobile-design-2026.md) |
| Implementing a flow seen in a mobile app, such as a playback queue, offline map, quoted reply or order tracker | [Interaction patterns from 20 apps](references/app-interactions.md) |
| A screen concept, branded visual hierarchy or component choice | [Patterns and research](references/patterns.md) |
| A changed flow, accessibility audit or suspected device-specific regression | [Verification](references/verification.md) |

Respond in the user's language, defaulting to Brazilian Portuguese when unclear. Follow repository language for persisted artifacts.
