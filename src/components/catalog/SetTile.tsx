import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { languageLabel, setTitle } from '@/domain/labels';
import { findEdition } from '@/repositories/catalogRepository';
import { setArtSource } from '@/domain/artwork';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';
import type { SetProgress, SetRecord } from '@/domain/types';

interface SetTileProps {
  set: SetRecord;
  progress: SetProgress;
  onPress(): void;
}

/** Row summary of one set: artwork, name, wave and progress. */
export function SetTile({ set, progress, onPress }: SetTileProps) {
  const { colors } = useTheme();
  const title = setTitle(set, findEdition(set.editionId));
  const summary = `${progress.owned} of ${progress.total} collected, ${progress.percent} percent`;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}, ${languageLabel(set.language)}. ${summary}`}
      accessibilityHint="Opens the set checklist"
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
      <View style={styles.art}>
        <Artwork source={setArtSource(set.id)} label={`${set.name} set artwork`} />
      </View>
      <View style={styles.body}>
        <Text numberOfLines={2} style={[typography.tile, { color: colors.text }]}>
          {title}
        </Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {set.waveLabel} · {languageLabel(set.language)}
        </Text>
        <View style={styles.progressRow}>
          <View style={styles.progressTrack}>
            <ProgressBar percent={progress.percent} label={summary} height={6} />
          </View>
          <Text style={[typography.meta, styles.count, { color: colors.textMuted }]}>
            {progress.owned}/{progress.total}
          </Text>
        </View>
      </View>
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
  art: {
    width: 54,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  progressTrack: {
    flex: 1,
    minWidth: 0,
  },
  count: {
    fontVariant: ['tabular-nums'],
  },
});
