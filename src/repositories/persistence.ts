import { cleanBinderName, MAX_BINDERS } from '@/domain/binders';
import {
  clampQuantity,
  CONDITIONS,
} from '@/domain/collection';
import { hasPrinting } from '@/repositories/catalogRepository';
import { hasSealedProduct } from '@/repositories/sealedStore';
import { DEMO_INVENTORY_SEED, DEMO_WISHLIST_SEED } from '@/repositories/catalogStore';
import type {
  Binder,
  CardCondition,
  InventoryEntry,
  PersistedState,
  WishlistEntry,
} from '@/domain/types';

export const STORAGE_KEY = 'vellum.collection';
export const CURRENT_VERSION = 4;
export const MAX_RECENT_SEARCHES = 6;

export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeCondition(value: unknown): CardCondition {
  return CONDITIONS.includes(value as CardCondition) ? (value as CardCondition) : 'NM';
}

/**
 * Fresh installs start from the demo fixture so the interface has something to
 * render. Every seeded row is labelled demo data in the UI.
 */
export function createDemoState(now: string = new Date().toISOString()): PersistedState {
  const inventory: Record<string, InventoryEntry> = {};
  for (const seed of DEMO_INVENTORY_SEED) {
    if (!hasPrinting(seed.printingId)) continue;
    inventory[seed.printingId] = {
      printingId: seed.printingId,
      quantity: clampQuantity(seed.quantity),
      condition: 'NM',
      updatedAt: now,
    };
  }

  const wishlist: Record<string, WishlistEntry> = {};
  for (const printingId of DEMO_WISHLIST_SEED) {
    if (!hasPrinting(printingId)) continue;
    wishlist[printingId] = { printingId, priority: 2, addedAt: now };
  }

  return {
    version: CURRENT_VERSION,
    onboardingComplete: false,
    preferences: { theme: 'light', language: 'en', franchiseId: 'mlp' },
    inventory,
    wishlist,
    binders: {},
    sealed: {},
    sealedWishlist: {},
    recentSearches: [],
  };
}

function sanitizeInventory(raw: unknown): Record<string, InventoryEntry> {
  const inventory: Record<string, InventoryEntry> = {};
  if (!isRecord(raw)) return inventory;

  for (const [printingId, value] of Object.entries(raw)) {
    // Rows for printings that no longer exist in the catalog are dropped rather
    // than carried around as ghost inventory.
    if (!hasPrinting(printingId)) continue;

    if (typeof value === 'number') {
      const quantity = clampQuantity(value);
      if (quantity > 0) {
        inventory[printingId] = {
          printingId,
          quantity,
          condition: 'NM',
          updatedAt: new Date(0).toISOString(),
        };
      }
      continue;
    }

    if (!isRecord(value)) continue;
    const quantity = clampQuantity(typeof value.quantity === 'number' ? value.quantity : 0);
    if (quantity === 0) continue;
    inventory[printingId] = {
      printingId,
      quantity,
      condition: normalizeCondition(value.condition),
      updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : new Date(0).toISOString(),
    };
  }

  return inventory;
}

function sanitizeWishlist(raw: unknown): Record<string, WishlistEntry> {
  const wishlist: Record<string, WishlistEntry> = {};
  const add = (printingId: string, priority: 1 | 2 | 3, addedAt: string) => {
    if (!hasPrinting(printingId)) return;
    wishlist[printingId] = { printingId, priority, addedAt };
  };

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') add(item, 2, new Date(0).toISOString());
    }
    return wishlist;
  }

  if (!isRecord(raw)) return wishlist;
  for (const [printingId, value] of Object.entries(raw)) {
    if (typeof value === 'string') {
      add(printingId, 2, new Date(0).toISOString());
      continue;
    }
    if (!isRecord(value)) continue;
    const priority = value.priority === 1 || value.priority === 3 ? value.priority : 2;
    add(
      printingId,
      priority,
      typeof value.addedAt === 'string' ? value.addedAt : new Date(0).toISOString(),
    );
  }
  return wishlist;
}

function sanitizeBinders(raw: unknown): Record<string, Binder> {
  const binders: Record<string, Binder> = {};
  if (!isRecord(raw)) return binders;
  const fallbackTime = new Date(0).toISOString();

  for (const [id, value] of Object.entries(raw)) {
    if (!isRecord(value)) continue;
    // A binder without a usable name is not worth restoring.
    const name = cleanBinderName(typeof value.name === 'string' ? value.name : '');
    if (!name) continue;

    const rawIds = Array.isArray(value.printingIds) ? value.printingIds : [];
    const printingIds = [...new Set(rawIds)].filter(
      (printingId): printingId is string =>
        typeof printingId === 'string' && hasPrinting(printingId),
    );

    binders[id] = {
      id,
      name,
      printingIds,
      createdAt: typeof value.createdAt === 'string' ? value.createdAt : fallbackTime,
      updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : fallbackTime,
    };
    if (Object.keys(binders).length >= MAX_BINDERS) break;
  }

  return binders;
}

