import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, typography } from '@/theme/tokens';

interface QuantityStepperProps {
  quantity: number;
  onChange(next: number): void;
  /** Card name used in the accessible labels. */
  label: string;
  compact?: boolean;
  max?: number;
  testID?: string;
}

/**
 * Immediate, non-blocking quantity control. The value can never go below zero,
 * the decrement is disabled at zero, and changes persist through the provider.
 */
export function QuantityStepper({
  quantity,
  onChange,
  label,
  compact = false,
  max = 99,
  testID,
}: QuantityStepperProps) {
  const { colors } = useTheme();
  const buttonSize = compact ? 36 : 44;

  const decrement = () => onChange(Math.max(0, quantity - 1));
  const increment = () => onChange(Math.min(max, quantity + 1));

  return (
    <View testID={testID} style={[styles.row, compact && styles.rowCompact]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: remove one copy`}
        accessibilityHint="Quantity never goes below zero"
        accessibilityState={{ disabled: quantity === 0 }}
        disabled={quantity === 0}
        hitSlop={compact ? 6 : 2}
        onPress={decrement}
        style={({ pressed }) => [
          styles.button,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: compact ? radius.cardImage + 2 : radius.button - 2,
            backgroundColor: colors.surfaceMuted,
            opacity: quantity === 0 ? 0.4 : pressed ? 0.75 : 1,
          },
        ]}
      >
        <Minus size={compact ? 15 : 18} color={colors.text} strokeWidth={2.4} />
      </Pressable>

      <Text
        accessibilityLabel={`${label}: ${quantity} ${quantity === 1 ? 'copy' : 'copies'}`}
        style={[
          compact ? typography.tile : typography.numberSmall,
          styles.value,
          { color: colors.text },
        ]}
      >
        {quantity}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: add one copy`}
        accessibilityState={{ disabled: quantity >= max }}
        disabled={quantity >= max}
        hitSlop={compact ? 6 : 2}
        onPress={increment}
        style={({ pressed }) => [
          styles.button,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: compact ? radius.cardImage + 2 : radius.button - 2,
            backgroundColor: colors.surfaceMuted,
            opacity: quantity >= max ? 0.4 : pressed ? 0.75 : 1,
          },
        ]}
      >
        <Plus size={compact ? 15 : 18} color={colors.text} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  rowCompact: {
    gap: 0,
    justifyContent: 'space-between',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    minWidth: 26,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
