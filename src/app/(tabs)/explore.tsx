import { router } from 'expo-router';
import { CalendarDays, Layers, SearchX } from 'lucide-react-native';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { CardTile } from '@/components/catalog/CardTile';
import { CatalogBadge } from '@/components/catalog/CatalogBadge';
import { SetTile } from '@/components/catalog/SetTile';
import { PageHeader, SectionHeader } from '@/components/layout/Headers';
import { Screen, useScreenContentStyle } from '@/components/layout/Screen';
import { JumpChip } from '@/components/search/JumpChip';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { RiseIn } from '@/components/ui/RiseIn';
import { SearchField } from '@/components/ui/SearchField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Tag } from '@/components/ui/Tag';
import { calcSetProgress } from '@/domain/collection';
import { provenanceNote, provenanceShortLabel } from '@/domain/provenance';
import type { Language } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useJumpEntry } from '@/features/jump/jumpPalette';
import {
  allPrintings,
  allSets,
  currentCatalogMeta,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

type ExploreTab = 'sets' | 'cards';
type LanguageFilter = Language | 'all';

export default function ExploreScreen() {
  const { colors } = useTheme();
  const jumpEntry = useJumpEntry();
  const { state, preferences, quantityFor, isWishlisted, setQuantity } = useCollection();
  const [tab, setTab] = useState<ExploreTab>('sets');
  const [language, setLanguage] = useState<LanguageFilter>(preferences.language);
  const [density, setDensity] = useState<'three' | 'two'>('three');
  const { width: windowWidth } = useWindowDimensions();
  // A row height holds only for the density and width it was measured at.
  const gridKey = `${density}-${Math.round(windowWidth)}`;
  const [rowHeight, setRowHeight] = useState<{ key: string; value: number } | null>(null);
  const firstTileRef = useRef<ComponentRef<typeof View> | null>(null);
  const contentStyle = useScreenContentStyle();

  const meta = currentCatalogMeta();
  const provenance = meta?.provenance ?? null;
  const printings = useMemo(() => allPrintings(), []);
  const sets = useMemo(() => allSets(), []);

  const visiblePrintings = useMemo(
    () =>
      printings.filter(
        (printing) => language === 'all' || printing.language === language,
      ),
    [printings, language],
  );

  const columns = density === 'three' ? 3 : 2;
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
      sets.map((set) => ({
        set,
        progress: calcSetProgress(set.id, printings, state.inventory, set.cardCount),
      })),
    [sets, printings, state.inventory],
  );

  const header = (
    <>
      <PageHeader
        title="Explore"
        subtitle={`${provenanceShortLabel(provenance)} catalog · ${sets.length} sets · ${printings.length} printings`}
        right={
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Release calendar"
              accessibilityHint="Lists every set by the release month its source publishes"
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
        }
      />

      <SearchField
        value=""
        onPress={() => router.push('/search')}
        placeholder="Search codes, cards, characters"
        accessibilityLabel="Search the catalog"
      />

      <View style={styles.franchiseRow}>
        <Tag label="My Little Pony" />
        <Text style={[typography.meta, styles.franchiseNote, { color: colors.textMuted }]}>
          Only franchise in the active dataset
        </Text>
      </View>

      <SegmentedControl<ExploreTab>
        label="Explore sections"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'sets', label: 'Sets' },
          { value: 'cards', label: 'Cards' },
        ]}
      />
    </>
  );

  const footer = (
    <View style={styles.footer}>
      <CatalogBadge />
      <Text style={[typography.meta, styles.footerText, { color: colors.textMuted }]}>
        Products are not in this build; open a character from a card page.{' '}
        {provenanceNote(provenance, printings.length > 0)}
      </Text>
    </View>
  );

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
            style={[styles.gridItem, density === 'two' && styles.gridItemWide]}
            onLayout={
              index === 0
                ? (event) => applyRowHeight(event.nativeEvent.layout.height)
                : undefined
            }
          >
            <CardTile
              printing={printing}
              density={density}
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
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Grid density: ${density === 'three' ? 'three' : 'two'} columns`}
                  onPress={() => setDensity(density === 'three' ? 'two' : 'three')}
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

      <View style={styles.section}>
        <SectionHeader title="Sets" />
        <View style={styles.setList}>
          {progressBySet.map(({ set, progress }, index) => (
            <RiseIn key={set.id} index={index}>
              <SetTile
                set={set}
                progress={progress}
                onPress={() => router.push({ pathname: '/set/[id]', params: { id: set.id } })}
              />
            </RiseIn>
          ))}
        </View>
      </View>

      {footer}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  franchiseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    // The note sits beside the tag when it fits and takes its own line when it
    // does not: at 320 px with large text, squeezing it into the remaining
    // column ran it past the content edge.
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  franchiseNote: {
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    // Right-aligned where it shares the title's line, and on its own line at
    // 320 px, where the pair wraps underneath instead of squeezing the title.
    marginLeft: 'auto',
    // Capped at the row it sits in, so large system text wraps the second link
    // onto its own line instead of pushing it past the content edge.
    maxWidth: '100%',
    minWidth: 0,
    gap: spacing.xs,
  },
  headerAction: {
    minHeight: 38,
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
  section: {
    marginTop: spacing.lg,
  },
  setList: {
    gap: spacing.xs,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  density: {
    minHeight: 40,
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
  footer: {
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  footerText: {
    flexShrink: 1,
  },
});
