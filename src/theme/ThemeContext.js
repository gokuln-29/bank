import { createContext, useContext, useEffect, useState } from 'react';
import { DarkTheme as NavigationDarkTheme, DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';
import * as SystemUI from 'expo-system-ui';
import { useColorScheme } from 'react-native';

import { STORAGE_KEYS, readStorage, writeStorage } from '../services/storage';
import { darkColors, lightColors } from './colors';
import { radii, shadows, spacing } from './spacing';
import { fontFamilies, typography } from './typography';

const ThemeContext = createContext(null);

function buildTheme(mode) {
  const colors = mode === 'dark' ? darkColors : lightColors;
  const navigationBaseTheme = mode === 'dark' ? NavigationDarkTheme : NavigationDefaultTheme;

  return {
    colors,
    fontFamilies,
    isDark: mode === 'dark',
    mode,
    navigationTheme: {
      ...navigationBaseTheme,
      colors: {
        ...navigationBaseTheme.colors,
        primary: colors.accent,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        notification: colors.accent,
      },
    },
    radii,
    shadows,
    spacing,
    statusBarStyle: mode === 'dark' ? 'light' : 'dark',
    typography,
  };
}

export function ThemeProvider({ children }) {
  const systemColorScheme = useColorScheme();
  const [preference, setPreference] = useState('system');
  const [ready, setReady] = useState(false);

  const resolvedMode = preference === 'system' ? (systemColorScheme === 'dark' ? 'dark' : 'light') : preference;
  const theme = buildTheme(resolvedMode);

  useEffect(() => {
    let active = true;

    async function hydrateTheme() {
      const storedPreference = await readStorage(STORAGE_KEYS.themePreference, 'system');

      if (active) {
        setPreference(storedPreference || 'system');
        setReady(true);
      }
    }

    hydrateTheme();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => {});
  }, [theme.colors.background]);

  async function updatePreference(nextPreference) {
    setPreference(nextPreference);
    await writeStorage(STORAGE_KEYS.themePreference, nextPreference);
  }

  async function toggleTheme() {
    const nextPreference = resolvedMode === 'dark' ? 'light' : 'dark';
    await updatePreference(nextPreference);
  }

  return (
    <ThemeContext.Provider
      value={{
        preference,
        ready,
        resolvedMode,
        setThemePreference: updatePreference,
        theme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider.');
  }

  return context;
}
