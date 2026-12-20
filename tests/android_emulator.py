"""Run the USB guide from adb install onward on a disposable AVD.

Requires a POSIX host, JDK 21, ANDROID_HOME, platform-tools, emulator,
build-tools 36.0.0, android-36 platform and a compatible installed image.
The SDK image argument is relative to ANDROID_HOME. No existing AVD is used.
"""
import argparse
import os
from pathlib import Path
import secrets
import socket
import subprocess
import tempfile
import time
import zipfile


GUIDE = Path(__file__).resolve().parents[1] / "mobile-engineering/references/android-usb.md"
PACKAGE = "com.example.app.debug"


def run(*command, **options):
    return subprocess.run(command, text=True, timeout=120, check=True, **options)


def build_fixture(jar):
    # Intentionally omit DEFAULT. Package-only implicit starts can fail here.
    Path("AndroidManifest.xml").write_text(f"""
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
          package="{PACKAGE}" android:versionCode="42">
  <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="36"/>
  <application>
    <activity android:name=".Main" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
""")
    Path("Main.java").write_text(f"""
package {PACKAGE};
public class Main extends android.app.Activity {{
    public void onCreate(android.os.Bundle state) {{
        super.onCreate(state);
        android.widget.TextView marker = new android.widget.TextView(this);
        marker.setText("Launcher fixture ready");
        setContentView(marker);
    }}
}}
""")
    run("javac", "--release", "11", "-classpath", jar, "Main.java")
    run("d8", "--lib", jar, "--min-api", "26", "Main.class")
    run("aapt2", "link", "-I", jar, "--manifest", "AndroidManifest.xml", "-o", "base.apk")
    with zipfile.ZipFile("base.apk", "a") as apk:
        apk.write("classes.dex")
    run("zipalign", "4", "base.apk", "aligned.apk")
    run("keytool", "-genkeypair", "-keystore", "test.jks", "-alias", "test", "-keyalg", "RSA",
        "-validity", "2", "-dname", "CN=Fixture", "-storepass", "disposable", "-keypass", "disposable")
    run("apksigner", "sign", "--ks", "test.jks", "--ks-pass", "pass:disposable",
        "--out", "test.apk", "aligned.apk")


def exercise(serial, name, emulator):
    def adb(*args):
        return run("adb", "-s", serial, *args, stdout=subprocess.PIPE).stdout.strip()

    for _ in range(90):
        if emulator.poll() is not None:
            raise RuntimeError("Emulator exited during startup")
        time.sleep(2)
        try:
            if adb("shell", "getprop", "sys.boot_completed") == "1":
                break
        except subprocess.CalledProcessError:
            continue
    else:
        raise TimeoutError("Emulator did not boot")
    if name not in adb("emu", "avd", "name").splitlines():
        raise RuntimeError("Refusing to install on a different emulator")
    adb("shell", "wm", "dismiss-keyguard")
    guide = GUIDE.read_text().split("```sh\n")[1].split("```")[0]
    script = "(\nresult=$(adb " + guide.split("result=$(adb ", 1)[1]
    run("/bin/sh", input=script, env=dict(os.environ, device_serial=serial, app_id=PACKAGE,
                                        version_code="42", apk_path="test.apk"))
    adb("shell", "uiautomator", "dump", "/sdcard/view.xml")
    view = adb("shell", "cat", "/sdcard/view.xml")
    if 'text="Launcher fixture ready"' not in view or f'package="{PACKAGE}"' not in view:
        raise RuntimeError("Launcher screen was not visible")
    print("PASS installed version 42, started MAIN + LAUNCHER without DEFAULT, observed marker")


def main(sdk, image, root):
    target, tag, abi = image.parts[-3:]
    name = "Launcher" + secrets.token_hex(5)
    avd = root / (name + ".avd")
    avd.mkdir()
    (root / (name + ".ini")).write_text(f"path={avd}\ntarget={target}\n")
    (avd / "config.ini").write_text(
        f"AvdId={name}\nimage.sysdir.1={image}/\nabi.type={abi}\ntag.id={tag}\n"
        f"hw.cpu.arch={abi.replace('arm64-v8a', 'arm64')}\nhw.ramSize=2048\n"
        "hw.lcd.width=720\nhw.lcd.height=1280\nhw.lcd.density=320\ndisk.dataPartition.size=4G\n"
    )
    with socket.socket() as server:
        server.bind(("127.0.0.1", 0))
        server_port = str(server.getsockname()[1])
    with socket.socket() as console, socket.socket() as transport:
        console.bind(("127.0.0.1", 5682))
        transport.bind(("127.0.0.1", 5683))
    os.environ.pop("ADB_SERVER_SOCKET", None)
    os.environ.pop("ANDROID_ADB_SERVER_ADDRESS", None)
    os.environ.update(ANDROID_AVD_HOME=str(root), ANDROID_USER_HOME=str(root),
                      ANDROID_ADB_SERVER_PORT=server_port,
                      PATH=f"{sdk}/platform-tools:{sdk}/build-tools/36.0.0:{os.environ['PATH']}")
    build_fixture(sdk / "platforms/android-36/android.jar")
    run("adb", "--one-device", name, "start-server")
    try:
        args = [sdk / "emulator/emulator", "-avd", name, "-port", "5682", "-no-snapshot",
                "-no-window", "-no-audio", "-gpu", "swiftshader_indirect", "-no-boot-anim"]
        with subprocess.Popen(args) as emulator:
            try:
                exercise("emulator-5682", name, emulator)
            finally:
                emulator.terminate()
    finally:
        run("adb", "kill-server")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", type=Path,
                        default="system-images/android-37.0/google_apis_playstore/arm64-v8a")
    args = parser.parse_args()
    sdk = Path(os.environ["ANDROID_HOME"]).resolve()
    if not (sdk / args.image / "system.img").is_file():
        parser.error("Supply --image pointing to an installed Android system image")
    with tempfile.TemporaryDirectory() as temp:
        os.chdir(temp)
        main(sdk, args.image, Path(temp))
