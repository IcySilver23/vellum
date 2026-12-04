import { Info } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface RarityBadgeProps {
  code: string;
  label: string;
  style?: StyleProp<ViewStyle>;
  /** Opens the rarity guide for this tier; without it the badge is a plain label. */
  onPress?(): void;
}

/** Rarity is always shown as a code and a written label, never colour alone. */
export function RarityBadge({ code, label, style, onPress }: RarityBadgeProps) {
  const { colors } = useTheme();

  const badge = (
    <View
      accessible={!onPress}
      accessibilityLabel={onPress ? undefined : `Rarity ${code}, ${label}`}
      style={[
        styles.badge,
        { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
        style,
      ]}
    >
      <Text style={[typography.meta, styles.code, { color: colors.text }]}>{code}</Text>
      {onPress ? <Info size={10} color={colors.textMuted} strokeWidth={2.4} /> : null}
    </View>
  );

  if (!onPress) return badge;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Rarity ${code}, ${label}. Explains this tier`}
      hitSlop={12}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
    >
      {badge}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: 20,
    borderWidth: 1,
    borderRadius: radius.cardImage - 2,
    paddingHorizontal: spacing.xxs + 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  code: {
    fontSize: 10.5,
    lineHeight: 13,
    letterSpacing: 0.4,
    fontWeight: '700',
  },
});
