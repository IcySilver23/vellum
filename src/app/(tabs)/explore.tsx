import { router } from 'expo-router';
import { CalendarDays, Layers, SearchX } from 'lucide-react-native';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { CardTile } from '@/components/catalog/CardTile';
import { CatalogBadge } from '@/components/catalog/CatalogBadge';
import { EditionSection } from '@/components/catalog/EditionSection';
import { LineChips } from '@/components/catalog/LineChips';
import { CharacterIndex } from '@/components/characters/CharacterIndex';
import { PageHeader, SectionHeader } from '@/components/layout/Headers';
import { Screen, useScreenContentStyle } from '@/components/layout/Screen';
import { JumpChip } from '@/components/search/JumpChip';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { RiseIn } from '@/components/ui/RiseIn';
import { SearchField } from '@/components/ui/SearchField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { calcSetProgress } from '@/domain/collection';
import { countLabel } from '@/domain/format';
import { provenanceNote, provenanceShortLabel } from '@/domain/provenance';
import { editionGroups } from '@/domain/releases';
import type { CatalogLine, Language, SetRecord } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useJumpEntry } from '@/features/jump/jumpPalette';
import { desktopContentWidth, useDesktopLayout } from '@/hooks/useDesktopLayout';
import {
  allEditions,
  allPrintings,
  allSets,
  currentCatalogMeta,
  findEdition,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing, typography } from '@/theme/tokens';

type ExploreTab = 'sets' | 'characters' | 'cards';
type LanguageFilter = Language | 'all';

const exploreSections = [
  { value: 'sets', label: 'Sets' },
  { value: 'characters', label: 'Characters' },
  { value: 'cards', label: 'Cards' },
] as const satisfies readonly { value: ExploreTab; label: string }[];

function ExploreSections({
  value,
  onChange,
}: {
  value: ExploreTab;
  onChange(value: ExploreTab): void;
}) {
  return (
    <View testID="explore-sections" style={styles.sections}>
      <SegmentedControl
        options={exploreSections}
        value={value}
        onChange={onChange}
        label="Explore sections"
        testID="explore-section"
      />
    </View>
  );
}

