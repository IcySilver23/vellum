import { router, useLocalSearchParams } from 'expo-router';
import {
  Boxes,
  ChevronLeft,
  Crown,
  Filter,
  Heart,
  Languages,
  Layers,
  SearchX,
  SlidersHorizontal,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { CardTile } from '@/components/catalog/CardTile';
import { ConfirmOwn } from '@/components/catalog/ConfirmOwn';
import { MetaItem } from '@/components/catalog/MetaItem';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterGroup } from '@/components/ui/FilterGroup';
import { FilterSheet } from '@/components/ui/FilterSheet';
import { Panel } from '@/components/ui/Panel';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { SearchField } from '@/components/ui/SearchField';
import { SortControl } from '@/components/ui/SortControl';
import { cardArtSource } from '@/domain/artwork';
import { characterProgress } from '@/domain/characters';
import { filterPrintings, sortPrintings } from '@/domain/collection';
import { countLabel } from '@/domain/format';
import { languageLabel } from '@/domain/labels';
import type { Language, OwnershipFilter, SortKey } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useOwnWithUndo } from '@/features/collection/useOwnWithUndo';
import { useToast } from '@/features/feedback/ToastProvider';
import {
  allRarities,
  characterProfile,
  findEdition,
  findSet,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, minTarget, radius, spacing, typography } from '@/theme/tokens';

const countOptions: { value: OwnershipFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'owned', label: 'Owned' },
  { value: 'missing', label: 'Missing' },
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'duplicates', label: 'Duplicates' },
];

/** Content width at which the portrait keeps its place beside the title. */
const WIDE_HEADER = 480;

/**
 * One character's cards, laid out like a set page: a crumb and the portrait
 * beside the title, its printings, sets and languages, the collected ring with
 * the bulk mark, the wishlist panel, then search, ownership counts, set and
 * language filters, sort, density and the same card tiles.
 */
