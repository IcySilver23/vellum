import {
  searchCatalogIn,
  type Catalog,
  type CatalogMeta,
  type CatalogSearchFilters,
} from '@/domain/catalogDataset';
import {
  buildCharacterPages,
  resolveCharacterTargets,
  type CharacterPageSummary,
} from '@/domain/characters';
import type {
  Edition,
  Franchise,
  InventoryEntry,
  Printing,
  Rarity,
  SetRecord,
} from '@/domain/types';
import { currentCatalog } from '@/repositories/catalogStore';

export type { CatalogSearchFilters };

const NO_PRINTINGS: Printing[] = [];
const NO_SETS: SetRecord[] = [];

interface CharacterPageCache {
  catalog: Catalog;
  pages: CharacterPageSummary[];
}

let characterPageCache: CharacterPageCache | null = null;

function catalog(): Catalog | null {
  return currentCatalog();
}

export function currentCatalogMeta(): CatalogMeta | null {
  return catalog()?.meta ?? null;
}

export function allEditions(): Edition[] {
  return catalog()?.editions ?? [];
}

export function allFranchises(): Franchise[] {
  return catalog()?.franchises ?? [];
}

export function allSets(): SetRecord[] {
  return catalog()?.sets ?? [];
}

export function allPrintings(): Printing[] {
  return catalog()?.printings ?? [];
}

export function setPrintings(setId: string): Printing[] {
  return catalog()?.printingsBySetId.get(setId) ?? NO_PRINTINGS;
}

export function findSet(setId: string): SetRecord | undefined {
  return catalog()?.setById.get(setId);
}

export function findEdition(editionId: string) {
  return catalog()?.editionById.get(editionId);
}

export function findFranchise(franchiseId: string): Franchise | undefined {
  return catalog()?.franchiseById.get(franchiseId);
}

/** Every set in one series, in the catalog's own order. */
export function setsForFranchise(franchiseId: string): SetRecord[] {
  const active = catalog();
  if (!active) return NO_SETS;
  return active.sets.filter(
    (set) => active.editionById.get(set.editionId)?.franchiseId === franchiseId,
  );
}

export function findPrinting(printingId: string): Printing | undefined {
  return catalog()?.printingById.get(printingId);
}

export function hasPrinting(printingId: string): boolean {
  return catalog()?.printingById.has(printingId) ?? false;
}

export function getRarity(rarityId: string): Rarity | undefined {
  return catalog()?.rarityById.get(rarityId);
}

export function allRarities(): Rarity[] {
  return catalog()?.rarities ?? [];
}

export function rarityLabel(rarityId: string): string {
  if (rarityId === 'all') return 'Any rarity';
  const rarity = getRarity(rarityId);
  if (!rarity) return 'Unverified rarity';
  // The published tier name, not the code alone: Moon's SR is Secret Rare.
  return `${rarity.code} — ${rarity.label}`;
}

export interface CharacterRef {
  id: string;
  name: string;
}

/** One character page: a character record, or the shipping card identity. */
export interface CharacterProfile extends CharacterRef {
  aliases: string[];
  printings: Printing[];
}

/** One cached index for the active catalog; a publish or rollback swaps it. */
export function allCharacterPages(): CharacterPageSummary[] {
  const active = catalog();
  if (!active) return [];
  if (characterPageCache?.catalog === active) return characterPageCache.pages;

  const pages = buildCharacterPages(active);
  characterPageCache = { catalog: active, pages };
  return pages;
}

/** The resolved character pages a card links to; never the identity fallback. */
export function characterRefsFor(printing: Printing): CharacterRef[] {
  const active = catalog();
  const identity = active?.identityById.get(printing.identityId);
  if (!active || !identity) return [];
  return resolveCharacterTargets(identity, active.characterById).map(
    ({ id, name }) => ({ id, name }),
  );
}

/**
 * One character page. The index builder resolves identity titles before
 * printings, so this page and the index cannot disagree about membership.
 */
export function characterProfile(characterId: string): CharacterProfile | undefined {
  const page = allCharacterPages().find((candidate) => candidate.id === characterId);
  if (!page) return undefined;

  const printings = page.printingIds.flatMap((printingId) => {
    const printing = findPrinting(printingId);
    return printing ? [printing] : [];
  });

  return {
    id: page.id,
    name: page.name,
    aliases: page.aliases,
    printings,
  };
}

export function variantsOf(printing: Printing): Printing[] {
  return allPrintings().filter(
    (candidate) =>
      candidate.identityId === printing.identityId && candidate.id !== printing.id,
  );
}

export const DEFAULT_SEARCH_FILTERS: CatalogSearchFilters = {
  language: 'all',
  ownership: 'all',
  sort: 'code',
};

/** Candidate matches only: the collector confirms before anything is added. */
export function searchCatalog(
  query: string,
  filters: CatalogSearchFilters,
  inventory: Record<string, InventoryEntry>,
): { printings: Printing[]; sets: SetRecord[] } {
  const active = catalog();
  if (!active) return { printings: [], sets: [] };
  return searchCatalogIn(active, query, filters, inventory);
}
