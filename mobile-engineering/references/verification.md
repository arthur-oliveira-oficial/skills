# Verify the mobile journey

Choose checks that exercise the changed behavior. Use the app's existing test harness, scheme, build variant and device targets. Record the OS, device or simulator, action and observed outcome. A simulator can exercise navigation and layout. Physical hardware is valuable when the claim concerns camera behavior, haptics, sustained frame rate or a particular fold posture.

| Change | Exercise | Observable result |
| --- | --- | --- |
| List, detail or navigation | Select a record after scrolling, open its detail, change window size and return via system navigation. | The record keeps its identity. Back reaches the expected destination. The list resumes at the expected position. |
| Input or async save | Open the keyboard on the last field, enter a long value, submit twice during latency, then simulate a recoverable failure and retry. | The action stays reachable, pending feedback appears, edits survive failure and one intended save completes. |
| Search and filters | Send two searches and deliver the older response last. Apply a filter with no matches, then clear it. | The newest query owns the results. The empty state has an exit. Clearing restores the appropriate result set. |
| A custom control or overlay | Navigate using VoiceOver on iOS or TalkBack on Android. Open, operate and dismiss the overlay. | Label, role and state are spoken. Background controls are unreachable while modal. Focus returns to a meaningful control. |
| Gesture or compact row actions | For swipe-to-archive, archive another item through an onscreen action. With a screen reader, locate and invoke the action on a third item. Tap near the edges of adjacent controls. | Each path archives the intended item once. The neighboring control stays idle. Focus after removal lands on a meaningful item or the empty state. |
| Adaptive or expressive layout | Try compact and expanded windows, enlarged text, dark mode and reduced motion as applicable. Scroll to the last action. | Text and controls remain reachable, contrast holds over moving content and the user can finish with motion reduced. |
| State that must survive interruption | Background and resume. Separately recreate the Android activity or terminate and relaunch when persistence is part of the contract. | Check transient, saved and durable values against their specified lifetimes. Report which interruption was exercised. |

For Kotlin, discover the app's variant tasks with `./gradlew :app:tasks --all` (substitute the actual module). For a plain debug variant, use `./gradlew :app:testDebugUnitTest` for local tests and `./gradlew :app:connectedDebugAndroidTest` for instrumentation on intended connected targets. Check reports for executed cases and skips.

For Swift, use the target's Swift Testing or XCTest suite and run the affected UI flow on an eligible destination. See [Xcode builds and tests](xcode.md).

For [React Native testing](https://reactnative.dev/docs/testing-overview), use component tests for user-visible states and callbacks. For [Expo](expo.md), record the SDK, client type, build identity and update runtime when relevant. Report diagnostics, bundling, native compilation and device interaction separately. Use a native build on each affected OS for navigation, system Back, the keyboard, native modules and screen-reader behavior. Report unavailable targets and the checks actually completed.
