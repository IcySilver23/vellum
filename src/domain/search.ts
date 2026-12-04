/**
 * Query matching is deliberately cautious: printed codes are not globally
 * unique, so a match is always a candidate that the collector confirms.
 */

export function normalizeQuery(input: string): string {
  return input.trim().toLowerCase();
}

export function compactCode(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export interface SearchableEntry {
  code: string;
  name: string;
  aliases: string[];
  characterNames: string[];
  setNames: string[];
}

/**
 * Matches a code, card name, alias or character name. An empty query matches
 * everything so callers can render the full catalog.
 */
export function entryMatchesQuery(entry: SearchableEntry, rawQuery: string): boolean {
  const query = normalizeQuery(rawQuery);
  if (query === '') return true;

  const compact = compactCode(query);
  if (compact.length > 0 && compactCode(entry.code).includes(compact)) return true;

  const haystack = [entry.name, ...entry.aliases, ...entry.characterNames, ...entry.setNames];
  return haystack.some((value) => value.toLowerCase().includes(query));
}

export function isCodeLikeQuery(rawQuery: string): boolean {
  const compact = compactCode(rawQuery);
  return compact.length >= 3 && /\d/.test(compact);
}
