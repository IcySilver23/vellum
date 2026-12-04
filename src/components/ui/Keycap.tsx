import { StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, typography } from '@/theme/tokens';

/** A keyboard key beside an action, such as ⌘K for the web jump palette. */
export function Keycap({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <Text
      style={[typography.meta, styles.key, { borderColor: colors.border, color: colors.textMuted }]}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  key: {
    borderWidth: 1,
    borderRadius: radius.cardImage,
    paddingHorizontal: 6,
    paddingVertical: 1,
    fontSize: 10.5,
    lineHeight: 15,
  },
});
