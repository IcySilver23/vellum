import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { RarityBadge } from '@/components/catalog/RarityBadge';
import { Button } from '@/components/ui/Button';
import { FilterSheet } from '@/components/ui/FilterSheet';
import { Stat } from '@/components/ui/Panel';
import type { Rarity } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import { allPrintings, allRarities, findSet } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

interface RaritySheetProps {
  visible: boolean;
  onClose(): void;
  rarity: Rarity | null;
  /** The set whose card or section opened the sheet; counts stay inside it. */
  setId?: string;
}

/**
 * What a tier code means in the set it is printed in: its name, how many
 * printings carry it, how many the collector owns, and the caveat that keeps
 * the letters from being read as a measure of rarity across sets. Counts come
 * from the bundled set the tier belongs to, so the sheet answers where the
 * code was tapped.
 */
export function RaritySheet({ visible, onClose, rarity, setId }: RaritySheetProps) {
  const { colors } = useTheme();
  const { quantityFor } = useCollection();

  if (!rarity) return null;

  // A rarity's scope is its edition, and one tier record can serve several
  // sets, so both the counts and the naming below stay inside the set that was
  // tapped rather than following the rarity id alone.
  const set = setId ? findSet(setId) : undefined;
  const printings = allPrintings().filter(
    (printing) => printing.rarityId === rarity.id && (!setId || printing.setId === setId),
  );
  const owned = printings.filter((printing) => quantityFor(printing.id) > 0).length;
  // Two codes can share one name in a set (Moon prints SR and SC as Secret
  // Rare), so the sheet names the sibling instead of leaving the duplicate
  // looking like a mistake. Only tiers that set actually prints count.
  const tierIdsInSet = new Set(
    setId
      ? allPrintings()
          .filter((printing) => printing.setId === setId)
          .map((printing) => printing.rarityId)
      : printings.map((printing) => printing.rarityId),
  );
  const sharedWith = allRarities()
    .filter(
      (candidate) =>
        candidate.id !== rarity.id &&
        candidate.label === rarity.label &&
        tierIdsInSet.has(candidate.id),
    )
    .map((candidate) => candidate.code);

  return (
    <FilterSheet visible={visible} onClose={onClose} title={rarity.label}>
      <View style={styles.head}>
        <RarityBadge code={rarity.code} label={rarity.label} />
        <Text style={[typography.meta, styles.scope, { color: colors.textMuted }]}>
          {set ? `Tier code in ${set.name}` : 'Tier code'}
        </Text>
      </View>

      <Text style={[typography.body, { color: colors.text }]}>{rarity.description}</Text>

      <View style={[styles.stats, { borderColor: colors.border }]}>
        <Stat label="Code" value={rarity.code} />
        <Stat label="Printings" value={printings.length} />
        <Stat label="You own" value={owned} />
      </View>

      <Text style={[typography.meta, { color: colors.textMuted }]}>
        {sharedWith.length > 0
          ? `In this set, ${rarity.code} and ${sharedWith.join(', ')} share the name ${rarity.label}. `
          : ''}
        A tier code is read within one set: the same code can name a different tier in another
        set. No pull rate is bundled with this catalog, so none is shown.
      </Text>

      <Button
        label="See every tier code"
        variant="ghost"
        accessibilityHint="Opens the rarity guide, which lists every tier by edition"
        onPress={() => {
          onClose();
          router.push('/rarities');
        }}
      />
      <Button label="Close" onPress={onClose} />
    </FilterSheet>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  scope: {
    flexShrink: 1,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.lg,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: spacing.sm,
  },
});
