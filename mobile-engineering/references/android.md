# Android with Kotlin

Identify the app module, build system, variant, minSdk, targetSdk and navigation owner. Use only the sections matching the actual UI and language. For a shared app, isolate Android host behavior before applying Kotlin or Compose guidance. Check the resolved artifact before using adaptive or expressive APIs. In a Fragment or XML screen, follow its view lifecycle and extend its existing Material components. Use an interop boundary for an isolated Compose feature when it fits the project.

## Kotlin and build checks

- Read the [Kotlin documentation](https://kotlinlang.org/docs/home.html) for the project's language and coroutine versions. Check the wrapper, JDK and plugin compatibility. AGP 9.0 enables [built-in Kotlin](https://developer.android.com/build/migrate-to-built-in-kotlin) by default. Check module type and opt-outs before applying a separate Android Kotlin plugin. For compiler mismatches, Kotlin Multiplatform or coroutine tests, use the installed `engineering-gauntlet` Kotlin guide when available.
- Keep screen work in a lifecycle-owned scope. In Compose use `collectAsStateWithLifecycle` when available. For Views collect against the view lifecycle with `repeatOnLifecycle`. Check stopping and returning to the screen for duplicate work. [Lifecycle-aware coroutines](https://developer.android.com/topic/libraries/architecture/coroutines)
- Preserve [cancellation](https://kotlinlang.org/docs/coroutines-cancellation.html) in exception handlers. When search results race, cancel superseded work and verify that late results cannot replace the current state. Test cancellation separately from a recoverable error. For durable writes, check completion and retry semantics before adopting latest-only collection.

## From navigation to state

- Model top-level destinations separately from actions within one destination. A compact window can use a bottom navigation bar and a wider window a rail. Decide from available window space, including multi-window and folds. For an inbox, keep the message ID and scroll position as the layout changes between one pane and two. [Canonical layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)
- Keep Back consistent with the active navigation owner. In a list-detail flow, closing a sheet precedes leaving the detail. Exercise system Back and cancellation of the predictive gesture on supported devices. Introduce a custom handler only for a specific consumed action.
- Hoist state to the lowest owner shared by its readers and writers. In Compose, pass values and event callbacks to reusable components. Screen-level business state fits a ViewModel with lifecycle-aware collection. Keep pending input or selected IDs in saveable state when recreation must restore them. Reload large records from the repository. On recreation, compare the restored proposal with the [current revision covering related items](verification.md#related-edits-and-policy-changes). A ViewModel alone survives rotation but loses its contents on process death. For [durable writes](verification.md#durable-operations) terminate and relaunch after a lost confirmation and check the original operation independently of screen recreation. [Saving UI state](https://developer.android.com/develop/ui/compose/state-saving)
- For a feed with local data, display available items during refresh, indicate failures where retry is possible, and keep bookmarks tied to stable item IDs. Use the app's data and sync strategy. Google's sample illustrates how repositories supply state to the presentation layer. [Now in Android architecture](https://github.com/android/nowinandroid/blob/main/docs/ArchitectureLearningJourney.md)

## Components and layout

Use theme color roles and paired content colors. Start with Material text fields, buttons, dialogs and list items. Let a scaffold own system insets once, then check the last row, bottom action and focused field with gesture navigation and the IME open. In Compose lists use stable keys when reordering can move item state.

Aim for a 48 × 48 dp touch target. A small glyph can sit inside a full-sized IconButton. Avoid overlapping expanded hit areas. Expose toggle role and checked value once on a labeled interactive row, and exclude decorative icons from spoken output. Check large font scale in sp and TalkBack traversal. [Compose accessibility defaults](https://developer.android.com/develop/ui/compose/accessibility/api-defaults)

For swipe-to-archive in Compose, connect a labeled accessibility action on the row to the same archive handler. Offer a tap path for people who use touch. In TalkBack, invoke Archive on the second item and confirm which item disappears. [Compose custom actions](https://developer.android.com/develop/ui/compose/accessibility/semantics#custom-actions)

For Material 3 Expressive, use size, grouping, shape or motion to clarify which action deserves attention. Test that the hierarchy remains readable with dynamic color and reduced animation. Adopt components available in the app's Material version. [Google Design research](https://design.google/library/expressive-material-design-google-research)
