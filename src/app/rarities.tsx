import { router } from 'expo-router';
import { Info, SearchX } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { RarityBadge } from '@/components/catalog/RarityBadge';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { countLabel } from '@/domain/format';
import { provenanceNote } from '@/domain/provenance';
import { rarityGuide } from '@/domain/rarityGuide';
import {
  allEditions,
  allPrintings,
  allRarities,
  currentCatalogMeta,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

/**
 * What every tier code in the active catalog means, filed under the edition it
 * is read in. The counts come from the bundled printings, so the guide answers
 * "what is this tier and how much of the catalog prints it" without claiming a
 * pull rate the catalog does not carry. What you own stays on the tier sheet
 * and the set page, where it belongs to one set instead of all 64 rows.
 */
export default function RaritiesScreen() {
  const { colors } = useTheme();
  const meta = currentCatalogMeta();
  const printings = useMemo(() => allPrintings(), []);
  const groups = useMemo(() => rarityGuide(printings, allRarities(), allEditions()), [printings]);

  const tiers = groups.reduce((total, group) => total + group.tiers.length, 0);

  if (groups.length === 0) {
    return (
      <Screen padBottom>
        <DetailHeader title="Rarity guide" />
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
      <DetailHeader
        title="Rarity guide"
        subtitle={`${countLabel(tiers, 'tier')} in ${countLabel(groups.length, 'edition')}`}
      />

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
            Pack&apos;s SR is Silver Rare. No pull rate is bundled with this catalog, so none is
            shown.
          </Text>
        </View>
      </View>

      {groups.map((group) => (
        <View key={group.edition.id} style={styles.group}>
          <View style={styles.groupHead}>
            <Text accessibilityRole="header" style={[typography.section, { color: colors.text }]}>
              {group.edition.name}
            </Text>
            <Text style={[typography.meta, styles.groupCount, { color: colors.textMuted }]}>
              {countLabel(group.tiers.length, 'tier')}
            </Text>
          </View>

          {group.tiers.map((tier) => (
            <View
              key={tier.rarity.id}
              style={[
                styles.row,
                { borderColor: colors.border, backgroundColor: colors.surface },
              ]}
            >
              <View style={styles.rowTitle}>
                <RarityBadge code={tier.rarity.code} label={tier.rarity.label} />
                <Text style={[typography.bodyStrong, styles.rowLabel, { color: colors.text }]}>
                  {tier.rarity.label}
                </Text>
              </View>
              <Text style={[typography.meta, { color: colors.textMuted }]}>
                {`${countLabel(tier.printings, 'printing')} in ${countLabel(tier.sets, 'set')}`}
              </Text>
              {tier.sharedWith.length > 0 ? (
                <Text style={[typography.meta, { color: colors.textMuted }]}>
                  {`${tier.rarity.code} and ${tier.sharedWith.join(', ')} are both ${
                    tier.rarity.label
                  } in this edition.`}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ))}

    </Screen>
  );
}

const styles = StyleSheet.create({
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
  group: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  groupHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  groupCount: {
    fontVariant: ['tabular-nums'],
  },
  row: {
    gap: 3,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
  },
  rowTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: spacing.xs,
    rowGap: 2,
  },
  rowLabel: {
    flexShrink: 1,
  },
});
