import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface SegmentedControlProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange(value: T): void;
  label: string;
  /** When set, the group carries this id and each segment `${testID}-${value}`. */
  testID?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  testID,
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();

  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.track, { backgroundColor: colors.surfaceMuted }]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            testID={testID ? `${testID}-${option.value}` : undefined}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              {
                backgroundColor: selected ? colors.surface : 'transparent',
                borderWidth: selected ? 1 : 0,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={[
                typography.meta,
                styles.label,
                selected ? { color: colors.text, fontWeight: '700' } : { color: colors.textMuted },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    // Segments size to their labels and share the spare width, so at a large
    // system text size a long label such as "Characters" keeps its room and a
    // segment that no longer fits drops to the next row instead of overlapping.
    flexWrap: 'wrap',
    borderRadius: radius.button,
    padding: 4,
    gap: 4,
  },
  segment: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    minWidth: 0,
    minHeight: 44,
    borderRadius: radius.button - 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  label: {
    textAlign: 'center',
  },
});
