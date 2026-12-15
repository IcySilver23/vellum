/**
 * The copy of one printing's sold listings the card page keeps on the device.
 * Pure, so the same parser is tested without storage: a stored answer is only
 * read back by a screen, never written from one. An empty list is a real stored
 * answer (the check found no matching sale), which is why parsing requires the
 * check day and the list rather than at least one row.
 */

import { SOLD_WINDOW_DAYS, type SoldListing } from '@/domain/soldListings';

const STORAGE_PREFIX = 'vellum.sold.';

export interface StoredSoldListings {
  /** When the check was made, so the panel can say when it was read. */
  fetchedAt: string;
  /** The sale window the source read, in days. */
  windowDays: number;
  items: SoldListing[];
}

export function salesStorageKey(printingId: string): string {
  return `${STORAGE_PREFIX}${printingId}`;
}

export function salesOf(raw: unknown): SoldListing[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row): SoldListing[] => {
    if (typeof row !== 'object' || row === null) return [];
    const item = row as Record<string, unknown>;
    if (typeof item.soldAt !== 'string' || Number.isNaN(Date.parse(item.soldAt))) return [];
    if (
      typeof item.priceCents !== 'number' ||
      !Number.isInteger(item.priceCents) ||
      item.priceCents <= 0
    ) {
      return [];
    }
    if (typeof item.title !== 'string' || item.title.trim().length === 0) return [];
    const url =
      typeof item.url === 'string' && item.url.startsWith('https://') ? item.url : null;
    return [
      {
        soldAt: item.soldAt,
        priceCents: item.priceCents,
        title: item.title,
        url,
        bestOffer: item.bestOffer === true,
      },
    ];
  });
}

export function parseStoredSales(raw: string | null): StoredSoldListings | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as {
      fetchedAt?: unknown;
      windowDays?: unknown;
      items?: unknown;
    };
    if (typeof value.fetchedAt !== 'string' || Number.isNaN(Date.parse(value.fetchedAt))) {
      return null;
    }
    if (!Array.isArray(value.items)) return null;
    const windowDays =
      typeof value.windowDays === 'number' &&
      Number.isInteger(value.windowDays) &&
      value.windowDays > 0
        ? value.windowDays
        : SOLD_WINDOW_DAYS;
    return { fetchedAt: value.fetchedAt, windowDays, items: salesOf(value.items) };
  } catch {
    return null;
  }
}
