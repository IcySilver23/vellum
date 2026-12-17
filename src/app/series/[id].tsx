import { router, useLocalSearchParams } from 'expo-router';
import { Layers } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CatalogBadge } from '@/components/catalog/CatalogBadge';
import { EditionSection } from '@/components/catalog/EditionSection';
import { LineChips } from '@/components/catalog/LineChips';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { RiseIn } from '@/components/ui/RiseIn';
import { calcSeriesProgress, calcSetProgress } from '@/domain/collection';
import { countLabel } from '@/domain/format';
import { editionGroups } from '@/domain/releases';
import type { CatalogLine, Language, SetRecord } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import {
  allEditions,
  allPrintings,
  findEdition,
  findFranchise,
  setsForFranchise,
} from '@/repositories/catalogRepository';
import { spacing } from '@/theme/tokens';

/**
 * One series and every set it holds. Home browses by series, so the set list it
 * used to carry lives here; the page splits it into Collectible Cards and the
 * trading card game the way Explore and Shimmer's franchise page do.
 */
export default function SeriesScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const seriesId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { state, preferences } = useCollection();
  const [line, setLine] = useState<CatalogLine>('collectible');
  const [language, setLanguage] = useState<Language | 'all'>(preferences.language);
  const printings = useMemo(() => allPrintings(), []);
  const series = seriesId ? findFranchise(seriesId) : undefined;
  const sets = useMemo(() => (seriesId ? setsForFranchise(seriesId) : []), [seriesId]);

  const lineBySet = useMemo(() => {
    const lines = new Map<string, CatalogLine>();
    for (const set of sets) {
      const edition = findEdition(set.editionId);
      if (edition) lines.set(set.id, edition.line);
    }
    return lines;
  }, [sets]);

  const lineSets = useMemo(
    () => sets.filter((set) => lineBySet.get(set.id) === line),
    [sets, lineBySet, line],
  );

  const visibleSets = useMemo(
    () => lineSets.filter((set) => language === 'all' || set.language === language),
    [lineSets, language],
  );

  const progress = useMemo(
    () => calcSeriesProgress(visibleSets, printings, state.inventory),
    [visibleSets, printings, state.inventory],
  );

  const progressBySet = useMemo(
    () =>
      new Map(
        visibleSets.map((set) => [
          set.id,
          calcSetProgress(set.id, printings, state.inventory, set.cardCount),
        ]),
      ),
    [visibleSets, printings, state.inventory],
  );

  const progressForSet = (set: SetRecord) =>
    progressBySet.get(set.id) ??
    calcSetProgress(set.id, printings, state.inventory, set.cardCount);

  const groups = useMemo(() => editionGroups(visibleSets, allEditions()), [visibleSets]);

  if (!series) {
    return (
      <Screen padBottom>
        <EmptyState
          icon={Layers}
          title="Series not found"
          message="This series is not in the active catalog. It may have been removed."
          actionLabel="Back to Home"
          onAction={() => router.replace('/home')}
        />
      </Screen>
    );
  }

  return (
    <Screen padBottom>
      <DetailHeader
        title={series.name}
        subtitle={`${countLabel(visibleSets.length, 'set')} · ${progress.owned} of ${progress.total} collected`}
      />

      <LineChips
        value={line}
        onChange={setLine}
        testID="series-line"
        style={styles.lines}
      />

      <View
        role="group"
        accessibilityLabel="Set language"
        testID="series-language-group"
        style={styles.lines}
      >
        <Chip
          label="All"
          selected={language === 'all'}
          accessibilityRole="togglebutton"
          testID="series-language-all"
          onPress={() => setLanguage('all')}
        />
        <Chip
          label="English"
          selected={language === 'en'}
          accessibilityRole="togglebutton"
          testID="series-language-en"
          onPress={() => setLanguage('en')}
        />
        <Chip
          label="中文"
          selected={language === 'zh'}
          accessibilityRole="togglebutton"
          testID="series-language-zh"
          onPress={() => setLanguage('zh')}
        />
      </View>

      {groups.length > 0 ? (
        <View style={styles.editions}>
          {groups.map(({ edition, sets: editionSets }, index) => (
            <RiseIn key={edition.id} index={index}>
              <EditionSection
                edition={edition}
                sets={editionSets}
                progressFor={progressForSet}
                onOpenSet={(set) =>
                  router.push({ pathname: '/set/[id]', params: { id: set.id } })
                }
              />
            </RiseIn>
          ))}
        </View>
      ) : (
        <EmptyState
          icon={Layers}
          title="No sets in this language"
          message="No set on this line uses that language. Clear the filter to see every set."
          actionLabel="Show all languages"
          onAction={() => setLanguage('all')}
        />
      )}

      <View style={styles.footer}>
        <CatalogBadge />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lines: {
    marginBottom: spacing.sm,
  },
  editions: {
    gap: spacing.xl,
  },
  footer: {
    marginTop: spacing.xl,
  },
});
