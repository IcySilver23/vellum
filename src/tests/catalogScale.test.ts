import { compareCodes } from '@/domain/collection';
import { importCatalogDataset, searchCatalogIn } from '@/domain/catalogDataset';
import { migratePersistedState } from '@/repositories/persistence';
import {
  DEMO_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';
import {
  buildSyntheticDataset,
  SYNTHETIC_PRINTING_COUNT,
} from '@/tests/support/syntheticCatalog';

const NOW = '2026-02-02T00:00:00.000Z';
const FILTERS = { language: 'all', ownership: 'all', sort: 'code' } as const;

describe('catalog at realistic scale', () => {
  it('imports a few thousand labelled synthetic printings within a budget', () => {
    expect(SYNTHETIC_PRINTING_COUNT).toBeGreaterThanOrEqual(2000);

    const startedAt = performance.now();
    const result = importCatalogDataset(buildSyntheticDataset());
    const elapsed = performance.now() - startedAt;

    expect(result.catalog).not.toBeNull();
    expect(result.stats.printings).toBe(SYNTHETIC_PRINTING_COUNT);
    expect(result.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
    expect(elapsed).toBeLessThan(5000);
  });

  describe('search over the synthetic catalog', () => {
    const catalog = importCatalogDataset(buildSyntheticDataset()).catalog;

    it('loads once for the search cases', () => {
      expect(catalog).not.toBeNull();
      expect(catalog?.printings).toHaveLength(SYNTHETIC_PRINTING_COUNT);
      expect(catalog?.sets).toHaveLength(36);
    });

    it('finds one exact printed code quickly among thousands', () => {
      if (!catalog) throw new Error('synthetic dataset failed to import');
      const target = catalog.printings[1234];
      if (!target) throw new Error('synthetic catalog has no printing at 1234');

      const startedAt = performance.now();
      const result = searchCatalogIn(catalog, target.code, FILTERS, {});
      const elapsed = performance.now() - startedAt;

      expect(result.printings.map((row) => row.id)).toContain(target.id);
      expect(elapsed).toBeLessThan(1000);
    });

    it('matches a card name across thousands of printings', () => {
      if (!catalog) throw new Error('synthetic dataset failed to import');
      const result = searchCatalogIn(catalog, 'Synthetic identity 7', FILTERS, {});
      expect(result.printings.length).toBeGreaterThan(0);
      expect(result.printings.every((row) => row.name === 'Synthetic identity 7')).toBe(true);
    });

    it('finds sets by name', () => {
      if (!catalog) throw new Error('synthetic dataset failed to import');
      const result = searchCatalogIn(catalog, 'Synthetic set 2-', FILTERS, {});
      expect(result.sets).toHaveLength(12);
    });

    it('applies ownership filters to inventory rows', () => {
      if (!catalog) throw new Error('synthetic dataset failed to import');
      const target = catalog.printings[77];
      if (!target) throw new Error('synthetic catalog has no printing at 77');

      const inventory = {
        [target.id]: {
          printingId: target.id,
          quantity: 2,
          condition: 'NM' as const,
          updatedAt: NOW,
        },
      };
      const duplicates = searchCatalogIn(
        catalog,
        '',
        { ...FILTERS, ownership: 'duplicates' },
        inventory,
      );
      expect(duplicates.printings.map((row) => row.id)).toEqual([target.id]);
    });

    it('sorts thousands of printings by code', () => {
      if (!catalog) throw new Error('synthetic dataset failed to import');
      const sorted = searchCatalogIn(catalog, '', FILTERS, {}).printings;
      expect(sorted).toHaveLength(SYNTHETIC_PRINTING_COUNT);
      const first = sorted[0];
      const second = sorted[1];
      if (!first || !second) throw new Error('sorted catalog is too short');
      expect(compareCodes(first.code, second.code)).toBeLessThanOrEqual(0);
    });

    it('keeps known printings and drops unknown rows when storing', () => {
      if (!catalog) throw new Error('synthetic dataset failed to import');
      const target = catalog.printings[2000];
      if (!target) throw new Error('synthetic catalog has no printing at 2000');

      const published = publishCatalogDataset(buildSyntheticDataset());
      expect(published.published).toBe(true);
      try {
        const state = migratePersistedState(
          {
            version: 3,
            inventory: {
              [target.id]: { quantity: 2, condition: 'NM', updatedAt: NOW },
              ghost: { quantity: 1 },
            },
            wishlist: {},
          },
          NOW,
        );
        expect(state.inventory[target.id]?.quantity).toBe(2);
        expect(state.inventory.ghost).toBeUndefined();
      } finally {
        publishCatalogDataset(DEMO_CATALOG_DATASET);
      }
    });
  });
});
