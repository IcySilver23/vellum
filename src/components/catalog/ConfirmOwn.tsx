import { Crown } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

/**
 * The bulk confirmation, rendered next to whatever was tapped. One tap can
 * mark a whole set or every printing of a character, so it asks first.
 */
export function ConfirmOwn({
  title,
  body,
  count,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: string;
  count: number;
  onConfirm(): void;
  onCancel(): void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.confirm, { borderColor: colors.border, backgroundColor: colors.surface }]}
    >
      <Text style={[typography.bodyStrong, { color: colors.text }]}>{title}</Text>
      <Text style={[typography.meta, { color: colors.textMuted }]}>{body}</Text>
      <Button label={`Mark all ${count} owned`} icon={Crown} onPress={onConfirm} />
      <Button label="Cancel" variant="ghost" onPress={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  confirm: {
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
});
