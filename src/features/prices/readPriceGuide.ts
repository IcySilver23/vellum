/**
 * Server-side read of a PriceCharting console page. The pages allow no
 * cross-origin browser read, so the app asks its own API route and this module
 * does the one fetch.
 *
 * A read is cached for the life of the server process. The Expo dev server
 * re-evaluates the route per request, so no cache survived there while it was
 * checked; the device's own copy, kept for a day, is what limits reads, and a
 * failed page is not cached, so it is simply asked again when the collector
 * taps “Check again”. The site asks for one request a second at most, and the
 * app never loops over cards: one page holds a whole set.
 */

import {
  parsePriceGuide,
  priceGuideUrl,
  type PriceGuideEntry,
} from '@/domain/pricecharting';

const USER_AGENT = 'Vellum/0.1 (private collector app; one page per set)';
const CACHE_MS = 6 * 60 * 60 * 1000;

interface CacheEntry {
  entries: PriceGuideEntry[];
  fetchedAt: string;
  fetchedMs: number;
}

const cache = new Map<string, CacheEntry>();

export interface PriceGuideRead {
  entries: PriceGuideEntry[];
  fetchedAt: string;
  sourceUrl: string;
}

async function fetchConsole(slug: string): Promise<CacheEntry> {
  const response = await fetch(priceGuideUrl(slug), {
    headers: {
      // Identity keeps the page's own prices in the body, as the browser gets
      // them; a compressed variant came back without prices while checked.
      'user-agent': USER_AGENT,
      accept: '*/*',
      'accept-encoding': 'identity',
    },
  });
  if (!response.ok) {
    throw new Error(`PriceCharting answered ${response.status}.`);
  }

  const entries = parsePriceGuide(await response.text());
  if (entries.length === 0) {
    throw new Error('PriceCharting listed no card rows for this console.');
  }

  return { entries, fetchedAt: new Date().toISOString(), fetchedMs: Date.now() };
}

export async function readPriceGuide(
  slug: string,
  options: { force?: boolean } = {},
): Promise<PriceGuideRead> {
  const cached = cache.get(slug);
  if (cached && !options.force && Date.now() - cached.fetchedMs < CACHE_MS) {
    return toRead(slug, cached);
  }

  const entry = await fetchConsole(slug);
  cache.set(slug, entry);
  return toRead(slug, entry);
}

function toRead(slug: string, entry: CacheEntry): PriceGuideRead {
  return { entries: entry.entries, fetchedAt: entry.fetchedAt, sourceUrl: priceGuideUrl(slug) };
}
