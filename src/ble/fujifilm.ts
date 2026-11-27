export const Fuji = {
  token: 'aba356eb-9633-4e60-b73f-f52516dbd671',
  identifier: '85b9163e-62d1-49ff-a6f5-054b4630d4a1',
  secureService: '123d8f06-62a1-4935-9322-833c531ee225',
  secureStatus: 'f557d96b-8284-4667-8793-b971c1deca2a',
  securePairingAdvertisement: 'a9d2b304-e8d6-4902-8336-352b772d7597',
} as const;

const commonNotifications = [
  'a68e3f66-0fcc-4395-8d4c-aa980b5877fa',
  'bd17ba04-b76b-4892-a545-b73ba1f74dae',
  'f9150137-5d40-4801-a8dc-f7fc5b01da50',
  'ad06c7b7-f41a-46f4-a29a-712055319122',
];

export const basicNotifications = [
  ...commonNotifications,
  '049ec406-ef75-4205-a390-08fe209c51f0',
];

export const secureNotifications = [
  ...commonNotifications,
  '7170fd5a-56d9-4c19-b043-7a7047d8e1a0',
  'bf6dc9cf-3606-4ec9-a4c8-d77576e93ea4',
  '75823784-fbb7-4b71-abae-cd9a34072e3c',
  'e6692c5c-b7cd-44f4-95fc-eda07ce32560',
  'aab609c4-94dd-4d89-bc60-665d5090b828',
  '2a125640-706d-4dd1-b420-c0f4ab93c361',
  '82a9f452-c5ce-4ef5-8203-3fc9a47f8171',
  'deef7187-3f43-4364-9e22-11a8c8a15951',
  'c95d91ae-b247-4d6d-8661-7dd5d6a0f85b',
];

export type PairingMethod = { kind: 'basic'; token: number[] } | { kind: 'secure' };

export function parseFujiAdvertisement(
  manufacturerData: Record<string, { bytes: number[] }> | undefined,
  serviceUUIDs: string[] | undefined,
): PairingMethod | undefined {
  // BLE Manager separates the company ID into a hexadecimal key on both platforms.
  const payload = Object.entries(manufacturerData ?? {}).find(
    ([company]) => /^0?4d8$/i.test(company),
  )?.[1].bytes;

  if (payload?.length === 5 && payload[0] === 0x02) {
    return { kind: 'basic', token: payload.slice(1) };
  }

  if (
    payload?.length === 6 ||
    serviceUUIDs?.some((uuid) => {
      const service = uuid.toLowerCase();
      return service === Fuji.securePairingAdvertisement || service === Fuji.secureService;
    })
  ) {
    return { kind: 'secure' };
  }
}

export function acknowledgeSecureStatus(status: number[]): number[] {
  if (status.length < 4) {
    throw new Error('The camera returned an incomplete pairing response.');
  }

  return [...status.slice(0, 3), 0x20];
}
