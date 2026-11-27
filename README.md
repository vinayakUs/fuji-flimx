# Fuji FilmX

Fuji FilmX connects a physical Android phone or iPhone to a Fujifilm camera over Bluetooth Low Energy. It scans for Fujifilm advertisements and supports both token-based pairing and firmware that requires encrypted system bonding.

## Run on a phone

Install dependencies with `npm ci`, then build the native app for your phone.

- With Android Studio installed and USB debugging enabled on your phone, run `npm run android -- --device`.
- On macOS with Xcode and a signed-in development team, run `npm run ios -- --device`.

After the first build, run `npx expo start --dev-client` for JavaScript changes. Rebuild after changes to native dependencies or the Expo config. Bluetooth requires the native development build on a physical phone.

## Connect a camera

1. Turn on Bluetooth on the phone and camera. On the camera, hold **DISP/BACK** in shooting mode, open **Bluetooth settings**, and select **Pairing**. Some models use **Connection Settings → Bluetooth Settings → Pairing Registration**.
2. In Fuji FilmX, select **Scan for cameras** and grant the requested permission. On Android 11 or earlier, also turn on Location in system settings for scanning.
3. Tap your camera. If both devices show a pairing code, check that the codes match and confirm on both devices.
4. Wait for **Camera connected**. Select **Disconnect** to close the link. To connect again, scan for the camera. If it does not appear, reopen pairing mode on the camera.

If system pairing fails after the camera or phone has forgotten a previous bond, remove the stale pairing entry on both devices and repeat the steps.

## Protocol references

- [Supplied decompiled Android reference](https://github.com/vinayakUs/decompiled/tree/657040c98d58d3bb4107cb2158cf3d59426aa3ca/sources/com/example/fujirecipe)
- [furble protocol documentation](https://github.com/gkoh/furble/wiki/Protocol-Documentation)
- [Fujifilm camera pairing instructions](https://digitalcamera-support-en.fujifilm.com/digitalcameraengpcdetail?aid=000008450)
