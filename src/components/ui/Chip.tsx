import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { minTarget, radius, spacing, typography } from '@/theme/tokens';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress(): void;
  accessibilityLabel?: string;
  /** Filter groups use toggle buttons; set/language sheets use buttons. */
  accessibilityRole?: 'button' | 'tab' | 'togglebutton';
  testID?: string;
  /** A small swatch that names a tier or finish; the label always carries the meaning. */
  dotColor?: string;
  /** A trailing tally, such as `0/12`; the label stays the accessible name. */
  count?: string;
}

/** Selectable filter or tab chip. Selection is text + fill, never colour alone. */
export function Chip({
  label,
  selected = false,
  onPress,
  accessibilityLabel,
  accessibilityRole = 'button',
  testID,
  dotColor,
  count,
}: ChipProps) {
  const { colors } = useTheme();
  // RN does not map a native selected state to aria-pressed; the web needs it.
  const webPressedProps: { 'aria-pressed'?: boolean } =
    Platform.OS === 'web' && accessibilityRole === 'togglebutton'
      ? { 'aria-pressed': selected }
      : {};

  return (
    <Pressable
      {...webPressedProps}
      testID={testID}
      accessibilityRole={accessibilityRole}
      aria-selected={accessibilityRole === 'tab' ? selected : undefined}
      accessibilityLabel={accessibilityLabel ?? (count ? `${label} ${count}` : label)}
      accessibilityState={{ selected }}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.primaryAction : 'transparent',
          borderColor: selected ? colors.primaryAction : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      {dotColor ? (
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      ) : null}
      <Text
        style={[
          typography.metaStrong,
          styles.label,
          { color: selected ? colors.onPrimary : colors.text },
        ]}
      >
        {label}
      </Text>
      {count ? (
        <Text
          style={[
            typography.meta,
            styles.count,
            { color: selected ? colors.onPrimary : colors.textMuted },
          ]}
        >
          {count}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    minHeight: minTarget,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs + 2,
  },
  label: {
    flexShrink: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  count: {
    opacity: 0.7,
    fontVariant: ['tabular-nums'],
  },
});
