/**
 * The copy of a set's guide the card page keeps on the device. This module is
 * pure so the same parser can be tested without the storage layer: a stored
 * guide is only ever read back by a screen, never written from one.
 */

import type { PriceGuideEntry } from '@/domain/pricecharting';

const STORAGE_PREFIX = 'vellum.prices.';
/** A stored guide is read again after a day; the panel shows the date either way. */
export const STALE_MS = 24 * 60 * 60 * 1000;

export interface StoredPriceGuide {
  /** When the page was read, so a screen can say when it was checked. */
  fetchedAt: string;
  entries: PriceGuideEntry[];
}

export function storageKey(setId: string): string {
  return `${STORAGE_PREFIX}${setId}`;
}

export function entriesOf(raw: unknown): PriceGuideEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row): PriceGuideEntry[] => {
    if (typeof row !== 'object' || row === null) return [];
    const entry = row as { code?: unknown; parallel?: unknown; cents?: unknown };
    if (typeof entry.code !== 'string' || typeof entry.parallel !== 'boolean') return [];
    if (entry.cents !== null && typeof entry.cents !== 'number') return [];
    return [{ code: entry.code, parallel: entry.parallel, cents: entry.cents }];
  });
}

export function parseStored(raw: string | null): StoredPriceGuide | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { fetchedAt?: unknown; entries?: unknown };
    if (typeof value.fetchedAt !== 'string') return null;
    const entries = entriesOf(value.entries);
    return entries.length > 0 ? { fetchedAt: value.fetchedAt, entries } : null;
  } catch {
    return null;
  }
}
