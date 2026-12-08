import type {
  CardCondition,
  CollectionSummary,
  Finish,
  InventoryEntry,
  Language,
  OwnershipFilter,
  PersistedState,
  Printing,
  Rarity,
  SeriesProgress,
  SetProgress,
  SetRecord,
  SortKey,
  WishlistEntry,
} from '@/domain/types';

/** Quantities are non-negative integers; this is the ceiling for one printing. */
export const MAX_QUANTITY = 99;

export const CONDITIONS: CardCondition[] = ['NM', 'LP', 'MP', 'HP'];

export const CONDITION_LABELS: Record<CardCondition, string> = {
  NM: 'Near mint',
  LP: 'Lightly played',
  MP: 'Moderately played',
  HP: 'Heavily played',
};

export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(MAX_QUANTITY, Math.max(0, Math.trunc(value)));
}

export function quantityOf(
  state: Pick<PersistedState, 'inventory'>,
  printingId: string,
): number {
  return state.inventory[printingId]?.quantity ?? 0;
}

/**
 * Set an absolute quantity. Zero removes the inventory row entirely, so a card
 * leaves the collection without leaving the catalog.
 */
export function setQuantity(
  state: PersistedState,
  printingId: string,
  quantity: number,
  options: { condition?: CardCondition; now: string },
): PersistedState {
  const next = clampQuantity(quantity);
  const inventory = { ...state.inventory };

  if (next === 0) {
    delete inventory[printingId];
    return { ...state, inventory };
  }

  const existing = inventory[printingId];
  const entry: InventoryEntry = {
    printingId,
    quantity: next,
    condition: options.condition ?? existing?.condition ?? 'NM',
    updatedAt: options.now,
  };
  inventory[printingId] = entry;
  return { ...state, inventory };
}

/**
 * Give every listed printing one copy without touching the copies already there:
 * an owned printing keeps its quantity and condition, and the state comes back
 * unchanged when every printing is owned, so a repeated tap rewrites nothing.
 */
export function markPrintingsOwned(
  state: PersistedState,
  printingIds: string[],
  now: string,
): PersistedState {
  const missing = printingIds.filter(
    (printingId) => (state.inventory[printingId]?.quantity ?? 0) === 0,
  );
  if (missing.length === 0) return state;

  const inventory = { ...state.inventory };
  for (const printingId of missing) {
    inventory[printingId] = { printingId, quantity: 1, condition: 'NM', updatedAt: now };
  }
  return { ...state, inventory };
}

/**
 * Take back the copies a bulk mark added: the listed printings lose their
 * inventory entry in one state write. A printing that was already owned keeps
 * its entry, so an undo never discards copies the bulk mark did not create.
 */
export function unmarkPrintingsOwned(
  state: PersistedState,
  printingIds: string[],
): PersistedState {
  const owned = printingIds.filter((printingId) => state.inventory[printingId]);
  if (owned.length === 0) return state;

  const inventory = { ...state.inventory };
  for (const printingId of owned) delete inventory[printingId];
  return { ...state, inventory };
}

/**
 * Add every listed printing to the wishlist unless it is already there: one
 * state write for a whole batch, keeping the priorities already chosen.
 */
export function wishlistPrintings(
  state: PersistedState,
  printingIds: string[],
  now: string,
): PersistedState {
  const added = printingIds.filter((printingId) => !state.wishlist[printingId]);
  if (added.length === 0) return state;

  const wishlist = { ...state.wishlist };
  for (const printingId of added) {
    wishlist[printingId] = { printingId, priority: 2, addedAt: now };
  }
  return { ...state, wishlist };
}

export function adjustQuantity(
  state: PersistedState,
  printingId: string,
  delta: number,
  options: { condition?: CardCondition; now: string },
): PersistedState {
  return setQuantity(state, printingId, quantityOf(state, printingId) + delta, options);
}

