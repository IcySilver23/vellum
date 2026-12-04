import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { minTarget, radius } from '@/theme/tokens';

interface IconButtonProps {
  icon: LucideIcon;
  onPress(): void;
  label: string;
  disabled?: boolean;
  testID?: string;
}

export function IconButton({
  icon: Icon,
  onPress,
  label,
  disabled = false,
  testID,
}: IconButtonProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
      ]}
    >
      <Icon size={20} color={colors.text} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: minTarget,
    height: minTarget,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
