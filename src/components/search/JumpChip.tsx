import { Search } from 'lucide-react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Keycap } from '@/components/ui/Keycap';
import { openJumpPalette } from '@/features/jump/jumpPalette';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

/**
 * The palette's visible way in on a narrow window, web only: the floating pill
 * needs margin the centred content does not leave below 860 px. The screen
 * decides whether to show it; see `useJumpEntry().narrow`.
 */
export function JumpChip({ testID }: { testID: string }) {
  const { colors } = useTheme();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel="Jump to a set or card"
      accessibilityHint="Opens the jump palette, also on ⌘K"
      onPress={openJumpPalette}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Search size={15} color={colors.text} strokeWidth={2} />
      <Text style={[typography.meta, { color: colors.text }]}>Jump</Text>
      <Keycap label="⌘K" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 38,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
});
