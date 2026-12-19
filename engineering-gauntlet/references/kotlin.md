# Kotlin builds, coroutines and shared code

Use the [Kotlin documentation](https://kotlinlang.org/docs/home.html) for the language and tooling. Match examples to the resolved plugins and libraries in the project. Start at the Gradle root. Inspect the wrapper, settings, build scripts, convention plugins, version catalog and CI command. For a Kotlin project using another build system, use its configured runner.

## Diagnose a Gradle build

1. Run `./gradlew --version`, `./gradlew projects` and `./gradlew :module:tasks --all` with the actual module path. Check the JVM running Gradle separately from the compilation toolchain. Compare IDE and terminal JDK selection if only one fails.
2. Check [Kotlin Gradle plugin compatibility](https://kotlinlang.org/docs/gradle-configure-project.html) with the wrapper and Android Gradle plugin (AGP). For Android, check built-in Kotlin and opt-outs before adding a plugin. AGP 9.0 enables Kotlin by default for Android modules. Applying the old Android Kotlin plugin as well can conflict. Kotlin Multiplatform libraries have separate plugin requirements. [Android migration guide](https://developer.android.com/build/migrate-to-built-in-kotlin)
3. For a JVM target mismatch, compare Kotlin `jvmTarget` to Java `targetCompatibility` for the same source set. Align them using the project's toolchain or compatible [compiler options](https://kotlinlang.org/docs/gradle-compiler-options.html). Preserve the deployment contract and validation severity. Check language and API levels separately.
4. Reproduce the earliest relevant failing task, then run the affected tests and consumer build. For a JVM module named `core`, a typical check is `./gradlew :core:test`. Verify executed cases in the test report. A successful task with no sources does not exercise the code.

## Coroutine ownership and cancellation

- Use a scope owned by the caller, screen or service with the intended lifetime. Make blocking work explicit and keep it off the UI thread. A suspend function can still block. Inject dispatchers or clocks where tests must control scheduling.
- When handling broad exceptions, propagate `CancellationException`. Check `ensureActive()` in long CPU loops that otherwise never suspend. Release resources in `finally`. [Cancellation](https://kotlinlang.org/docs/coroutines-cancellation.html)
- Use [collectLatest](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/collect-latest.html) when a new emission should cancel the previous collector action, such as rendering a superseded result. It does not undo a committed write or automatically cancel work performed upstream. For writes that must all complete, preserve ordering and test retry behavior. Place [Flow catch](https://kotlinlang.org/docs/coroutines-flow.html) after the upstream operations whose recoverable failures it handles.
- With [runTest](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-test/kotlinx.coroutines.test/run-test.html), use test dispatchers sharing the scheduler for virtual time. Check initial, success, failure, cancellation and stale responses as relevant. A delay on a real dispatcher can still consume wall time. Stop infinite collectors or launch them in the test's background scope.

For an installed app, repeat the ordering check after leaving the screen. For a durable write, relaunch after a lost reply and correlate the same intent with its stored result. A coroutine test alone cannot establish process recovery.

For a latest-result contract, adapt this test to call the production collector. A useful negative control replaces `collectLatest` with `collect` and exposes the extra result.

```kotlin
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.test.runTest
import kotlin.test.*

class ResultsTest {
    @Test fun latestResult() = runTest {
        val results = mutableListOf<Int>()
        flow { emit(1); delay(1); emit(2) }.collectLatest {
            delay(10)
            results.add(it)
        }
        assertEquals(listOf(2), results)
    }
}
```

## Kotlin Multiplatform

Inspect [targets and source sets](https://kotlinlang.org/docs/multiplatform/multiplatform-discover-project.html) before moving logic. Keep APIs in `commonMain` usable on every consuming target. Put platform-only dependencies in the narrowest matching source set. Prefer an existing interface or platform adapter, using `expect` and `actual` for declarations that need platform implementations. Check shared tests on affected targets, then the actual Android and Apple consumers. A JVM test cannot verify Kotlin/Native linkage or Swift interop. For mobile journeys use the installed `mobile-engineering` guide when available.
