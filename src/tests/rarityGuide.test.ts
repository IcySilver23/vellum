import { rarityGuide } from '@/domain/rarityGuide';
import type { Edition, Rarity } from '@/domain/types';
import { allEditions, allPrintings, allRarities } from '@/repositories/catalogRepository';

function edition(id: string, name: string): Edition {
  return { id, franchiseId: 'mlp',
    line: 'collectible', name, subtitle: 'Series', description: '', demo: true };
}

function rarity(id: string, code: string, label: string, scopeId: string): Rarity {
  return { id, code, label, description: 'Published tier.', scopeId };
}

describe('rarity guide', () => {
  it('lists every bundled tier once and accounts for every printing', () => {
    const printings = allPrintings();
    const tiers = rarityGuide(printings, allRarities(), allEditions()).flatMap(
      (group) => group.tiers,
    );

    expect(tiers).toHaveLength(allRarities().length);
    expect(new Set(tiers.map((tier) => tier.rarity.id)).size).toBe(tiers.length);
    // No printing is dropped, and none is counted twice.
    expect(tiers.reduce((total, tier) => total + tier.printings, 0)).toBe(printings.length);
    for (const tier of tiers) expect(tier.sets).toBeGreaterThan(0);
  });

  it('reads a code inside its own edition rather than across the catalog', () => {
    const tiers = rarityGuide(allPrintings(), allRarities(), allEditions()).flatMap(
      (group) => group.tiers,
    );
    // "SR" names several different tiers in this catalog, so the guide keeps
    // one row per edition instead of merging them under the code.
    const sr = tiers.filter((tier) => tier.rarity.code === 'SR');
    expect(sr.length).toBeGreaterThan(1);
    expect(new Set(sr.map((tier) => tier.rarity.label)).size).toBeGreaterThan(1);
    expect(
      sr.some((tier) => tier.rarity.label === 'Secret Rare'),
    ).toBe(true);
    expect(sr.some((tier) => tier.rarity.label === 'Silver Rare')).toBe(true);
  });

  it('names the sibling that shares its written name inside the same edition', () => {
    const tiers = rarityGuide(allPrintings(), allRarities(), allEditions()).flatMap(
      (group) => group.tiers,
    );
    const secret = tiers.find((tier) => tier.rarity.id === 'rarity-mlp-moon-sr');
    expect(secret?.sharedWith).toEqual(['SC']);

    const sc = tiers.find((tier) => tier.rarity.id === 'rarity-mlp-moon-sc');
    expect(sc?.sharedWith).toEqual(['SR']);

    // A tier whose name is unique in its edition carries no sibling note.
    const rare = tiers.find((tier) => tier.rarity.id === 'rarity-mlp-moon-r');
    expect(rare?.sharedWith).toEqual([]);
  });

  it('counts a set once however many of its printings carry the tier', () => {
    const groups = rarityGuide(
      [
        { rarityId: 'tier-y', setId: 'set-a' },
        { rarityId: 'tier-y', setId: 'set-a' },
        { rarityId: 'tier-y', setId: 'set-b' },
      ],
      [rarity('tier-y', 'TY', 'Test tier', 'edition-x')],
      [edition('edition-x', 'Test Edition')],
    );

    expect(groups).toHaveLength(1);
    expect(groups[0]?.tiers[0]).toMatchObject({ printings: 3, sets: 2 });
  });

  it('keeps a defined tier that no bundled printing carries, with zero counts', () => {
    const groups = rarityGuide(
      [],
      [rarity('tier-z', 'TZ', 'Test tier', 'edition-x')],
      [edition('edition-x', 'Test Edition')],
    );

    expect(groups[0]?.tiers[0]).toMatchObject({ printings: 0, sets: 0, sharedWith: [] });
  });

  it('leaves an edition with no tier out instead of showing it empty', () => {
    const groups = rarityGuide(
      [],
      [rarity('tier-z', 'TZ', 'Test tier', 'edition-x')],
      [edition('edition-x', 'Test Edition'), edition('edition-empty', 'Empty Edition')],
    );

    expect(groups.map((group) => group.edition.id)).toEqual(['edition-x']);
  });
});
