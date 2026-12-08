import { releaseLabel } from '@/domain/labels';
import type { Edition, SetRecord } from '@/domain/types';

/**
 * A line's sets in the order Shimmer's checklist shows them: each edition
 * keeps the catalog's order, and its sets run newest month first (Series 4
 * before Series 1). A set with no recorded month closes its edition rather
 * than being filed under a guessed one, and sets in the same month keep the
 * catalog's order.
 */
export function sortSetsNewestFirst(sets: SetRecord[]): SetRecord[] {
  const editionOrder = new Map<string, number>();
  for (const set of sets) {
    if (!editionOrder.has(set.editionId)) editionOrder.set(set.editionId, editionOrder.size);
  }
  const monthOf = (set: SetRecord) =>
    set.releaseDate && set.datePrecision !== 'none' ? set.releaseDate.slice(0, 7) : '';
  return [...sets].sort(
    (a, b) =>
      (editionOrder.get(a.editionId) ?? 0) - (editionOrder.get(b.editionId) ?? 0) ||
      monthOf(b).localeCompare(monthOf(a)),
  );
}

export interface EditionSetGroup {
  edition: Edition;
  /** The edition's sets, newest month first. */
  sets: SetRecord[];
}

/**
 * A line's sets grouped under their edition, the way Shimmer's checklist
 * reads: "Fun Moments Edition" and then every Fun Moments set. Editions keep
 * the catalog's order, an edition with no set in the line is left out, and a
 * set is never split from its edition.
 */
export function editionGroups(sets: SetRecord[], editions: Edition[]): EditionSetGroup[] {
  const byEdition = new Map<string, SetRecord[]>();
  for (const set of sortSetsNewestFirst(sets)) {
    const list = byEdition.get(set.editionId);
    if (list) list.push(set);
    else byEdition.set(set.editionId, [set]);
  }

  const groups: EditionSetGroup[] = [];
  for (const edition of editions) {
    const group = byEdition.get(edition.id);
    if (group) groups.push({ edition, sets: group });
  }
  return groups;
}

/** The heading the sets with no recorded release month sit under. */
export const UNDATED_RELEASE_LABEL = 'No release month published';

export interface ReleaseGroup {
  /** `YYYY-MM`, `YYYY`, or null for the sets the dataset leaves undated. */
  key: string | null;
  /** The month or year heading, never a day the dataset does not record. */
  label: string;
  sets: SetRecord[];
}

/**
 * Where a set belongs: the month or year it is dated to. A day-precision date
 * still groups by its month, because the heading is a month, not a day; a set
 * with no date gets no group rather than a guessed one.
 */
function groupOf(set: SetRecord): { key: string; precision: 'month' | 'year' } | null {
  if (!set.releaseDate || set.datePrecision === 'none') return null;
  if (set.datePrecision === 'year') return { key: set.releaseDate.slice(0, 4), precision: 'year' };
  const key = set.releaseDate.slice(0, 7);
  return key.length === 7 ? { key, precision: 'month' } : null;
}

/**
 * The sets grouped by the release month the dataset records, in release order
 * (oldest first) and by name inside a month. The sets whose month the source
 * leaves out close the list in their own group: a calendar that quietly filed
 * them under a nearby month would be inventing a date.
 */
export function releaseGroups(sets: SetRecord[]): ReleaseGroup[] {
  const dated = new Map<string, { precision: 'month' | 'year'; sets: SetRecord[] }>();
  const undated: SetRecord[] = [];

  for (const set of sets) {
    const group = groupOf(set);
    if (!group) {
      undated.push(set);
      continue;
    }
    const entry = dated.get(group.key) ?? { precision: group.precision, sets: [] };
    entry.sets.push(set);
    dated.set(group.key, entry);
  }

  const byName = (a: SetRecord, b: SetRecord) => a.name.localeCompare(b.name);
  const groups: ReleaseGroup[] = [...dated.entries()]
    // The keys are zero-padded, so sorting them as text is release order.
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, entry]) => ({
      key,
      label: releaseLabel(key, entry.precision) ?? key,
      sets: [...entry.sets].sort(byName),
    }));

  if (undated.length > 0) {
    groups.push({ key: null, label: UNDATED_RELEASE_LABEL, sets: [...undated].sort(byName) });
  }

  return groups;
}

/** The heading the announced sets that are not out yet sit under. */
export const UPCOMING_RELEASE_LABEL = 'Upcoming';

export interface ReleaseCalendar {
  /** Announced sets whose recorded month has not passed, by release date. */
  upcoming: SetRecord[];
  /** The released sets by month, oldest first, then the undated ones. */
  groups: ReleaseGroup[];
}

/**
 * A set is upcoming while its recorded month has not passed: the source records
 * the month, not the day, so a set dated to the current month stays upcoming
 * until a later month is published, and a recorded day places a set inside the
 * current month. A set with no month, or only a year, is never called upcoming
 * — the calendar would be guessing that it is still to come.
 */
export function isUpcoming(set: SetRecord, today: string): boolean {
  if (!set.releaseDate || set.datePrecision === 'none' || set.datePrecision === 'year') {
    return false;
  }
  const month = set.releaseDate.slice(0, 7);
  const current = today.slice(0, 7);
  if (month !== current) return month > current;
  // The recorded month is the current one: only a day can place the release.
  return set.datePrecision !== 'day' || set.releaseDate > today;
}

/**
 * The calendar with the announced sets separated from the history. Upcoming
 * sets come first in release order (the nearest release first), and the rest
 * keep the month groups, so a set appears once and moves down into its month
 * when that month passes.
 */
export function releaseCalendar(sets: SetRecord[], today: string): ReleaseCalendar {
  const byDate = (a: SetRecord, b: SetRecord) =>
    (a.releaseDate ?? '').localeCompare(b.releaseDate ?? '') || a.name.localeCompare(b.name);
  const upcoming: SetRecord[] = [];
  const released: SetRecord[] = [];
  for (const set of sets) (isUpcoming(set, today) ? upcoming : released).push(set);
  return { upcoming: upcoming.sort(byDate), groups: releaseGroups(released) };
}
