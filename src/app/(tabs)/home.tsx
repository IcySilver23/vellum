import { router } from 'expo-router';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Copy,
  Settings as SettingsIcon,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { FlipSurface, type FlipSide } from '@/components/catalog/FlipSurface';
import { CatalogBadge } from '@/components/catalog/CatalogBadge';
import { RarityBadge } from '@/components/catalog/RarityBadge';
import { SeriesTile } from '@/components/catalog/SeriesTile';
import { SectionHeader, Wordmark } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Panel, Stat } from '@/components/ui/Panel';
import { RiseIn } from '@/components/ui/RiseIn';
import { SearchField } from '@/components/ui/SearchField';
import { cardArtSource, cardBackArtSource, setArtSource } from '@/domain/artwork';
import { calcSeriesProgress, collectionSummary } from '@/domain/collection';
import { setTitle } from '@/domain/labels';
import { sealedArtSource } from '@/domain/sealedArtwork';
import { dailySpotlight } from '@/domain/spotlight';
import { useCollection } from '@/features/collection/CollectionProvider';
import { staticRelease } from '@/features/release/siteMode';
import { desktopContentWidth, useDesktopLayout } from '@/hooks/useDesktopLayout';
import { useLocalDay } from '@/hooks/useLocalDay';
import {
  allFranchises,
  allPrintings,
  allRarities,
  allSets,
  findEdition,
  findSet,
  getRarity,
  setsForFranchise,
} from '@/repositories/catalogRepository';
import { sealedForSet } from '@/repositories/sealedStore';
import { useTheme } from '@/theme/ThemeProvider';
import { holo, layout, radius, spacing, typography } from '@/theme/tokens';

/** Content width at which the start panel keeps its packaging photo beside the text. */
const SHOW_PACKAGING = 360;

/** Content width below which the start button names only the set, so it stays one line. */
const SHORT_START_LABEL = 340;

