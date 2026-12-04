import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useCollection } from '@/features/collection/CollectionProvider';
import {
  palettes,
  type ColorTokens,
  type ThemePreference,
  type ThemeScheme,
} from '@/theme/tokens';

interface ThemeContextValue {
  scheme: ThemeScheme;
  isDark: boolean;
  colors: ColorTokens;
  preference: ThemePreference;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { preferences } = useCollection();
  const systemScheme = useColorScheme();

  const value = useMemo<ThemeContextValue>(() => {
    const preference = preferences.theme;
    const scheme: ThemeScheme =
      preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
    return {
      scheme,
      isDark: scheme === 'dark',
      colors: palettes[scheme],
      preference,
    };
  }, [preferences.theme, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return context;
}
