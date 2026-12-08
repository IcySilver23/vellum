import { rarityGuide, rarityGuideLines } from '@/domain/rarityGuide';
import { rarityGuideEntries } from '@/domain/rarityPulls';
import type { Edition, Rarity, SetRecord } from '@/domain/types';
import {
  allEditions,
  allPrintings,
  allRarities,
  allSets,
} from '@/repositories/catalogRepository';

function edition(id: string, name: string): Edition {
  return {
    id,
    franchiseId: 'mlp',
    name,
    line: 'collectible',
    subtitle: 'Series',
    description: '',
    demo: true,
  };
}

function rarity(id: string, code: string, label: string, scopeId: string): Rarity {
  return { id, code, label, description: 'Published tier.', scopeId };
}

function set(id: string, editionId: string, releaseDate: string | null): SetRecord {
  return {
    id,
    editionId,
    name: `Set ${id}`,
    waveLabel: '',
    region: 'NA',
    language: 'en',
    releaseDate,
    datePrecision: releaseDate ? 'month' : 'none',
    status: 'published',
    description: '',
    cardCount: 1,
  };
}

describe('rarity guide', () => {
  it('lists every bundle tier once and accounts for every printing', () => {
    const printings = allPrintings();
    const rows = rarityGuide(printings, allRarities(), allEditions(), allSets());

    expect(rows).toHaveLength(allRarities().length);
    expect(new Set(rows.map((row) => row.rarity.id)).size).toBe(rows.length);
    // No printing is dropped, and none is counted twice.
    expect(rows.reduce((total, row) => total + row.printings, 0)).toBe(printings.length);
    for (const row of rows) expect(row.sets).toBeGreaterThan(0);
  });

  it('reads a code inside its own edition rather than across the catalog', () => {
    const rows = rarityGuide(allPrintings(), allRarities(), allEditions(), allSets());
    // "SR" names several different tiers in this catalog, so the guide keeps
    // one row per edition instead of merging them under the code.
    const sr = rows.filter((row) => row.rarity.code === 'SR');
    expect(sr.length).toBeGreaterThan(1);
    expect(new Set(sr.map((row) => row.rarity.label)).size).toBeGreaterThan(1);
    expect(sr.some((row) => row.rarity.label === 'Secret Rare')).toBe(true);
    expect(sr.some((row) => row.rarity.label === 'Silver Rare')).toBe(true);
  });

  it('names the sibling that shares its written name inside the same edition', () => {
    const rows = rarityGuide(allPrintings(), allRarities(), allEditions(), allSets());
    const secret = rows.find((row) => row.rarity.id === 'rarity-mlp-moon-sr');
    expect(secret?.sharedWith).toEqual(['SC']);

    const sc = rows.find((row) => row.rarity.id === 'rarity-mlp-moon-sc');
    expect(sc?.sharedWith).toEqual(['SR']);

    // A tier whose name is unique in its edition carries no sibling note.
    const rare = rows.find((row) => row.rarity.id === 'rarity-mlp-moon-r');
    expect(rare?.sharedWith).toEqual([]);
  });

  it('names the set it was printed in last and shows three of its fronts', () => {
    const rows = rarityGuide(allPrintings(), allRarities(), allEditions(), allSets());
    const sc = rows.find((row) => row.rarity.id === 'rarity-mlp-moon-sc');

    expect(sc?.lastSet?.id).toBe('mlp-moon-4');
    expect(sc?.cards).toHaveLength(3);
    for (const card of sc?.cards ?? []) expect(card.setId).toBe('mlp-moon-4');
  });

  it('counts a line once however many of its tiers a set prints', () => {
    const lines = rarityGuideLines(allPrintings(), allRarities(), allEditions(), allSets());
    expect(lines.map((line) => line.line)).toEqual(['collectible', 'tcg']);
    expect(lines[0]).toMatchObject({ sets: 54, printings: 6462 });
    expect(lines[1]).toMatchObject({ sets: 12, printings: 982 });
  });

  it('counts a set once however many of its printings carry the tier', () => {
    const rows = rarityGuide(
      [
        { id: 'p1', rarityId: 'tier-y', setId: 'set-a', code: 'TY-001' },
        { id: 'p2', rarityId: 'tier-y', setId: 'set-a', code: 'TY-002' },
        { id: 'p3', rarityId: 'tier-y', setId: 'set-b', code: 'TY-001' },
      ],
      [rarity('tier-y', 'TY', 'Test tier', 'edition-x')],
      [edition('edition-x', 'Test Edition')],
      [set('set-a', 'edition-x', '2026-01'), set('set-b', 'edition-x', '2026-03')],
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ printings: 3, sets: 2 });
    // The strip is the tier's cards in the set it was printed in last.
    expect(rows[0]?.lastSet?.id).toBe('set-b');
    expect(rows[0]?.cards.map((card) => card.id)).toEqual(['p3']);
  });

  it('keeps a defined tier that no bundled printing carries, with zero counts', () => {
    const rows = rarityGuide(
      [],
      [rarity('tier-z', 'TZ', 'Test tier', 'edition-x')],
      [edition('edition-x', 'Test Edition')],
      [],
    );

    expect(rows[0]).toMatchObject({
      printings: 0,
      sets: 0,
      lastSet: null,
      sharedWith: [],
      cards: [],
      rank: null,
      pull: null,
    });
  });

  it("reads Shimmer's order, rarest at the top, rather than the catalog's", () => {
    const lines = rarityGuideLines(allPrintings(), allRarities(), allEditions(), allSets());
    const collectible = lines[0]?.rows ?? [];
    const ranked = collectible.filter((row) => row.rank !== null);

    // The first row is Shimmer's own first row, not the catalog's first tier.
    expect(collectible[0]?.rarity.id).toBe('rarity-mlp-rainbow-xr');
    expect(collectible[0]?.rank).toBe(1);
    // Every row Shimmer ranks sits in one of the two lines.
    const everyRanked = lines
      .flatMap((line) => line.rows)
      .filter((row) => row.rank !== null);
    expect(everyRanked).toHaveLength(rarityGuideEntries.length);
    // A tier its guide does not list still has a row, after the tiers it ranks.
    expect(ranked.length).toBeLessThan(collectible.length);
    const after = collectible.slice(ranked.length);
    expect(after.every((row) => row.rank === null)).toBe(true);
    expect(after.every((row) => row.pull === null)).toBe(true);
  });

  it("carries Shimmer's pull chance and the set it measured it in", () => {
    const lines = rarityGuideLines(allPrintings(), allRarities(), allEditions(), allSets());
    const xr = lines[0]?.rows[0];

    expect(xr?.pull).toBe('About 1 in 130 packs');
    expect(xr?.pullMeasuredIn).toBe('Rainbow Edition · Series 2');
  });

  it('names the tier where Shimmer writes it differently from the catalog', () => {
    const rows = rarityGuide(allPrintings(), allRarities(), allEditions(), allSets());
    const ugr = rows.find((row) => row.rarity.id === 'rarity-mlp-fun-moments-ugr');

    expect(ugr?.aliases.map((alias) => alias.name)).toEqual([
      'Ultra Gold Rare',
      'Ultra Golden Rare',
    ]);
    expect(ugr?.aliases[0]?.where).toBe('Fun Moments Edition · Series 4');
    expect(ugr?.aliases[1]?.where.split(', ').sort()).toEqual([
      'Fun Moments Edition · Series 2',
      'Fun Moments Edition · Series 3',
    ]);
  });

  it('leaves an edition with no tier out instead of showing it empty', () => {
    const rows = rarityGuide(
      [],
      [rarity('tier-z', 'TZ', 'Test tier', 'edition-x')],
      [edition('edition-x', 'Test Edition'), edition('edition-empty', 'Empty Edition')],
      [],
    );

    expect(rows.map((row) => row.edition.id)).toEqual(['edition-x']);
  });
});
