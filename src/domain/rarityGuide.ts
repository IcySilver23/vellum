import { setTitle } from '@/domain/labels';
import { guideEntryFor, pullLabel } from '@/domain/rarityPulls';
import type { Edition, Printing, Rarity, SetRecord } from '@/domain/types';

/** One tier of the guide: read inside its edition, never merged with another. */
export interface RarityGuideRow {
  rarity: Rarity;
  edition: Edition;
  /** Printings in the active catalog that carry this tier. */
  printings: number;
  /** Sets that print it at least once: a set counts once, not per printing. */
  sets: number;
  /** The sets it is printed in, so a line can count them once. */
  setIds: string[];
  /** The set with the latest recorded month that prints it, if any. */
  lastSet: SetRecord | null;
  /** Codes of the other tiers in the same edition that share its written name. */
  sharedWith: string[];
  /** Up to three fronts from `lastSet`, for the row's strip. */
  cards: Printing[];
  /** Shimmer's place for the tier, or null for a tier its guide does not list. */
  rank: number | null;
  /** Shimmer's pull chance in its own words, or null when it prints none. */
  pull: string | null;
  /** The set Shimmer measured the chance in, named for the row. */
  pullMeasuredIn: string | null;
  /** Names the tier carries in another set of the same edition. */
  aliases: { name: string; where: string }[];
  /** Sets where KAYOU's site publishes no name for the tier. */
  unnamedIn: string[];
}

export interface RarityGuideLine {
  line: Edition['line'];
  rows: RarityGuideRow[];
  /** The sets that print at least one of the line's tiers. */
  sets: number;
  printings: number;
}

interface Counts {
  printings: Printing[];
  setIds: Set<string>;
}

function monthOf(set: SetRecord): string | null {
  return set.releaseDate && set.datePrecision !== 'none' ? set.releaseDate.slice(0, 7) : null;
}

/**
 * Every tier in the active catalog, in the order Shimmer's rarity guide lists
 * them — rarest at the top — and a tier its guide does not list after those, in
 * the catalog's own order. A tier is still read inside one edition, not across
 * the catalog: Moon's `SR` is Secret Rare while Booster Pack's `SR` is Silver
 * Rare, so merging them under a code would explain neither.
 *
 * A tier the dataset defines but no bundled printing carries keeps its row
 * with zero counts rather than disappearing from the guide, and an edition
 * with no tier is left out instead of being shown empty.
 */
export function rarityGuide(
  printings: Pick<Printing, 'id' | 'rarityId' | 'setId' | 'code'>[],
  rarities: Rarity[],
  editions: Edition[],
  sets: SetRecord[],
): RarityGuideRow[] {
  const counts = new Map<string, Counts>();
  for (const printing of printings) {
    const entry = counts.get(printing.rarityId) ?? { printings: [], setIds: new Set<string>() };
    entry.printings.push(printing as Printing);
    entry.setIds.add(printing.setId);
    counts.set(printing.rarityId, entry);
  }

  const setById = new Map(sets.map((set) => [set.id, set]));
  const editionOf = new Map(editions.map((edition) => [edition.id, edition]));
  const titleOf = (setId: string): string | null => {
    const set = setById.get(setId);
    if (!set) return null;
    return setTitle(set, editionOf.get(set.editionId));
  };
  const order = new Map(sets.map((set, index) => [set.id, index]));
  /** The set with the latest recorded month; an undated set never wins. */
  const latest = (setIds: string[]): SetRecord | null => {
    let best: SetRecord | null = null;
    for (const setId of setIds) {
      const set = setById.get(setId);
      if (!set) continue;
      if (!best) {
        best = set;
        continue;
      }
      const month = monthOf(set);
      const bestMonth = monthOf(best);
      const newer = month && bestMonth ? month.localeCompare(bestMonth) : month ? 1 : bestMonth ? -1 : 0;
      if (newer > 0 || (newer === 0 && (order.get(set.id) ?? 0) > (order.get(best.id) ?? 0))) {
        best = set;
      }
    }
    return best;
  };

  const rows: RarityGuideRow[] = [];
  for (const edition of editions) {
    for (const rarity of rarities.filter((candidate) => candidate.scopeId === edition.id)) {
      const entry = counts.get(rarity.id);
      const setIds = [...(entry?.setIds ?? [])];
      const lastSet = latest(setIds);
      const cards = (entry?.printings ?? [])
        .filter((printing) => !lastSet || printing.setId === lastSet.id)
        .sort((a, b) => a.code.localeCompare(b.code))
        .slice(0, 3);

      const shimmers = guideEntryFor(rarity.id);
      const aliases = (shimmers?.aliases ?? []).flatMap((alias) => {
        const where = alias.setIds
          .map((setId) => titleOf(setId))
          .filter((title): title is string => Boolean(title));
        return where.length > 0 ? [{ name: alias.name, where: where.join(', ') }] : [];
      });
      const unnamedIn = (shimmers?.unnamedInSetIds ?? [])
        .map((setId) => titleOf(setId))
        .filter((title): title is string => Boolean(title));

      rows.push({
        rarity,
        edition,
        printings: entry?.printings.length ?? 0,
        sets: setIds.length,
        setIds,
        lastSet,
        cards,
        rank: shimmers?.rank ?? null,
        pull: shimmers?.pull ? pullLabel(shimmers.pull) : null,
        pullMeasuredIn: shimmers ? titleOf(shimmers.measuredInSetId) : null,
        aliases,
        unnamedIn,
        // Moon prints SR and SC as Secret Rare, so the row names the sibling
        // instead of letting the repeated name read like a mistake.
        sharedWith: rarities
          .filter(
            (other) =>
              other.id !== rarity.id &&
              other.scopeId === edition.id &&
              other.label === rarity.label,
          )
          .map((other) => other.code),
      });
    }
  }
  return rows;
}

/**
 * The guide's card-line sections: Collectible Cards then the Trading Card Game,
 * each ordered by Shimmer's rows and counting the sets that print its tiers.
 */
export function rarityGuideLines(
  printings: Pick<Printing, 'id' | 'rarityId' | 'setId' | 'code'>[],
  rarities: Rarity[],
  editions: Edition[],
  sets: SetRecord[],
): RarityGuideLine[] {
  const rows = rarityGuide(printings, rarities, editions, sets);
  const catalogOrder = new Map(rows.map((row, index) => [row.rarity.id, index]));

  const lines: RarityGuideLine[] = [];
  for (const line of ['collectible', 'tcg'] as const) {
    const lineRows = rows.filter((row) => row.edition.line === line);
    if (lineRows.length === 0) continue;
    // Shimmer's rows come to the top, rarest first; the tiers its guide does
    // not list follow in the catalog's order rather than being slotted in by a
    // guessed rarity.
    lineRows.sort(
      (a, b) =>
        (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER) ||
        (catalogOrder.get(a.rarity.id) ?? 0) - (catalogOrder.get(b.rarity.id) ?? 0),
    );
    const setIds = new Set(lineRows.flatMap((row) => row.setIds));
    lines.push({
      line,
      rows: lineRows,
      sets: setIds.size,
      printings: lineRows.reduce((total, row) => total + row.printings, 0),
    });
  }
  return lines;
}
