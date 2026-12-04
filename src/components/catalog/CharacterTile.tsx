import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { cardArtSource } from '@/domain/artwork';
import { countLabel } from '@/domain/format';
import type { CharacterPageSummary, CharacterProgress } from '@/domain/characters';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

interface CharacterTileProps {
  page: CharacterPageSummary;
  progress: CharacterProgress;
  onOpen(): void;
}

/** Whole-card character entry: artwork, unique printing count and progress. */
export function CharacterTile({ page, progress, onOpen }: CharacterTileProps) {
  const { colors } = useTheme();
  const progressLabel =
    progress.total === 0
      ? 'No printings'
      : `${progress.owned} of ${progress.total} printings owned`;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${page.name}. ${countLabel(page.printingIds.length, 'printing')}. ${progressLabel}.`}
      accessibilityHint="Opens character details"
      testID={`character-${page.id}`}
      onPress={onOpen}
      style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Artwork
        source={page.coverPrintingId ? cardArtSource(page.coverPrintingId) : undefined}
        label={page.name}
        style={styles.art}
      />

      <Text numberOfLines={2} style={[typography.tile, styles.name, { color: colors.text }]}>
        {page.name}
      </Text>
      <Text numberOfLines={1} style={[typography.meta, { color: colors.textMuted }]}>
        {countLabel(page.printingIds.length, 'printing')}
      </Text>

      <View
        accessible
        accessibilityLabel={progressLabel}
        style={styles.progressRow}
      >
        <View
          style={[styles.track, { backgroundColor: colors.surfaceMuted }]}
        >
          <View
            style={[
              styles.fill,
              {
                backgroundColor: progress.complete
                  ? colors.success
                  : colors.primaryAction,
                width: `${progress.percent}%`,
              },
            ]}
          />
        </View>
        <Text
          numberOfLines={1}
          style={[
            typography.meta,
            styles.progressText,
            {
              color: progress.complete ? colors.success : colors.textMuted,
            },
          ]}
        >
          {progress.total === 0 ? '—' : `${progress.owned}/${progress.total}`}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 0,
  },
  art: {
    marginBottom: spacing.xxs,
  },
  name: {
    minHeight: 40,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    marginTop: spacing.xxs,
  },
  track: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontVariant: ['tabular-nums'],
    fontSize: 10.5,
    lineHeight: 13,
  },
});
