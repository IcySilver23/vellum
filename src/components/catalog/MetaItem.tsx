import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

/** One icon-and-label fact in a gallery header's metadata row. */
export function MetaItem({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.metaItem}>
      <Icon size={13} color={colors.textMuted} strokeWidth={1.8} />
      <Text style={[typography.meta, styles.text, { color: colors.textMuted }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    // A row wider than the header column (a long language list at a large text
    // size) wraps inside the column instead of running past its edge.
    flexShrink: 1,
  },
  text: {
    flexShrink: 1,
    minWidth: 0,
  },
});
