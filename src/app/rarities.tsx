import { router } from 'expo-router';
import { Info, SearchX } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { RarityBadge } from '@/components/catalog/RarityBadge';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { cardArtSource } from '@/domain/artwork';
import { countLabel } from '@/domain/format';
import { provenanceNote } from '@/domain/provenance';
import {
  rarityGuideLines,
  type RarityGuideLine,
  type RarityGuideRow,
} from '@/domain/rarityGuide';
import { RARITY_GUIDE_SOURCE } from '@/domain/rarityPulls';
import {
  allEditions,
  allPrintings,
  allRarities,
  allSets,
  currentCatalogMeta,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

const LINE_LABELS = {
  collectible: 'Collectible Cards',
  tcg: 'Trading Card Game',
} as const;

/**
 * Every tier in the active catalog, in the guide Shimmer reads: the title, the
 * code that each card number carries, then a section per card line and a row
 * per tier — its code and name, three fronts from the set it was printed in
 * last, how many cards and sets carry it, and the pull chance Shimmer records
 * for the tier. The order is Shimmer's own, rarest at the top; a tier its
 * guide does not list follows in the catalog's order. What you own stays on the
 * tier sheet and the set page, where it belongs to one set instead of every
 * row of the guide.
 */
export default function RaritiesScreen() {
  const { colors } = useTheme();
  const meta = currentCatalogMeta();
  const printings = useMemo(() => allPrintings(), []);
  const lines = useMemo(
    () => rarityGuideLines(allPrintings(), allRarities(), allEditions(), allSets()),
    [],
  );

  if (lines.length === 0) {
    return (
      <Screen padBottom>
        <DetailHeader title="Rarities" />
        <EmptyState
          icon={SearchX}
          title="No tiers in the active catalog"
          message="This dataset defines no rarity tier, so there is no code to explain. Load the bundled catalog to see them."
          actionLabel="Browse sets"
          onAction={() => router.replace('/explore')}
        />
      </Screen>
    );
  }

  return (
    <Screen padBottom>
      <DetailHeader />

      <Text accessibilityRole="header" style={[typography.page, { color: colors.text }]}>
        My Little Pony card rarities
      </Text>
      <Text style={[typography.body, styles.intro, { color: colors.textMuted }]}>
        Every My Little Pony rarity in the order Shimmer&apos;s rarity guide lists them,
        rarest at the top, with the pull chances it records, how many cards carry each tier and
        which sets print it; a tier its guide does not list follows in the catalog&apos;s order.
        The rarity code is part of each card number: Princess Twilight Sparkle RBE02-XR-001L5
        is an Extreme Rare (XR).
      </Text>

      <View
        style={[styles.sourceNote, { borderColor: colors.border, backgroundColor: colors.surface }]}
      >
        <Info size={14} color={colors.textMuted} strokeWidth={1.8} />
        <View style={styles.sourceText}>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {provenanceNote(meta?.provenance ?? null, printings.length > 0)}
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            A code is read inside one edition: Moon&apos;s SR is Secret Rare, while Booster
            Pack&apos;s SR is Silver Rare, so both carry a row of their own.
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {`Order and pull chances: Shimmer's rarity guide, read ${RARITY_GUIDE_SOURCE.checked}. The figures are its own pack-opening data, not KAYOU's pages, and its terms grant no reuse licence.`}
          </Text>
        </View>
      </View>

      {lines.map((line) => (
        <LineSection key={line.line} line={line} />
      ))}
    </Screen>
  );
}

function LineSection({ line }: { line: RarityGuideLine }) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[typography.section, { color: colors.text }]}>
        {LINE_LABELS[line.line]}
      </Text>
      <Text style={[typography.meta, { color: colors.textMuted }]}>
        {`${countLabel(line.rows.length, 'tier')} across ${countLabel(line.sets, 'set')}, ordered the way Shimmer's rarity guide lists them.`}
      </Text>

      <View style={styles.rows}>
        {line.rows.map((row) => (
          <RarityRow key={row.rarity.id} row={row} />
        ))}
      </View>
    </View>
  );
}

function RarityRow({ row }: { row: RarityGuideRow }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { borderColor: colors.border }]}>
      <View style={styles.rowHead}>
        <View style={styles.titleWrap}>
          <RarityBadge code={row.rarity.code} label={row.rarity.label} />
          <Text style={[typography.bodyStrong, styles.title, { color: colors.text }]}>
            {row.rarity.label}
          </Text>
        </View>

        {row.cards.length > 0 ? (
          // The strip is the tier's own cards, not a rank badge, so it carries
          // no state a screen reader needs and the counts below stay the text.
          <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.strip}>
            {row.cards.map((card, index) => (
              <Artwork
                key={card.id}
                source={cardArtSource(card.id)}
                label={card.code}
                code={card.code}
                style={[styles.thumb, index === 1 ? styles.thumbMedium : index === 2 ? styles.thumbLarge : null]}
              />
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.facts}>
        <View style={styles.fact}>
          <Text style={[typography.meta, styles.factLabel, { color: colors.textMuted }]}>
            Cards
          </Text>
          <Text style={[typography.bodyStrong, styles.factValue, { color: colors.text }]}>
            {`${row.printings} in ${countLabel(row.sets, 'set')}`}
          </Text>
        </View>
        {row.pull ? (
          <View style={styles.fact}>
            <Text style={[typography.meta, styles.factLabel, { color: colors.textMuted }]}>
              Pull chance
            </Text>
            <Text style={[typography.body, styles.factValue, { color: colors.text }]}>
              {`${row.pull} for any ${row.rarity.code}${
                row.pullMeasuredIn ? `, in ${row.pullMeasuredIn}` : ''
              }`}
            </Text>
          </View>
        ) : null}
        <View style={styles.fact}>
          <Text style={[typography.meta, styles.factLabel, { color: colors.textMuted }]}>
            Last printed
          </Text>
          <Text style={[typography.body, styles.factValue, { color: colors.text }]}>
            {row.lastSet
              ? `${row.edition.name} · ${row.lastSet.name}`
              : `No recorded month in ${row.edition.name}`}
          </Text>
        </View>
      </View>

      {row.aliases.map((alias) => (
        <Text key={alias.name} style={[typography.meta, { color: colors.textMuted }]}>
          {`Also called ${alias.name} in ${alias.where}.`}
        </Text>
      ))}

      {row.unnamedIn.length > 0 ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {`Not named in ${row.unnamedIn.join(', ')}: KAYOU's site gives no name for it there.`}
        </Text>
      ) : null}

      {row.sharedWith.length > 0 ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {`${row.rarity.code} and ${row.sharedWith.join(', ')} are both ${row.rarity.label} in this edition.`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  sourceNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
    marginBottom: spacing.lg,
  },
  sourceText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  section: {
    gap: 2,
    marginBottom: spacing.md,
  },
  rows: {
    marginTop: spacing.xs,
  },
  row: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
    rowGap: spacing.xs,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: spacing.xs,
    rowGap: 2,
    flexShrink: 1,
  },
  title: {
    flexShrink: 1,
    fontSize: 16,
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
  },
  thumb: {
    width: 34,
    height: 47,
  },
  thumbMedium: {
    width: 42,
    height: 58,
  },
  thumbLarge: {
    width: 48,
    height: 67,
  },
  facts: {
    gap: 4,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  factLabel: {
    width: 92,
  },
  factValue: {
    flex: 1,
    minWidth: 0,
    fontSize: 13.5,
  },
});
