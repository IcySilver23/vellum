import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';
import type { SortKey } from '@/domain/types';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'code', label: 'Code' },
  { value: 'name', label: 'Name' },
  { value: 'rarity', label: 'Rarity' },
];

/** A price sort needs PriceCharting values, so only a screen that has them offers it. */
export const PRICE_SORT_OPTIONS: { value: SortKey; label: string }[] = [
  ...SORT_OPTIONS,
  { value: 'price', label: 'Price' },
];

/** Sort is a small, always-visible control; selection is text weight plus a border. */
export function SortControl({
  value,
  onChange,
  options = SORT_OPTIONS,
}: {
  value: SortKey;
  onChange(next: SortKey): void;
  /** Defaults to the three orders every card list can honour. */
  options?: { value: SortKey; label: string }[];
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Sort by ${options.find((option) => option.value === value)?.label ?? 'code'}. Change sorting`}
      onPress={() => {
        const index = options.findIndex((option) => option.value === value);
        onChange(options[(index + 1) % options.length]?.value ?? 'code');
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
        {options.find((option) => option.value === value)?.label ?? 'Code'}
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