export function setCondition(
  state: PersistedState,
  printingId: string,
  condition: CardCondition,
  now: string,
): PersistedState {
  const existing = state.inventory[printingId];
  if (!existing) return state;
  return {
    ...state,
    inventory: {
      ...state.inventory,
      [printingId]: { ...existing, condition, updatedAt: now },
    },
  };
}

/** Wishlist membership is independent of ownership in both directions. */
export function toggleWishlist(
  state: PersistedState,
  printingId: string,
  now: string,
): PersistedState {
  const wishlist = { ...state.wishlist };
  if (wishlist[printingId]) {
    delete wishlist[printingId];
    return { ...state, wishlist };
  }
  const entry: WishlistEntry = { printingId, priority: 2, addedAt: now };
  wishlist[printingId] = entry;
  return { ...state, wishlist };
}

export function collectionSummary(
  state: PersistedState,
  printings: Printing[],
): CollectionSummary {
  const known = new Map(printings.map((printing) => [printing.id, printing]));
  let totalCards = 0;
  let uniquePrintings = 0;
  let duplicateCopies = 0;
  const setIds = new Set<string>();

  for (const entry of Object.values(state.inventory)) {
    if (entry.quantity <= 0) continue;
    const printing = known.get(entry.printingId);
    if (!printing) continue;
    uniquePrintings += 1;
    totalCards += entry.quantity;
    duplicateCopies += Math.max(0, entry.quantity - 1);
    setIds.add(printing.setId);
  }

  return {
    totalCards,
    uniquePrintings,
    duplicateCopies,
    setCount: setIds.size,
  };
}

/**
 * Completion counts unique printings, never quantities. A set can state an
 * official card total before its card list is imported, so the denominator is
 * the larger of the known printings and that count.
 */
export function calcSetProgress(
  setId: string,
  printings: Printing[],
  inventory: Record<string, InventoryEntry>,
  cardCount: number | null = null,
): SetProgress {
  const inSet = printings.filter((printing) => printing.setId === setId);
  const owned = inSet.filter((printing) => (inventory[printing.id]?.quantity ?? 0) > 0).length;
  const total = Math.max(inSet.length, cardCount ?? 0);
  return {
    setId,
    owned,
    total,
    percent: total === 0 ? 0 : Math.round((owned / total) * 100),
  };
}

/**
 * One series' progress: it adds up the sets the series holds, so the series row
 * on home and the tiles on its page cannot disagree.
 */
export function calcSeriesProgress(
  sets: SetRecord[],
  printings: Printing[],
  inventory: Record<string, InventoryEntry>,
): SeriesProgress {
  const perSet = sets.map((set) =>
    calcSetProgress(set.id, printings, inventory, set.cardCount),
  );
  const owned = perSet.reduce((sum, progress) => sum + progress.owned, 0);
  const total = perSet.reduce((sum, progress) => sum + progress.total, 0);
  return { owned, total, percent: total === 0 ? 0 : Math.round((owned / total) * 100) };
}

export interface PrintingFilters {
  ownership: OwnershipFilter;
  rarityId: string | 'all';
  language: Language | 'all';
  finish: Finish | 'all';
}

export const DEFAULT_FILTERS: PrintingFilters = {
  ownership: 'all',
  rarityId: 'all',
  language: 'all',
  finish: 'all',
};

export function filterPrintings(
  printings: Printing[],
  inventory: Record<string, InventoryEntry>,
  filters: PrintingFilters,
  wishlist: Record<string, WishlistEntry> = {},
): Printing[] {
  return printings.filter((printing) => {
    const quantity = inventory[printing.id]?.quantity ?? 0;
    if (filters.ownership === 'owned' && quantity === 0) return false;
    if (filters.ownership === 'missing' && quantity > 0) return false;
    if (filters.ownership === 'wishlist' && !wishlist[printing.id]) return false;
    if (filters.ownership === 'duplicates' && quantity < 2) return false;
    if (filters.rarityId !== 'all' && printing.rarityId !== filters.rarityId) return false;
    if (filters.language !== 'all' && printing.language !== filters.language) return false;
    if (filters.finish !== 'all' && printing.finish !== filters.finish) return false;
    return true;
  });
}