export default function ExploreScreen() {
  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  const jumpEntry = useJumpEntry();
  const { state, preferences, quantityFor, isWishlisted, setQuantity } = useCollection();
  const [tab, setTab] = useState<ExploreTab>('sets');
  const [line, setLine] = useState<CatalogLine>('collectible');
  const [language, setLanguage] = useState<LanguageFilter>(preferences.language);
  const [densityOverride, setDensityOverride] = useState<'three' | 'two' | null>(null);
  const { width: windowWidth, fontScale } = useWindowDimensions();
  // Three across needs roughly 340 pt of content width for a readable code and
  // a 36 pt stepper, the same rule the set page uses; below that the cards go
  // two across rather than cutting the code to "MLPME01-R-…". A large system
  // text size takes that room, so the column is read in units of the reader's
  // text size; the web build reports a scale of 1.
  const contentWidth = desktop
    ? desktopContentWidth(windowWidth)
    : Math.min(windowWidth, layout.maxContentWidth) - layout.gutter * 2;
  const density: 'three' | 'two' = desktop
    ? 'three'
    : (densityOverride ?? (contentWidth / fontScale < 340 ? 'two' : 'three'));
  // A row height holds only for the density and width it was measured at.
  const gridKey = `${desktop ? 'desktop' : 'mobile'}-${density}-${Math.round(windowWidth)}`;
  const [rowHeight, setRowHeight] = useState<{ key: string; value: number } | null>(null);
  const firstTileRef = useRef<ComponentRef<typeof View> | null>(null);
  const contentStyle = useScreenContentStyle();

  const meta = currentCatalogMeta();
  const provenance = meta?.provenance ?? null;
  const printings = useMemo(() => allPrintings(), []);
  const sets = useMemo(() => allSets(), []);

  // Each set's line is the one its edition records, so the split needs no
  // second list of edition ids here.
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

  const languageSets = useMemo(
    () => lineSets.filter((set) => language === 'all' || set.language === language),
    [lineSets, language],
  );

  const linePrintings = useMemo(
    () => printings.filter((printing) => lineBySet.get(printing.setId) === line),
    [printings, lineBySet, line],
  );

  const visiblePrintings = useMemo(
    () =>
      linePrintings.filter(
        (printing) => language === 'all' || printing.language === language,
      ),
    [linePrintings, language],
  );

  const columns = desktop ? 4 : density === 'three' ? 3 : 2;
  const rowPitch = rowHeight?.key === gridKey ? rowHeight.value : null;

  /** Keep the row height the rendered tile reports, not a style-time guess. */
  const applyRowHeight = (height: number, replace = false) => {
    if (!(height > 0)) return;
    const next = Math.round(height) + spacing.lg;
    setRowHeight((current) => {
      if (current?.key === gridKey) {
        if (current.value === next) return current;
        // A bigger reading wins until the settled re-measure replaces it.
        if (current.value > next && !replace) return current;
      }
      return { key: gridKey, value: next };
    });
  };

  useEffect(() => {
    // The first layout can run before the artwork's aspect ratio resolves (and
    // larger system text changes the chrome), so re-measure once it has.
    const timer = setTimeout(() => {
      firstTileRef.current?.measure((_x: number, _y: number, width: number, height: number) => {
        if (width > 0) applyRowHeight(height, true);
      });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridKey]);

  const progressBySet = useMemo(
    () =>
      new Map(
        languageSets.map((set) => [
          set.id,
          calcSetProgress(set.id, printings, state.inventory, set.cardCount),
        ]),
      ),
    [languageSets, printings, state.inventory],
  );

  const progressForSet = (set: SetRecord) =>
    progressBySet.get(set.id) ??
    calcSetProgress(set.id, printings, state.inventory, set.cardCount);

  const groups = useMemo(() => editionGroups(languageSets, allEditions()), [languageSets]);

  // Characters span both lines and languages, so their header keeps the whole
  // catalog; the set and card views count the selected line and language only.
  const headerSets = tab === 'characters' ? sets : languageSets;
  const headerPrintings = tab === 'characters' ? printings : visiblePrintings;

  const header = (
    <>
      <PageHeader
        title="Explore"
        subtitle={`${provenanceShortLabel(provenance)} catalog · ${countLabel(headerSets.length, 'set')} · ${countLabel(headerPrintings.length, 'printing')}`}
      />

      {/* Catalog references sit in their own left-aligned row under the title,
          so they no longer wrap right-aligned between the title and subtitle. */}
      <View style={styles.headerActions}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Release calendar"
          accessibilityHint="Lists every set by the release month its source publishes"
          hitSlop={4}
          onPress={() => router.push('/releases')}
          style={({ pressed }) => [
            styles.headerAction,
            {
              borderColor: colors.border,
              backgroundColor: colors.surface,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <CalendarDays size={15} color={colors.text} strokeWidth={2} />
          <Text style={[typography.meta, styles.headerActionLabel, { color: colors.text }]}>
            Releases
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Rarity guide"
          accessibilityHint="Lists every tier code by the edition it is read in"
          hitSlop={4}
          onPress={() => router.push('/rarities')}
          style={({ pressed }) => [
            styles.headerAction,
            {
              borderColor: colors.border,
              backgroundColor: colors.surface,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Layers size={15} color={colors.text} strokeWidth={2} />
          <Text style={[typography.meta, styles.headerActionLabel, { color: colors.text }]}>
            Rarities
          </Text>
        </Pressable>

        {/* The palette's floating pill needs window margin it does not have
            here, so on a narrow window this chip is its entry point. */}
        {jumpEntry.narrow ? <JumpChip testID="jump-palette-header" /> : null}
      </View>

      {tab === 'characters' ? null : (
        <SearchField
          value=""
          onPress={() => router.push('/search')}
          placeholder="Search codes, cards, characters"
          accessibilityLabel="Search the catalog"
          testID="catalog-search"
        />
      )}

      <ExploreSections value={tab} onChange={setTab} />

      {tab === 'characters' ? null : (
        <LineChips
          value={line}
          onChange={setLine}
          testID="explore-line"
          style={styles.lines}
        />
      )}

      {tab === 'sets' ? (
        <View
          role="group"
          accessibilityLabel="Set language"
          testID="explore-language-group"
          style={styles.languageRow}
        >
          <Chip
            label="All"
            selected={language === 'all'}
            accessibilityRole="togglebutton"
            testID="explore-language-all"
            onPress={() => setLanguage('all')}
          />
          <Chip
            label="English"
            selected={language === 'en'}
            accessibilityRole="togglebutton"
            testID="explore-language-en"
            onPress={() => setLanguage('en')}
          />
          <Chip
            label="中文"
            selected={language === 'zh'}
            accessibilityRole="togglebutton"
            testID="explore-language-zh"
            onPress={() => setLanguage('zh')}
          />
        </View>
      ) : null}

      {tab === 'characters' ? (
        <View style={styles.section}>
          <SectionHeader
            title="Characters"
            action={
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Full character index"
                testID="characters-full-index"
                hitSlop={4}
                onPress={() => router.push('/characters')}
                style={({ pressed }) => [
                  styles.sectionAction,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surface,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[typography.meta, { color: colors.text }]}>
                  Full index
                </Text>
              </Pressable>
            }
          />
        </View>
      ) : null}
    </>
  );

  const footer = (
    <View style={styles.footer}>
      <CatalogBadge />
      <Text style={[typography.meta, styles.footerText, { color: colors.textMuted }]}>
        Characters open from any card page. {provenanceNote(provenance, printings.length > 0)}
      </Text>
    </View>
  );

  // The character index keeps its own virtualized list so it can share the route's
  // search, ownership filter and fixed row pitch.
  if (tab === 'characters') {
    return (
      <CharacterIndex
        top={() => header}
        onBrowseSets={() => setTab('sets')}
      />
    );
  }

  // The Cards view is its own virtualized list: the header and footer are list
  // components, so only the tiles near the viewport are mounted.
  if (tab === 'cards') {
    return (
      <FlatList
        key={gridKey}
        style={[styles.fill, { backgroundColor: colors.background }]}
        contentContainerStyle={contentStyle}
        data={visiblePrintings}
        extraData={state.inventory}
        keyExtractor={(printing) => printing.id}
        numColumns={columns}
        columnWrapperStyle={styles.gridRow}
        getItemLayout={
          rowPitch
            ? (_data, index) => ({
                // With numColumns, FlatList numbers rows, not individual tiles.
                length: rowPitch,
                offset: rowPitch * index,
                index,
              })
            : undefined
        }
        renderItem={({ item: printing, index }) => (
          <View
            ref={index === 0 ? firstTileRef : undefined}
            style={[
              styles.gridItem,
              desktop ? styles.gridItemDesktop : density === 'two' && styles.gridItemWide,
            ]}
            onLayout={
              index === 0
                ? (event) => applyRowHeight(event.nativeEvent.layout.height)
                : undefined
            }
          >
            <CardTile
              printing={printing}
              density={desktop ? 'three' : density}
              quantity={quantityFor(printing.id)}
              wishlisted={isWishlisted(printing.id)}
              onChangeQuantity={(next) => setQuantity(printing.id, next)}
              onOpen={() => router.push({ pathname: '/card/[id]', params: { id: printing.id } })}
            />
          </View>
        )}
        ListHeaderComponent={
          <View>
            {header}
            <View style={styles.section}>
              <SectionHeader title="Printings" />
              <View style={styles.filterRow}>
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
                {desktop ? null : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Grid density: ${density === 'three' ? 'three' : 'two'} columns`}
                    onPress={() => setDensityOverride(density === 'three' ? 'two' : 'three')}
                    hitSlop={4}
                    style={[
                      styles.density,
                      { borderColor: colors.border, backgroundColor: colors.surface },
                    ]}
                  >
                    <Text style={[typography.meta, { color: colors.text }]}>
                      {density === 'three' ? '3-up' : '2-up'}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          printings.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Card list not imported yet"
              message="The active dataset has sets and card counts, but no verified card codes yet."
              actionLabel="Browse sets"
              onAction={() => setTab('sets')}
            />
          ) : (
            <EmptyState
              icon={SearchX}
              title="No printings in this language"
              message="No printing in the active dataset uses that language. Clear the filter to see everything."
              actionLabel="Show all languages"
              onAction={() => setLanguage('all')}
            />
          )
        }
        ListFooterComponent={footer}
        initialNumToRender={18}
        maxToRenderPerBatch={18}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    );
  }

  return (
    <Screen>
      {header}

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
        <View style={styles.editions}>
          <EmptyState
            icon={SearchX}
            title="No sets in this language"
            message="No set on this line uses that language. Clear the filter to see every set."
            actionLabel="Show all languages"
            onAction={() => setLanguage('all')}
          />
        </View>
      )}

      {footer}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  headerAction: {
    minHeight: 40,
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headerActionLabel: {
    flexShrink: 1,
  },
  sections: {
    marginTop: spacing.md,
  },
  lines: {
    marginTop: spacing.xs,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionAction: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  languageRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  editions: {
    gap: spacing.xl,
    marginTop: spacing.xl,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  density: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.chip,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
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
  footerText: {
    flexShrink: 1,
  },
});
