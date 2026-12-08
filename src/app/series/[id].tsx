import { router, useLocalSearchParams } from 'expo-router';
import { Layers } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CatalogBadge } from '@/components/catalog/CatalogBadge';
import { EditionSection } from '@/components/catalog/EditionSection';
import { LineChips } from '@/components/catalog/LineChips';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { RiseIn } from '@/components/ui/RiseIn';
import { calcSeriesProgress, calcSetProgress } from '@/domain/collection';
import { countLabel } from '@/domain/format';
import { editionGroups } from '@/domain/releases';
import type { CatalogLine, SetRecord } from '@/domain/types';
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
  const { state } = useCollection();
  const [line, setLine] = useState<CatalogLine>('collectible');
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

  const progress = useMemo(
    () => calcSeriesProgress(lineSets, printings, state.inventory),
    [lineSets, printings, state.inventory],
  );

  const progressBySet = useMemo(
    () =>
      new Map(
        lineSets.map((set) => [
          set.id,
          calcSetProgress(set.id, printings, state.inventory, set.cardCount),
        ]),
      ),
    [lineSets, printings, state.inventory],
  );

  const progressForSet = (set: SetRecord) =>
    progressBySet.get(set.id) ??
    calcSetProgress(set.id, printings, state.inventory, set.cardCount);

  const groups = useMemo(() => editionGroups(lineSets, allEditions()), [lineSets]);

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
        subtitle={`${countLabel(lineSets.length, 'set')} · ${progress.owned} of ${progress.total} collected`}
      />

      <LineChips
        value={line}
        onChange={setLine}
        testID="series-line"
        style={styles.lines}
      />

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