function codeChunks(code: string): (string | number)[] {
  return code
    .toUpperCase()
    .match(/(\d+|[A-Z]+)/g)
    ?.map((chunk) => (/^\d+$/.test(chunk) ? Number(chunk) : chunk)) ?? [];
}

export function compareCodes(a: string, b: string): number {
  const left = codeChunks(a);
  const right = codeChunks(b);
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const l = left[index];
    const r = right[index];
    if (l === undefined) return -1;
    if (r === undefined) return 1;
    if (l === r) continue;
    if (typeof l === 'number' && typeof r === 'number') return l - r;
    return String(l).localeCompare(String(r));
  }
  return 0;
}

/**
 * The list in the chosen order. A price sort leads with the highest value and
 * needs the PriceCharting cents by printing id: a card its guide leaves
 * unpriced follows the priced ones in code order rather than counting as
 * worthless.
 */
export function sortPrintings(
  printings: Printing[],
  sortKey: SortKey,
  rarityOrder: string[] = [],
  prices?: ReadonlyMap<string, number>,
): Printing[] {
  const copy = [...printings];
  copy.sort((a, b) => {
    if (sortKey === 'price') {
      const cents = (printing: Printing) => prices?.get(printing.id) ?? -1;
      const byPrice = cents(b) - cents(a);
      return byPrice !== 0 ? byPrice : compareCodes(a.code, b.code);
    }
    if (sortKey === 'name') {
      const byName = a.name.localeCompare(b.name);
      return byName !== 0 ? byName : compareCodes(a.code, b.code);
    }
    if (sortKey === 'rarity') {
      const ai = rarityOrder.indexOf(a.rarityId);
      const bi = rarityOrder.indexOf(b.rarityId);
      const rank = (value: number) => (value === -1 ? rarityOrder.length : value);
      const byRarity = rank(ai) - rank(bi);
      return byRarity !== 0 ? byRarity : compareCodes(a.code, b.code);
    }
    return compareCodes(a.code, b.code);
  });
  return copy;
}

/**
 * The set page's grid sections: one per tier the set prints, in the order the
 * screen shows them. They keep the tiers' own (catalog) order until a price
 * sort asks otherwise: then each section follows the highest value it holds,
 * so the priciest card leads the page, and a section with nothing priced keeps
 * its place after the priced ones.
 */
export function tierSections<T extends { rarity: Rarity }>(
  tiers: T[],
  visible: Printing[],
  sortKey: SortKey,
  prices: ReadonlyMap<string, number> = new Map(),
): (T & { printings: Printing[] })[] {
  const sections: (T & { printings: Printing[] })[] = tiers.flatMap((tier) => {
    const rows = visible.filter((printing) => printing.rarityId === tier.rarity.id);
    return rows.length > 0 ? [{ ...tier, printings: rows }] : [];
  });
  if (sortKey !== 'price') return sections;

  const top = (rows: Printing[]) =>
    rows.reduce((best, printing) => Math.max(best, prices.get(printing.id) ?? -1), -1);
  sections.sort((a, b) => top(b.printings) - top(a.printings));
  return sections;
}

export function ownedEntries(
  inventory: Record<string, InventoryEntry>,
): InventoryEntry[] {
  return Object.values(inventory)
    .filter((entry) => entry.quantity > 0)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function duplicateEntries(
  inventory: Record<string, InventoryEntry>,
): InventoryEntry[] {
  return Object.values(inventory)
    .filter((entry) => entry.quantity > 1)
    .sort((a, b) => b.quantity - a.quantity);
}

export function wishlistEntries(
  wishlist: Record<string, WishlistEntry>,
): WishlistEntry[] {
  return Object.values(wishlist).sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return b.addedAt.localeCompare(a.addedAt);
  });
}
