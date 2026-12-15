import { router, useLocalSearchParams } from 'expo-router';
import { SearchX } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { CardTile } from '@/components/catalog/CardTile';
import { SetTile } from '@/components/catalog/SetTile';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { JumpChip } from '@/components/search/JumpChip';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchField } from '@/components/ui/SearchField';
import { calcSetProgress } from '@/domain/collection';
import type { Language, OwnershipFilter } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useJumpEntry } from '@/features/jump/jumpPalette';
import { useDesktopLayout } from '@/hooks/useDesktopLayout';
import {
  allPrintings,
  findEdition,
  findSet,
  searchCatalog,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

const ownershipOptions: { value: OwnershipFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'owned', label: 'Owned' },
  { value: 'missing', label: 'Missing' },
  { value: 'duplicates', label: 'Duplicates' },
];

export default function SearchScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const initialQuery = Array.isArray(params.q) ? params.q[0] : params.q;

  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  const jumpEntry = useJumpEntry();
  const { state, quantityFor, isWishlisted, setQuantity, addRecentSearch, clearRecentSearches } =
    useCollection();

  const [query, setQuery] = useState(initialQuery ?? '');
  const [ownership, setOwnership] = useState<OwnershipFilter>('all');
  const [language, setLanguage] = useState<Language | 'all'>('all');
  const [wishlistOnly, setWishlistOnly] = useState(false);

  const allPrintingsList = useMemo(() => allPrintings(), []);
  // Suggestions come from the active catalog, so they never point at demo-only rows.
  const suggestions = useMemo(() => {
    const first = allPrintingsList[0];
    const set = first ? findSet(first.setId) : undefined;
    const edition = set ? findEdition(set.editionId) : undefined;
    return [first?.code, first?.name, edition?.name].filter(
      (value): value is string => Boolean(value),
    );
  }, [allPrintingsList]);

  useEffect(() => {
    if (initialQuery && initialQuery.trim().length > 0) {
      addRecentSearch(initialQuery);
    }
    // Only seed the query once when arriving from Scan or Home.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const results = useMemo(
    () =>
      searchCatalog(
        query,
        { language, ownership, sort: 'code' },
        state.inventory,
      ),
    [query, language, ownership, state.inventory],
  );

  const printings = useMemo(
    () => (wishlistOnly ? results.printings.filter((p) => isWishlisted(p.id)) : results.printings),
    [results.printings, wishlistOnly, isWishlisted],
  );

  const trimmed = query.trim();
  const hasQuery = trimmed.length > 0;

  const runQuery = (value: string) => {
    setQuery(value);
    if (value.trim().length > 0) addRecentSearch(value);
    Keyboard.dismiss();
  };

  const submit = () => {
    if (!hasQuery) return;
    addRecentSearch(trimmed);
    Keyboard.dismiss();
  };

  return (
    <Screen padBottom>
      <DetailHeader
        title="Search"
        subtitle={`${allPrintingsList.length} printings in the active catalog`}
      />

      {/* Same rule as Explore: no window margin for the floating pill here.
          The chip keeps its own row so large text never squeezes the title. */}
      {jumpEntry.narrow ? (
        <View style={styles.jumpRow}>
          <JumpChip testID="jump-palette-search" />
        </View>
      ) : null}

      <View style={desktop ? styles.searchWrapDesktop : undefined}>
        <SearchField
          value={query}
          onChangeText={setQuery}
          onSubmit={submit}
          autoFocus
          placeholder="Code, card name or character"
          testID="search-input"
        />
      </View>

      {!hasQuery ? (
        <View style={styles.suggestions}>
          {state.recentSearches.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[typography.section, { color: colors.text }]}>Recent</Text>
                <Text
                  accessibilityRole="button"
                  accessibilityLabel="Clear recent searches"
                  onPress={clearRecentSearches}
                  style={[typography.meta, { color: colors.primaryAction }]}
                >
                  Clear
                </Text>
              </View>
              <View style={styles.chipWrap}>
                {state.recentSearches.map((item) => (
                  <Chip key={item} label={item} onPress={() => runQuery(item)} />
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={[typography.section, { color: colors.text }]}>Try</Text>
            <View style={styles.chipWrap}>
              {suggestions.map((item) => (
                <Chip key={item} label={item} onPress={() => runQuery(item)} />
              ))}
            </View>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              Codes are matched loosely, so punctuation and spacing do not matter. Names and
              character aliases are matched too.
            </Text>
          </View>

          <EmptyState
            icon={SearchX}
            title="Search the catalog"
            message="Results cover the active catalog only. Nothing is fetched from the network."
          />
        </View>
      ) : (
        <View style={styles.results}>
          <View style={styles.filterWrap}>
            {ownershipOptions.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={ownership === option.value}
                onPress={() => setOwnership(option.value)}
              />
            ))}
            <Chip
              label="Wishlist"
              selected={wishlistOnly}
              onPress={() => setWishlistOnly((current) => !current)}
            />
            <Chip
              label="English"
              selected={language === 'en'}
              onPress={() => setLanguage(language === 'en' ? 'all' : 'en')}
            />
            <Chip
              label="中文"
              selected={language === 'zh'}
              onPress={() => setLanguage(language === 'zh' ? 'all' : 'zh')}
            />
          </View>

          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {printings.length} card {printings.length === 1 ? 'printing' : 'printings'} ·{' '}
            {results.sets.length} {results.sets.length === 1 ? 'set' : 'sets'}
          </Text>

          {printings.length === 0 && results.sets.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={`No match for “${trimmed}”`}
              message="Nothing in the active catalog matches this query."
              actionLabel="Clear query"
              onAction={() => setQuery('')}
            />
          ) : null}

          {printings.length > 0 ? (
            <View style={styles.group}>
              <Text style={[typography.section, { color: colors.text }]}>Cards</Text>
              <View style={styles.grid}>
                {printings.map((printing) => (
                  <View
                    key={printing.id}
                    style={[styles.gridItem, desktop && styles.gridItemDesktop]}
                  >
                    <CardTile
                      printing={printing}
                      density={desktop ? 'three' : 'two'}
                      quantity={quantityFor(printing.id)}
                      wishlisted={isWishlisted(printing.id)}
                      onChangeQuantity={(next) => setQuantity(printing.id, next)}
                      onOpen={() =>
                        router.push({ pathname: '/card/[id]', params: { id: printing.id } })
                      }
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {results.sets.length > 0 ? (
            <View style={styles.group}>
              <Text style={[typography.section, { color: colors.text }]}>Sets</Text>
              <View style={[styles.setList, desktop && styles.setListDesktop]}>
                {results.sets.map((set) => (
                  <View key={set.id} style={desktop ? styles.setCellDesktop : undefined}>
                    <SetTile
                      set={set}
                      progress={calcSetProgress(
                        set.id,
                        allPrintingsList,
                        state.inventory,
                        set.cardCount,
                      )}
                      onPress={() =>
                        router.push({ pathname: '/set/[id]', params: { id: set.id } })
                      }
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  jumpRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: spacing.xs,
  },
  suggestions: {
    marginTop: spacing.lg,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  results: {
    marginTop: spacing.md,
    gap: spacing.md,
  },
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  group: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.lg,
  },
  gridItem: {
    width: '48%',
  },
  gridItemDesktop: {
    width: '23.5%',
  },
  searchWrapDesktop: {
    maxWidth: 640,
  },
  setList: {
    gap: spacing.xs,
  },
  setListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  setCellDesktop: {
    width: '48.8%',
    minWidth: 0,
  },
});
