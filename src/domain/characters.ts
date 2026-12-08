import {
  charactersInIdentity,
  type CharacterMatch,
} from '@/domain/characterRoster';
import type {
  CardIdentity,
  CharacterRecord,
  InventoryEntry,
  Printing,
} from '@/domain/types';

/** One row in the character index and one `/character/[id]` page. */
export interface CharacterPageSummary {
  id: string;
  name: string;
  aliases: string[];
  /** Unique printings, in catalog order. */
  printingIds: string[];
  /** Unique sets, in the order their first printing appears. */
  setIds: string[];
  /** The first printing in catalog order, used as the row's cover card. */
  coverPrintingId: string | null;
}

export interface CharacterPageSource {
  characters: readonly CharacterRecord[];
  identities: readonly CardIdentity[];
  printings: readonly Printing[];
}

export type CharacterSort = 'name' | 'printings';

export interface CharacterProgress {
  owned: number;
  missing: number;
  total: number;
  percent: number;
  complete: boolean;
}

interface MutableCharacterPage extends CharacterPageSummary {
  printingIdSet: Set<string>;
}

/** An imported name can be a stringified object; never show that as a title. */
function displayName(name: string): string {
  const trimmed = name.trim();
  return trimmed.length === 0 || /^\[object \w+\]$/i.test(trimmed)
    ? 'Unknown character'
    : trimmed;
}

function pageFrom(target: CharacterMatch): MutableCharacterPage {
  return {
    id: target.id,
    name: displayName(target.name),
    aliases: [...target.aliases],
    printingIds: [],
    setIds: [],
    coverPrintingId: null,
    printingIdSet: new Set<string>(),
  };
}

/**
 * Character records win; unknown and duplicate references are dropped. An
 * identity with no linked record falls back to the names in its title.
 */
export function resolveCharacterTargets(
  identity: Pick<CardIdentity, 'name' | 'characterIds'>,
  characterById: ReadonlyMap<string, CharacterMatch>,
): CharacterMatch[] {
  const linked: CharacterMatch[] = [];
  for (const characterId of identity.characterIds) {
    const character = characterById.get(characterId);
    if (!character || linked.some((target) => target.id === characterId)) continue;
    linked.push({
      id: character.id,
      name: character.name,
      aliases: character.aliases,
    });
  }
  return linked.length > 0 ? linked : charactersInIdentity(identity.name);
}

/**
 * Build one page per resolved character. A character record can collect
 * several identities; an identity with no character match is omitted rather
 * than becoming its own page. Multi-character titles resolve to every named
 * character, so one printing can legitimately belong to several pages.
 */
export function buildCharacterPages(source: CharacterPageSource): CharacterPageSummary[] {
  const characterById = new Map(source.characters.map((character) => [character.id, character]));
  const identityById = new Map(source.identities.map((identity) => [identity.id, identity]));
  const pages = new Map<string, MutableCharacterPage>();
  const targetsByIdentity = new Map<string, CharacterMatch[]>();

  const ensurePage = (target: CharacterMatch) => {
    const existing = pages.get(target.id);
    if (existing) return existing;
    const page = pageFrom(target);
    pages.set(target.id, page);
    return page;
  };

  // A character record owns its page even with no identity linked to it; the
  // index shows that honest zero-printing state rather than hiding the record.
  for (const character of source.characters) ensurePage(character);

  // Resolve each identity once. The same target list is then used when its
  // printings are assigned, so page creation and printing membership cannot
  // disagree about which characters one title names.
  for (const identity of source.identities) {
    const targets = resolveCharacterTargets(identity, characterById);
    targetsByIdentity.set(identity.id, targets);
    for (const target of targets) ensurePage(target);
  }

  for (const printing of source.printings) {
    const identity = identityById.get(printing.identityId);
    if (!identity) continue;

    for (const target of targetsByIdentity.get(identity.id) ?? []) {
      const page = pages.get(target.id);
      if (!page || page.printingIdSet.has(printing.id)) continue;
      page.printingIdSet.add(printing.id);
      page.printingIds.push(printing.id);
      if (!page.setIds.includes(printing.setId)) page.setIds.push(printing.setId);
      page.coverPrintingId ??= printing.id;
    }
  }

  return [...pages.values()].map((page) => ({
    id: page.id,
    name: page.name,
    aliases: page.aliases,
    printingIds: page.printingIds,
    setIds: page.setIds,
    coverPrintingId: page.coverPrintingId,
  }));
}

/** Empty queries match everything, including a page with no aliases. */
export function characterMatchesQuery(
  page: Pick<CharacterPageSummary, 'name' | 'aliases'>,
  rawQuery: string,
): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (query.length === 0) return true;
  if (page.name.toLowerCase().includes(query)) return true;
  return page.aliases.some((alias) => alias.toLowerCase().includes(query));
}

function compareNames(a: CharacterPageSummary, b: CharacterPageSummary): number {
  const byName = a.name.localeCompare(b.name);
  return byName !== 0 ? byName : a.id.localeCompare(b.id);
}

/** Sorting never mutates the cached page list. */
export function sortCharacterPages(
  pages: readonly CharacterPageSummary[],
  sort: CharacterSort,
): CharacterPageSummary[] {
  return [...pages].sort((a, b) => {
    if (sort === 'printings') {
      const byPrintings = b.printingIds.length - a.printingIds.length;
      if (byPrintings !== 0) return byPrintings;
    }
    return compareNames(a, b);
  });
}

/**
 * Completion counts unique printings, never quantities. A zero-printing page is
 * not complete and has no missing card to claim.
 */
export function characterProgress(
  page: Pick<CharacterPageSummary, 'printingIds'>,
  inventory: Readonly<Record<string, InventoryEntry>>,
): CharacterProgress {
  const total = page.printingIds.length;
  const owned = page.printingIds.filter(
    (printingId) => (inventory[printingId]?.quantity ?? 0) > 0,
  ).length;
  return {
    owned,
    missing: total - owned,
    total,
    percent: total === 0 ? 0 : Math.round((owned / total) * 100),
    complete: total > 0 && owned === total,
  };
}