export default function CharacterScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const characterId = Array.isArray(params.id) ? params.id[0] : params.id;
  const profile = useMemo(
    () => (characterId ? characterProfile(characterId) : undefined),
    [characterId],
  );
  const printings = useMemo(() => profile?.printings ?? [], [profile]);

  const { colors } = useTheme();
  const {
    state,
    quantityFor,
    isWishlisted,
    setQuantity,
    wishlistAll,
  } = useCollection();
  const ownWithUndo = useOwnWithUndo();
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [ownership, setOwnership] = useState<OwnershipFilter>('all');
  const [setId, setSetId] = useState('all');
  const [language, setLanguage] = useState<Language | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('code');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const contentWidth = Math.min(width, layout.maxContentWidth) - layout.gutter * 2;
  // The header switches on the column it actually gets, not the window, because
  // the page is capped at `layout.maxContentWidth` on a wide screen.
  const wideHeader = contentWidth >= WIDE_HEADER;
  const [densityOverride, setDensityOverride] = useState<'three' | 'two' | null>(null);
  // A large system text size takes the room three columns need, so the same
  // breakpoint reads the column in units of the reader's text size. The web
  // build reports a scale of 1: a browser zoom narrows the column instead.
  const density = densityOverride ?? (contentWidth / fontScale < 340 ? 'two' : 'three');

  const setOptions = useMemo(() => {
    const seenSets = new Set<string>();
    return printings.flatMap((printing) => {
      if (seenSets.has(printing.setId)) return [];
      seenSets.add(printing.setId);
      const set = findSet(printing.setId);
      if (!set) return [];
      const edition = findEdition(set.editionId);
      const qualifier = edition?.name ?? set.editionId;
      return [
        {
          id: set.id,
          name: qualifier === set.name ? set.name : `${set.name} · ${qualifier}`,
        },
      ];
    });
  }, [printings]);

  const printingIds = useMemo(
    () => printings.map((printing) => printing.id),
    [printings],
  );

  // A character names printings, not card types, so it has no stated card count
  // to compare against: completion counts the unique printings themselves.
  const progress = useMemo(
    () => characterProgress({ printingIds }, state.inventory),
    [printingIds, state.inventory],
  );

  const languagesText = useMemo(() => {
    const used = new Set(printings.map((printing) => printing.language));
    return (['en', 'zh'] as const)
      .filter((value) => used.has(value))
      .map(languageLabel)
      .join(' · ');
  }, [printings]);

  const ownedCount = useMemo(
    () => printings.filter((printing) => quantityFor(printing.id) > 0).length,
    [printings, quantityFor],
  );

  const wishlistCount = useMemo(
    () => printings.filter((printing) => isWishlisted(printing.id)).length,
    [printings, isWishlisted],
  );

  const duplicateCount = useMemo(
    () => printings.filter((printing) => quantityFor(printing.id) > 1).length,
    [printings, quantityFor],
  );

  const missingPrintings = useMemo(
    () => printings.filter((printing) => quantityFor(printing.id) === 0),
    [printings, quantityFor],
  );

  const counts: Record<OwnershipFilter, number> = {
    all: printings.length,
    owned: ownedCount,
    missing: printings.length - ownedCount,
    wishlist: wishlistCount,
    duplicates: duplicateCount,
  };

  const rarityOrder = useMemo(() => allRarities().map((rarity) => rarity.id), []);

  const visible = useMemo(() => {
    const filtered = filterPrintings(
      printings,
      state.inventory,
      { ownership, rarityId: 'all', language, finish: 'all' },
      state.wishlist,
    );
    const normalizedQuery = query.trim().toLowerCase();
    const matching =
      normalizedQuery.length === 0
        ? filtered
        : filtered.filter(
            (printing) =>
              printing.name.toLowerCase().includes(normalizedQuery) ||
              printing.code.toLowerCase().includes(normalizedQuery),
          );
    return sortPrintings(
      setId === 'all'
        ? matching
        : matching.filter((printing) => printing.setId === setId),
      sort,
      rarityOrder,
    );
  }, [
    printings,
    state.inventory,
    state.wishlist,
    ownership,
    language,
    setId,
    query,
    sort,
    rarityOrder,
  ]);

  const filtersActive = setId !== 'all' || language !== 'all';

  const resetFilters = () => {
    setQuery('');
    setOwnership('all');
    setSetId('all');
    setLanguage('all');
    setSort('code');
  };

  const ownAll = () => {
    setConfirmOpen(false);
    ownWithUndo(printingIds);
  };

  const wishForMissing = () => {
    const ids = missingPrintings.map((printing) => printing.id);
    wishlistAll(ids);
    showToast({
      message: ids.length === 1 ? '1 card wishlisted' : `${ids.length} cards wishlisted`,
    });
  };

  if (!profile) {
    return (
      <Screen padBottom>
        <EmptyState
          icon={SearchX}
          title="Character not found"
          message="This character is not in the active catalog. It may have been removed."
          actionLabel="Browse characters"
          onAction={() => router.replace('/characters')}
        />
      </Screen>
    );
  }

  const coverPrintingId = printings[0]?.id ?? null;
  const bulkButton =
    printings.length === 0 || progress.complete ? null : (
      <Button
        label={`I have all ${printings.length} printings`}
        icon={Crown}
        variant="holo"
        fullWidth={false}
        accessibilityHint="Marks every printing for this character as owned after a confirmation"
        onPress={() => setConfirmOpen(true)}
      />
    );

  // The eyebrow and the metadata sit beside the cover on a phone and under it
  // on a wide column, so both layouts share the same two elements.
  const eyebrow = (
    <Text style={[typography.eyebrow, { color: colors.textMuted }]}>My Little Pony</Text>
  );
  const metaRow = (
    <View style={styles.metaRow}>
      <MetaItem icon={Layers} text={countLabel(printings.length, 'printing')} />
      <MetaItem icon={Boxes} text={countLabel(setOptions.length, 'set')} />
      {languagesText ? <MetaItem icon={Languages} text={languagesText} /> : null}
    </View>
  );

  return (
    <Screen padBottom>
      <View style={styles.crumbs}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={6}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/characters'))}
          style={({ pressed }) => [styles.crumb, { opacity: pressed ? 0.6 : 1 }]}
        >
          <ChevronLeft size={15} color={colors.textMuted} strokeWidth={2} />
          <Text style={[typography.meta, { color: colors.textMuted }]}>Characters</Text>
        </Pressable>
      </View>

      <View
        style={[styles.header, wideHeader ? styles.headerWide : styles.headerStack]}
      >
        <View style={[styles.cover, wideHeader ? null : styles.coverWide]}>
          <View style={[styles.artColumn, { width: wideHeader ? 176 : 84 }]}>
            <Artwork
              source={coverPrintingId ? cardArtSource(coverPrintingId) : undefined}
              label={`${profile.name} artwork`}
              style={styles.art}
            />
          </View>
          {wideHeader ? null : (
            <View style={styles.coverMeta}>
              {eyebrow}
              {metaRow}
            </View>
          )}
        </View>
        <View style={styles.hero}>
          {wideHeader ? eyebrow : null}
          <Text
            accessibilityRole="header"
            style={[typography.display, styles.heroTitle, { color: colors.text }]}
          >
            {profile.name}
          </Text>
          {profile.aliases.length > 0 ? (
            <Text style={[styles.heroSubtitle, { color: colors.textMuted }]}>
              Also known as {profile.aliases.join(', ')}
            </Text>
          ) : null}
          {wideHeader ? metaRow : null}
          <Text style={[typography.body, styles.description, { color: colors.textMuted }]}>
            Cards in this catalog whose printed identity title names this character.
            Grouping follows the name, not the artwork.
          </Text>
        </View>
      </View>

      <View style={styles.summary}>
        <ProgressRing
          percent={progress.percent}
          label={`${progress.owned} of ${progress.total} printings collected, ${progress.percent} percent`}
        />
        <View style={styles.summaryText}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>
            {progress.owned} of {progress.total} collected
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {progress.owned === 0
              ? 'Step a card up to log the ones you have.'
              : `${progress.missing} still missing. A second copy never raises completion.`}
          </Text>
          {wideHeader ? null : bulkButton ? (
            <View style={styles.bulkNarrow}>{bulkButton}</View>
          ) : null}
        </View>
        {wideHeader ? bulkButton : null}
      </View>

      {confirmOpen ? (
        <ConfirmOwn
          title={`Mark all ${printings.length} printings for ${profile.name} as owned?`}
          body="Every printing here gets one copy. Copies you already have keep their count and condition."
          count={printings.length}
          onConfirm={ownAll}
          onCancel={() => setConfirmOpen(false)}
        />
      ) : null}

      <Panel style={styles.wishlist}>
        <View style={styles.wishlistHead}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>Wishlist</Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            Wish for the cards you don&apos;t have yet
          </Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            missingPrintings.length > 0
              ? `Wish for every missing card, ${missingPrintings.length} cards`
              : 'Wishlist complete, nothing missing'
          }
          accessibilityState={{ disabled: missingPrintings.length === 0 }}
          disabled={missingPrintings.length === 0}
          onPress={wishForMissing}
          style={({ pressed }) => [
            styles.wishRow,
            { opacity: missingPrintings.length === 0 ? 0.5 : pressed ? 0.7 : 1 },
          ]}
        >
          <Heart
            size={16}
            color={missingPrintings.length > 0 ? colors.error : colors.textMuted}
            strokeWidth={2}
          />
          <Text style={[typography.body, { color: colors.text }]}>
            {missingPrintings.length > 0
              ? `Wish for every missing card (${missingPrintings.length})`
              : 'Nothing missing — every bundled printing is owned'}
          </Text>
        </Pressable>
      </Panel>

      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={`Search ${profile.name} cards`}
        accessibilityLabel={`Search ${profile.name} cards by name or code`}
        testID="character-card-search"
      />

      <View
        role="group"
        accessibilityLabel="Ownership"
        testID="ownership-group"
        style={styles.counts}
      >
        {countOptions.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            count={String(counts[option.value])}
            accessibilityRole="togglebutton"
            selected={ownership === option.value}
            testID={`ownership-${option.value}`}
            onPress={() => setOwnership(option.value)}
          />
        ))}
      </View>

      <View style={styles.controlRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Filters${filtersActive ? ', active' : ''}`}
          hitSlop={4}
          testID="character-filters"
          onPress={() => setSheetOpen(true)}
          style={({ pressed }) => [
            styles.control,
            {
              borderColor: colors.border,
              backgroundColor: colors.surface,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Filter
            size={15}
            color={filtersActive ? colors.text : colors.textMuted}
            strokeWidth={2}
          />
          <Text style={[typography.meta, { color: colors.text }]}>Filters</Text>
        </Pressable>

        <SortControl value={sort} onChange={setSort} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Grid density: ${density === 'three' ? 'three' : 'two'} columns. Switch to ${density === 'three' ? 'two' : 'three'}`}
          testID="character-density"
          hitSlop={4}
          onPress={() => setDensityOverride(density === 'three' ? 'two' : 'three')}
          style={[styles.control, { borderColor: colors.border }]}
        >
          <SlidersHorizontal size={15} color={colors.textMuted} strokeWidth={2} />
          <Text style={[typography.meta, { color: colors.text }]}>
            {density === 'three' ? '3-up' : '2-up'}
          </Text>
        </Pressable>
      </View>

      <Text
        testID="character-card-count"
        style={[typography.meta, styles.countRow, { color: colors.textMuted }]}
      >
        Showing {visible.length} of {printings.length} printings
      </Text>

      {printings.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No cards for this character"
          message="The active catalog links no printing to this character yet."
          actionLabel="Browse characters"
          onAction={() => router.replace('/characters')}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No cards match these filters"
          message="Clear the search, ownership, set or language filter to see the rest of this character."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <View style={styles.grid}>
          {visible.map((printing) => (
            <View
              key={printing.id}
              style={[styles.gridItem, density === 'two' && styles.gridItemWide]}
            >
              <CardTile
                printing={printing}
                density={density}
                quantity={quantityFor(printing.id)}
                wishlisted={isWishlisted(printing.id)}
                onChangeQuantity={(next) => setQuantity(printing.id, next)}
                onOpen={() =>
                  router.push({
                    pathname: '/card/[id]',
                    params: { id: printing.id },
                  })
                }
              />
            </View>
          ))}
        </View>
      )}

      <FilterSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Filters"
      >
        <FilterGroup title="Set">
          <Chip
            label="All"
            selected={setId === 'all'}
            onPress={() => setSetId('all')}
          />
          {setOptions.map((set) => (
            <Chip
              key={set.id}
              label={set.name}
              selected={setId === set.id}
              testID={`set-filter-${set.id}`}
              onPress={() => setSetId(set.id)}
            />
          ))}
        </FilterGroup>

        <FilterGroup title="Print language">
          <Chip
            label="All"
            selected={language === 'all'}
            onPress={() => setLanguage('all')}
          />
          <Chip
            label="English"
            selected={language === 'en'}
            onPress={() => setLanguage('en')}
          />
          <Chip
            label="中文"
            selected={language === 'zh'}
            onPress={() => setLanguage('zh')}
          />
        </FilterGroup>

        <Button label="Done" onPress={() => setSheetOpen(false)} />
        <Button
          label="Reset filters"
          variant="ghost"
          onPress={() => {
            setSetId('all');
            setLanguage('all');
          }}
        />
      </FilterSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  crumbs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    alignSelf: 'flex-start',
    minHeight: 28,
  },
  crumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    alignSelf: 'flex-start',
    minHeight: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  headerWide: {
    gap: spacing.xl,
  },
  // A phone column is too narrow for the cover beside a 38 px display title:
  // the cover takes the eyebrow and the metadata, and the title below it gets
  // the whole content width, which keeps a word such as "Princess" whole at a
  // large text size. The children stretch to that width: sized to their content
  // instead, a one-word title wider than the column ran off the screen.
  headerStack: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: spacing.sm,
  },
  cover: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  coverWide: {
    width: '100%',
  },
  coverMeta: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'center',
    gap: spacing.xs,
  },
  artColumn: {
    flexShrink: 0,
  },
  art: {
    width: '100%',
    borderRadius: radius.panel,
  },
  hero: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  heroTitle: {
    marginTop: 2,
  },
  heroSubtitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.sm,
    rowGap: 4,
    marginTop: spacing.xs,
  },
  description: {
    marginTop: spacing.xs,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  summaryText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  bulkNarrow: {
    marginTop: spacing.xs,
    alignItems: 'flex-start',
  },
  wishlist: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  wishlistHead: {
    gap: 2,
  },
  divider: {
    height: 1,
    marginVertical: 2,
    marginHorizontal: -spacing.md,
  },
  wishRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  counts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  controlRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  control: {
    minHeight: minTarget,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  countRow: {
    marginTop: spacing.xxs,
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.lg,
  },
  gridItem: {
    width: '31.5%',
  },
  gridItemWide: {
    width: '48%',
  },
});
