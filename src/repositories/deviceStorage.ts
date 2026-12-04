import AsyncStorage from '@react-native-async-storage/async-storage';

import type { KeyValueStorage } from '@/repositories/persistence';

/** Device-backed storage. Kept separate so pure logic and tests stay RN-free. */
export const deviceStorage: KeyValueStorage = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: (key) => AsyncStorage.removeItem(key),
};
