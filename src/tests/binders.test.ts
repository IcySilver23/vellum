import {
  createBinder,
  deleteBinder,
  MAX_BINDERS,
  sortBinders,
  toggleBinderPrinting,
} from '@/domain/binders';
import { createDemoState, CURRENT_VERSION, migratePersistedState } from '@/repositories/persistence';
import {
  DEMO_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';

// Binder rows reference the demo printings, so select that dataset explicitly.
publishCatalogDataset(DEMO_CATALOG_DATASET);

const NOW = '2026-02-02T00:00:00.000Z';
const LATER = '2026-02-03T00:00:00.000Z';

const base = createDemoState(NOW);

describe('binders', () => {
  it('creates numbered binders in order and tidies the name', () => {
    const one = createBinder(base, '  Trade   pile ', NOW);
    expect(one.binders['binder-1']).toMatchObject({ name: 'Trade pile', printingIds: [] });

    const two = createBinder(one, 'Display', LATER);
    expect(Object.keys(two.binders)).toEqual(['binder-1', 'binder-2']);
    expect(sortBinders(two.binders).map((binder) => binder.name)).toEqual([
      'Trade pile',
      'Display',
    ]);
  });

  it('ignores blank names and stops at the binder limit', () => {
    expect(createBinder(base, '   ', NOW)).toBe(base);

    let state = base;
    for (let index = 0; index < MAX_BINDERS; index += 1) {
      state = createBinder(state, `Binder ${index}`, NOW);
    }
    expect(Object.keys(state.binders)).toHaveLength(MAX_BINDERS);
    expect(createBinder(state, 'One too many', NOW)).toBe(state);
  });

  it('toggles membership without touching owned quantities', () => {
    const state = createBinder(base, 'Trade', NOW);

    const added = toggleBinderPrinting(state, 'binder-1', 'd1', NOW);
    expect(added.binders['binder-1']?.printingIds).toEqual(['d1']);
    expect(added.inventory).toEqual(state.inventory);

    const removed = toggleBinderPrinting(added, 'binder-1', 'd1', LATER);
    expect(removed.binders['binder-1']?.printingIds).toEqual([]);
    expect(removed.inventory).toEqual(state.inventory);
  });

  it('clamps long names and ignores unknown binders', () => {
    const state = createBinder(base, 'x'.repeat(80), NOW);
    expect(state.binders['binder-1']?.name).toHaveLength(40);
    expect(toggleBinderPrinting(state, 'binder-9', 'd1', NOW)).toBe(state);
    expect(deleteBinder(state, 'binder-9')).toBe(state);
  });

  it('deletes one binder and keeps the rest', () => {
    const state = createBinder(createBinder(base, 'One', NOW), 'Two', LATER);
    const after = deleteBinder(state, 'binder-1');
    expect(Object.keys(after.binders)).toEqual(['binder-2']);
    // The id counter starts from the lowest free number, so a reused slot is predictable.
    const reused = createBinder(after, 'Three', NOW);
    expect(Object.keys(reused.binders).sort()).toEqual(['binder-1', 'binder-2']);
    expect(reused.binders['binder-1']?.name).toBe('Three');
  });
});

describe('binder persistence', () => {
  it('upgrades a version 2 payload to the current version with no binders', () => {
    const state = migratePersistedState(
      { version: 2, inventory: { d1: { quantity: 1 } }, wishlist: {} },
      NOW,
    );
    expect(state.version).toBe(CURRENT_VERSION);
    expect(CURRENT_VERSION).toBe(4);
    expect(state.binders).toEqual({});
    expect(state.inventory.d1?.quantity).toBe(1);
  });

  it('restores valid binders and drops unknown or duplicate printings', () => {
    const state = migratePersistedState(
      {
        version: 3,
        inventory: {},
        wishlist: {},
        binders: {
          'binder-1': { name: '  Trade  ', printingIds: ['d1', 'ghost', 'd1'], createdAt: NOW },
          'binder-2': { name: '   ', printingIds: ['d2'] },
          'binder-3': 'nonsense',
        },
      },
      NOW,
    );
    expect(Object.keys(state.binders)).toEqual(['binder-1']);
    expect(state.binders['binder-1']).toMatchObject({
      name: 'Trade',
      printingIds: ['d1'],
      createdAt: NOW,
    });
    expect(state.binders['binder-1']?.updatedAt).toBe(new Date(0).toISOString());
  });
});
