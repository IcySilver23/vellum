import {
  guideEntryFor,
  pullLabel,
  RARITY_GUIDE_SOURCE,
  rarityGuideEntries,
} from '@/domain/rarityPulls';
import { allRarities, allSets } from '@/repositories/catalogRepository';

describe('rarity pulls', () => {
  it('keys every row to a tier and a set the catalog holds', () => {
    const rarityIds = new Set(allRarities().map((rarity) => rarity.id));
    const setIds = new Set(allSets().map((set) => set.id));

    expect(rarityGuideEntries.length).toBeGreaterThan(0);
    for (const entry of rarityGuideEntries) {
      expect(rarityIds.has(entry.rarityId)).toBe(true);
      expect(setIds.has(entry.measuredInSetId)).toBe(true);
      for (const id of entry.unnamedInSetIds) expect(setIds.has(id)).toBe(true);
      for (const alias of entry.aliases) {
        for (const id of alias.setIds) expect(setIds.has(id)).toBe(true);
      }
    }
    expect(new Set(rarityGuideEntries.map((entry) => entry.rank)).size).toBe(
      rarityGuideEntries.length,
    );
  });

  it('transcribes a figure without rounding it to a friendlier number', () => {
    expect(guideEntryFor('rarity-mlp-moon-dz-zr')?.pull).toEqual({ oneIn: 4000, unit: 'packs' });
  });

  it('formats each kind of figure the way Shimmer prints it', () => {
    expect(pullLabel({ oneIn: 130, unit: 'packs' })).toBe('About 1 in 130 packs');
    expect(pullLabel({ oneIn: 4000, unit: 'packs' })).toBe('About 1 in 4,000 packs');
    expect(pullLabel({ hits: 8, draws: 10, unit: 'packs' })).toBe('About 8 in 10 packs');
    expect(pullLabel({ per: 2, unit: 'packs' })).toBe('About 2 per pack');
    expect(pullLabel({ oneIn: 1, unit: 'packs' })).toBe('About 1 per pack');
  });

  it('names the tier where Shimmer writes it differently from the catalog', () => {
    const parallel = guideEntryFor('rarity-mlp-rainbow-base');
    expect(parallel?.aliases.map((alias) => alias.name)).toEqual(['Parallel Normal']);
    expect(parallel?.aliases[0]?.setIds).toEqual(['mlp-rainbow-2']);
  });

  it('records where its order and figures come from and that it grants no licence', () => {
    expect(RARITY_GUIDE_SOURCE.url).toContain('shimmer.cards');
    expect(RARITY_GUIDE_SOURCE.checked).toBe('2026-12-04');
    expect(RARITY_GUIDE_SOURCE.licenseNotes).toContain('no reuse licence');
    expect(RARITY_GUIDE_SOURCE.licenseNotes).toContain('unverified community data');
  });
});
