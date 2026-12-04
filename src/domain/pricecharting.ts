/**
 * PriceCharting publishes one current value per card row and never historic
 * sales, so nothing it prices can be replayed as a sold price of ours. The guide
 * is read from the page at runtime and never bundled: a value always carries the
 * day it was read, a row that describes a parallel never prices the plain
 * printing, and a printing the page leaves unpriced is left out of an estimate
 * instead of being counted as free.
 */

import type { CatalogMeta, CatalogSource, DatasetProvenance } from '@/domain/catalogDataset';
import { releaseLabel } from '@/domain/labels';
import type { Printing } from '@/domain/types';

/** One card row on a PriceCharting console page. */
export interface PriceGuideEntry {
  /** The code as the page prints it, kept for the match trace. */
  code: string;
  /** A starred row describes a parallel, so it never prices the plain card. */
  parallel: boolean;
  /** The ungraded value in cents; null when the page lists no price. */
  cents: number | null;
}

const ROWS =
  /<tr id="product-(\d+)"[\s\S]*?<td class="title"[^>]*>[\s\S]*?<a [^>]*>([^<]+)<\/a>[\s\S]*?<td class="price numeric used_price">\s*<span class="js-price">([^<]*)<\/span>/g;

/** Every priced or unpriced card row on the page, in the order it lists them. */
export function parsePriceGuide(html: string): PriceGuideEntry[] {
  const entries: PriceGuideEntry[] = [];
  for (const match of html.matchAll(ROWS)) {
    const name = match[2] ?? '';
    const code = name.match(/#\s*(.+)$/)?.[1]?.trim();
    if (!code) continue;
    entries.push({
      code,
      parallel: /[*◇]/.test(code),
      cents: parseCents(match[3] ?? ''),
    });
  }
  return entries;
}

function parseCents(text: string): number | null {
  const amount = Number.parseFloat(text.replace(/[^0-9.]/g, ''));
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : null;
}

/** The page a guide is read from; the console slug is the only part we store. */
export function priceGuideUrl(slug: string): string {
  return `https://www.pricecharting.com/console/${slug}`;
}

/** A printed code broken into the parts a PriceCharting row shares with it. */
interface PrintedCodeParts {
  parallel: boolean;
  tier: string;
  number: number;
  variant: string | null;
}

const VARIANT = /L(\d+)$/;

/**
 * Tier, number, variant and parallel, with the set prefix dropped: PriceCharting
 * leaves the prefix off some consoles and keeps it on others, so the prefix can
 * never be the thing two rows are matched on.
 */
export function parsePrintedCode(code: string): PrintedCodeParts | null {
  const compact = code.replace(/\s+/g, '');
  const parallel = /[*◇]/.test(compact);
  const upper = compact.replace(/[*◇]/g, '').toUpperCase();
  const variant = upper.match(VARIANT)?.[1] ?? null;
  const body = upper.replace(VARIANT, '');
  const match = body.match(/^(?:[A-Z]+\d+-)?([A-Z]+)-0*(\d+)$/);
  if (!match) return null;
  return {
    parallel,
    tier: match[1] ?? '',
    number: Number.parseInt(match[2] ?? '0', 10),
    variant,
  };
}

export interface PriceMatch {
  /** The ungraded value for every printing a guide prices, by printing id. */
  prices: Map<string, number>;
  /** Printings a guide row describes, priced or not. */
  matched: number;
  /** Printings a guide prices. */
  priced: number;
}

/**
 * One printing per guide row: a row prices one card, so two printings that
 * share a row (a variant the page does not separate) never both take its price.
 */
export function matchPriceGuide(
  printings: Printing[],
  entries: PriceGuideEntry[],
): PriceMatch {
  const prices = new Map<string, number>();
  const claimed = new Set<string>();

  for (const entry of entries) {
    const parts = parsePrintedCode(entry.code);
    if (!parts) continue;

    const candidates = printings
      .filter((printing) => {
        if (claimed.has(printing.id)) return false;
        const own = parsePrintedCode(printing.code);
        return (
          own !== null &&
          own.parallel === parts.parallel &&
          own.tier === parts.tier &&
          own.number === parts.number &&
          (parts.variant === null || own.variant === parts.variant)
        );
      })
      .sort((a, b) => a.code.localeCompare(b.code));

    const printing = candidates[0];
    if (!printing) continue;
    claimed.add(printing.id);
    if (entry.cents !== null) prices.set(printing.id, entry.cents);
  }

  return { prices, matched: claimed.size, priced: prices.size };
}

export interface SetCompletionEstimate {
  /** The sum of every missing printing the guide prices, in cents. */
  totalCents: number;
  /** Missing printings the guide prices. */
  priced: number;
  /** Missing printings in the set, priced or not. */
  missing: number;
}

/**
 * Null when the guide prices no missing printing: an estimate of nothing is
 * shown as unavailable, never as $0.00, and a card the guide leaves unpriced
 * is not treated as free.
 */
export function estimateSetCompletion(
  printings: Printing[],
  ownedIds: Set<string>,
  prices: Map<string, number>,
): SetCompletionEstimate | null {
  let totalCents = 0;
  let priced = 0;
  let missing = 0;

  for (const printing of printings) {
    if (ownedIds.has(printing.id)) continue;
    missing += 1;
    const cents = prices.get(printing.id);
    if (cents === undefined) continue;
    totalCents += cents;
    priced += 1;
  }

  return priced === 0 ? null : { totalCents, priced, missing };
}

/** `$1,036.21`, from cents; a price is never shown without its cents. */
export function formatUsd(cents: number): string {
  const [whole = '0', fraction = '00'] = (Math.round(cents) / 100).toFixed(2).split('.');
  return `$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${fraction}`;
}

/** `3 December 2026` for the day a guide was read; null when it names none. */
export function priceGuideCheckedLabel(fetchedAt: string | null): string | null {
  return releaseLabel(fetchedAt ? fetchedAt.slice(0, 10) : null, 'day');
}

export interface PricechartingGuide {
  setId: string;
  /** PriceCharting's own console id, as its search page publishes it. */
  consoleId: string;
  slug: string;
  name: string;
  checkedAt: string;
  /** Rows whose card name agreed with the set, out of the rows compared. */
  nameMatches: number;
  nameChecked: number;
}

export interface PricechartingIssue {
  severity: 'error' | 'warning';
  setId: string | null;
  field: string;
  message: string;
}

export interface PricechartingImportStats {
  accepted: number;
  rejected: number;
}

export interface PricechartingImportResult {
  /** Null when the dataset envelope is refused; callers then show nothing. */
  meta: CatalogMeta | null;
  guides: PricechartingGuide[] | null;
  issues: PricechartingIssue[];
  stats: PricechartingImportStats;
}

const PROVENANCES: DatasetProvenance[] = ['demo', 'synthetic', 'published'];
const CONSOLE_ID = /^G\d+$/;
const SLUG = /^[a-z0-9-]+$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function positiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function httpsUrl(value: unknown): string | null {
  const url = text(value);
  return url && url.startsWith('https://') ? url : null;
}

/**
 * Validate and stage the bundled console mapping against the set ids the shipped
 * catalog holds. The envelope is checked first: a dataset with no recorded
 * permission is refused, never published with a warning.
 */
export function importPricechartingDataset(
  raw: unknown,
  setIds: Set<string>,
): PricechartingImportResult {
  const issues: PricechartingIssue[] = [];
  const refuse = (field: string, message: string): PricechartingImportResult => ({
    meta: null,
    guides: null,
    issues: [...issues, { severity: 'error', setId: null, field, message }],
    stats: { accepted: 0, rejected: 0 },
  });

  if (!isRecord(raw)) return refuse('dataset', 'The price guide dataset is not an object.');

  const datasetId = text(raw.datasetId);
  if (!datasetId) return refuse('datasetId', 'The price guide dataset does not name itself.');

  const provenance = PROVENANCES.includes(raw.provenance as DatasetProvenance)
    ? (raw.provenance as DatasetProvenance)
    : null;
  if (!provenance) return refuse('provenance', 'The price guide dataset states no known provenance.');

  const datasetVersion = positiveNumber(raw.datasetVersion);
  const revision = positiveNumber(raw.revision);
  if (!datasetVersion) return refuse('datasetVersion', 'The price guide dataset states no version.');
  if (!revision) return refuse('revision', 'The price guide dataset states no revision.');

  if (!isRecord(raw.source)) return refuse('source', 'The price guide dataset has no source record.');
  const sourceId = text(raw.source.id);
  const licenseNotes = text(raw.source.licenseNotes);
  const sourceUrl = httpsUrl(raw.source.url);
  const accessedAt = text(raw.source.accessedAt);
  if (!sourceId) return refuse('source.id', 'The price guide dataset does not name its source.');
  if (!licenseNotes) {
    return refuse(
      'source.licenseNotes',
      'The price guide dataset has no recorded permission or licence note, so it is refused.',
    );
  }
  if (!sourceUrl) return refuse('source.url', 'The price guide dataset has no page it was read from.');
  if (!accessedAt) return refuse('source.accessedAt', 'The price guide dataset has no access date.');

  const source: CatalogSource = { id: sourceId, url: sourceUrl, accessedAt, licenseNotes };
  const meta: CatalogMeta = { datasetId, datasetVersion, revision, provenance, source };

  if (!Array.isArray(raw.guides)) {
    return { meta, guides: [], issues, stats: { accepted: 0, rejected: 0 } };
  }

  const guides: PricechartingGuide[] = [];
  const seenSets = new Set<string>();
  let rejected = 0;
  const drop = (setId: string | null, field: string, message: string) => {
    rejected += 1;
    issues.push({ severity: 'warning', setId, field, message });
  };

  for (const row of raw.guides) {
    if (!isRecord(row)) {
      drop(null, 'guides', 'A price guide row is not an object; it was dropped.');
      continue;
    }
    const setId = text(row.setId);
    if (!setId) {
      drop(null, 'setId', 'A price guide row has no set id; it was dropped.');
      continue;
    }
    if (seenSets.has(setId)) {
      drop(setId, 'setId', `The set "${setId}" has two price guides; the later row was dropped.`);
      continue;
    }
    if (!setIds.has(setId)) {
      drop(setId, 'setId', `The price guide for "${setId}" references a set that is not in the catalog.`);
      continue;
    }

    const consoleId = text(row.consoleId);
    const slug = text(row.slug);
    const name = text(row.name);
    const checkedAt = text(row.checkedAt);
    const nameMatches = positiveNumber(row.nameMatches);
    const nameChecked = positiveNumber(row.nameChecked);
    if (!consoleId || !CONSOLE_ID.test(consoleId)) {
      drop(setId, 'consoleId', `The price guide for "${setId}" states no PriceCharting console id.`);
      continue;
    }
    if (!slug || !SLUG.test(slug)) {
      drop(setId, 'slug', `The price guide for "${setId}" states no readable console page.`);
      continue;
    }
    if (!name || !checkedAt || !DAY.test(checkedAt)) {
      drop(setId, 'name', `The price guide for "${setId}" is missing its name or check date.`);
      continue;
    }
    if (!nameMatches || !nameChecked || nameMatches > nameChecked) {
      drop(
        setId,
        'nameMatches',
        `The price guide for "${setId}" states no readable name check (${nameMatches ?? 'none'} of ${nameChecked ?? 'none'}).`,
      );
      continue;
    }

    seenSets.add(setId);
    guides.push({ setId, consoleId, slug, name, checkedAt, nameMatches, nameChecked });
  }

  return { meta, guides, issues, stats: { accepted: guides.length, rejected } };
}
