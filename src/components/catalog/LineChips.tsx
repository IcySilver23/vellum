import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import type { CatalogLine } from '@/domain/types';
import { spacing } from '@/theme/tokens';

const lineOptions = [
  { value: 'collectible', label: 'Collectible Cards' },
  { value: 'tcg', label: 'Trading Card Game' },
] as const satisfies readonly { value: CatalogLine; label: string }[];

interface LineChipsProps {
  value: CatalogLine;
  onChange(value: CatalogLine): void;
  /** The screen's own id, so each page keeps one addressable group. */
  testID: string;
  style?: StyleProp<ViewStyle>;
}

/** Shimmer's franchise page splits its checklist into these two lines. */
export function LineChips({ value, onChange, testID, style }: LineChipsProps) {
  return (
    <View
      role="group"
      accessibilityLabel="Card line"
      testID={`${testID}-group`}
      style={[styles.row, style]}
    >
      {lineOptions.map((option) => (
        <Chip
          key={option.value}
          label={option.label}
          selected={option.value === value}
          accessibilityRole="togglebutton"
          testID={`${testID}-${option.value}`}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
