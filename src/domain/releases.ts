import { releaseLabel } from '@/domain/labels';
import type { SetRecord } from '@/domain/types';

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
