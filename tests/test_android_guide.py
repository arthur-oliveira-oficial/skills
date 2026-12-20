"""Exercise the Android guides in a temporary project with fake SDK tools."""
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import textwrap
import unittest


GUIDES = Path(__file__).resolve().parents[1] / "mobile-engineering" / "references"
SERIAL = "192.0.2.1:4242"
OTHER_TARGETS = """List of devices attached
USB-A device usb:1-1 model:Pixel
192.0.2.1:42420 device model:Pixel
emulator-5554 device model:Pixel
"""
PACKAGE = "com.example.app.debug"
APK = "app/build/outputs/apk/debug/app-debug.apk"
EXPECTED = f"package:{PACKAGE} versionCode:42"
INSTALL = f"adb -s USB-A install -r {APK}"
QUERY = f"adb -s USB-A shell pm list packages --show-versioncode {PACKAGE}"
INTENT = "-a android.intent.action.MAIN -c android.intent.category.LAUNCHER"
RESOLVE = f"adb -s USB-A shell cmd package query-activities --components {INTENT} -p {PACKAGE}"
COMPONENT = f"{PACKAGE}/.Main"
LAUNCH = f"adb -s USB-A shell am start -W {INTENT} -n '{COMPONENT}'"
STARTED = f"Status: ok\nLaunchState: COLD\nActivity: {COMPONENT}\nComplete"
BUILD = [
    "gradlew :app:assembleDebug",
    f"apkanalyzer manifest application-id {APK}",
    f"apkanalyzer manifest version-code {APK}",
]


