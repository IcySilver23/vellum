import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface PanelProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** `hero` is the single solid accent block used on Home. */
  tone?: 'surface' | 'hero' | 'muted';
}

export function Panel({ children, style, tone = 'surface' }: PanelProps) {
  const { colors } = useTheme();
  const background =
    tone === 'hero' ? colors.primaryAction : tone === 'muted' ? colors.surfaceMuted : colors.surface;

  return (
    <View
      style={[
        styles.panel,
        {
          backgroundColor: background,
          borderColor: tone === 'hero' ? colors.primaryAction : colors.border,
          borderWidth: tone === 'hero' ? 0 : 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function DemoBadge({ label = 'Demo data' }: { label?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}>
      <Text style={[typography.meta, styles.badgeText, { color: colors.textMuted }]}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

export function Stat({
  label,
  value,
  tone = 'default',
  style,
}: {
  label: string;
  value: string | number;
  tone?: 'default' | 'onPrimary';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const labelColor = tone === 'onPrimary' ? `${colors.onPrimary}B3` : colors.textMuted;
  const valueColor = tone === 'onPrimary' ? colors.onPrimary : colors.text;

  return (
    <View style={[styles.stat, style]}>
      <Text style={[typography.meta, { color: labelColor }]}>{label}</Text>
      <Text style={[typography.numberSmall, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: radius.panel,
    padding: spacing.md,
  },
  badge: {
    alignSelf: 'flex-start',
    // Long labels such as "Unverified community data" wrap instead of
    // overflowing the header row on a 320 px screen.
    flexShrink: 1,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 10,
    letterSpacing: 0.9,
    lineHeight: 14,
  },
  stat: {
    gap: 2,
    minWidth: 72,
    // A long label wraps inside its stat instead of pushing the row wider.
    flexShrink: 1,
  },
});
