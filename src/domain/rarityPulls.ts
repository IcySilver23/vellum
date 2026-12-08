import guide from '@/datasets/rarity-guide.v1.json';

/** Shimmer's figure, as it prints it: one in N, n in m, or n per pack. */
export type RarityPull =
  | { oneIn: number; unit: 'packs' | 'mini boxes' }
  | { hits: number; draws: number; unit: 'packs' | 'mini boxes' }
  | { per: number; unit: 'packs' | 'mini boxes' };

export interface RarityGuideEntry {
  rarityId: string;
  /** The row's place in Shimmer's guide, rarest at the top. */
  rank: number;
  pull: RarityPull | null;
  measuredInSetId: string;
  aliases: { name: string; setIds: string[] }[];
  unnamedInSetIds: string[];
}

interface RarityGuideSource {
  id: string;
  url: string;
  checked: string;
  licenseNotes: string;
}

export const RARITY_GUIDE_SOURCE = guide.source as RarityGuideSource;

const ENTRIES = guide.rows as RarityGuideEntry[];
const BY_RARITY = new Map(ENTRIES.map((entry) => [entry.rarityId, entry]));

/** Shimmer's row for a tier, or undefined for a tier its guide does not list. */
export function guideEntryFor(rarityId: string): RarityGuideEntry | undefined {
  return BY_RARITY.get(rarityId);
}

export const rarityGuideEntries = ENTRIES;

function group(count: number): string {
  return String(count).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Shimmer's figure in its own words, without rounding it to a friendlier number. */
export function pullLabel(pull: RarityPull): string {
  if ('oneIn' in pull) {
    return pull.oneIn === 1
      ? `About 1 per ${pull.unit === 'packs' ? 'pack' : 'mini box'}`
      : `About 1 in ${group(pull.oneIn)} ${pull.unit}`;
  }
  if ('hits' in pull) return `About ${pull.hits} in ${pull.draws} ${pull.unit}`;
  return `About ${pull.per} per ${pull.unit === 'packs' ? 'pack' : 'mini box'}`;
}
