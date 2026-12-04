import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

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

/** Width of one of the two columns, and the small progress line's height. */
export const CHARACTER_GRID_ITEM_FRACTION = 0.48;
export const CHARACTER_PROGRESS_LINE_HEIGHT = 13;

export function characterNameHeight(fontScale: number): number {
  return Math.ceil((typography.tile.lineHeight ?? 20) * 2 * fontScale);
}

/** Row pitch for the two-column grid, including its bottom margin. */
export function characterRowPitch(contentWidth: number, fontScale: number): number {
  const tileWidth = contentWidth * CHARACTER_GRID_ITEM_FRACTION;
  const artHeight = tileWidth * (7 / 5);
  const metaHeight = (typography.meta.lineHeight ?? 17) * fontScale;
  const progressHeight = Math.max(4, CHARACTER_PROGRESS_LINE_HEIGHT * fontScale);
  return (
    artHeight +
    spacing.xxs +
    characterNameHeight(fontScale) +
    metaHeight +
    spacing.xxs +
    progressHeight +
    spacing.lg
  );
}

/** Whole-card character entry: artwork, unique printing count and progress. */
export function CharacterTile({ page, progress, onOpen }: CharacterTileProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  // Every row needs the same height for the alphabet jump, even when a name
  // fits on one line at large system text.
  const nameHeight = characterNameHeight(fontScale);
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

      <Text
        numberOfLines={2}
        style={[
          typography.tile,
          { color: colors.text, minHeight: nameHeight },
        ]}
      >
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
    lineHeight: CHARACTER_PROGRESS_LINE_HEIGHT,
  },
});
