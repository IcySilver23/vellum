import {
  searchCatalogIn,
  type Catalog,
  type CatalogMeta,
  type CatalogSearchFilters,
} from '@/domain/catalogDataset';
import type {
  Edition,
  InventoryEntry,
  Printing,
  Rarity,
  SetRecord,
} from '@/domain/types';
import { currentCatalog } from '@/repositories/catalogStore';

export type { CatalogSearchFilters };

const NO_PRINTINGS: Printing[] = [];

function catalog(): Catalog | null {
  return currentCatalog();
}

export function currentCatalogMeta(): CatalogMeta | null {
  return catalog()?.meta ?? null;
}

export function allEditions(): Edition[] {
  return catalog()?.editions ?? [];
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

/** The character pages a card links to. A character record wins. */
export function characterRefsFor(printing: Printing): CharacterRef[] {
  const active = catalog();
  const identity = active?.identityById.get(printing.identityId);
  if (!active || !identity) return [];
  const characters = identity.characterIds.flatMap((characterId) => {
    const character = active.characterById.get(characterId);
    return character ? [{ id: character.id, name: character.name }] : [];
  });
  return characters.length > 0
    ? characters
    : [{ id: identity.id, name: identity.name }];
}

/**
 * One character page. The shipping catalog has no character rows, so its card
 * identities are the character pages; a character record still takes precedence.
 */
export function characterProfile(characterId: string): CharacterProfile | undefined {
  const active = catalog();
  if (!active) return undefined;

  const character = active.characterById.get(characterId);
  if (character) {
    const identityIds = new Set(
      active.identities
        .filter((identity) => identity.characterIds.includes(character.id))
        .map((identity) => identity.id),
    );
    return {
      id: character.id,
      name: character.name,
      aliases: character.aliases,
      printings: active.printings.filter((printing) =>
        identityIds.has(printing.identityId),
      ),
    };
  }

  const identity = active.identityById.get(characterId);
  if (!identity) return undefined;
  return {
    id: identity.id,
    name: identity.name,
    aliases: identity.aliases,
    printings: active.printings.filter(
      (printing) => printing.identityId === identity.id,
    ),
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
