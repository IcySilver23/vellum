/**
 * Recent eBay sold listings for one printing, read through The Card API's free
 * tier. The free tier allows 2,000 sales rows returned a day and reads the last
 * 30 days, so the app shows the newest rows the source returns and keeps each
 * answer on the device until the collector asks again.
 *
 * A row is a sale (its day, the price the buyer paid and the listing title),
 * not a valuation: nothing here is averaged, summed into an estimate or folded
 * into a PriceCharting value. The query is the printed code, and a row is kept
 * only when it is an eBay sale with a confirmed price in US dollars and its
 * title carries that code, so the title stays beside the price for the
 * collector to check it is the same card.
 */

import { releaseLabel } from '@/domain/labels';

export interface SoldListing {
  /** When the listing sold, ISO 8601. */
  soldAt: string;
  /** What the buyer paid for the item in cents; shipping is not included. */
  priceCents: number;
  /** The listing title, kept so the collector can check the card. */
  title: string;
  /** The sale page, or null when the source sends no readable link. */
  url: string | null;
  /** True when the sale went through an accepted Best Offer. */
  bestOffer: boolean;
}

/** The most rows one check keeps and the panel lists. */
export const RECENT_SALES_LIMIT = 5;
/** How far back the free tier reads: 30 days. */
export const SOLD_WINDOW_DAYS = 30;
/** How many sales rows one look-up asks for; each returned row counts toward the daily allowance. */
export const SOLD_PAGE_SIZE = 50;
/** A typo guard, like the one on the collector's own price records. */
const MAX_CENTS = 100_000_000;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function compact(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * The two ways a listing title can carry a printed code: the whole code
 * compacted (`MLPME04SC001L5`) or, when the code has a set prefix, its last two
 * parts (`SC001L5`), because sellers often leave the prefix or the dashes out.
 * A two-part code keeps its whole self, so a short tail such as `C32` cannot
 * match unrelated titles.
 */
export function codeMatchParts(code: string): { full: string; tail: string } | null {
  const full = compact(code);
  if (!full) return null;
  const parts = code
    .trim()
    .split(/[^A-Za-z0-9]+/)
    .filter((part) => part.length > 0);
  const tail = parts.length >= 3 ? compact(parts.slice(-2).join('')) : full;
  return { full, tail };
}

/** True when a listing title carries this printing's code. */
export function titleMatchesCode(title: string, code: string): boolean {
  const parts = codeMatchParts(code);
  if (!parts) return false;
  const haystack = compact(title);
  return haystack.includes(parts.full) || haystack.includes(parts.tail);
}

/**
 * The search terms to ask for, in order: the printed code, then for a prefixed
 * code its shorter tier-and-number form (`SC-001L5` for `MLPME04-SC-001L5`),
 * because some sellers leave the set prefix off. A code with no shorter form
 * has one term only, so the same search is never asked twice.
 */
export function codeQueryForms(code: string): string[] {
  const trimmed = code.trim();
  if (!trimmed) return [];
  const parts = trimmed
    .split(/[^A-Za-z0-9]+/)
    .filter((part) => part.length > 0);
  if (parts.length >= 3) {
    const short = parts.slice(-2).join('-');
    if (compact(short) !== compact(trimmed)) return [trimmed, short];
  }
  return [trimmed];
}

function priceToCents(value: unknown): number | null {
  const amount =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number.parseFloat(value.replace(/[^0-9.]/g, ''))
        : Number.NaN;
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const cents = Math.round(amount * 100);
  return cents > 0 && cents <= MAX_CENTS ? cents : null;
}

/** The exact sale time when the source sends one, else the sale day as midnight UTC. */
function soldAtOf(item: Record<string, unknown>): string | null {
  const exact = typeof item.sold_at === 'string' ? item.sold_at.trim() : '';
  if (exact && !Number.isNaN(Date.parse(exact))) return exact;
  const day = typeof item.sale_date === 'string' ? item.sale_date.trim() : '';
  if (DAY_PATTERN.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`))) {
    return `${day}T00:00:00Z`;
  }
  return null;
}

/**
 * The rows of a The Card API `/market/sales` answer that describe this
 * printing: eBay sales only, with a confirmed price in US dollars, whose title
 * carries the code. Rows are sorted by sale day (newest first) and cut to
 * RECENT_SALES_LIMIT. Null means the answer was not a sales list at all, which
 * the route reports as a failed read rather than as "no sales". An empty array
 * is a real answer: no matching sale in the window.
 */
export function parseSoldResponse(body: unknown, code: string): SoldListing[] | null {
  if (!isRecord(body) || !Array.isArray(body.data)) return null;

  const rows: SoldListing[] = [];
  for (const item of body.data) {
    if (!isRecord(item)) continue;
    // The route asks for eBay and USD, but a row is kept only when it says so.
    if (typeof item.platform !== 'string' || item.platform.toLowerCase() !== 'ebay') continue;
    if (item.price_confirmed !== true) continue;
    if (typeof item.currency !== 'string' || item.currency.toUpperCase() !== 'USD') continue;

    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const soldAt = soldAtOf(item);
    const priceCents = priceToCents(item.price);
    if (!title || !soldAt || priceCents === null) continue;
    if (!titleMatchesCode(title, code)) continue;

    const rawUrl = typeof item.listing_url === 'string' ? item.listing_url.trim() : '';
    rows.push({
      soldAt,
      priceCents,
      title,
      url: rawUrl.startsWith('https://') ? rawUrl : null,
      bestOffer: item.listing_type === 'best_offer',
    });
  }

  rows.sort(
    (a, b) => Date.parse(b.soldAt) - Date.parse(a.soldAt) || b.priceCents - a.priceCents,
  );
  return rows.slice(0, RECENT_SALES_LIMIT);
}

/** `10 December 2026` for the day a sale closed; null when it names none. */
export function soldDayLabel(soldAt: string): string | null {
  return releaseLabel(soldAt.slice(0, 10), 'day');
}
