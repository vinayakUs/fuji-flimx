import { Platform } from 'react-native';
import BleManager from 'react-native-ble-manager';

import { acknowledgeSecureStatus, basicNotifications, Fuji, secureNotifications } from './fujifilm';
import type { PairingMethod } from './fujifilm';

const identifier = Array.from('Fuji FilmX', (letter) => letter.charCodeAt(0));

export async function pairCamera(
  id: string,
  method: PairingMethod,
  checkAttempt: () => void,
  requestConfirmation: () => void,
) {
  await BleManager.connect(id);
  checkAttempt();

  const { characteristics = [] } = await BleManager.retrieveServices(id);
  checkAttempt();
  const channels = new Map(
    characteristics.map((entry) => [entry.characteristic.toLowerCase(), entry]),
  );
  const identification = channels.get(Fuji.identifier);
  if (!identification) {
    throw new Error('The camera did not expose its Fujifilm pairing characteristics.');
  }

  if (method.kind === 'secure') {
    const secureStatus = channels.get(Fuji.secureStatus);
    if (!secureStatus) {
      throw new Error('The camera did not expose its secure pairing service. Reopen pairing mode and try again.');
    }

    requestConfirmation();
    if (Platform.OS === 'android') {
      await BleManager.createBond(id);
      checkAttempt();
    }

    // On iOS, reading the encrypted characteristic triggers system pairing if needed.
    const status = await readSecureStatus(id, secureStatus.service, checkAttempt);
    await BleManager.write(id, secureStatus.service, Fuji.secureStatus, acknowledgeSecureStatus(status));
  } else {
    const token = channels.get(Fuji.token);
    if (!token) {
      throw new Error('The camera did not expose its pairing token characteristic.');
    }
    await BleManager.write(id, token.service, Fuji.token, method.token);
  }
  checkAttempt();

  await BleManager.write(id, identification.service, Fuji.identifier, identifier);
  checkAttempt();

  // These channels vary by firmware. A failed optional subscription does not
  // invalidate the completed token or secure-status exchange.
  const notificationIds = method.kind === 'secure' ? secureNotifications : basicNotifications;
  for (const uuid of notificationIds) {
    const characteristic = channels.get(uuid);
    if (characteristic) {
      const { Notify, Indicate, NotifyEncryptionRequired, IndicateEncryptionRequired } =
        characteristic.properties;
      if (Notify || Indicate || NotifyEncryptionRequired || IndicateEncryptionRequired) {
        await BleManager.startNotification(id, characteristic.service, uuid).catch(() => undefined);
        checkAttempt();
      }
    }
  }

  if (!(await BleManager.isPeripheralConnected(id, []))) {
    throw new Error('The camera disconnected during pairing.');
  }
  checkAttempt();
}

async function readSecureStatus(
  id: string,
  service: string,
  checkAttempt: () => void,
): Promise<number[]> {
  for (let retry = 0; ; retry++) {
    checkAttempt();
    try {
      const status = await BleManager.read(id, service, Fuji.secureStatus);
      checkAttempt();
      return status;
    } catch (error) {
      // Android may report insufficient authentication, authorization, or encryption
      // briefly after the system reports that bonding completed.
      const canRetry = Platform.OS === 'android' && /status=(5|8|15)\b/.test(String(error));
      if (!canRetry || retry === 3) throw error;
      await new Promise<void>((resolve) => setTimeout(resolve, 400));
    }
  }
}
