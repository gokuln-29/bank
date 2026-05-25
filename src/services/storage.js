import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  authSession: 'lo-auth-session-v1',
  bankState: 'lo-bank-state-v1',
  themePreference: 'lo-theme-preference-v1',
};

export async function readStorage(key, fallback = null) {
  try {
    const rawValue = await AsyncStorage.getItem(key);
    return rawValue ? JSON.parse(rawValue) : fallback;
  } catch {
    return fallback;
  }
}

export async function writeStorage(key, value) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
  return value;
}

export async function removeStorage(key) {
  await AsyncStorage.removeItem(key);
}
