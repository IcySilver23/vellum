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
      <Text style={[typography.meta, { color: colors.textMuted }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
});
