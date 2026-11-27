import { lazy, Suspense } from 'react';
import { TurboModuleRegistry } from 'react-native';

import { ConnectionScreen } from './connection-screen';

// BLE Manager initializes at import time. Defer the import until its native
// module is available in the installed build.
const CameraConnectionBle = lazy(() => import('./camera-connection-ble'));

export default function CameraConnection() {
  if (!TurboModuleRegistry.get('BleManager')) {
    return (
      <ConnectionScreen
        status="Bluetooth pairing requires a Fuji FilmX development build. Install the latest build and open Fuji FilmX on your phone."
      />
    );
  }

  return (
    <Suspense fallback={null}>
      <CameraConnectionBle />
    </Suspense>
  );
}
