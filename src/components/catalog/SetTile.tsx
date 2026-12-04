import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { languageLabel } from '@/domain/labels';
import { provenanceShortLabel } from '@/domain/provenance';
import { currentCatalogMeta, findEdition } from '@/repositories/catalogRepository';
import { setArtSource } from '@/domain/artwork';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';
import type { SetProgress, SetRecord } from '@/domain/types';

interface SetTileProps {
  set: SetRecord;
  progress: SetProgress;
  onPress(): void;
}

/** Row summary of one set: artwork placeholder, name, wave and progress. */
export function SetTile({ set, progress, onPress }: SetTileProps) {
  const { colors } = useTheme();
  const provenance = provenanceShortLabel(currentCatalogMeta()?.provenance ?? null);
  // Series numbers repeat across editions, so the edition belongs in the title.
  const edition = findEdition(set.editionId);
  // …but a set that shares its edition's name only needs it once.
  const title = edition && edition.name !== set.name ? `${edition.name} · ${set.name}` : set.name;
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
          {set.waveLabel} · {languageLabel(set.language)} · {provenance}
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
  art: {
    width: 54,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
});
