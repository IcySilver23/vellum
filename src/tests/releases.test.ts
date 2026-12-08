import { releaseLabel } from '@/domain/labels';
import {
  UNDATED_RELEASE_LABEL,
  editionGroups,
  isUpcoming,
  releaseCalendar,
  releaseGroups,
  sortSetsNewestFirst,
  type ReleaseGroup,
} from '@/domain/releases';
import type { Edition, SetRecord } from '@/domain/types';

function set(overrides: Partial<SetRecord> & { id: string; name: string }): SetRecord {
  return {
    editionId: 'edition-moon',
    waveLabel: 'Wave 1',
    region: 'NA',
    language: 'en',
    releaseDate: null,
    datePrecision: 'none',
    status: 'published',
    description: '',
    cardCount: null,
    ...overrides,
  };
}

describe('sortSetsNewestFirst', () => {
  it('keeps each edition together with its newest series first', () => {
    const ordered = sortSetsNewestFirst([
      set({ id: 'm1', name: 'Series 1', releaseDate: '2025-09', datePrecision: 'month' }),
      set({ id: 'm2', name: 'Series 2', releaseDate: '2026-02', datePrecision: 'month' }),
      set({ id: 'm3', name: 'Series 3', releaseDate: '2026-03', datePrecision: 'month' }),
      set({ id: 'm4', name: 'Series 4', releaseDate: '2026-04', datePrecision: 'month' }),
      set({ id: 'f1', name: 'Promo Cards', editionId: 'edition-fun' }),
      set({
        id: 'f2',
        name: 'Series 2',
        editionId: 'edition-fun',
        releaseDate: '2026-12',
        datePrecision: 'month',
      }),
    ]);

    // The undated set closes its edition, and editions stay in catalog order.
    expect(ordered.map((entry) => entry.id)).toEqual(['m4', 'm3', 'm2', 'm1', 'f2', 'f1']);
  });
});

function edition(id: string, name: string): Edition {
  return {
    id,
    franchiseId: 'mlp',
    name,
    line: 'collectible',
    subtitle: 'Friendship Eternal Cards',
    description: '',
    demo: true,
  };
}

describe('editionGroups', () => {
  it('groups a line under each edition and never splits a set from it', () => {
    const groups = editionGroups(
      [
        set({ id: 'm1', name: 'Series 1', releaseDate: '2025-09', datePrecision: 'month' }),
        set({ id: 'm2', name: 'Series 2', releaseDate: '2026-02', datePrecision: 'month' }),
        set({ id: 'f1', name: 'Series 1', editionId: 'edition-fun' }),
      ],
      [
        edition('edition-moon', 'Moon Edition'),
        edition('edition-fun', 'Fun Moments Edition'),
        edition('edition-empty', 'Empty Edition'),
      ],
    );

    expect(groups.map((group) => group.edition.name)).toEqual([
      'Moon Edition',
      'Fun Moments Edition',
    ]);
    expect(groups[0]?.sets.map((entry) => entry.name)).toEqual(['Series 2', 'Series 1']);
    expect(groups[1]?.sets.map((entry) => entry.name)).toEqual(['Series 1']);
  });
});

/** The single group a one-month catalog produces, so a failure names it. */
function only(groups: ReleaseGroup[]): ReleaseGroup {
  expect(groups).toHaveLength(1);
  const [group] = groups;
  if (!group) throw new Error('expected one release group');
  return group;
}

