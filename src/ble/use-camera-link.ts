import { useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import BleManager, { BleScanMode, BleState } from 'react-native-ble-manager';

import { parseFujiAdvertisement } from './fujifilm';
import type { PairingMethod } from './fujifilm';
import { pairCamera } from './pair-camera';

type Camera = { id: string; name: string; method: PairingMethod };
type Phase = 'idle' | 'checking' | 'scanning' | 'connecting' | 'confirming' | 'connected' | 'disconnecting';
type Link = { camera: Camera; interrupt: (reason: Error) => void };

class BluetoothPermissionError extends Error {}

async function requestScanPermissions() {
  if (Platform.OS !== 'android') return;

  const modern = Number(Platform.Version) >= 31;
  const permissions = modern
    ? [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT]
    : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
  const response = await PermissionsAndroid.requestMultiple(permissions);
  const statuses = Object.values(response);

  if (!statuses.every((status) => status === PermissionsAndroid.RESULTS.GRANTED)) {
    const permission = modern ? 'Nearby devices' : 'Location';
    throw new BluetoothPermissionError(`Allow ${permission} access in your phone settings to find cameras.`);
  }
}

async function waitForBluetooth(isActive: () => boolean) {
  await BleManager.start({ showAlert: false, discoverIncludedServices: false });
  const deadline = Date.now() + 30_000;
  while (isActive()) {
    const state = await BleManager.checkState();
    if (state === BleState.On) return;
    if (state === BleState.Unauthorized) {
      throw new BluetoothPermissionError('Allow Bluetooth access in your phone settings to find cameras.');
    }
    if (state === BleState.Off || state === BleState.TurningOff) {
      throw new Error('Turn on Bluetooth, then scan again.');
    }
    if (state === BleState.Unsupported) throw new Error('This device does not support Bluetooth Low Energy.');
    if (Date.now() >= deadline) throw new Error('Bluetooth is still starting. Try scanning again.');
    await new Promise<void>((resolve) => setTimeout(resolve, 250));
  }
}

export function useCameraLink() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [scanFinished, setScanFinished] = useState(false);
  const [camera, setCamera] = useState<Camera>();
  const [feedback, setFeedback] = useState<{ text: string; settings?: boolean }>();
  const phaseRef = useRef<Phase>('idle');
  const link = useRef<Link | undefined>(undefined);
  const active = useRef(false);

  function changePhase(next: Phase) {
    phaseRef.current = next;
    setPhase(next);
  }

  useEffect(() => {
    active.current = true;
    const discovered = BleManager.onDiscoverPeripheral(({ id, name, advertising }) => {
      if (phaseRef.current !== 'scanning' || advertising.isConnectable === false) return;
      const method = parseFujiAdvertisement(advertising.manufacturerData, advertising.serviceUUIDs);
      if (!method) return;

      setCameras((current) => {
        const previous = current.find((item) => item.id === id);
        const label = advertising.localName || name || previous?.name || 'Fujifilm camera';
        const result = { id, name: label, method };
        return previous
          ? current.map((item) => (item.id === id ? result : item))
          : [...current, result];
      });
    });
    const scanStopped = BleManager.onStopScan(({ status }) => {
      if (phaseRef.current !== 'scanning') return;
      if (status !== 0 && status !== 10) {
        setFeedback({ text: 'Bluetooth scanning stopped. Check your phone settings and try again.' });
      } else {
        setScanFinished(true);
      }
      changePhase('idle');
    });
    const disconnected = BleManager.onDisconnectPeripheral(({ peripheral }) => {
      const current = link.current;
      if (current?.camera.id !== peripheral) return;
      if (phaseRef.current === 'connected') {
        link.current = undefined;
        setCamera(undefined);
        setCameras([]);
        setFeedback({ text: 'The camera disconnected. Scan again to reconnect.' });
        changePhase('idle');
      } else if (phaseRef.current !== 'disconnecting') {
        current.interrupt(new Error('The camera disconnected during pairing. Reopen pairing mode and try again.'));
      }
    });

    return () => {
      active.current = false;
      discovered.remove();
      scanStopped.remove();
      disconnected.remove();
      if (phaseRef.current === 'scanning') void BleManager.stopScan().catch(() => undefined);
      const current = link.current;
      link.current = undefined;
      if (current) {
        current.interrupt(new Error('Pairing ended.'));
        void BleManager.disconnect(current.camera.id).catch(() => undefined);
      }
    };
  }, []);

  async function scan() {
    if (phaseRef.current !== 'idle') return;
    changePhase('checking');
    setCameras([]);
    setScanFinished(false);
    setFeedback(undefined);

    try {
      await requestScanPermissions();
      if (!active.current) return;
      await waitForBluetooth(() => active.current);
      if (!active.current) return;

      changePhase('scanning');
      await BleManager.scan({ seconds: 12, scanMode: BleScanMode.LowLatency, allowDuplicates: true });
    } catch (error) {
      if (!active.current || link.current) return;
      setFeedback({
        text: error instanceof Error ? error.message : 'Could not scan for cameras. Check Bluetooth and try again.',
        settings: error instanceof BluetoothPermissionError,
      });
      changePhase('idle');
    }
  }

  async function connect(selected: Camera) {
    const previous = phaseRef.current;
    if (previous !== 'idle' && previous !== 'scanning') return;
    changePhase('connecting');
    setCamera(selected);
    setFeedback(undefined);

    let problem: Error | undefined;
    let rejectAttempt: (error: Error) => void = () => undefined;
    const interrupted = new Promise<never>((_, reject) => {
      rejectAttempt = reject;
    });
    const attempt: Link = {
      camera: selected,
      interrupt(reason) {
        if (problem) return;
        problem = reason;
        rejectAttempt(reason);
      },
    };
    link.current = attempt;
    const timeout = setTimeout(() => {
      attempt.interrupt(
        new Error('Pairing timed out. Reopen pairing mode and confirm any Bluetooth prompts on both devices.'),
      );
    }, 60_000);

    function checkAttempt() {
      if (problem) throw problem;
    }

    try {
      await Promise.race([
        interrupted,
        (async () => {
          if (previous === 'scanning') await BleManager.stopScan();
          checkAttempt();
          await pairCamera(selected.id, selected.method, checkAttempt, () => changePhase('confirming'));
        })(),
      ]);
      checkAttempt();
      changePhase('connected');
    } catch (error) {
      if (link.current !== attempt) return;
      changePhase('disconnecting');
      await BleManager.disconnect(selected.id).catch(() => undefined);
      link.current = undefined;
      if (!active.current) return;
      setCamera(undefined);
      setCameras([]);
      setFeedback({
        text: error instanceof Error
          ? error.message
          : 'Pairing failed. Check both devices for pairing prompts, reopen pairing mode, and scan again.',
      });
      changePhase('idle');
    } finally {
      clearTimeout(timeout);
    }
  }

  async function disconnect() {
    const current = link.current;
    if (!current || phaseRef.current !== 'connected') return;
    changePhase('disconnecting');
    try {
      await BleManager.disconnect(current.camera.id);
      if (!active.current) return;
      link.current = undefined;
      setCamera(undefined);
      setCameras([]);
      setScanFinished(false);
      changePhase('idle');
    } catch {
      if (!active.current) return;
      setFeedback({ text: 'Could not disconnect. Try again.' });
      changePhase('connected');
    }
  }

  return { phase, cameras, camera, scanFinished, feedback, scan, connect, disconnect };
}
