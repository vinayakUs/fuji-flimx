# Fuji FilmX

Fuji FilmX connects a physical Android phone or iPhone to a Fujifilm camera over Bluetooth Low Energy. It scans for Fujifilm advertisements and supports both token-based pairing and firmware that requires encrypted system bonding.

## Run on a phone

Install dependencies with `npm ci`, then build the native app for your phone.

- With Android Studio installed and USB debugging enabled on your phone, run `npm run android -- --device`.
- On macOS with Xcode and a signed-in development team, run `npm run ios -- --device`.

### Build for iPhone from Windows or Linux

Expo Build can compile the iOS development build in the cloud. Installing it on a physical iPhone requires a paid Apple Developer account for signing.

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest device:create
npx eas-cli@latest build --platform ios --profile development
```

Follow the prompts to link the Expo project and sign the build. Open the installation link on the registered iPhone and enable Developer Mode if prompted.

### Open the development build

Start Metro with `npx expo start --dev-client`. If the phone is on another network, use `npx expo start --dev-client --tunnel`. Open the installed **Fuji FilmX** app on your phone. Bluetooth pairing requires the native development build. If Fuji FilmX shows a development build required message, rebuild and reinstall the app from this branch.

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
