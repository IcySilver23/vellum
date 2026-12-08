import {
  calcSeriesProgress,
  calcSetProgress,
  clampQuantity,
  collectionSummary,
  compareCodes,
  duplicateEntries,
  filterPrintings,
  markPrintingsOwned,
  MAX_QUANTITY,
  unmarkPrintingsOwned,
  wishlistPrintings,
  quantityOf,
  setQuantity,
  sortPrintings,
  tierSections,
  toggleWishlist,
  adjustQuantity,
  DEFAULT_FILTERS,
} from '@/domain/collection';
import {
  setPrintings,
  allPrintings,
  allRarities,
  allSets,
} from '@/repositories/catalogRepository';
import {
  DEMO_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';
import { createDemoState } from '@/repositories/persistence';

// These cases assert the demo rows, so they select that dataset explicitly.
publishCatalogDataset(DEMO_CATALOG_DATASET);

const NOW = '2026-01-01T00:00:00.000Z';
const SET_ID = 'demo-set-1';

function state() {
  return createDemoState(NOW);
}

describe('clampQuantity', () => {
  it('keeps quantities non-negative integers', () => {
    expect(clampQuantity(-3)).toBe(0);
    expect(clampQuantity(2.8)).toBe(2);
    expect(clampQuantity(Number.NaN)).toBe(0);
    expect(clampQuantity(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('caps at the maximum', () => {
    expect(clampQuantity(MAX_QUANTITY + 50)).toBe(MAX_QUANTITY);
  });
});

describe('quantity editing', () => {
  it('never goes below zero when decrementing', () => {
    const empty = setQuantity(state(), 'd1', 0, { now: NOW });
    const next = adjustQuantity(empty, 'd1', -1, { now: NOW });
    expect(quantityOf(next, 'd1')).toBe(0);
    expect(next.inventory.d1).toBeUndefined();
  });

  it('adds a first copy and records an update time', () => {
    const empty = setQuantity(state(), 'd1', 0, { now: NOW });
    const next = adjustQuantity(empty, 'd1', 1, { now: NOW });
    expect(quantityOf(next, 'd1')).toBe(1);
    expect(next.inventory.d1?.updatedAt).toBe(NOW);
  });

  it('removes the row when the last copy is removed', () => {
    const next = setQuantity(state(), 'd1', 0, { now: NOW });
    expect(next.inventory.d1).toBeUndefined();
  });

  it('stores a condition alongside the quantity', () => {
    const next = setQuantity(state(), 'd4', 1, { now: NOW, condition: 'LP' });
    expect(next.inventory.d4?.condition).toBe('LP');
  });

  it('does not mutate the previous state', () => {
    const before = state();
    const after = setQuantity(before, 'd2', 3, { now: NOW });
    expect(before.inventory.d2).toBeUndefined();
    expect(after.inventory.d2?.quantity).toBe(3);
  });
});

describe('set progress', () => {
  const printings = setPrintings(SET_ID);

  it('counts unique printings, not quantities', () => {
    const initial = state();
    const before = calcSetProgress(SET_ID, printings, initial.inventory);
    const withDuplicate = setQuantity(initial, 'd3', 5, { now: NOW });
    const after = calcSetProgress(SET_ID, printings, withDuplicate.inventory);
    expect(after.owned).toBe(before.owned);
    expect(after.percent).toBe(before.percent);
  });

  it('raises progress when the first copy is added', () => {
    const empty = setQuantity(state(), 'd1', 0, { now: NOW });
    const before = calcSetProgress(SET_ID, printings, empty.inventory);
    const after = calcSetProgress(
      SET_ID,
      printings,
      setQuantity(empty, 'd2', 1, { now: NOW }).inventory,
    );
    expect(after.owned).toBe(before.owned + 1);
  });

  it('lowers progress when the last copy is removed', () => {
    const initial = state();
    const before = calcSetProgress(SET_ID, printings, initial.inventory);
    const after = calcSetProgress(
      SET_ID,
      printings,
      setQuantity(initial, 'd1', 0, { now: NOW }).inventory,
    );
    expect(after.owned).toBe(before.owned - 1);
  });

  it('adds every set in a series into the series total', () => {
    const sets = allSets();
    const printings = allPrintings();
    const inventory = state().inventory;
    const series = calcSeriesProgress(sets, printings, inventory);
    const perSet = sets.map((set) =>
      calcSetProgress(set.id, printings, inventory, set.cardCount),
    );

    expect(series.owned).toBe(perSet.reduce((sum, entry) => sum + entry.owned, 0));
    expect(series.total).toBe(perSet.reduce((sum, entry) => sum + entry.total, 0));
    expect(series.percent).toBe(
      Math.round((series.owned / series.total) * 100),
    );
  });

  it('reads zero percent for a series with no sets', () => {
    expect(calcSeriesProgress([], allPrintings(), {})).toEqual({
      owned: 0,
      total: 0,
      percent: 0,
    });
  });

  it('uses an official card count before its card list is imported', () => {
    const progress = calcSetProgress('mlp-moon-1', [], {}, 186);
    expect(progress).toMatchObject({ owned: 0, total: 186, percent: 0 });
  });

  it('never reports fewer cards than the known printings', () => {
    const progress = calcSetProgress(SET_ID, setPrintings(SET_ID), {}, 2);
    expect(progress.total).toBe(setPrintings(SET_ID).length);
  });

  it('reports 0 percent for an empty set instead of dividing by zero', () => {
    const progress = calcSetProgress('missing-set', [], {});
    expect(progress.percent).toBe(0);
    expect(progress.total).toBe(0);
  });
});

describe('filters', () => {
  const printings = setPrintings(SET_ID);
  const inventory = state().inventory;

  it('shows owned and missing printings consistently', () => {
    const owned = filterPrintings(printings, inventory, {
      ...DEFAULT_FILTERS,
      ownership: 'owned',
    });
    const missing = filterPrintings(printings, inventory, {
      ...DEFAULT_FILTERS,
      ownership: 'missing',
    });
    expect(owned.length + missing.length).toBe(printings.length);
  });

  it('updates the missing filter after an edit', () => {
    const before = filterPrintings(printings, inventory, {
      ...DEFAULT_FILTERS,
      ownership: 'missing',
    });
    const after = filterPrintings(
      printings,
      setQuantity(state(), 'd2', 1, { now: NOW }).inventory,
      { ...DEFAULT_FILTERS, ownership: 'missing' },
    );
    expect(after.length).toBe(before.length - 1);
  });

  it('filters duplicates to quantities greater than one', () => {
    const duplicates = filterPrintings(printings, inventory, {
      ...DEFAULT_FILTERS,
      ownership: 'duplicates',
    });
    expect(duplicates.map((printing) => printing.id)).toEqual(['d3']);
  });

  it('filters by language and rarity', () => {
    const chinese = filterPrintings(printings, inventory, {
      ...DEFAULT_FILTERS,
      language: 'zh',
    });
    expect(chinese).toHaveLength(0);

    const rare = filterPrintings(printings, inventory, {
      ...DEFAULT_FILTERS,
      rarityId: 'rarity-r',
    });
    expect(rare.every((printing) => printing.rarityId === 'rarity-r')).toBe(true);
  });
});

describe('sorting', () => {
  it('orders codes naturally rather than lexically', () => {
    expect(compareCodes('DEMO-003', 'DEMO-003F')).toBeLessThan(0);
    expect(compareCodes('DEMO-003F', 'DEMO-004')).toBeLessThan(0);
    expect(compareCodes('DEMO-101', 'DEMO-002')).toBeGreaterThan(0);
  });

  it('leads with the priciest value and keeps unpriced cards after it', () => {
    const printings = setPrintings(SET_ID);
    const [cheap, dear] = printings;
    const prices = new Map([
      [cheap!.id, 500],
      [dear!.id, 1200],
    ]);
    const unpriced = printings.filter(
      (printing) => printing.id !== cheap!.id && printing.id !== dear!.id,
    );
    const sorted = sortPrintings(printings, 'price', [], prices);

    expect(sorted.slice(0, 2).map((printing) => printing.id)).toEqual([dear!.id, cheap!.id]);
    expect(sorted.slice(2)).toEqual(sortPrintings(unpriced, 'code'));
    // Without a guide to read, every card is unpriced and the order is the code's.
    expect(sortPrintings(printings, 'price')).toEqual(sortPrintings(printings, 'code'));
  });

  it('sorts by name without losing cards', () => {
    const printings = setPrintings(SET_ID);
    const sorted = sortPrintings(printings, 'name', [
      'rarity-r',
      'rarity-sr',
      'rarity-ssr',
      'rarity-demo',
    ]);
    expect(sorted).toHaveLength(printings.length);
  });
});

describe('tier sections', () => {
  const printings = setPrintings(SET_ID);
  // The set page's tiers arrive in the catalog's own order: R, SR, SSR, DEMO.
  const tiers = () => allRarities().map((rarity) => ({ rarity }));

  it('leads with the tier whose priciest card is highest under a price sort', () => {
    const prices = new Map([
      ['d3-foil', 5000],
      ['d3', 100],
      ['d2', 900],
    ]);
    const sections = tierSections(
      tiers(),
      sortPrintings(printings, 'price', [], prices),
      'price',
      prices,
    );

    // SSR's foil is the priciest card, so its section leaves the catalog's
    // order for the top and its own cards lead with the foil; SR's value puts
    // it next, and R, which has no priced card, follows.
    expect(sections.map((section) => section.rarity.id)).toEqual([
      'rarity-ssr',
      'rarity-sr',
      'rarity-r',
    ]);
    expect(sections[0]?.printings.map((printing) => printing.id)).toEqual(['d3-foil', 'd3']);
  });

  it("keeps the catalog's tier order when a set has no prices", () => {
    const sections = tierSections(tiers(), sortPrintings(printings, 'price'), 'price');

    expect(sections.map((section) => section.rarity.id)).toEqual([
      'rarity-r',
      'rarity-sr',
      'rarity-ssr',
    ]);
  });

  it('keeps the catalog order under a code sort and leaves unprinted tiers out', () => {
    const sections = tierSections(tiers(), sortPrintings(printings, 'code'), 'code');

    expect(sections.map((section) => section.rarity.id)).toEqual([
      'rarity-r',
      'rarity-sr',
      'rarity-ssr',
    ]);
    // rarity-demo is printed only in demo-set-2, so it gets no section here.
    expect(sections.some((section) => section.rarity.id === 'rarity-demo')).toBe(false);
  });
});

describe('summary and duplicates', () => {
  it('counts totals, uniques and extra copies', () => {
    const demo = state();
    const summary = collectionSummary(demo, allPrintings());
    expect(summary.totalCards).toBe(4);
    expect(summary.uniquePrintings).toBe(3);
    expect(summary.duplicateCopies).toBe(1);
    expect(summary.setCount).toBe(1);
  });

  it('treats only quantity above one as duplicates', () => {
    const entries = duplicateEntries(state().inventory);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.printingId).toBe('d3');
  });

  it('keeps all demo sets visible', () => {
    expect(allSets()).toHaveLength(2);
  });
});

describe('markPrintingsOwned', () => {
  it('gives one copy to the printings without one and keeps the copies that exist', () => {
    const printings = setPrintings(SET_ID);
    const demo = state();
    const owned = markPrintingsOwned(
      demo,
      printings.map((printing) => printing.id),
      NOW,
    );

    for (const printing of printings) {
      expect(quantityOf(owned, printing.id)).toBeGreaterThan(0);
    }
    expect(quantityOf(owned, 'd1')).toBe(1);
    expect(quantityOf(owned, 'd3')).toBe(2);

    const added = printings.find((printing) => quantityOf(demo, printing.id) === 0);
    if (!added) throw new Error('the demo set has no missing printing');
    expect(owned.inventory[added.id]).toEqual({
      printingId: added.id,
      quantity: 1,
      condition: 'NM',
      updatedAt: NOW,
    });
  });

  it('leaves a set that is already complete alone', () => {
    const printings = setPrintings(SET_ID).map((printing) => printing.id);
    const complete = markPrintingsOwned(state(), printings, NOW);
    expect(markPrintingsOwned(complete, printings, NOW)).toBe(complete);
  });

  it('completes the set for every bundled printing', () => {
    const printings = setPrintings(SET_ID);
    const set = allSets().find((entry) => entry.id === SET_ID);
    const owned = markPrintingsOwned(
      state(),
      printings.map((printing) => printing.id),
      NOW,
    );
    const progress = calcSetProgress(SET_ID, printings, owned.inventory, set?.cardCount ?? null);
    expect(progress.owned).toBe(printings.length);
  });
});

describe('unmarkPrintingsOwned', () => {
  it('takes back exactly what a bulk mark added', () => {
    const printings = setPrintings(SET_ID);
    const ids = printings.map((printing) => printing.id);
    const before = state();
    const marked = markPrintingsOwned(before, ids, NOW);
    const added = ids.filter((id) => (before.inventory[id]?.quantity ?? 0) === 0);
    expect(added.length).toBeGreaterThan(0);

    const reverted = unmarkPrintingsOwned(marked, added);
    // The whole inventory is back as it was, counts and conditions included.
    expect(reverted.inventory).toEqual(before.inventory);
    expect(quantityOf(reverted, 'd3')).toBe(2);
    expect(reverted.wishlist).toEqual(before.wishlist);
  });

  it('leaves the state alone when there is nothing to take back', () => {
    const demo = state();
    expect(unmarkPrintingsOwned(demo, [])).toBe(demo);
    expect(unmarkPrintingsOwned(demo, ['not-a-printing'])).toBe(demo);
  });
});

describe('wishlist batches', () => {
  it('adds every listed printing once and keeps the entries already there', () => {
    const demo = state();
    expect(demo.wishlist.d2).toBeDefined();

    const next = wishlistPrintings(demo, ['d4', 'd2'], NOW);
    expect(next.wishlist.d4).toEqual({ printingId: 'd4', priority: 2, addedAt: NOW });
    expect(next.wishlist.d2).toEqual(demo.wishlist.d2);
    // Nothing left to add, so the same state comes back and nothing is persisted.
    expect(wishlistPrintings(next, ['d4', 'd2'], NOW)).toBe(next);
  });

  it('filters a set down to the wishlist without requiring ownership', () => {
    const demo = state();
    const rows = filterPrintings(
      setPrintings(SET_ID),
      demo.inventory,
      { ownership: 'wishlist', rarityId: 'all', language: 'all', finish: 'all' },
      demo.wishlist,
    );
    expect(rows.map((printing) => printing.id)).toContain('d2');
    expect(rows.every((printing) => demo.wishlist[printing.id])).toBe(true);
  });
});

describe('wishlist', () => {
  it('toggles independently of ownership', () => {
    const demo = state();
    expect(quantityOf(demo, 'd4')).toBe(0);
    expect(demo.wishlist.d4).toBeUndefined();

    const wishlisted = toggleWishlist(demo, 'd4', NOW);
    expect(wishlisted.wishlist.d4).toBeDefined();
    expect(quantityOf(wishlisted, 'd4')).toBe(0);

    const unwishlisted = toggleWishlist(wishlisted, 'd4', NOW);
    expect(unwishlisted.wishlist.d4).toBeUndefined();
  });

  it('can remove a seeded wishlist entry without touching inventory', () => {
    const demo = state();
    expect(demo.wishlist.d2).toBeDefined();

    const removed = toggleWishlist(demo, 'd2', NOW);
    expect(removed.wishlist.d2).toBeUndefined();
    expect(quantityOf(removed, 'd2')).toBe(0);
  });

  it('allows wishing for a card you already own', () => {
    const demo = state();
    const next = toggleWishlist(demo, 'd1', NOW);
    expect(next.wishlist.d1).toBeDefined();
    expect(quantityOf(next, 'd1')).toBe(1);
  });
});
