# Capacitor for Android and iOS

Use [Capacitor](https://capacitorjs.com/docs) for a web app hosted in native projects with plugin access. A browser-installed [PWA](pwa.md) and an Android [Trusted Web Activity](twa.md) have different packaging and testing paths. Identify the actual runtime before recommending changes.

## Trace the packaged app

1. Inspect the package manager, CLI, core, platform packages and plugin compatibility. Check the web build command, [Capacitor configuration](https://capacitorjs.com/docs/config), app identifier, native project paths, platform-specific overrides and build variant. Preserve existing signing, manifests and native edits.
2. Build the web app using its existing production script. Verify the configured `webDir` contains the generated `index.html`, a head element and referenced assets. A server-rendered route needs a separate reachable service or a supported static export. Check that no development `server.url` or local-only host is accidentally shipped.
3. Follow the [development workflow](https://capacitorjs.com/docs/basics/workflow). Add a platform only when requested and absent. Run the installed CLI with `npx cap sync android` or `npx cap sync ios` for affected targets. [Sync](https://capacitorjs.com/docs/cli/commands/sync) copies web assets and updates native dependencies. Inspect the native diff, plugin list and a known marker in the copied build. Copy alone cannot install a changed native dependency.
4. Use the existing Android Studio or Xcode build, or the project's Capacitor run command. For native builds see [Android device checks](android-usb.md) and [Xcode checks](xcode.md). Separate web build, sync, compilation, installation and observed runtime behavior in the report.

## Verify the native boundary

- Exercise a cold launch without a development server. Check deep links on cold and warm starts, keyboard and safe areas, Android Back, external links, resume and offline behavior. Confirm that a refreshed web bundle is actually installed.
- For each changed plugin verify platform support, required manifest or plist entries, grant, denial, cancellation and recovery. Remove lifecycle listeners on teardown and check for duplicate callbacks after resume. Translate the plugin result by its contract. An acceptance callback alone cannot establish completion of a later business step. For a plugin that writes data, inject a repeated callback on resume and [verify a single durable effect](verification.md#durable-operations) by operation ID. Inspect the installed native capability separately from the web bundle. Keep untrusted navigations outside the privileged WebView.
- For store builds follow the applicable [Google Play](google-play.md) or [App Store](app-store.md) checks. Browser previews alone leave native permissions, signing and plugin behavior unverified.
