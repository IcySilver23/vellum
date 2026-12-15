import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface InlineConfirmProps {
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm(): void;
  onCancel(): void;
  testID?: string;
}

/** A small confirmation that opens in place, so it works on web and native. */
export function InlineConfirm({
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  danger = true,
  onConfirm,
  onCancel,
  testID,
}: InlineConfirmProps) {
  const { colors } = useTheme();
  return (
    <View
      testID={testID}
      style={[styles.box, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
    >
      <Text style={[typography.meta, { color: colors.text }]}>{message}</Text>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label={cancelLabel} variant="secondary" onPress={onCancel} />
        </View>
        <View style={styles.action}>
          <Button
            label={confirmLabel}
            variant={danger ? 'danger' : 'primary'}
            onPress={onConfirm}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  action: {
    flex: 1,
  },
});
