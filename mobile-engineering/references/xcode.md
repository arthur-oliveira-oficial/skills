# Xcode builds and tests

Start with the [Apple documentation index](https://developer.apple.com/br/documentation) for framework availability, [Xcode](https://developer.apple.com/documentation/xcode) for build and test workflows, and [Swift](https://docs.swift.org/latest/documentation/) for language, package and testing APIs. Check the selected SDK's declaration when the online docs describe a different toolchain.

## Select a reproducible destination

Read the repository's build instructions and CI first. Reuse its workspace or project, shared scheme, configuration and test plan. In a mixed app, identify which native target owns the feature. A package alone can expose schemes from its root. For a standalone package, first use `swift package dump-package`, `swift build` and `swift test` where applicable. For manifest conditions and platform minima use the installed `engineering-gauntlet` Swift package guide when available.

```bash
xcode-select -p
xcodebuild -version
xcrun swift --version
xcrun --sdk iphonesimulator --show-sdk-version
xcrun simctl list devices available
```

If the wrong Xcode is active, scope `DEVELOPER_DIR` to the command with the intended Xcode's Contents/Developer directory. Keep machine-wide selection intact. Read deployment target, SDK, Swift language mode, bundle identifier and signing settings for the selected target. Avoid publishing raw build settings that may contain credentials.

For a workspace, set `WORKSPACE` to its path, `SCHEME` to its listed scheme and `UDID` to an eligible simulator ID. For a project substitute `-project "$PROJECT"` for the workspace pair. For a package run from its root and omit the pair.

```bash
xcodebuild -workspace "$WORKSPACE" -list -json
xcodebuild -workspace "$WORKSPACE" -scheme "$SCHEME" -showdestinations
xcodebuild -workspace "$WORKSPACE" -scheme "$SCHEME" \
  -destination 'generic/platform=iOS Simulator' build
results=$(mktemp -d)
xcodebuild -workspace "$WORKSPACE" -scheme "$SCHEME" \
  -destination "platform=iOS Simulator,id=$UDID" \
  -resultBundlePath "$results/Tests.xcresult" test
```

Use the project's `-testPlan` when needed. If no destination matches, compare the deployment minimum with installed runtimes, supported destinations and device eligibility. A generic build checks compilation. Test execution needs an eligible concrete destination. For macOS use the scheme's listed Mac destination. Use [device and distribution checks](app-store.md) for signing, archives and TestFlight.

## Match evidence to the claim

- Follow the target's test framework. Swift Testing supports `@Test`, `#expect` and parameterized inputs for model and boundary behavior. Keep existing XCTest coverage and use XCTest performance measurements where appropriate. For UI interactions use XCUIAutomation with the harness supported by the target and Xcode version. [Testing in Xcode](https://developer.apple.com/documentation/xcode/testing)
- For UI changes, use previews to explore configurations, run the actual journey on the selected destination, and pair Accessibility Inspector findings with the [mobile checks](verification.md). Profile performance issues with Instruments against a repeatable scenario.
- Read the test summary and inspect failures in the result bundle. On Xcode versions supporting it, run `xcrun xcresulttool get test-results summary --path "$results/Tests.xcresult"` and confirm the platform, passed, failed and skipped counts. Confirm the intended test identifiers actually ran. Report skipped tests, simulator runtime and the command with scheme, destination and test filters intact. Redact secrets and private identifiers even in copied commands and attachments. A preview, successful build or empty test selection cannot establish that a journey passed. Keep real-device claims separate.
