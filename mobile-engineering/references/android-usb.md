# Run and test on a physical Android phone over USB

## Connect from Android Studio

1. Open the project's Android Gradle root in Android Studio (often the `android/` directory in React Native). Let Gradle sync, then choose the app run configuration and the intended build variant. In SDK Manager → SDK Tools, install Android SDK Platform-Tools. For a terminal, put the SDK's `platform-tools` directory on PATH or invoke its `adb` by absolute path.
2. On the phone, open Settings → About phone and tap **Build number** seven times to enable Developer options. The exact location varies by manufacturer. Turn on **USB debugging** and unlock the phone. Use a data-capable USB cable. Accept the RSA authorization prompt for the development computer. On Windows, install the OEM USB driver if needed. On Ubuntu, check the USB udev rules and plugdev membership. macOS normally needs no extra driver. [Hardware device setup](https://developer.android.com/studio/run/device)
3. Run `adb devices -l`. Identify the USB handset by model and serial, and confirm its state is `device`. In Studio, select that same handset in the target menu and click **Run**. Use **Debug** when a breakpoint is part of the check. Open Logcat with the same device and app process selected.

## Repeat an APK test from the terminal

Use a POSIX shell, a single-user test handset, and `apkanalyzer` from Android SDK Command-Line Tools on PATH. Select the verified serial from `adb devices -l`. Set the Gradle task, single APK path, application ID (including any flavor suffix) and expected `versionCode` together. For example, `:app:assembleStagingDebug` may produce a different path and package. [ADB command reference](https://developer.android.com/tools/adb) · [Android Studio build artifacts](https://developer.android.com/build/build-for-release)

```sh
(
device_serial='REPLACE_WITH_USB_SERIAL'
app_id='com.example.app.debug'
version_code='42'
apk_path='app/build/outputs/apk/debug/app-debug.apk'

./gradlew :app:assembleDebug || exit 1
apk_id=$(apkanalyzer manifest application-id "$apk_path") || exit 1
apk_code=$(apkanalyzer manifest version-code "$apk_path") || exit 1
if [ "$apk_id" != "$app_id" ] || [ "$apk_code" != "$version_code" ]; then
    printf 'Unexpected APK: %s (%s)\n' "$apk_id" "$apk_code" >&2
    exit 1
fi

result=$(adb -s "$device_serial" install -r "$apk_path" 2>&1) || {
    printf '%s\n' "$result" >&2
    exit 1
}
printf '%s\n' "$result"
printf '%s\n' "$result" | grep -Fxq Success || exit 1
packages=$(adb -s "$device_serial" shell pm list packages --show-versioncode "$app_id") || exit 1
printf '%s\n' "$packages" | grep -Fx "package:$app_id versionCode:$version_code" || exit 1
entries=$(adb -s "$device_serial" shell cmd package query-activities --components \
    -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p "$app_id") || exit 1
component=$(printf '%s\n' "$entries" | awk -F/ -v app="$app_id" '
    NR != 1 || NF != 2 || $1 != app || $2 !~ /^\.?[A-Za-z_$][A-Za-z0-9_$.]*$/ { exit 1 }
    { print }
') || {
    printf 'Expected one launcher for %s, got %s\n' "$app_id" "$entries" >&2
    exit 1
}
launch=$(adb -s "$device_serial" shell am start -W -a android.intent.action.MAIN \
    -c android.intent.category.LAUNCHER -n "'$component'" 2>&1) || {
    printf '%s\n' "$launch" >&2
    exit 1
}
printf '%s\n' "$launch"
printf '%s\n' "$launch" | grep -Fxq 'Status: ok' || exit 1
printf '%s\n' "$launch" | grep -Fxq "Activity: $component" || exit 1
)
```

If package inspection is unavailable or the exact installed package and version cannot be verified, stop before launch. Query MAIN + LAUNCHER and explicitly start the matching component. This also works when the launcher filter omits DEFAULT. The inner quotes protect nested class names in the device shell. Stop on missing or ambiguous results. For multiple launchers, confirm the intended entry against the merged manifest and require an exact match among the returned components before starting it. If an alias or redirect changes the reported activity, verify the expected destination separately before recording a pass.

Check the intended activity on screen. Exercise a named journey, such as launch → sign in using test data → open detail → Android Back. For a crash, reproduce it and inspect `adb -s <serial> logcat -b crash -d` or the app's filtered Logcat in Studio. Record the model, Android version, variant, installed version code, steps and observed result. Remove personal data and tokens from shared logs.

For a [Google Play update](google-play.md), start with the published version, save a test draft and record the installed version code. Update in place through the authorized test track with compatible app signing. Check the package and new version code before opening, then verify the draft survived. Record a clean install separately. On failure, preserve local data and report the blocked update. Do not uninstall or clear storage to make an upgrade pass.

| Symptom | What to check |
| --- | --- |
| No handset listed | Check cable data support, USB port and USB debugging. Reconnect with the screen unlocked. On Windows or Linux, check host drivers or device permissions. |
| `unauthorized` or `offline` | For unauthorized, unlock and confirm the RSA prompt. For offline, reconnect and check Platform-Tools. Studio's Tools → Troubleshoot Device Connections can rescan USB and restart ADB. Restarting the ADB server affects other sessions. |
| Multiple targets | Keep the selected serial on every device command. An emulator and a phone may both be listed as `device`. |
| Signature mismatch during reinstall | Check package ID and signing certificate. Use a compatible signed build or a separate debug application ID. Uninstalling the existing app removes its local data. |
| Only an AAB is available | Use bundletool to generate and install matching APKs or install via a Play test track. For TWA signature verification, test the build delivered by the intended channel. |

For a browser-installed PWA, navigate to the test origin on the phone and install from the browser. There is no project APK to install for that path. For a TWA, test both the website and the installed wrapper.
