import { useMemo, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDesktopLayout } from '@/hooks/useDesktopLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, spacing } from '@/theme/tokens';

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** Screens outside the tab bar pad for the home indicator themselves. */
  padBottom?: boolean;
  /** Keep the phone-width column even on a desktop window (onboarding forms). */
  narrow?: boolean;
}

/**
 * The padding every screen uses. Screens that own their scroll container (a
 * FlatList, for example) apply it as the list's content style so the header and
 * footer scroll with the rows instead of staying pinned.
 */
export function useScreenContentStyle(padBottom = false, narrow = false): ViewStyle {
  const insets = useSafeAreaInsets();
  const desktop = useDesktopLayout();
  const wide = desktop && !narrow;
  return useMemo(
    () => ({
      paddingTop: insets.top + (wide ? spacing.xl : spacing.sm),
      paddingBottom: (padBottom ? insets.bottom : 0) + (wide ? spacing.xxl + spacing.md : spacing.xxl),
      paddingHorizontal: wide ? layout.desktopGutter : layout.gutter,
      width: '100%',
      maxWidth: wide ? layout.desktopMaxContentWidth : layout.maxContentWidth,
      alignSelf: 'center',
    }),
    [insets.top, insets.bottom, padBottom, wide],
  );
}

export function Screen({ children, scroll = true, padBottom = false, narrow = false }: ScreenProps) {
  const { colors } = useTheme();
  const shared = useScreenContentStyle(padBottom, narrow);

  if (!scroll) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.background }, shared]}>
        {children}
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.fill, { backgroundColor: colors.background }]}
      contentContainerStyle={shared}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
