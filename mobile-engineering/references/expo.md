# Expo projects

Use the [Expo documentation](https://docs.expo.dev/) and choose the SDK version matching the installed `expo` package. Inspect the lockfile, scripts, app config, build profiles, plugins, entry point and native folders. Determine whether the team maintains native files directly or regenerates them. The presence of `ios/` or `android/` alone does not establish ownership.

## Choose the client and build

| Change | Action and evidence |
| --- | --- |
| JavaScript, styling or assets supported by the installed client | Use the project's start command or `npx expo start`. Expo Go can exercise features bundled in that client. Confirm the route and client that actually loaded the change. |
| Native module, config plugin, native permission, app identity or SDK change | Inspect the native diff and rebuild the affected client when its native configuration changes. With expo-dev-client installed, open that build via `npx expo start --dev-client`. Metro reload alone cannot add native code. |
| Local Android or iOS compilation | Use the existing build scripts or `npx expo run:android` / `npx expo run:ios` with the intended destination. These commands can generate missing native projects. Check generation policy first. |
| Store or update delivery | Check profile, environment, app identifiers, signing, build numbers and update compatibility. Keep remote builds, publishing and submission within the user's authorized scope. |

[Development builds](https://docs.expo.dev/develop/development-builds/introduction/) · [Expo CLI](https://docs.expo.dev/more/expo-cli/)

## Native ownership

- With [Continuous Native Generation](https://docs.expo.dev/workflow/continuous-native-generation/), persist changes in app config, config plugins or a maintained native module. Check the generated diff in a disposable copy when regeneration could discard work. `npx expo prebuild --clean` deletes and recreates the selected native directories. Use it only for reproducible generated inputs with local edits protected.
- With team-maintained native projects, preserve native customizations. Follow the repo's CocoaPods and Gradle procedures. Verify the actual plist, manifest, permission prompts and native behavior for each target.
- Resolve dynamic config under the intended environment. Inspect public output locally and redact it in reports. Values prefixed with `EXPO_PUBLIC_` can be read from the shipped bundle. Keep private credentials server-side. [Environment variables](https://docs.expo.dev/guides/environment-variables/)

## Diagnose and upgrade

Use the project's package manager and local CLI. Examples below use npm. Run only the relevant checks. Doctor may need network access. Direct exports to a fresh directory outside tracked sources.

```bash
npx expo config --type public --json
CI=1 npx expo install --check
npx expo-doctor
output=$(mktemp -d)
npx expo export --platform all --output-dir "$output/bundles"
```

Inspect the exported platform list. Select `--platform android` or `--platform ios` for a single target. A successful export verifies bundling for the included destinations. Run the affected flow in a native client to verify linking, permissions and interaction. For platform-specific source, see [React Native](react-native.md).

Use `npx expo install <package>` for SDK-compatible dependencies. For an [SDK upgrade](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/), step through one major at a time, read its migration notes, align dependencies with `npx expo install --fix` as part of the requested change, inspect lockfile changes and rerun checks. Rebuild affected clients. Keep diagnostics separate from fixes.

## EAS Update

If the project uses updates, compare the embedded update URL and project identity (EAS project ID when applicable) with the actual publication target. Match the binary's platform, channel-to-branch mapping, environment and [runtime version](https://docs.expo.dev/eas-update/runtime-versions/) to the intended update. A JavaScript change using a new native API needs a binary containing it. Verify that the runtime policy separates incompatible builds. On a preview build check cold launch, the loaded update ID against the intended publication (distinguish embedded fallback) and recovery to a known compatible version before a production rollout. Repeat with an old installed client and [existing local data](verification.md#release-compatibility). Check that a rollback can still read migrated records and queued intents. Verify that the update interprets each pending action as originally authorized, including [changed terms](verification.md#related-edits-and-policy-changes). Record what was actually delivered.
