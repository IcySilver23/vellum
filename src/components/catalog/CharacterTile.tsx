import { Pressable, StyleSheet, Text } from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { cardArtSource } from '@/domain/artwork';
import type { CharacterPageSummary } from '@/domain/characters';
import { countLabel } from '@/domain/format';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

interface CharacterTileProps {
  page: CharacterPageSummary;
  onOpen(): void;
}

/** Width of one of the two gallery columns. */
export const CHARACTER_GRID_ITEM_FRACTION = 0.48;

/**
 * A character is one picture and its name; the card list lives on its page.
 * The name is not decoration: plenty of the card art shows similar pony
 * portraits, and a card naming several characters is the cover for each of
 * them, so the picture alone does not say which character a row is.
 */
export function CharacterTile({ page, onOpen }: CharacterTileProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${page.name}. ${countLabel(page.printingIds.length, 'printing')}.`}
      accessibilityHint="Opens this character's cards"
      testID={`character-${page.id}`}
      onPress={onOpen}
      style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Artwork
        source={page.coverPrintingId ? cardArtSource(page.coverPrintingId) : undefined}
        label={page.name}
        style={styles.art}
      />
      <Text style={[typography.tile, styles.name, { color: colors.text }]}>{page.name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  art: {
    aspectRatio: 5 / 7,
  },
  name: {
    // Reserved for two lines so every tile keeps the same height at the design
    // size. Nothing is clamped: a longer name at a larger text size takes the
    // lines it needs, because the name is what tells the pictures apart.
    minHeight: 40,
  },
});