function sanitizeSealed(raw: unknown): PersistedState['sealed'] {
  const sealed: PersistedState['sealed'] = {};
  if (!isRecord(raw)) return sealed;
  const fallbackTime = new Date(0).toISOString();

  for (const [productId, value] of Object.entries(raw)) {
    // A box the sealed dataset no longer publishes is dropped, like a printing
    // that left the catalog.
    if (!hasSealedProduct(productId)) continue;

    const quantity = isRecord(value)
      ? clampQuantity(typeof value.quantity === 'number' ? value.quantity : 0)
      : typeof value === 'number'
        ? clampQuantity(value)
        : 0;
    if (quantity === 0) continue;

    sealed[productId] = {
      productId,
      quantity,
      updatedAt:
        isRecord(value) && typeof value.updatedAt === 'string'
          ? value.updatedAt
          : fallbackTime,
    };
  }

  return sealed;
}

function sanitizeSealedWishlist(raw: unknown): Record<string, string> {
  const wishlist: Record<string, string> = {};
  const fallbackTime = new Date(0).toISOString();
  const add = (productId: string, addedAt: string) => {
    if (!hasSealedProduct(productId)) return;
    wishlist[productId] = addedAt;
  };

  if (Array.isArray(raw)) {
    for (const item of raw) if (typeof item === 'string') add(item, fallbackTime);
    return wishlist;
  }
  if (!isRecord(raw)) return wishlist;
  for (const [productId, value] of Object.entries(raw)) {
    add(productId, typeof value === 'string' ? value : fallbackTime);
  }
  return wishlist;
}

function sanitizeRecentSearches(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const value = item.trim();
    if (value.length === 0 || seen.has(value.toLowerCase())) continue;
    seen.add(value.toLowerCase());
    result.push(value);
    if (result.length === MAX_RECENT_SEARCHES) break;
  }
  return result;
}

/**
 * Versioned migration. Version 1 stored quantities as bare numbers and the
 * wishlist as an array of ids; version 2 adds conditions, timestamps and
 * priorities; version 3 adds binders; version 4 adds sealed inventory and the
 * sealed wishlist. Unknown or corrupt payloads fall back to the demo fixture
 * instead of crashing on launch.
 */
export function migratePersistedState(raw: unknown, now: string): PersistedState {
  const fallback = createDemoState(now);
  if (!isRecord(raw)) return fallback;

  const rawVersion = typeof raw.version === 'number' ? raw.version : 1;
  if (rawVersion > CURRENT_VERSION) return fallback;

  const rawPreferences = isRecord(raw.preferences) ? raw.preferences : {};
  const theme =
    rawPreferences.theme === 'dark' || rawPreferences.theme === 'system'
      ? rawPreferences.theme
      : 'light';
  const language = rawPreferences.language === 'zh' ? 'zh' : 'en';
  const franchiseId =
    typeof rawPreferences.franchiseId === 'string' ? rawPreferences.franchiseId : 'mlp';

  return {
    version: CURRENT_VERSION,
    onboardingComplete: raw.onboardingComplete === true,
    preferences: { theme, language, franchiseId },
    inventory: sanitizeInventory(raw.inventory),
    wishlist: sanitizeWishlist(raw.wishlist),
    binders: sanitizeBinders(raw.binders),
    sealed: sanitizeSealed(raw.sealed),
    sealedWishlist: sanitizeSealedWishlist(raw.sealedWishlist),
    recentSearches: sanitizeRecentSearches(raw.recentSearches),
  };
}

export async function loadPersistedState(
  storage: KeyValueStorage,
  now: string = new Date().toISOString(),
): Promise<PersistedState> {
  const payload = await storage.getItem(STORAGE_KEY);
  if (!payload) return createDemoState(now);

  try {
    return migratePersistedState(JSON.parse(payload), now);
  } catch {
    return createDemoState(now);
  }
}

export async function savePersistedState(
  storage: KeyValueStorage,
  state: PersistedState,
): Promise<void> {
  await storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export async function clearPersistedState(storage: KeyValueStorage): Promise<void> {
  await storage.removeItem(STORAGE_KEY);
}
