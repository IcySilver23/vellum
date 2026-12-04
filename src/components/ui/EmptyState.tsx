import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { minTarget, spacing, typography } from '@/theme/tokens';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?(): void;
  tone?: 'default' | 'onDark';
}

export function EmptyState({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
  tone = 'default',
}: EmptyStateProps) {
  const { colors } = useTheme();
  const titleColor = tone === 'onDark' ? colors.onScrim : colors.text;
  const messageColor = tone === 'onDark' ? colors.onScrimMuted : colors.textMuted;

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        ]}
      >
        <Icon size={22} color={colors.textMuted} strokeWidth={1.8} />
      </View>
      <Text style={[typography.section, styles.title, { color: titleColor }]}>{title}</Text>
      <Text style={[typography.body, styles.message, { color: messageColor }]}>{message}</Text>
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button label={actionLabel} onPress={onAction} variant="secondary" fullWidth={false} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  iconWrap: {
    width: minTarget + 8,
    height: minTarget + 8,
    borderRadius: (minTarget + 8) / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
    maxWidth: 320,
  },
  action: {
    marginTop: spacing.sm,
  },
});
