import type { Edition, Printing, Rarity } from '@/domain/types';

export interface RarityGuideTier {
  rarity: Rarity;
  /** Printings in the active catalog that carry this tier. */
  printings: number;
  /** Sets that print it at least once: a set counts once, not per printing. */
  sets: number;
  /** Codes of the other tiers in the same edition that share its written name. */
  sharedWith: string[];
}

export interface RarityGuideGroup {
  edition: Edition;
  tiers: RarityGuideTier[];
}

/**
 * Every tier in the active catalog, grouped by the edition it belongs to. A
 * tier is read inside one edition, not across the catalog: Moon's `SR` is
 * Secret Rare while Booster Pack's `SR` is Silver Rare, so a flat list would
 * put two different tiers under one code. A tier the dataset defines but no
 * bundled printing carries keeps its row with zero counts rather than
 * disappearing from the guide, and an edition with no tier is left out
 * instead of being shown empty.
 */
export function rarityGuide(
  printings: Pick<Printing, 'rarityId' | 'setId'>[],
  rarities: Rarity[],
  editions: Edition[],
): RarityGuideGroup[] {
  const counts = new Map<string, { printings: number; sets: Set<string> }>();
  for (const printing of printings) {
    const entry = counts.get(printing.rarityId) ?? { printings: 0, sets: new Set<string>() };
    entry.printings += 1;
    entry.sets.add(printing.setId);
    counts.set(printing.rarityId, entry);
  }

  return editions.flatMap((edition) => {
    const tiers = rarities
      .filter((rarity) => rarity.scopeId === edition.id)
      .map((rarity): RarityGuideTier => {
        const entry = counts.get(rarity.id);
        return {
          rarity,
          printings: entry?.printings ?? 0,
          sets: entry?.sets.size ?? 0,
          // Moon prints SR and SC as Secret Rare, so the row names the
          // sibling instead of letting the repeated name read like a mistake.
          sharedWith: rarities
            .filter(
              (other) =>
                other.id !== rarity.id &&
                other.scopeId === edition.id &&
                other.label === rarity.label,
            )
            .map((other) => other.code),
        };
      });
    return tiers.length > 0 ? [{ edition, tiers }] : [];
  });
}
