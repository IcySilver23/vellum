import { dayKey } from '@/domain/dates';
import { dailySpotlight, highRarityIds } from '@/domain/spotlight';
import type { Printing, Rarity } from '@/domain/types';

function tier(id: string, code: string, scopeId: string, label = code): Rarity {
  return { id, code, label, description: '', scopeId };
}

const rarities: Rarity[] = [
  tier('tier-n', 'N', 'edition-a', 'Normal'),
  tier('tier-r', 'R', 'edition-a', 'Rare'),
  tier('tier-sr', 'SR', 'edition-a', 'Secret Rare'),
  tier('tier-cr', 'CR', 'edition-a', 'Creative Rare'),
  // A base parallel prints last but is not a rarity, so the chase tier stays CR.
  tier('tier-base', 'BASE', 'edition-a'),
  tier('tier-c', 'C', 'edition-b', 'Common'),
  tier('tier-ur', 'UR', 'edition-b', 'Ultra Rare'),
];

function card(id: string, rarityId: string, index: number): Printing {
  return {
    id,
    identityId: 'identity',
    setId: 'set',
    code: id.toUpperCase(),
    name: `Card ${index}`,
    rarityId,
    language: 'en',
    region: 'NA',
    finish: 'standard',
    variantLabel: null,
    frontImage: null,
    backImage: null,
    sourceId: 'test',
  };
}

const printings: Printing[] = [
  card('n1', 'tier-n', 1),
  card('n2', 'tier-n', 2),
  card('r1', 'tier-r', 3),
  card('sr1', 'tier-sr', 4),
  card('sr2', 'tier-sr', 5),
  card('cr1', 'tier-cr', 6),
  card('cr2', 'tier-cr', 7),
  card('base1', 'tier-base', 8),
  card('c1', 'tier-c', 9),
  card('ur1', 'tier-ur', 10),
  card('ur2', 'tier-ur', 11),
];

describe('daily spotlight', () => {
  it('keeps each edition\u2019s chase tier and skips a trailing base parallel', () => {
    expect([...highRarityIds(rarities)].sort()).toEqual(['tier-cr', 'tier-ur']);
  });

  it('picks the same card for the same day', () => {
    const first = dailySpotlight(printings, rarities, '2026-12-04');
    const second = dailySpotlight(printings, rarities, '2026-12-04');
    expect(first?.id).toBe(second?.id);
    expect(first?.id).toBeTruthy();
  });

  it('draws another card on other days', () => {
    const days = Array.from({ length: 30 }, (_, index) =>
      dayKey(new Date(2026, 11, 4 + index)),
    );
    const ids = new Set(days.map((day) => dailySpotlight(printings, rarities, day)?.id));
    expect(ids.size).toBeGreaterThan(1);
  });

  it('never draws a card below the chase tier', () => {
    const high = highRarityIds(rarities);
    for (let index = 0; index < 40; index += 1) {
      const day = dayKey(new Date(2026, 11, 4 + index));
      const picked = dailySpotlight(printings, rarities, day);
      expect(picked).not.toBeNull();
      expect(high.has(picked?.rarityId ?? '')).toBe(true);
    }
  });

  it('draws nothing when no tier is above the entry codes', () => {
    expect(dailySpotlight(printings, [tier('tier-n', 'N', 'edition-a')], '2026-12-04')).toBeNull();
    expect(dailySpotlight(printings, [], '2026-12-04')).toBeNull();
  });

});
