import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ProgressRing } from '@/components/ui/ProgressRing';
import { countLabel } from '@/domain/format';
import type { Franchise, SeriesProgress } from '@/domain/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface SeriesTileProps {
  series: Franchise;
  setCount: number;
  progress: SeriesProgress;
  onPress(): void;
}

/** Row summary of one series: its sets are one tap away. */
export function SeriesTile({ series, setCount, progress, onPress }: SeriesTileProps) {
  const { colors } = useTheme();
  const summary = `${progress.owned} of ${progress.total} collected, ${progress.percent} percent`;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${series.name}, ${countLabel(setCount, 'set')}. ${summary}`}
      accessibilityHint="Opens the sets in this series"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.body}>
        <Text style={[typography.tile, { color: colors.text }]}>{series.name}</Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {countLabel(setCount, 'set')}
        </Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {progress.owned}/{progress.total} collected
        </Text>
      </View>
      <ProgressRing percent={progress.percent} label={summary} size={46} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
});
