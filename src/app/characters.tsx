import { router } from 'expo-router';
import { ArrowUpDown, SearchX } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { CharacterTile } from '@/components/catalog/CharacterTile';
import { DetailHeader } from '@/components/layout/Headers';
import { useScreenContentStyle } from '@/components/layout/Screen';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchField } from '@/components/ui/SearchField';
import {
  characterMatchesQuery,
  characterProgress,
  sortCharacterPages,
  type CharacterSort,
} from '@/domain/characters';
import { countLabel } from '@/domain/format';
import { useCollection } from '@/features/collection/CollectionProvider';
import { allCharacterPages } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

type CharacterOwnership = 'all' | 'owned' | 'missing';

export default function CharactersScreen() {
  const { colors } = useTheme();
  const { state } = useCollection();
  const [query, setQuery] = useState('');
  const [ownership, setOwnership] = useState<CharacterOwnership>('all');
  const [sort, setSort] = useState<CharacterSort>('name');
  const contentStyle = useScreenContentStyle(true);
  const pages = useMemo(() => allCharacterPages(), []);

  const progressByPage = useMemo(
    () =>
      new Map(
        pages.map((page) => [page.id, characterProgress(page, state.inventory)]),
      ),
    [pages, state.inventory],
  );

  const counts = useMemo(() => {
    let owned = 0;
    let missing = 0;
    for (const progress of progressByPage.values()) {
      if (progress.owned > 0) owned += 1;
      else if (progress.total > 0) missing += 1;
    }
    return { all: pages.length, owned, missing };
  }, [pages.length, progressByPage]);

  const totalPrintings = useMemo(() => {
    const printingIds = new Set<string>();
    for (const page of pages) {
      for (const printingId of page.printingIds) printingIds.add(printingId);
    }
    return printingIds.size;
  }, [pages]);

  const visible = useMemo(() => {
    const filtered = pages.filter((page) => {
      if (!characterMatchesQuery(page, query)) return false;
      if (ownership === 'all') return true;
      const progress = progressByPage.get(page.id);
      if (!progress) return false;
      return ownership === 'owned'
        ? progress.owned > 0
        : progress.total > 0 && progress.owned === 0;
    });
    return sortCharacterPages(filtered, sort);
  }, [pages, query, ownership, sort, progressByPage]);

  const resetFilters = () => {
    setQuery('');
    setOwnership('all');
  };

  const nextSort = () => setSort((current) => (current === 'name' ? 'printings' : 'name'));

  const header = (
    <View style={styles.header}>
      <DetailHeader
        title="Characters"
        subtitle={`${countLabel(pages.length, 'character')} · ${countLabel(totalPrintings, 'printing')}`}
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search characters by name or alias"
        accessibilityLabel="Search characters by name or alias"
        testID="character-search"
      />

      <View
        role="group"
        accessibilityLabel="Ownership"
        testID="character-ownership"
        style={styles.counts}
      >
        <Chip
          label="All"
          count={String(counts.all)}
          accessibilityRole="togglebutton"
          selected={ownership === 'all'}
          testID="character-ownership-all"
          onPress={() => setOwnership('all')}
        />
        <Chip
          label="Owned"
          count={String(counts.owned)}
          accessibilityRole="togglebutton"
          selected={ownership === 'owned'}
          testID="character-ownership-owned"
          onPress={() => setOwnership('owned')}
        />
        <Chip
          label="Missing"
          count={String(counts.missing)}
          accessibilityRole="togglebutton"
          selected={ownership === 'missing'}
          testID="character-ownership-missing"
          onPress={() => setOwnership('missing')}
        />
      </View>

      <View style={styles.controlRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Sort: ${sort === 'name' ? 'Name A to Z' : 'Most printings'}. Change sort`}
          testID="character-sort"
          hitSlop={4}
          onPress={nextSort}
          style={({ pressed }) => [
            styles.sort,
            {
              borderColor: colors.border,
              backgroundColor: colors.surface,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <ArrowUpDown size={15} color={colors.textMuted} strokeWidth={2} />
          <Text style={[typography.meta, { color: colors.text }]}>
            {sort === 'name' ? 'Name A–Z' : 'Most printings'}
          </Text>
        </Pressable>
        <Text
          testID="character-result-count"
          style={[typography.meta, { color: colors.textMuted }]}
        >
          {`${visible.length} of ${pages.length} characters`}
        </Text>
      </View>
    </View>
  );

  return (
    <FlatList
      style={[styles.fill, { backgroundColor: colors.background }]}
      contentContainerStyle={contentStyle}
      data={visible}
      extraData={state.inventory}
      keyExtractor={(page) => page.id}
      numColumns={2}
      columnWrapperStyle={styles.gridRow}
      ListHeaderComponent={header}
      ListEmptyComponent={
        pages.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No characters in this catalog"
            message="The active catalog has no character records or linked card identities yet."
            actionLabel="Browse sets"
            onAction={() => router.replace('/explore')}
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="No characters match these filters"
            message="Clear the search or ownership filter to see the rest of the catalog."
            actionLabel="Reset filters"
            onAction={resetFilters}
          />
        )
      }
      renderItem={({ item }) => {
        const progress = progressByPage.get(item.id);
        if (!progress) return null;
        return (
          <View style={styles.gridItem}>
            <CharacterTile
              page={item}
              progress={progress}
              onOpen={() =>
                router.push({ pathname: '/character/[id]', params: { id: item.id } })
              }
            />
          </View>
        );
      }}
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  header: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  counts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  controlRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  sort: {
    minHeight: 38,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  gridItem: {
    width: '48%',
  },
});
