import {
  createDemoState,
  CURRENT_VERSION,
  loadPersistedState,
  MAX_RECENT_SEARCHES,
  migratePersistedState,
  savePersistedState,
  STORAGE_KEY,
  type KeyValueStorage,
} from '@/repositories/persistence';
import {
  DEMO_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';

// Seeded rows reference the demo printings, so select that dataset explicitly.
publishCatalogDataset(DEMO_CATALOG_DATASET);

const NOW = '2026-02-02T00:00:00.000Z';

function memoryStorage(initial: string | null = null): KeyValueStorage & {
  value: string | null;
} {
  const store = {
    value: initial,
    async getItem() {
      return store.value;
    },
    async setItem(_key: string, next: string) {
      store.value = next;
    },
    async removeItem() {
      store.value = null;
    },
  };
  return store;
}

describe('migration', () => {
  it('seeds the demo fixture when nothing is stored', async () => {
    const state = await loadPersistedState(memoryStorage(), NOW);
    expect(state.version).toBe(CURRENT_VERSION);
    expect(state.inventory.d1?.quantity).toBe(1);
    expect(Object.keys(state.wishlist)).toEqual(['d2', 'd7']);
    expect(state.onboardingComplete).toBe(false);
  });

  it('upgrades version 1 numeric inventory and array wishlist', () => {
    const state = migratePersistedState(
      {
        version: 1,
        inventory: { d1: 2, d5: 4 },
        wishlist: ['d2'],
      },
      NOW,
    );
    expect(state.version).toBe(CURRENT_VERSION);
    expect(state.inventory.d1).toMatchObject({ quantity: 2, condition: 'NM' });
    expect(state.inventory.d5?.quantity).toBe(4);
    expect(state.wishlist.d2).toBeDefined();
  });

  it('drops printings that are no longer in the catalog', () => {
    const state = migratePersistedState(
      {
        version: 2,
        inventory: { d1: { printingId: 'd1', quantity: 1, condition: 'NM' }, ghost: { quantity: 9 } },
        wishlist: { ghost: { printingId: 'ghost' }, d2: { printingId: 'd2' } },
      },
      NOW,
    );
    expect(state.inventory.ghost).toBeUndefined();
    expect(state.inventory.d1?.quantity).toBe(1);
    expect(state.wishlist.ghost).toBeUndefined();
    expect(state.wishlist.d2).toBeDefined();
  });

  it('clamps corrupt quantities and conditions', () => {
    const state = migratePersistedState(
      {
        version: 2,
        inventory: {
          d1: { quantity: -4, condition: 'nope' },
          d3: { quantity: 1000 },
          d5: { quantity: '2' },
        },
        wishlist: {},
      },
      NOW,
    );
    expect(state.inventory.d1).toBeUndefined();
    expect(state.inventory.d3?.quantity).toBe(99);
    expect(state.inventory.d5).toBeUndefined();
    expect(state.inventory.d1?.condition).toBeUndefined();
  });

  it('falls back to demo data for an unknown or corrupt payload', () => {
    expect(migratePersistedState('nonsense', NOW).inventory.d1?.quantity).toBe(1);
    expect(migratePersistedState(null, NOW).version).toBe(CURRENT_VERSION);
    expect(
      migratePersistedState({ version: 99, inventory: {} }, NOW).inventory.d1?.quantity,
    ).toBe(1);
  });

  it('keeps preferences that are still valid and resets the rest', () => {
    const state = migratePersistedState(
      {
        version: 2,
        preferences: { theme: 'dark', language: 'zh', franchiseId: 'mlp' },
        inventory: {},
        wishlist: {},
        onboardingComplete: true,
      },
      NOW,
    );
    expect(state.preferences.theme).toBe('dark');
    expect(state.preferences.language).toBe('zh');
    expect(state.onboardingComplete).toBe(true);

    const invalid = migratePersistedState(
      { version: 2, preferences: { theme: 'neon', language: 'fr' }, inventory: {}, wishlist: {} },
      NOW,
    );
    expect(invalid.preferences.theme).toBe('light');
    expect(invalid.preferences.language).toBe('en');
  });

  it('dedupes recent searches and caps their length', () => {
    const state = migratePersistedState(
      {
        version: 2,
        inventory: {},
        wishlist: {},
        recentSearches: ['Luna', 'luna', 'DEMO-003', '  ', 42, 'Moon'],
      },
      NOW,
    );
    expect(state.recentSearches).toEqual(['Luna', 'DEMO-003', 'Moon']);
    expect(MAX_RECENT_SEARCHES).toBe(6);
  });

  it('keeps sealed boxes the sealed dataset publishes and drops the rest', () => {
    const state = migratePersistedState(
      {
        version: 3,
        inventory: {},
        wishlist: {},
        sealed: {
          'sealed-mlp-moon-1': 2,
          'sealed-ghost': 3,
          'sealed-mlp-moon-2': { quantity: -1, updatedAt: NOW },
          'sealed-mlp-moon-3': { quantity: 1000, updatedAt: NOW },
        },
        sealedWishlist: ['sealed-mlp-moon-1', 'sealed-ghost'],
      },
      NOW,
    );
    expect(state.version).toBe(CURRENT_VERSION);
    expect(state.sealed['sealed-mlp-moon-1']).toMatchObject({ quantity: 2 });
    expect(state.sealed['sealed-mlp-moon-2']).toBeUndefined();
    expect(state.sealed['sealed-mlp-moon-3']?.quantity).toBe(99);
    expect(state.sealed['sealed-ghost']).toBeUndefined();
    expect(Object.keys(state.sealedWishlist)).toEqual(['sealed-mlp-moon-1']);
    // Sealed boxes never leak into card inventory.
    expect(Object.keys(state.inventory)).toEqual([]);
  });

  it('ignores a corrupt stored JSON payload instead of crashing', async () => {
    const state = await loadPersistedState(memoryStorage('{not json'), NOW);
    expect(state.inventory.d1?.quantity).toBe(1);
  });
});

describe('round trip', () => {
  it('saves and reloads sealed boxes and the sealed wishlist', async () => {
    const storage = memoryStorage();
    const original = createDemoState(NOW);
    original.sealed['sealed-mlp-moon-1'] = {
      productId: 'sealed-mlp-moon-1',
      quantity: 2,
      updatedAt: NOW,
    };
    original.sealedWishlist['sealed-mlp-moon-2'] = NOW;

    await savePersistedState(storage, original);
    const loaded = await loadPersistedState(storage, NOW);
    expect(loaded.sealed['sealed-mlp-moon-1']).toMatchObject({ quantity: 2 });
    expect(loaded.sealedWishlist['sealed-mlp-moon-2']).toBe(NOW);
  });

  it('saves and reloads the same collection', async () => {
    const storage = memoryStorage();
    const original = createDemoState(NOW);
    original.inventory.d4 = {
      printingId: 'd4',
      quantity: 3,
      condition: 'MP',
      updatedAt: NOW,
    };

    await savePersistedState(storage, original);
    expect(storage.value).not.toBeNull();

    const loaded = await loadPersistedState(storage, NOW);
    expect(loaded.inventory.d4).toMatchObject({ quantity: 3, condition: 'MP' });
    expect(loaded.inventory.d1?.quantity).toBe(1);
    expect(storage.value).toContain(`"version":${CURRENT_VERSION}`);
    expect(STORAGE_KEY).toBe('vellum.collection');
  });
});
