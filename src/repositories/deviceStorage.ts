import AsyncStorage from '@react-native-async-storage/async-storage';

import type { KeyValueStorage } from '@/repositories/persistence';

/** Device-backed storage, with the key listing a screen needs to find records. */
export interface DeviceStorage extends KeyValueStorage {
  getAllKeys(): Promise<readonly string[]>;
}

/** Kept separate so pure logic and tests stay RN-free. */
export const deviceStorage: DeviceStorage = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: (key) => AsyncStorage.removeItem(key),
  getAllKeys: () => AsyncStorage.getAllKeys(),
};