class AndroidGuide(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.project = Path(directory.name)
        # Only these POSIX tools and the fakes below are on the shell's PATH.
        for tool in ("awk", "grep"):
            (self.project / tool).symlink_to(shutil.which(tool))

        self.fake("gradlew", 'exit "${BUILD_STATUS:-0}"')
        self.fake("apkanalyzer", r"""
            case "$2" in
                application-id) printf '%s\n' "$APK_ID" ;;
                version-code) printf '%s\n' "$APK_CODE"; exit "${CODE_STATUS:-0}" ;;
                *) exit 2 ;;
            esac
        """)
        self.fake("adb", r"""
            case "$*" in
                'devices -l') printf '%s\n' "$DEVICES"; exit "${LIST_STATUS:-0}" ;;
                *' get-state') printf '%s\n' "$STATE"; exit "${STATE_STATUS:-0}" ;;
                *' install '*) printf '%s\n' "$RESULT"; exit "${INSTALL_STATUS:-0}" ;;
                *' shell pm list packages '*)
                    printf '%s\n' "$PACKAGES"; exit "${QUERY_STATUS:-0}" ;;
                *' shell cmd package query-activities '*)
                    printf '%s\n' "$COMPONENTS"; exit "${RESOLVE_STATUS:-0}" ;;
                *' shell am start '*)
                    printf '%s\n' "$STARTED"; exit "${LAUNCH_STATUS:-0}" ;;
                *) exit 2 ;;
            esac
        """)

    def fake(self, name, body):
        executable = self.project / name
        executable.write_text(f'#!/bin/sh\nprintf "%s\\n" "{name} $*" >> calls\n' + body)
        executable.chmod(0o700)

    def check_guide(self, guide, expected_calls, success=False, serial=SERIAL, **settings):
        markdown = (GUIDES / f"android-{guide}.md").read_text()
        block, = re.findall(r"```sh\n(.*?)```", markdown, re.DOTALL)
        script = (textwrap.dedent(block).replace("REPLACE_WITH_USB_SERIAL", "USB-A")
                  .replace("REPLACE_WITH_WIRELESS_SERIAL", serial))
        env = dict(PATH=str(self.project), APK_ID=PACKAGE, APK_CODE="42",
                   PACKAGES=EXPECTED, RESULT="Performing Streamed Install\nSuccess",
                   DEVICES=OTHER_TARGETS, STATE="device", COMPONENTS=COMPONENT, STARTED=STARTED)
        env.update(settings)
        calls = self.project / "calls"
        calls.write_text("")
        result = subprocess.run(["/bin/sh"], input=script, text=True, env=env,
                                cwd=self.project, capture_output=True, timeout=5)
        self.assertEqual(calls.read_text().splitlines(), expected_calls, result.stderr)
        self.assertEqual(result.returncode == 0, success, result.stderr)

    def test_build_failure_stops_before_install(self):
        self.check_guide("usb", BUILD[:1], BUILD_STATUS="1")

    def test_wrong_variant_or_failed_apk_inspection(self):
        for settings in (dict(APK_ID=PACKAGE + ".staging"), dict(APK_CODE="420"),
                         dict(CODE_STATUS="1")):
            with self.subTest(**settings):
                self.check_guide("usb", BUILD, **settings)

    def test_failed_update_never_launches_old_app_or_removes_data(self):
        failure = "Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE]"
        for status, output in (("1", failure), ("0", failure), ("1", "Success")):
            with self.subTest(status=status, output=output):
                self.check_guide("usb", BUILD + [INSTALL], INSTALL_STATUS=status,
                                 RESULT=output, PACKAGES=f"package:{PACKAGE} versionCode:41")

    def test_exact_installed_package_and_version_required(self):
        for packages in ("", EXPECTED.replace("42", "41"), EXPECTED + "0",
                         EXPECTED.replace(".", "x"), EXPECTED.replace("debug", "debug.beta")):
            with self.subTest(packages=packages):
                self.check_guide("usb", BUILD + [INSTALL, QUERY], PACKAGES=packages)
        self.check_guide("usb", BUILD + [INSTALL, QUERY], QUERY_STATUS="1")

    def test_missing_ambiguous_or_invalid_launcher_stops_before_start(self):
        calls = BUILD + [INSTALL, QUERY, RESOLVE]
        for components in ("", "No activities found", f"{COMPONENT}\n{PACKAGE}/.Other",
                           f"{PACKAGE}.beta/.Main", f"{PACKAGE}/", f"{COMPONENT}; echo BAD",
                           f"other.app/.Main\n{COMPONENT}", f"{COMPONENT}'"):
            with self.subTest(components=components):
                self.check_guide("usb", calls, COMPONENTS=components)
        self.check_guide("usb", calls, RESOLVE_STATUS="1")

    def test_launch_only_after_confirmed_install(self):
        calls = BUILD + [INSTALL, QUERY, RESOLVE, LAUNCH]
        self.check_guide("usb", calls, success=True, PACKAGES=EXPECTED + "0\n" + EXPECTED)
        self.check_guide("usb", calls, LAUNCH_STATUS="1")
        for output in ("", "Error: unable to resolve Intent", "Status: ok",
                       STARTED.replace("ok", "timeout"), STARTED.replace(".Main", ".Other")):
            with self.subTest(output=output):
                self.check_guide("usb", calls, STARTED=output)

    def test_qualified_nested_launcher_survives_remote_shell(self):
        component = f"{PACKAGE}/com.example.Outer$Launcher"
        self.check_guide("usb", BUILD + [INSTALL, QUERY, RESOLVE, LAUNCH.replace(COMPONENT, component)],
                         success=True, COMPONENTS=component, STARTED=STARTED.replace(COMPONENT, component))

    def test_wifi_requires_one_specific_wireless_device(self):
        for serial in ("USB-A", "emulator-5554"):
            self.check_guide("wifi", [], serial=serial)
        match = f"{SERIAL} device model:Pixel\n"
        for rows in ("", match * 2, match.replace("device", "offline"),
                     match.replace(".", "x"), match.replace("device", "unauthorized")):
            with self.subTest(rows=rows):
                self.check_guide("wifi", ["adb devices -l"], DEVICES=OTHER_TARGETS + rows)
        self.check_guide("wifi", ["adb devices -l"], DEVICES=OTHER_TARGETS + match,
                         LIST_STATUS="1")

    def test_wifi_checks_selected_transport_only(self):
        devices = OTHER_TARGETS + f"{SERIAL} device model:Pixel\n"
        calls = ["adb devices -l", f"adb -s {SERIAL} get-state"]
        self.check_guide("wifi", calls, success=True, DEVICES=devices)
        self.check_guide("wifi", calls, DEVICES=devices, STATE="offline")
        self.check_guide("wifi", calls, DEVICES=devices, STATE_STATUS="1")

    def test_wifi_accepts_mapped_mdns_serial(self):
        serial = "adb-USB-A-123._adb-tls-connect._tcp"
        self.check_guide("wifi", ["adb devices -l", f"adb -s {serial} get-state"],
                         success=True, serial=serial, DEVICES=OTHER_TARGETS + f"{serial} device")


if __name__ == "__main__":
    unittest.main()
