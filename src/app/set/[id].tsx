import { router, useLocalSearchParams } from 'expo-router';
import {
  CalendarDays,
  ChevronLeft,
  Crown,
  FileQuestion,
  Filter,
  Heart,
  Info,
  Languages,
  Layers,
  ListChecks,
  SearchX,
  SlidersHorizontal,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { QuantityStepper } from '@/components/catalog/QuantityStepper';
import { CardTile } from '@/components/catalog/CardTile';
import { CatalogBadge } from '@/components/catalog/CatalogBadge';
import { ConfirmOwn } from '@/components/catalog/ConfirmOwn';
import { MetaItem } from '@/components/catalog/MetaItem';
import { PriceEstimate } from '@/components/catalog/PriceEstimate';
import { RarityBadge } from '@/components/catalog/RarityBadge';
import { RaritySheet } from '@/components/catalog/RaritySheet';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterGroup } from '@/components/ui/FilterGroup';
import { FilterSheet } from '@/components/ui/FilterSheet';
import { Panel } from '@/components/ui/Panel';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { RiseIn } from '@/components/ui/RiseIn';
import { SearchField } from '@/components/ui/SearchField';
import { PRICE_SORT_OPTIONS, SortControl } from '@/components/ui/SortControl';
import { setArtSource } from '@/domain/artwork';
import { countLabel } from '@/domain/format';
import { estimateSetCompletion, matchPriceGuide } from '@/domain/pricecharting';
import {
  formatListingPrice,
  listingStockLabel,
  type SealedProduct,
} from '@/domain/sealed';
import { sealedArtSource } from '@/domain/sealedArtwork';
import {
  calcSetProgress,
  filterPrintings,
  sortPrintings,
  tierSections,
  type PrintingFilters,
} from '@/domain/collection';
import { languageLabel, releaseLabel } from '@/domain/labels';
import { sealedSourceNote, setSourceNote } from '@/domain/provenance';
import type { OwnershipFilter, Rarity, SortKey } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useOwnWithUndo } from '@/features/collection/useOwnWithUndo';
import { useRemoveWithUndo } from '@/features/collection/useRemoveWithUndo';
import { useToast } from '@/features/feedback/ToastProvider';
import { useSetPrices } from '@/features/prices/useSetPrices';
import { desktopContentWidth, useDesktopLayout } from '@/hooks/useDesktopLayout';
import { allRarities, findEdition, findSet, setPrintings } from '@/repositories/catalogRepository';
import { pricechartingGuideFor } from '@/repositories/pricechartingStore';
import { sealedForSet, sealedMeta } from '@/repositories/sealedStore';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, rarityDots, spacing, typography } from '@/theme/tokens';

/** The quick view of ownership; the full ownership list lives in the filter sheet. */
const countOptions: { value: OwnershipFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'owned', label: 'Owned' },
  { value: 'missing', label: 'Missing' },
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'duplicates', label: 'Duplicates' },
];

/** Content width at which the gallery header keeps its artwork beside the title. */
const WIDE_HEADER = 480;

type ConfirmTarget = { kind: 'set' } | { kind: 'tier'; rarityId: string } | null;

/**
 * One sealed box: what its product page publishes, a heart for wanting it and a
 * count of the boxes on hand. The box is tracked apart from the cards inside it,
 * so buying a box never pretends a card was pulled.
 */
