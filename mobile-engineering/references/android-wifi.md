# Run and test on a physical Android phone over Wi-Fi

Use for wireless debugging on an authorized Android handset. For a cable connection or build/install steps, use [Android USB testing](android-usb.md). Follow the current [Android Developers ADB guide](https://developer.android.com/tools/adb#wireless) for device- and Platform-Tools-specific behavior.

1. **Identify the wireless endpoint.** Run `adb version` and `adb devices -l`. Confirm the intended phone and workstation are on the same reachable network. On Android 11 or later, enable **Wireless debugging** in Developer options, keep the phone unlocked and read its current connection IP and port. If that endpoint is already listed as `device`, proceed to verification. A USB entry for the same handset, an emulator or another phone of the same model cannot confirm wireless access.
2. **Pair if needed.** Use Android Studio's QR flow or **Pair device with pairing code** on the handset, then run `adb pair <phone-ip>:<pairing-port>` and enter the code in the terminal prompt. Keep pairing codes out of commands, logs and reports. Pairing establishes trust. Check `adb devices -l` to confirm that a usable transport appeared.
3. **Reconnect if paired but absent.** Use the connection IP and port shown on the main **Wireless debugging** screen with `adb connect <phone-ip>:<connection-port>`. This can differ from the pairing endpoint. Recheck the current endpoint after a network change. For discovery problems, inspect `adb mdns services` if supported, along with network isolation and the handset setting. Avoid restarting a shared ADB server unless narrower checks fail and it is appropriate for the running sessions.
4. **Verify the wireless serial.** Use the exact connection endpoint as listed by `adb devices -l`. For an mDNS serial, first match its connect service in `adb mdns services` to that endpoint. If the mapping is missing or ambiguous, stop and report wireless access as unverified. Run this POSIX example with the verified IP and port or mapped mDNS serial. It requires one matching row in state `device` before contacting that target.

   ```sh
   (
   device_serial='REPLACE_WITH_WIRELESS_SERIAL'
   case "$device_serial" in
       *:[0-9]*|*._adb-tls-connect._tcp*) ;;
       *) exit 1 ;;
   esac
   devices=$(adb devices -l) || exit 1
   printf '%s\n' "$devices" | awk -v serial="$device_serial" '
       $1 == serial { count++; state = $2 }
       END { exit !(count == 1 && state == "device") }
   ' || exit 1
   state=$(adb -s "$device_serial" get-state) || exit 1
   [ "$state" = device ]
   )
   ```

5. **Report the result.** Stop after verification for a connection-only task. For app checks, use that same wireless serial with `adb -s` on every device command, including the [APK test](android-usb.md#repeat-an-apk-test-from-the-terminal). Confirm the requested activity or journey on the handset. Report transport, model, Android version and which checks passed. Distinguish pairing, connection, launch and journey results. Report any authorized USB fallback separately.

On Android 10 or earlier, wireless ADB requires an initial USB connection. Use that legacy workflow only when the user requested wireless access to that device, on a trusted network, and follow the official guide. Prefer USB when it satisfies the task.
