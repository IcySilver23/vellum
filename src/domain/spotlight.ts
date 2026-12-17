import { cardBackArtSource, cardArtSource } from '@/domain/artwork';
import type { Printing, Rarity } from '@/domain/types';

/**
 * Tier codes a spotlight never draws: the line's entry bulk and the codes that
 * are printed as a token or a base/standard parallel rather than a rarity.
 */
const ENTRY_CODES = new Set(['N', '◇N', 'C', 'U', 'BASE', 'ST', 'TK']);

/**
 * Each edition's chase tier: the last tier its rows list that is not one of the
 * entry codes. The dataset ends an edition on its rarest tier — Moon's rows run
 * from Rare to Parallel Zenith, Fun Moments' from Normal to Parallel Creative —
 * so this reads the tier the line is actually chasing in that edition.
 */
export function highRarityIds(rarities: Rarity[]): Set<string> {
  const byEdition = new Map<string, Rarity[]>();
  for (const rarity of rarities) {
    byEdition.set(rarity.scopeId, [...(byEdition.get(rarity.scopeId) ?? []), rarity]);
  }

  const high = new Set<string>();
  for (const tiers of byEdition.values()) {
    for (let index = tiers.length - 1; index >= 0; index -= 1) {
      const rarity = tiers[index];
      if (!rarity || ENTRY_CODES.has(rarity.code)) continue;
      high.add(rarity.id);
      break;
    }
  }
  return high;
}

/**
 * FNV-1a, one small stable hash: the day alone seeds the draw, so the card is
 * the same on every launch instead of resurfacing whenever the screen mounts.
 */
function hashDay(day: string): number {
  let value = 0x811c9dc5;
  for (let index = 0; index < day.length; index += 1) {
    value ^= day.charCodeAt(index);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

/**
 * One high-rarity card a day: the same card all day and a new draw the next
 * day, chosen from the catalog without storing anything on the device.
 */
export function dailySpotlight(
  printings: Printing[],
  rarities: Rarity[],
  day: string,
): Printing | null {
  const high = highRarityIds(rarities);
  const candidates = printings.filter((printing) => high.has(printing.rarityId));
  if (candidates.length === 0) return null;
  // The home card turns over in place, so the draw stays on rows with both a
  // bundled front and a bundled back. A row with no front would draw an
  // empty card; a catalog with no backs at all falls back to rows with a front,
  // then to its own rows.
  const flippable = candidates.filter(
    (printing) => cardArtSource(printing.id) && cardBackArtSource(printing.id),
  );
  const illustrated = candidates.filter((printing) => cardArtSource(printing.id));
  const pool = flippable.length > 0 ? flippable : illustrated.length > 0 ? illustrated : candidates;
  return pool[hashDay(day) % pool.length] ?? null;
}
