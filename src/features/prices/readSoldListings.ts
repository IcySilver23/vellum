/**
 * Server-side read of eBay sold listings through The Card API's
 * `/api/v1/market/sales`. The API key stays in the server's environment: the
 * app's own `/api/sold` route adds it, and the device only ever sees the parsed
 * rows. One check asks for the printing's code on eBay over the free tier's
 * 30-day window; when that returns no matching rows and the code has a prefixed
 * set, it asks once more with the shorter tier-and-number form, because some
 * sellers leave the prefix off. The answer is cached for the life of the server
 * process (a forced check skips that cache). The device keeps its own copy,
 * which is what limits reads; a failed read is never cached, so the next tap
 * simply asks again.
 */

import {
  codeQueryForms,
  parseSoldResponse,
  SOLD_PAGE_SIZE,
  SOLD_WINDOW_DAYS,
  type SoldListing,
} from '@/domain/soldListings';

const API_URL = 'https://www.thecardapi.com/api/v1/market/sales';
const USER_AGENT = 'Vellum/0.1 (private collector app; one card per check)';
const CACHE_MS = 6 * 60 * 60 * 1000;

export type SoldReadProblem = 'unauthorized' | 'rate-limited' | 'unreachable' | 'invalid';

export class SoldReadError extends Error {
  constructor(
    public readonly problem: SoldReadProblem,
    message: string,
  ) {
    super(message);
    this.name = 'SoldReadError';
  }
}

interface CacheEntry {
  items: SoldListing[];
  fetchedAt: string;
  fetchedMs: number;
}

const cache = new Map<string, CacheEntry>();

/** Clears the per-process cache; tests use it so one case cannot answer another. */
export function clearSoldCache(): void {
  cache.clear();
}

export interface SoldRead {
  items: SoldListing[];
  fetchedAt: string;
  windowDays: number;
}

function windowStart(): string {
  return new Date(Date.now() - SOLD_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function fetchSales(
  query: string,
  code: string,
  apiKey: string,
): Promise<SoldListing[]> {
  const url = new URL(API_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('platform', 'ebay');
  url.searchParams.set('sort', 'date_desc');
  url.searchParams.set('limit', String(SOLD_PAGE_SIZE));
  url.searchParams.set('date_from', windowStart());

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      headers: {
        'x-market-api-key': apiKey,
        'User-Agent': USER_AGENT,
        accept: 'application/json',
      },
    });
  } catch {
    throw new SoldReadError('unreachable', 'The Card API could not be reached.');
  }

  if (response.status === 401 || response.status === 403) {
    throw new SoldReadError('unauthorized', 'The Card API refused the check. Check the API key.');
  }
  if (response.status === 429) {
    throw new SoldReadError(
      'rate-limited',
      'The Card API refused the check: the free tier allows 2,000 sales rows a day.',
    );
  }
  if (!response.ok) {
    throw new SoldReadError('unreachable', `The Card API answered ${response.status}.`);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new SoldReadError('invalid', 'The Card API sent a response that could not be read.');
  }

  const items = parseSoldResponse(body, code);
  if (items === null) {
    throw new SoldReadError('invalid', 'The Card API sent no sales list.');
  }
  return items;
}

export async function readSoldListings(
  code: string,
  options: { apiKey: string; force?: boolean },
): Promise<SoldRead> {
  const cached = cache.get(code);
  if (cached && !options.force && Date.now() - cached.fetchedMs < CACHE_MS) {
    return toRead(cached);
  }

  const forms = codeQueryForms(code);
  let items: SoldListing[] = [];
  for (let index = 0; index < forms.length; index += 1) {
    const form = forms[index] ?? code;
    // The shorter form is only a fallback: stop as soon as a search matches.
    items = await fetchSales(form, code, options.apiKey);
    if (items.length > 0) break;
  }

  const entry: CacheEntry = { items, fetchedAt: new Date().toISOString(), fetchedMs: Date.now() };
  cache.set(code, entry);
  return toRead(entry);
}

function toRead(entry: CacheEntry): SoldRead {
  return { items: entry.items, fetchedAt: entry.fetchedAt, windowDays: SOLD_WINDOW_DAYS };
}
