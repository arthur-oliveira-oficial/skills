# Swift packages across Apple platforms

Use the [Swift documentation index](https://docs.swift.org/latest/documentation/) to find the [SwiftPM manual](https://docs.swift.org/latest/documentation/packagemanagerdocs/), language guide and diagnostics. Compare the published API with the compiler and manifest actually selected by CI.

## Identify the failing layer

1. From the package root, inspect `Package.swift`, any version-specific manifests, the consuming app targets and the repository's resolution policy. Check `swift --version` and `swift package dump-package`. On a Mac also check `xcode-select -p` and `xcrun swift --version` when Xcode and shell results differ.
2. Separate the manifest's `swift-tools-version`, target language mode, compiler version, deployment minimum and SDK used to build. Check target settings, including `swiftLanguageModes`, target overrides or Xcode's `SWIFT_VERSION`, before diagnosing a migration. A compiler upgrade can run code in an earlier language mode.
3. For Swift 6 diagnostics, identify which actor owns mutable state and which values cross isolation boundaries. Use actor isolation for owned state and check sendability of transferred values. Exercise cancellation and concurrent callers. Avoid suppressing diagnostics with broad `@unchecked Sendable` or `nonisolated(unsafe)`. [Swift migration guide](https://docs.swift.org/latest/documentation/migrationguide/)

## Choose the right platform API

| Intent | Use |
| --- | --- |
| Set package deployment minima | `Package(platforms: [.iOS(.v16), .macOS(.v13)], …)` uses [SupportedPlatform](https://developer.apple.com/documentation/packagedescription/supportedplatform). Versions here illustrate syntax. Keep the project's supported range. |
| Link a target dependency on macOS only | `.target(name: "DesktopSupport", condition: .when(platforms: [.macOS]))` inside the consuming target's dependencies. Here [Platform.macOS](https://developer.apple.com/documentation/packagedescription/platform/macos) is a platform identifier. Declare DesktopSupport separately. |
| Compile platform-specific source | Guard both the import and its uses with `#if os(macOS)`. Use `#if canImport(Module)` for module presence or `#if targetEnvironment(macCatalyst)` for Catalyst-specific behavior. |
| Call an API newer than the minimum OS | Check its declaration in the chosen SDK, annotate the dependent declaration with `@available` or use `if #available` with a working fallback. Test both paths where possible. |

The package manifest runs on the build host. A host OS check inside the manifest can incorrectly select Mac code for an iOS build. Use destination conditions on dependencies. Listing minimum versions alone does not restrict which destinations can attempt a build. A package-wide scheme can still build DesktopSupport as a separate target. Inspect the consuming target's dependency graph for the selected destination and guard any platform-specific source that the scheme builds independently.

## Verify the change

- Check that each dependency's minimum for the affected platform is at or below the consumer's minimum. For a conflict, inspect the first incompatible package and its resolved version. Preserve supported devices and unrelated lockfile entries. Report any required support change as a product decision.
- Inspect `swift package dump-package` for platform versions and conditional target edges. Run `swift build` and `swift test` where applicable. Check executed test counts, including the Swift Testing summary that can follow a zero-test XCTest summary.
- Build each affected destination through its actual consumer. For an iOS scheme, `xcodebuild -scheme "$SCHEME" -destination 'generic/platform=iOS Simulator' build` checks compilation. Select a concrete simulator for tests. A successful host build covers only its active code paths.
- For Xcode schemes, iOS interaction or managed distribution, also use the installed `mobile-engineering` skill when available. Report the host, destination, scheme, SDK, language mode and untested platforms relevant to the result.
