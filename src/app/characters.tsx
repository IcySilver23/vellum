import { router } from 'expo-router';
import { ArrowUpDown, SearchX } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  CHARACTER_GRID_ITEM_FRACTION,
  characterRowPitch,
  CharacterTile,
} from '@/components/catalog/CharacterTile';
import { DetailHeader } from '@/components/layout/Headers';
import { useScreenContentStyle } from '@/components/layout/Screen';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchField } from '@/components/ui/SearchField';
import {
  characterMatchesQuery,
  characterProgress,
  sortCharacterPages,
  type CharacterPageSummary,
  type CharacterSort,
} from '@/domain/characters';
import { countLabel } from '@/domain/format';
import { useCollection } from '@/features/collection/CollectionProvider';
import { allCharacterPages } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing, typography } from '@/theme/tokens';

type CharacterOwnership = 'all' | 'owned' | 'missing';

const GRID_COLUMNS = 2;

function initialFor(name: string): string {
  const initial = name.trim().charAt(0).toUpperCase();
  return initial >= 'A' && initial <= 'Z' ? initial : '#';
}

export default function CharactersScreen() {
  const { colors } = useTheme();
  const { state } = useCollection();
  const [query, setQuery] = useState('');
  const [ownership, setOwnership] = useState<CharacterOwnership>('all');
  const [sort, setSort] = useState<CharacterSort>('name');
  const contentStyle = useScreenContentStyle(true);
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const pages = useMemo(() => allCharacterPages(), []);
  const listRef = useRef<FlatList<CharacterPageSummary>>(null);
  const contentWidth =
    Math.min(windowWidth, layout.maxContentWidth) - layout.gutter * 2;
  const pitch = characterRowPitch(contentWidth, fontScale);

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

  const letters = useMemo(() => {
    const available = new Set<string>();
    for (const page of visible) available.add(initialFor(page.name));
    return [...available].sort((a, b) => a.localeCompare(b));
  }, [visible]);
  const showAlphabet = sort === 'name' && letters.length > 1;

  /** Jump to the first row whose first page starts with the chosen letter. */
  const jumpToLetter = (letter: string) => {
    const index = visible.findIndex((page) => initialFor(page.name) === letter);
    if (index < 0) return;
    listRef.current?.scrollToIndex({
      index: Math.floor(index / GRID_COLUMNS),
      viewPosition: 0,
      animated: false,
    });
  };

  const header = (
    <View style={styles.header}>
      <DetailHeader
        title="Characters"
        subtitle={countLabel(pages.length, 'character')}
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Name or alias"
        accessibilityLabel="Search characters by name or alias"
        testID="character-search"
      />

      {showAlphabet ? (
        <ScrollView
          testID="alphabet-jump"
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityLabel="Jump to character initial"
          contentContainerStyle={styles.alphabet}
        >
          {letters.map((letter) => (
            <Chip
              key={letter}
              label={letter}
              accessibilityLabel={`Jump to ${letter}`}
              testID={`alphabet-${letter}`}
              onPress={() => jumpToLetter(letter)}
            />
          ))}
        </ScrollView>
      ) : null}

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
      ref={listRef}
      style={[styles.fill, { backgroundColor: colors.background }]}
      contentContainerStyle={contentStyle}
      data={visible}
      extraData={state.inventory}
      keyExtractor={(page) => page.id}
      numColumns={GRID_COLUMNS}
      columnWrapperStyle={styles.gridRow}
      getItemLayout={(_data, index) => ({
        length: pitch,
        offset: pitch * index,
        index,
      })}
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
          <View style={{ width: contentWidth * CHARACTER_GRID_ITEM_FRACTION }}>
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
  alphabet: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingRight: spacing.sm,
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
});
