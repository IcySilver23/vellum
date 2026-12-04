import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';
import type { SortKey } from '@/domain/types';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'code', label: 'Code' },
  { value: 'name', label: 'Name' },
  { value: 'rarity', label: 'Rarity' },
];

/** Sort is a small, always-visible control; selection is text weight plus a border. */
export function SortControl({
  value,
  onChange,
}: {
  value: SortKey;
  onChange(next: SortKey): void;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Sort by ${SORT_OPTIONS.find((option) => option.value === value)?.label ?? 'code'}. Change sorting`}
      onPress={() => {
        const index = SORT_OPTIONS.findIndex((option) => option.value === value);
        onChange(SORT_OPTIONS[(index + 1) % SORT_OPTIONS.length]?.value ?? 'code');
      }}
      style={({ pressed }) => [
        styles.control,
        {
          borderColor: colors.border,
          backgroundColor: colors.surface,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={[typography.meta, { color: colors.textMuted }]}>Sort</Text>
      <Text style={[typography.meta, { color: colors.primaryAction, fontWeight: '700' }]}>
        {SORT_OPTIONS.find((option) => option.value === value)?.label ?? 'Code'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  control: {
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
});