export default function HomeScreen() {
  const { colors } = useTheme();
  const { state } = useCollection();
  const desktop = useDesktopLayout();
  const { width } = useWindowDimensions();
  const contentWidth = desktop
    ? desktopContentWidth(width)
    : Math.min(width, layout.maxContentWidth) - layout.gutter * 2;

  const printings = useMemo(() => allPrintings(), []);
  const sets = useMemo(() => allSets(), []);

  const summary = useMemo(() => collectionSummary(state, printings), [state, printings]);
  // Home browses by series: the dataset holds one today (My Little Pony), and a
  // series row stands in for the list of every set inside it.
  const seriesRows = useMemo(
    () =>
      allFranchises().map((series) => {
        const seriesSets = setsForFranchise(series.id);
        return {
          series,
          setCount: seriesSets.length,
          progress: calcSeriesProgress(seriesSets, printings, state.inventory),
        };
      }),
    [printings, state.inventory],
  );

  const [side, setSide] = useState<FlipSide>('front');

  // The spotlight is one high-rarity card a day: the local day seeds the draw,
  // so it stays put until midnight and needs nothing saved on the device.
  const day = useLocalDay();
  const spotlight = useMemo(
    () => dailySpotlight(printings, allRarities(), day),
    [printings, day],
  );

  const spotlightRarity = spotlight ? getRarity(spotlight.rarityId) : undefined;
  const spotlightSet = spotlight ? findSet(spotlight.setId) : undefined;
  const spotlightOrigin = spotlightSet
    ? setTitle(spotlightSet, findEdition(spotlightSet.editionId))
    : null;
  const spotlightBack = spotlight ? cardBackArtSource(spotlight.id) : undefined;
  const spotlightWidth = desktop ? 280 : Math.min(contentWidth * 0.62, 260);

  // The start panel opens the set the daily card is from, so the link under
  // the spotlight starts a collector on the series they already see; with no
  // chase card in the catalog it falls back to the newest dated set.
  const startSet = useMemo(() => {
    if (spotlightSet) return spotlightSet;
    const dated = sets.filter((set) => set.releaseDate);
    if (dated.length === 0) return sets[0] ?? null;
    return dated.reduce((latest, set) =>
      (set.releaseDate as string) > (latest.releaseDate as string) ? set : latest,
    );
  }, [spotlightSet, sets]);

  const startTitle = startSet
    ? setTitle(startSet, findEdition(startSet.editionId))
    : 'Browse the catalog';

  // At 320 the full edition · set label would wrap onto two lines, so the button
  // names only the set there; the note above still spells out the whole title.
  const startLabel =
    startSet && contentWidth < SHORT_START_LABEL ? `Open ${startSet.name}` : startTitle;

  // The panel shows the set's own packaging photo when the sealed dataset has
  // one, and the set's artwork when it does not.
  const startProduct = startSet
    ? (sealedForSet(startSet.id).find((product) => sealedArtSource(product.id)) ?? null)
    : null;
  const startArt = !startSet
    ? undefined
    : startProduct
      ? sealedArtSource(startProduct.id)
      : setArtSource(startSet.id);
  const missing = printings.length - summary.uniquePrintings;

  return (
    <Screen>
      {desktop ? (
        <View style={styles.desktopHeader}>
          <View style={styles.desktopSearch}>
            <SearchField
              value=""
              onPress={() => router.push('/search')}
              placeholder="Search codes, cards, characters"
              accessibilityLabel="Search the catalog"
              testID="home-search"
            />
          </View>
          <View style={styles.desktopHeaderActions}>
            <CatalogBadge />
            <IconButton
              icon={SettingsIcon}
              label="Settings"
              onPress={() => router.push('/settings')}
            />
          </View>
        </View>
      ) : (
        <>
          <View style={styles.topBar}>
            <Wordmark />
            <View style={styles.topActions}>
              <CatalogBadge />
              <IconButton
                icon={SettingsIcon}
                label="Settings"
                onPress={() => router.push('/settings')}
              />
            </View>
          </View>

          <SearchField
            value=""
            onPress={() => router.push('/search')}
            placeholder="Search codes, cards, characters"
            accessibilityLabel="Search the catalog"
            testID="home-search"
          />
        </>
      )}

      <View style={desktop ? styles.heroRowDesktop : undefined}>
        <View style={desktop ? styles.heroColumnDesktop : undefined}>
          {/* The hero: one long serif line, the app's single rainbow accent under
              its last words, and the numbers a collector opens the app for. */}
          <View style={styles.hero}>
            <Text style={[typography.eyebrow, { color: colors.textMuted }]}>
              My Little Pony
            </Text>
            <Text
              accessibilityRole="header"
              style={[
                typography.display,
                styles.heroTitle,
                desktop && styles.heroTitleDesktop,
                { color: colors.text },
              ]}
            >
              {'Track your\nKayou cards.'}
            </Text>
            <View
              accessible={false}
              importantForAccessibility="no"
              style={styles.rainbow}
            >
              {holo.stops.map((stop) => (
                <View key={stop} style={[styles.rainbowStop, { backgroundColor: stop }]} />
              ))}
            </View>
            <Text
              style={[typography.body, desktop && styles.heroBodyDesktop, { color: colors.textMuted }]}
            >
              Check off every Kayou card you pull and see what&apos;s left to find in each set.
            </Text>
            <Panel tone="muted" style={styles.heroStats}>
              <Stat style={styles.heroStat} label="Collected" value={summary.totalCards} />
              <View style={[styles.heroStatDivider, { backgroundColor: colors.border }]} />
              <Stat style={styles.heroStat} label="Unique" value={summary.uniquePrintings} />
              <View style={[styles.heroStatDivider, { backgroundColor: colors.border }]} />
              <Stat style={styles.heroStat} label="To find" value={missing} />
            </Panel>
          </View>

          {summary.duplicateCopies > 0 ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${summary.duplicateCopies} duplicate ${summary.duplicateCopies === 1 ? 'copy' : 'copies'}. Review them`}
          onPress={() => router.push('/collection/duplicates')}
          style={({ pressed }) => [
            styles.duplicateRow,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Copy size={16} color={colors.text} strokeWidth={2} />
          <Text style={[typography.meta, styles.duplicateText, { color: colors.text }]}>
            {summary.duplicateCopies} duplicate{' '}
            {summary.duplicateCopies === 1 ? 'copy' : 'copies'} to sort
          </Text>
          <ArrowUpRight size={15} color={colors.textMuted} strokeWidth={2} />
        </Pressable>
      ) : null}

      <Panel style={styles.start}>
        <View style={styles.startRow}>
          <View style={styles.startBody}>
            <Text style={[typography.section, { color: colors.text }]}>
              Start with a series
            </Text>
            <Text style={[typography.meta, styles.startNote, { color: colors.textMuted }]}>
              Open {startTitle} and tap each card as you pull it.
            </Text>
          </View>
          {startArt && contentWidth >= SHOW_PACKAGING ? (
            <View style={styles.startArt}>
              <Artwork
                source={startArt}
                label={`${startTitle} packaging`}
                kind="product"
              />
            </View>
          ) : null}
        </View>
        <Button
          label={startLabel}
          icon={ArrowRight}
          accessibilityHint="Opens that set's checklist"
          onPress={() =>
            startSet
              ? router.push({ pathname: '/set/[id]', params: { id: startSet.id } })
              : router.push('/explore')
          }
        />
      </Panel>
        </View>

      {spotlight ? (
        <View
          style={[
            styles.spotlight,
            desktop && [
              styles.spotlightDesktop,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ],
          ]}
        >
          <View style={[styles.spotlightFace, { width: spotlightWidth }]}>
            <FlipSurface
              front={cardArtSource(spotlight.id)}
              back={spotlightBack}
              label={`${spotlight.name}, ${spotlight.code}`}
              code={spotlight.code}
              side={side}
              onSideChange={setSide}
              tilt
              faceRadius={radius.panel}
              onOpen={() =>
                router.push({ pathname: '/card/[id]', params: { id: spotlight.id } })
              }
              openHint="Opens the card details"
              style={styles.spotlightCard}
            />
          </View>
          {spotlightBack ? (
            <View
              style={[
                styles.spinHint,
                { borderColor: colors.border, backgroundColor: colors.surface },
              ]}
            >
              <ArrowLeftRight size={13} color={colors.textMuted} strokeWidth={2} />
              <Text style={[typography.meta, { color: colors.textMuted }]}>
                {Platform.OS === 'web' ? 'Drag to spin' : 'Tap to flip'}
              </Text>
            </View>
          ) : null}
          <Text
            style={[typography.eyebrow, styles.spotlightEyebrow, { color: colors.textMuted }]}
          >
            Daily spotlight
          </Text>
          <Text style={[typography.section, styles.spotlightName, { color: colors.text }]}>
            {spotlight.name}
          </Text>
          <View style={styles.spotlightMeta}>
            {spotlightRarity ? (
              <RarityBadge code={spotlightRarity.code} label={spotlightRarity.label} />
            ) : null}
            {spotlightOrigin ? (
              <Text style={[typography.meta, { color: colors.textMuted }]}>
                {spotlightOrigin}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}
      </View>

      <SectionHeader title="Browse by series" />
      <View style={[styles.tileList, desktop && styles.tileListDesktop]}>
        {seriesRows.map(({ series, setCount, progress }, index) => (
          <RiseIn key={series.id} index={index}>
            <SeriesTile
              series={series}
              setCount={setCount}
              progress={progress}
              onPress={() =>
                router.push({ pathname: '/series/[id]', params: { id: series.id } })
              }
            />
          </RiseIn>
        ))}
      </View>

      <Text style={[typography.meta, styles.footerNote, { color: colors.textMuted }]}>
        {staticRelease()
          ? 'Release dates follow the dataset source and keep their precision.'
          : 'Open a card page to check recent eBay sold prices through The Card API. Release dates follow the dataset source and keep their precision.'}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // The wordmark, the catalog badge and settings do not fit one 320 px row, so
    // the badge and settings drop to a second row instead of clipping.
    flexWrap: 'wrap',
    rowGap: spacing.xs,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  topActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xs,
    // Right-aligned on either row: beside the wordmark, or alone under it. The
    // width cap lets the badge wrap its words at a large system text size
    // instead of running past the content edge.
    marginLeft: 'auto',
    maxWidth: '100%',
    minWidth: 0,
  },
  desktopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  desktopSearch: {
    flex: 1,
    maxWidth: 480,
    minWidth: 0,
  },
  desktopHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginLeft: 'auto',
  },
  heroRowDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xl,
    marginBottom: spacing.xl,
  },
  heroColumnDesktop: {
    flex: 1,
    minWidth: 0,
  },
  heroTitleDesktop: {
    fontSize: 52,
    lineHeight: 56,
    letterSpacing: -1.6,
  },
  heroBodyDesktop: {
    maxWidth: 480,
  },
  spotlightDesktop: {
    width: '36%',
    minWidth: 300,
    maxWidth: 440,
    borderWidth: 1,
    borderRadius: radius.panel,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    marginBottom: 0,
  },
  tileListDesktop: {
    maxWidth: 680,
    marginBottom: spacing.xl,
  },
  hero: {
    gap: spacing.xxs,
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  heroTitle: {
    marginTop: spacing.xs,
  },
  // The one rainbow accent per screen, built from the app's own tier pastels.
  rainbow: {
    flexDirection: 'row',
    height: 4,
    width: '58%',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  rainbowStop: {
    flex: 1,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  heroStat: {
    flex: 1,
    minWidth: 0,
  },
  heroStatDivider: {
    width: StyleSheet.hairlineWidth,
    marginHorizontal: spacing.sm,
  },
  duplicateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.button,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    minHeight: 44,
  },
  duplicateText: {
    flex: 1,
  },
  start: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  startRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  startBody: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  startNote: {
    flexShrink: 1,
  },
  startArt: {
    width: 104,
    flexShrink: 0,
  },
  spotlight: {
    alignItems: 'center',
    gap: spacing.xxs,
    marginBottom: spacing.xl,
  },
  spotlightFace: {
    alignSelf: 'center',
  },
  spotlightCard: {
    width: '100%',
    aspectRatio: 5 / 7,
  },
  spinHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: radius.button,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  spotlightEyebrow: {
    marginTop: spacing.xxs,
  },
  spotlightName: {
    marginTop: 2,
  },
  spotlightMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  tileList: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  footerNote: {
    flexShrink: 1,
  },
});
