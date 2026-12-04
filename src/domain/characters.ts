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

interface CharacterTargets {
  linked: string[];
  pageIds: string[];
}

/** An imported name can be a stringified object; never show that as a title. */
function displayName(name: string): string {
  const trimmed = name.trim();
  return trimmed.length === 0 || /^\[object \w+\]$/i.test(trimmed)
    ? 'Unknown character'
    : trimmed;
}

function pageFrom(
  id: string,
  name: string,
  aliases: readonly string[],
): MutableCharacterPage {
  return {
    id,
    name: displayName(name),
    aliases: [...aliases],
    printingIds: [],
    setIds: [],
    coverPrintingId: null,
    printingIdSet: new Set<string>(),
  };
}

/** Character records win; unknown and duplicate references are dropped. */
function resolveTargets(
  identity: CardIdentity,
  characterById: ReadonlyMap<string, CharacterRecord>,
): CharacterTargets {
  const linked: string[] = [];
  for (const characterId of identity.characterIds) {
    if (characterById.has(characterId) && !linked.includes(characterId)) {
      linked.push(characterId);
    }
  }
  return {
    linked,
    pageIds: linked.length > 0 ? linked : [identity.id],
  };
}

/**
 * Build one page per character record, or one per identity when a record does
 * not exist. This is the same aggregation as `characterProfile`: a character
 * record can collect several identities, and an identity linked to a character
 * must not also appear as its own row.
 */
export function buildCharacterPages(source: CharacterPageSource): CharacterPageSummary[] {
  const characterById = new Map(source.characters.map((character) => [character.id, character]));
  const identityById = new Map(source.identities.map((identity) => [identity.id, identity]));
  const pages = new Map<string, MutableCharacterPage>();
  const targetsByIdentity = new Map<string, string[]>();

  const ensurePage = (id: string, name: string, aliases: readonly string[]) => {
    if (!pages.has(id)) pages.set(id, pageFrom(id, name, aliases));
  };

  // A character record owns its page even with no identity linked to it; the
  // index shows that honest zero-printing state rather than hiding the record.
  for (const character of source.characters) {
    ensurePage(character.id, character.name, character.aliases);
  }

  // Resolve each identity once. The same target list is then used when its
  // printings are assigned, so page creation and printing membership cannot
  // disagree about whether a character record or an identity owns the page.
  for (const identity of source.identities) {
    const targets = resolveTargets(identity, characterById);
    targetsByIdentity.set(identity.id, targets.pageIds);
    if (targets.linked.length === 0) {
      ensurePage(identity.id, identity.name, identity.aliases);
    }
  }

  for (const printing of source.printings) {
    const identity = identityById.get(printing.identityId);
    if (!identity) continue;

    for (const pageId of targetsByIdentity.get(identity.id) ?? []) {
      const page = pages.get(pageId);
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
