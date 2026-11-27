import { Linking, Platform } from 'react-native';

import { useCameraLink } from '@/ble/use-camera-link';

import { ConnectionScreen } from './connection-screen';

export default function CameraConnectionBle() {
  const { phase, cameras, camera, scanFinished, feedback, scan, connect, disconnect } = useCameraLink();
  const connected = phase === 'connected';
  const pairing = phase === 'connecting' || phase === 'confirming';
  const disconnecting = phase === 'disconnecting';
  const scanning = phase === 'scanning';
  const checking = phase === 'checking';
  const busy = checking || scanning || pairing || disconnecting;

  let status: string | undefined;
  if (phase === 'confirming') {
    status = 'If a pairing prompt appears, confirm the matching code on your phone and camera.';
  } else if (phase === 'connecting') status = 'Opening the Bluetooth connection…';
  else if (phase === 'scanning') status = 'Looking for nearby Fujifilm cameras…';
  else if (phase === 'checking') status = 'Checking Bluetooth access…';
  else if (disconnecting) status = 'Closing the Bluetooth connection…';
  else if (!connected && scanFinished && cameras.length === 0 && !feedback) {
    status = 'No cameras found. Put your camera in pairing mode and scan again.';
  }

  return (
    <ConnectionScreen
      busy={busy}
      connected={connected}
      cameraName={camera?.name}
      cameras={scanning || phase === 'idle' ? cameras : []}
      status={status}
      feedback={feedback?.text}
      action={
        connected
          ? { label: 'Disconnect', run: disconnect }
          : { label: checking || scanning ? 'Scanning…' : 'Scan for cameras', run: scan }
      }
      onCameraPress={(id) => {
        const selected = cameras.find((item) => item.id === id);
        if (selected) void connect(selected);
      }}
      onSettings={feedback?.settings ? () => {
        void Linking.openSettings().catch(() => undefined);
      } : undefined}
      legacyAndroid={Platform.OS === 'android' && Number(Platform.Version) < 31}
    />
  );
}