describe('release calendar', () => {
  it('files a day-dated set under its month', () => {
    const group = only(
      releaseGroups([
        set({ id: 'day', name: 'Day set', releaseDate: '2026-03-05', datePrecision: 'day' }),
      ]),
    );
    expect(group.key).toBe('2026-03');
    expect(group.label).toBe('March 2026');
    // The row still names the recorded day; only the heading is a month.
    expect(releaseLabel('2026-03-05', 'day')).toBe('5 March 2026');
  });

  it('never invents a day for a set dated to a month', () => {
    const group = only(
      releaseGroups([
        set({ id: 'month', name: 'Month set', releaseDate: '2026-03', datePrecision: 'month' }),
      ]),
    );
    expect(group.label).toBe(releaseLabel('2026-03', 'month'));
    // A day-headed label starts with the day number; this one does not.
    expect(group.label).not.toMatch(/^\d{1,2}\s/);
  });

  it('groups a year-dated set under its year', () => {
    const group = only(
      releaseGroups([
        set({ id: 'year', name: 'Year set', releaseDate: '2026', datePrecision: 'year' }),
      ]),
    );
    expect(group.key).toBe('2026');
    expect(group.label).toBe('2026');
    expect(group.sets).toHaveLength(1);
  });

  it('closes with the undated sets in their own group, in no guessed month', () => {
    const groups = releaseGroups([
      set({ id: 'u2', name: 'Second undated' }),
      set({ id: 'm2', name: 'April set', releaseDate: '2026-04', datePrecision: 'month' }),
      set({ id: 'u1', name: 'First undated', releaseDate: null, datePrecision: 'none' }),
      set({ id: 'm1', name: 'March set', releaseDate: '2026-03', datePrecision: 'month' }),
    ]);
    expect(groups.map((group) => group.key)).toEqual(['2026-03', '2026-04', null]);
    const undated = groups[2];
    if (!undated) throw new Error('expected the undated group');
    expect(undated.label).toBe(UNDATED_RELEASE_LABEL);
    expect(undated.sets.map((entry) => entry.name)).toEqual(['First undated', 'Second undated']);
  });

  it('orders the months by release date and the sets by name inside a month', () => {
    const groups = releaseGroups([
      set({ id: 'b', name: 'Beta', releaseDate: '2026-03', datePrecision: 'month' }),
      set({ id: 'a', name: 'Alpha', releaseDate: '2026-03', datePrecision: 'month' }),
      set({ id: 'early', name: 'Earlier', releaseDate: '2025-09', datePrecision: 'month' }),
      set({ id: 'late', name: 'Later', releaseDate: '2026-12', datePrecision: 'month' }),
    ]);
    expect(groups.map((group) => group.key)).toEqual(['2025-09', '2026-03', '2026-12']);
    expect(groups[1]?.sets.map((entry) => entry.name)).toEqual(['Alpha', 'Beta']);
  });

  it('keeps every set exactly once, so the calendar never hides a release', () => {
    const sets = [
      set({ id: 'a', name: 'Alpha', releaseDate: '2026-03', datePrecision: 'month' }),
      set({ id: 'b', name: 'Beta', releaseDate: '2026-03-05', datePrecision: 'day' }),
      set({ id: 'c', name: 'Gamma' }),
    ];
    const grouped = releaseGroups(sets).flatMap((group) =>
      group.sets.map((entry) => entry.id),
    );
    expect(grouped.sort()).toEqual(['a', 'b', 'c']);
  });

  it('lists nothing for a catalog with no sets', () => {
    expect(releaseGroups([])).toEqual([]);
  });
});

describe('upcoming releases', () => {
  const today = '2026-12-04';

  it('treats a set dated after this month as announced', () => {
    const next = set({ id: 'next', name: 'Next', releaseDate: '2027-01', datePrecision: 'month' });
    expect(isUpcoming(next, today)).toBe(true);
  });

  it('keeps a set dated to this month upcoming until the month passes', () => {
    const now = set({ id: 'now', name: 'Now', releaseDate: '2026-12', datePrecision: 'month' });
    expect(isUpcoming(now, today)).toBe(true);
  });

  it('places a set inside the current month by its recorded day', () => {
    const before = set({ id: 'b', name: 'Before', releaseDate: '2026-12-02', datePrecision: 'day' });
    const after = set({ id: 'a', name: 'After', releaseDate: '2026-12-09', datePrecision: 'day' });
    expect(isUpcoming(before, today)).toBe(false);
    expect(isUpcoming(after, today)).toBe(true);
  });

  it('never calls a past month or an undated set upcoming', () => {
    const past = set({ id: 'past', name: 'Past', releaseDate: '2026-11', datePrecision: 'month' });
    const undated = set({ id: 'undated', name: 'Undated' });
    expect(isUpcoming(past, today)).toBe(false);
    expect(isUpcoming(undated, today)).toBe(false);
  });

  it('lists upcoming sets by release date and keeps the history below', () => {
    const calendar = releaseCalendar(
      [
        set({ id: 'next2', name: 'Beta', releaseDate: '2027-02', datePrecision: 'month' }),
        set({ id: 'next1', name: 'Alpha', releaseDate: '2027-01', datePrecision: 'month' }),
        set({ id: 'past', name: 'Past', releaseDate: '2026-11', datePrecision: 'month' }),
      ],
      today,
    );
    expect(calendar.upcoming.map((entry) => entry.id)).toEqual(['next1', 'next2']);
    expect(calendar.groups.map((group) => group.key)).toEqual(['2026-11']);
  });
});