function SealedRow({
  product,
  quantity,
  wishlisted,
  onChangeQuantity,
  onToggleWishlist,
}: {
  product: SealedProduct;
  quantity: number;
  wishlisted: boolean;
  onChangeQuantity(next: number): void;
  onToggleWishlist(): void;
}) {
  const { colors } = useTheme();
  const details = [
    product.model,
    product.region,
    // The non-breaking space keeps "Version A" on one line when the row is narrow.
    product.version ? `Version\u00A0${product.version}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={[styles.sealedRow, { borderColor: colors.border }]}>
      <View style={styles.sealedMain}>
        <Artwork
          source={sealedArtSource(product.id)}
          label={product.name}
          kind="product"
          description={`${product.name}, packaging photo`}
          style={styles.sealedArt}
        />
        <View style={styles.sealedText}>
          <Text style={[typography.body, { color: colors.text }]}>{product.name}</Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {product.packagingSpec}
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>{details}</Text>
          {/* The price is its own line in full ink, so it does not read as part of the meta. */}
          <View style={styles.sealedPrice}>
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              {product.listing
                ? formatListingPrice(product.listing)
                : 'No published price'}
            </Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              {product.listing
                ? `${product.listing.seller} · ${listingStockLabel(product.listing)}, checked ${releaseLabel(product.listing.checkedAt, 'day')}`
                : 'No shop lists this box, so none is shown rather than a guess.'}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.sealedActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            wishlisted
              ? `Remove ${product.name} from the sealed wishlist`
              : `Add ${product.name} to the sealed wishlist`
          }
          accessibilityState={{ selected: wishlisted }}
          hitSlop={4}
          onPress={onToggleWishlist}
          style={({ pressed }) => [styles.wishButton, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Heart
            size={18}
            color={wishlisted ? colors.error : colors.textMuted}
            fill={wishlisted ? colors.error : 'transparent'}
            strokeWidth={2}
          />
        </Pressable>
        <QuantityStepper
          compact
          quantity={quantity}
          label={product.name}
          onChange={onChangeQuantity}
          testID={`sealed-stepper-${product.id}`}
        />
      </View>
    </View>
  );
}

export default function SetScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const setId = Array.isArray(params.id) ? params.id[0] : params.id;
  const set = setId ? findSet(setId) : undefined;
  const edition = set ? findEdition(set.editionId) : undefined;

  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  const {
    state,
    quantityFor,
    isWishlisted,
    setQuantity,
    wishlistAll,
    sealedQuantityFor,
    setSealedQuantity,
    isSealedWishlisted,
    toggleSealedWishlist,
  } = useCollection();
  const removeWithUndo = useRemoveWithUndo();
  const ownWithUndo = useOwnWithUndo();
  const { showToast } = useToast();

  const [ownership, setOwnership] = useState<OwnershipFilter>('all');
  const [sort, setSort] = useState<SortKey>('code');
  const { width, fontScale } = useWindowDimensions();
  const [gridWidth, setGridWidth] = useState<number | null>(null);
  // Three across needs roughly 340pt of content width for readable names and a 36pt stepper.
  // The grid measures itself, rather than reading the window, so the breakpoint follows
  // resizes and rotation even where no window resize event is delivered.
  const layoutWidth = desktop
    ? desktopContentWidth(width)
    : Math.min(width, layout.maxContentWidth) - layout.gutter * 2;
  const columnWidth = gridWidth ?? layoutWidth;
  const [densityOverride, setDensityOverride] = useState<'three' | 'two' | null>(null);
  // A large system text size takes the room three columns need, so the same
  // breakpoint reads the column in units of the reader's text size. The web
  // build reports a scale of 1: a browser zoom narrows the column instead.
  const density: 'three' | 'two' = desktop
    ? 'three'
    : (densityOverride ?? (columnWidth / fontScale < 340 ? 'two' : 'three'));
  const toggleDensity = () => setDensityOverride(density === 'three' ? 'two' : 'three');
  // The header switches on the column it actually gets, not the window, because
  // the page is capped at `layout.maxContentWidth` on a wide screen.
  const wideHeader = layoutWidth >= WIDE_HEADER;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);
  const [rarityGuide, setRarityGuide] = useState<Rarity | null>(null);
  const [extraFilters, setExtraFilters] = useState<
    Pick<PrintingFilters, 'rarityId' | 'language' | 'finish'>
  >({
    rarityId: 'all',
    language: 'all',
    finish: 'all',
  });

  const printings = useMemo(() => (set ? setPrintings(set.id) : []), [set]);

  // PriceCharting prices the consoles it publishes; a set with no checked
  // console page shows no estimate instead of an empty one.
  const priceGuide = set ? pricechartingGuideFor(set.id) : undefined;
  const prices = useSetPrices(set?.id ?? '', priceGuide?.slug ?? null);
  const priceMatch = useMemo(
    () => (prices.guide ? matchPriceGuide(printings, prices.guide.entries) : null),
    [printings, prices.guide],
  );
  const estimate = useMemo(() => {
    if (!priceMatch) return null;
    const owned = new Set(
      printings
        .filter((printing) => quantityFor(printing.id) > 0)
        .map((printing) => printing.id),
    );
    return estimateSetCompletion(printings, owned, priceMatch.prices);
  }, [printings, priceMatch, quantityFor]);

  // The price sort reads the same guide the estimate does, so a set without
  // one sorts by code instead of treating every card as unpriced.
  const priceCents = useMemo(() => priceMatch?.prices ?? new Map<string, number>(), [priceMatch]);

  const progress = useMemo(
    () => (set ? calcSetProgress(set.id, printings, state.inventory, set.cardCount) : null),
    [set, printings, state.inventory],
  );

  const ownedCount = useMemo(
    () => printings.filter((printing) => quantityFor(printing.id) > 0).length,
    [printings, quantityFor],
  );

  const wishlistCount = useMemo(
    () => printings.filter((printing) => isWishlisted(printing.id)).length,
    [printings, isWishlisted],
  );

  const duplicatesInSet = useMemo(
    () => printings.filter((printing) => quantityFor(printing.id) > 1).length,
    [printings, quantityFor],
  );

  const missingPrintings = useMemo(
    () => printings.filter((printing) => quantityFor(printing.id) === 0),
    [printings, quantityFor],
  );

  // Tier pills only show tiers this set actually prints, in dataset order.
  const tiers = useMemo(() => {
    const totals = new Map<string, { owned: number; total: number }>();
    for (const printing of printings) {
      const entry = totals.get(printing.rarityId) ?? { owned: 0, total: 0 };
      entry.total += 1;
      if (quantityFor(printing.id) > 0) entry.owned += 1;
      totals.set(printing.rarityId, entry);
    }
    const rows = allRarities().flatMap((rarity, index) => {
      const entry = totals.get(rarity.id);
      return entry ? [{ rarity, dot: rarityDots[index % rarityDots.length], ...entry }] : [];
    });
    // Two tiers can share a name (Secret Rare is both SR and SC), so the code
    // joins the label only where the name alone would be ambiguous.
    const perLabel = new Map<string, number>();
    for (const row of rows) {
      perLabel.set(row.rarity.label, (perLabel.get(row.rarity.label) ?? 0) + 1);
    }
    return rows.map((row) => ({
      ...row,
      label:
        (perLabel.get(row.rarity.label) ?? 0) > 1
          ? `${row.rarity.label} ${row.rarity.code}`
          : row.rarity.label,
    }));
  }, [printings, quantityFor]);

  if (!set || !progress) {
    return (
      <Screen padBottom>
        <EmptyState
          icon={SearchX}
          title="Set not found"
          message="This set is not in the active catalog. It may have been removed."
          actionLabel="Browse sets"
          onAction={() => router.replace('/explore')}
        />
      </Screen>
    );
  }

  // The set page shows the boxes its source publishes; a set with no published
  // product page shows no sealed panel instead of an empty one.
  const sealedProducts = sealedForSet(set.id);

  const filters: PrintingFilters = { ownership, ...extraFilters };
  const visible = sortPrintings(
    filterPrintings(printings, state.inventory, filters, state.wishlist),
    sort,
    allRarities().map((rarity) => rarity.id),
    priceCents,
  );

  // The gallery groups the grid by tier, each with its own progress and bulk
  // action; under a price sort the sections follow their own highest value so
  // the priciest card leads the page.
  const sections = tierSections(tiers, visible, sort, priceCents);

  // The entrance runs across the whole grid, so a long set does not restart
  // the stagger at every tier.
  const staggerFrom = new Map<string, number>();
  let staggeredSoFar = 0;
  for (const section of sections) {
    staggerFrom.set(section.rarity.id, staggeredSoFar);
    staggeredSoFar += section.printings.length;
  }

  const changeQuantity = (printingId: string, name: string, next: number) => {
    if (next === 0) {
      removeWithUndo(printingId, name);
      return;
    }
    setQuantity(printingId, next);
  };

  const own = (printingIds: string[], label?: string) => {
    setConfirmTarget(null);
    ownWithUndo(printingIds, label);
  };

  /** The tier whose inline prompt is open, if any. */
  const confirmingTier = confirmTarget?.kind === 'tier' ? confirmTarget.rarityId : null;

  const confirmIds = (() => {
    if (!confirmTarget) return [];
    if (confirmTarget.kind === 'set') return printings.map((printing) => printing.id);
    return printings
      .filter((printing) => printing.rarityId === confirmTarget.rarityId)
      .map((printing) => printing.id);
  })();

  const wishForMissing = () => {
    const ids = missingPrintings.map((printing) => printing.id);
    wishlistAll(ids);
    showToast({
      message: ids.length === 1 ? '1 card wishlisted' : `${ids.length} cards wishlisted`,
    });
  };

  const resetFilters = () => {
    setOwnership('all');
    setExtraFilters({ rarityId: 'all', language: 'all', finish: 'all' });
    setSort('code');
  };

  // The sheet holds language and finish only: rarity has its own tier pills and
  // ownership the counts bar, so its badge and reset stay inside the sheet.
  const sheetFiltersActive = extraFilters.language !== 'all' || extraFilters.finish !== 'all';

  const resetSheetFilters = () =>
    setExtraFilters((current) => ({ ...current, language: 'all', finish: 'all' }));

  const sourceNote = setSourceNote(printings);
  const release = releaseLabel(set.releaseDate, set.datePrecision);
  const cardTotal = set.cardCount ?? printings.length;
  const missing = progress.total - progress.owned;
  const complete = printings.length > 0 && ownedCount === printings.length;
  const masterLabel =
    printings.length === progress.total
      ? 'I have the master set'
      : `I have all ${printings.length} printings`;

  const counts: { value: OwnershipFilter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: printings.length },
    { value: 'owned', label: 'Owned', count: ownedCount },
    { value: 'missing', label: 'Missing', count: printings.length - ownedCount },
    { value: 'wishlist', label: 'Wishlist', count: wishlistCount },
    { value: 'duplicates', label: 'Duplicates', count: duplicatesInSet },
  ];

  const masterButton = complete ? null : (
    <Button
      label={masterLabel}
      icon={Crown}
      variant="holo"
      fullWidth={false}
      accessibilityHint="Marks every printing in this set as owned after a confirmation"
      onPress={() => setConfirmTarget({ kind: 'set' })}
    />
  );

  // The eyebrow, wave label and metadata sit beside the cover on a phone and
  // under it on a wide column, so both layouts share the same elements.
  const eyebrow = (
    <Text style={[typography.eyebrow, { color: colors.textMuted }]}>
      {edition ? `My Little Pony · ${edition.subtitle}` : 'My Little Pony'}
    </Text>
  );
  const waveLabel = (
    <Text style={[styles.heroSubtitle, { color: colors.textMuted }]}>{set.waveLabel}</Text>
  );
  const metaRow = (
    <View style={styles.metaRow}>
      {release ? <MetaItem icon={CalendarDays} text={release} /> : null}
      <MetaItem
        icon={Layers}
        text={set.cardCount ? `${set.cardCount} cards` : `${printings.length} printings`}
      />
      <MetaItem icon={Languages} text={`${languageLabel(set.language)} · ${set.region}`} />
    </View>
  );

  return (
    <Screen>
      <View style={styles.crumbs}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={6}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/explore'))}
          style={({ pressed }) => [styles.crumb, { opacity: pressed ? 0.6 : 1 }]}
        >
          <ChevronLeft size={15} color={colors.textMuted} strokeWidth={2} />
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {edition ? edition.name : 'Explore'}
          </Text>
        </Pressable>
      </View>

      <View style={[styles.header, wideHeader ? styles.headerWide : styles.headerStack]}>
        <View style={styles.cover}>
          <View style={[styles.artColumn, { width: desktop ? 220 : wideHeader ? 176 : 84 }]}>
            <Artwork
              source={setArtSource(set.id)}
              label={`${set.name} set artwork`}
              style={styles.art}
            />
          </View>
          {wideHeader ? null : (
            <View style={styles.coverMeta}>
              {eyebrow}
              {waveLabel}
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
            {set.name}
          </Text>
          {wideHeader ? waveLabel : null}
          {wideHeader ? metaRow : null}
          {set.description ? (
            <Text style={[typography.body, styles.description, { color: colors.textMuted }]}>
              {set.description}
            </Text>
          ) : null}
        </View>
      </View>

      {sourceNote ? (
        <View
          style={[styles.sourceNote, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          <Info size={14} color={colors.textMuted} strokeWidth={1.8} />
          <Text style={[typography.meta, styles.sourceNoteText, { color: colors.textMuted }]}>
            {sourceNote}
          </Text>
        </View>
      ) : null}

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
              : `${missing} still missing. A second copy never raises completion.`}
          </Text>
          {set.cardCount && set.cardCount !== printings.length ? (
            <Text style={[typography.meta, styles.summaryNote, { color: colors.textMuted }]}>
              The source lists {set.cardCount} card types; {printings.length} printings are bundled.
            </Text>
          ) : null}
          {wideHeader ? null : masterButton ? (
            <View style={styles.masterNarrow}>{masterButton}</View>
          ) : null}
        </View>
        {wideHeader ? masterButton : null}
      </View>

      {priceGuide ? (
        <PriceEstimate
          estimate={estimate}
          status={prices.status}
          checking={prices.checking}
          fetchedAt={prices.guide?.fetchedAt ?? null}
          onRefresh={prices.refresh}
        />
      ) : null}

      {confirmTarget?.kind === 'set' ? (
        <ConfirmOwn
          title={`Mark all ${printings.length} printings in ${set.name} as owned?`}
          body={`Every printing here gets one copy. Copies you already have keep their count and condition${
            progress.total > printings.length
              ? `, and the ${progress.total - printings.length} card types without a bundled printing stay unowned`
              : ''
          }.`}
          count={confirmIds.length}
          onConfirm={() => own(confirmIds)}
          onCancel={() => setConfirmTarget(null)}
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
          style={({ pressed }) => [styles.wishRow, { opacity: missingPrintings.length === 0 ? 0.5 : pressed ? 0.7 : 1 }]}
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

      {sealedProducts.length > 0 ? (
        <Panel style={styles.sealed}>
          <View style={styles.sealedHead}>
            <Text style={[typography.bodyStrong, { color: colors.text }]}>Sealed products</Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              {countLabel(sealedProducts.length, 'product')}
            </Text>
          </View>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {sealedSourceNote(sealedMeta())}
          </Text>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          {sealedProducts.map((product) => (
            <SealedRow
              key={product.id}
              product={product}
              quantity={sealedQuantityFor(product.id)}
              wishlisted={isSealedWishlisted(product.id)}
              onChangeQuantity={(next) => setSealedQuantity(product.id, next)}
              onToggleWishlist={() => toggleSealedWishlist(product.id)}
            />
          ))}
        </Panel>
      ) : null}

      <View style={styles.tierRow}>
        <Chip
          label="All tiers"
          selected={extraFilters.rarityId === 'all'}
          onPress={() => setExtraFilters((current) => ({ ...current, rarityId: 'all' }))}
        />
        {tiers.map(({ rarity, dot, owned, total, label }) => (
          <Chip
            key={rarity.id}
            label={label}
            selected={extraFilters.rarityId === rarity.id}
            dotColor={dot}
            count={`${owned}/${total}`}
            accessibilityLabel={`${label}, ${owned} of ${total} owned`}
            onPress={() => setExtraFilters((current) => ({ ...current, rarityId: rarity.id }))}
          />
        ))}
      </View>

      <SearchField
        value=""
        onPress={() => router.push('/search')}
        placeholder={`Search ${printings.length} cards`}
        accessibilityLabel={`Search this set's ${printings.length} printings`}
      />

      <View
        accessibilityRole="tablist"
        accessibilityLabel="Ownership"
        style={[styles.counts, { borderColor: colors.border }]}
      >
        {countOptions.map((option) => {
          const selected = ownership === option.value;
          const count = counts.find((entry) => entry.value === option.value)?.count ?? 0;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="tab"
              accessibilityLabel={`${option.label}, ${count} printings`}
              accessibilityState={{ selected }}
              onPress={() => setOwnership(option.value)}
              style={({ pressed }) => [
                styles.count,
                selected && { backgroundColor: colors.primaryAction },
                { opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Text
                style={[
                  typography.metaStrong,
                  styles.countLabel,
                  { color: selected ? colors.onPrimary : colors.text },
                ]}
              >
                {option.label}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  typography.meta,
                  styles.countValue,
                  { color: selected ? colors.onPrimary : colors.textMuted },
                ]}
              >
                {count}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.controlRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Filters${sheetFiltersActive ? ', active' : ''}`}
          onPress={() => setSheetOpen(true)}
          style={({ pressed }) => [
            styles.control,
            { borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Filter
            size={15}
            color={sheetFiltersActive ? colors.text : colors.textMuted}
            strokeWidth={2}
          />
          <Text style={[typography.meta, { color: colors.text }]}>Filters</Text>
        </Pressable>

        <SortControl value={sort} onChange={setSort} options={PRICE_SORT_OPTIONS} />

        {desktop ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Grid density: ${density === 'three' ? 'three' : 'two'} columns. Switch to ${density === 'three' ? 'two' : 'three'}`}
            hitSlop={4}
            onPress={toggleDensity}
            style={[styles.control, { borderColor: colors.border }]}
          >
            <SlidersHorizontal size={15} color={colors.textMuted} strokeWidth={2} />
            <Text style={[typography.meta, { color: colors.text }]}>
              {density === 'three' ? '3-up' : '2-up'}
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.countRow}>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Showing {visible.length} of {printings.length} printings
        </Text>
      </View>

      {printings.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="Card list not imported yet"
          message={
            set.cardCount
              ? `The source states ${set.cardCount} card types for this set, but no verified card codes are bundled yet.`
              : 'No verified card codes are bundled for this set yet.'
          }
          actionLabel="Back to Explore"
          onAction={() => router.replace('/explore')}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No cards match these filters"
          message="Nothing in this set fits the current ownership, rarity, wishlist or language filters."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <View
          style={styles.sections}
          onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
        >
          {sections.map((section) => {
            const percent =
              section.total > 0 ? Math.round((section.owned / section.total) * 100) : 0;
            return (
              <View key={section.rarity.id} style={styles.section}>
                <View style={styles.sectionHead}>
                  <View style={styles.sectionTitle}>
                    <RarityBadge
                      code={section.rarity.code}
                      label={section.rarity.label}
                      onPress={() => setRarityGuide(section.rarity)}
                    />
                    <Text
                      accessibilityRole="header"
                      style={[typography.section, { color: colors.text }]}
                    >
                      {section.label}
                    </Text>
                  </View>
                  <Text
                    style={[
                      typography.metaStrong,
                      styles.sectionCount,
                      { color: colors.textMuted },
                    ]}
                  >
                    {section.owned}/{section.total}
                  </Text>
                </View>
                <View style={styles.tierBarRow}>
                  <View
                    accessibilityLabel={`${section.owned} of ${section.total} ${section.label} printings owned`}
                    style={[styles.tierBar, { backgroundColor: colors.surfaceMuted }]}
                  >
                    <View
                      style={[
                        styles.tierBarFill,
                        { width: `${percent}%`, backgroundColor: colors.text },
                      ]}
                    />
                  </View>
                  {section.owned < section.total ? (
                    confirmingTier !== section.rarity.id ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Own all ${section.total} ${section.label} printings`}
                        accessibilityHint="Marks this tier's printings as owned after a confirmation"
                        hitSlop={4}
                        onPress={() =>
                          setConfirmTarget({ kind: 'tier', rarityId: section.rarity.id })
                        }
                        style={({ pressed }) => [
                          styles.ownTier,
                          { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
                        ]}
                      >
                        <ListChecks size={13} color={colors.text} strokeWidth={2} />
                        <Text style={[typography.meta, { color: colors.text }]}>
                          Own all {section.total}
                        </Text>
                      </Pressable>
                    ) : null
                  ) : (
                    <Text style={[typography.meta, { color: colors.textMuted }]}>All owned</Text>
                  )}
                </View>
                {/* The prompt opens under the tier the tap came from, so a tier
                    far down a long set never answers where the reader cannot see it. */}
                {confirmingTier === section.rarity.id ? (
                  <ConfirmOwn
                    title={`Mark all ${section.total} ${section.label} printings as owned?`}
                    body="Every printing in this tier gets one copy. Copies you already have keep their count and condition."
                    count={section.total}
                    onConfirm={() =>
                      own(
                        printings
                          .filter((printing) => printing.rarityId === section.rarity.id)
                          .map((printing) => printing.id),
                        section.label,
                      )
                    }
                    onCancel={() => setConfirmTarget(null)}
                  />
                ) : null}
                <View style={styles.grid}>
                  {section.printings.map((printing, index) => (
                    <View
                      key={printing.id}
                      style={[
                        styles.gridItem,
                        desktop ? styles.gridItemDesktop : density === 'two' && styles.gridItemWide,
                      ]}
                    >
                      <RiseIn index={(staggerFrom.get(section.rarity.id) ?? 0) + index}>
                        <CardTile
                          printing={printing}
                          density={desktop ? 'three' : density}
                          quantity={quantityFor(printing.id)}
                          wishlisted={isWishlisted(printing.id)}
                          onChangeQuantity={(next) =>
                            changeQuantity(printing.id, printing.name, next)
                          }
                          onOpen={() =>
                            router.push({ pathname: '/card/[id]', params: { id: printing.id } })
                          }
                        />
                      </RiseIn>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.footer}>
        <CatalogBadge />
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Printed codes are not globally unique, and {cardTotal === printings.length ? 'these' : 'this'}{' '}
          set&apos;s tier names follow KAYOU&apos;s product pages.
        </Text>
      </View>

      <RaritySheet
        visible={rarityGuide !== null}
        onClose={() => setRarityGuide(null)}
        rarity={rarityGuide}
        setId={set.id}
      />

      <FilterSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title="Filters">
        <FilterGroup title="Print language">
          <Chip
            label="All"
            selected={extraFilters.language === 'all'}
            onPress={() => setExtraFilters((current) => ({ ...current, language: 'all' }))}
          />
          <Chip
            label="English"
            selected={extraFilters.language === 'en'}
            onPress={() => setExtraFilters((current) => ({ ...current, language: 'en' }))}
          />
          <Chip
            label="中文"
            selected={extraFilters.language === 'zh'}
            onPress={() => setExtraFilters((current) => ({ ...current, language: 'zh' }))}
          />
        </FilterGroup>

        <FilterGroup title="Finish">
          <Chip
            label="All"
            selected={extraFilters.finish === 'all'}
            onPress={() => setExtraFilters((current) => ({ ...current, finish: 'all' }))}
          />
          <Chip
            label="Standard"
            selected={extraFilters.finish === 'standard'}
            onPress={() => setExtraFilters((current) => ({ ...current, finish: 'standard' }))}
          />
          <Chip
            label="Foil"
            selected={extraFilters.finish === 'foil'}
            onPress={() => setExtraFilters((current) => ({ ...current, finish: 'foil' }))}
          />
        </FilterGroup>

        <Button label="Done" onPress={() => setSheetOpen(false)} />
        <Button label="Reset filters" variant="ghost" onPress={resetSheetFilters} />
      </FilterSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  crumbs: {
    marginBottom: spacing.md,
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
  // the cover takes the eyebrow, wave label and metadata, and the title below it
  // gets the whole content width, so a word such as "Wonderland" stays whole.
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
  sourceNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  sourceNoteText: {
    flex: 1,
    minWidth: 0,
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
  summaryNote: {
    marginTop: 2,
  },
  masterNarrow: {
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
  sealed: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  sealedHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  sealedRow: {
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
  },
  sealedMain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  sealedArt: {
    width: 72,
  },
  sealedText: {
    flex: 1,
    gap: 3,
  },
  sealedPrice: {
    gap: 1,
    marginTop: 2,
  },
  sealedActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  wishButton: {
    width: 44,
    height: 44,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  counts: {
    flexDirection: 'row',
    alignItems: 'stretch',
    // Five labels share one row at the design size. At a large text size
    // "Duplicates" needs more than its fifth, so the tabs take their own width
    // and wrap instead of cutting the label to "Dup…".
    flexWrap: 'wrap',
    gap: 2,
    borderWidth: 1,
    borderRadius: radius.chip,
    padding: 3,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  count: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: 'auto',
    minWidth: 0,
    minHeight: 44,
    borderRadius: radius.chip,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    gap: 1,
  },
  countLabel: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0,
  },
  countValue: {
    fontSize: 11,
    lineHeight: 14,
    fontVariant: ['tabular-nums'],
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
    minHeight: 38,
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
  sections: {
    gap: spacing.xl,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  sectionCount: {
    fontVariant: ['tabular-nums'],
  },
  tierBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tierBar: {
    flex: 1,
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },
  tierBarFill: {
    height: 2,
    borderRadius: 1,
  },
  ownTier: {
    minHeight: 30,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
  gridItemDesktop: {
    width: '23.5%',
  },
  footer: {
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
});
