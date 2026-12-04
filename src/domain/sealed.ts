/**
 * Sealed products are the boxes a collector buys, not the cards inside them.
 * The bundled rows follow the same rule as the card catalog: a dataset without
 * recorded permission is refused as a whole, a row that references an unknown
 * set is dropped with an issue, and a packing spec is shown in the source's own
 * words instead of being reduced to a number we infer.
 */

import type { CatalogMeta, CatalogSource, DatasetProvenance } from '@/domain/catalogDataset';
import { clampQuantity } from '@/domain/collection';
import type { PersistedState, SealedEntry } from '@/domain/types';

export type SealedRegion = 'NA' | 'EMEA';
export type SealedVersion = 'A' | 'B';
export type SealedAvailability = 'in-stock' | 'out-of-stock';
export type SealedCurrency = 'USD' | 'AUD';

/** The packaging photo is bundled; this records the day its page was checked. */
export interface SealedPhoto {
  checkedAt: string;
}

/** A shop's own price for its own product, never a sold average or a quote. */
export interface SealedListing {
  /** The shop's own name for its own product. */
  name: string;
  amount: number;
  currency: SealedCurrency;
  seller: string;
  sellerUrl: string;
  checkedAt: string;
  availability: SealedAvailability;
}

export interface SealedProduct {
  id: string;
  setId: string;
  /** The product name as the page publishes it. */
  name: string;
  /** The model number as the page publishes it. */
  model: string;
  region: SealedRegion;
  /** A named version when the page states one; null when it states none. */
  version: SealedVersion | null;
  /** Pack, box and carton configuration in the source's own words. */
  packagingSpec: string;
  sourceId: string;
  sourceUrl: string;
  /** Every row carries the page's own packaging image, so none shows a gap. */
  photo: SealedPhoto;
  /** Null when no shop publishes this product; then no price is shown. */
  listing: SealedListing | null;
}

export interface SealedIssue {
  severity: 'error' | 'warning';
  productId: string | null;
  field: string;
  message: string;
}

export interface SealedImportStats {
  accepted: number;
  rejected: number;
}

export interface SealedImportResult {
  /** Null when the dataset envelope is refused; callers then show nothing. */
  meta: CatalogMeta | null;
  products: SealedProduct[] | null;
  issues: SealedIssue[];
  stats: SealedImportStats;
}

const PROVENANCES: DatasetProvenance[] = ['demo', 'synthetic', 'published'];
const REGIONS: SealedRegion[] = ['NA', 'EMEA'];
const VERSIONS: SealedVersion[] = ['A', 'B'];
const AVAILABILITIES: SealedAvailability[] = ['in-stock', 'out-of-stock'];
const CURRENCIES: SealedCurrency[] = ['USD', 'AUD'];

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
 * A listing is refused as a whole when any part of it is missing: a price with
 * no shop, currency, date or stock state could not be shown as what it is.
 * `undefined` means the row is dropped; `null` means the row publishes none.
 */
function listingOf(value: unknown): SealedListing | null | undefined {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) return undefined;

  const name = text(value.name);
  const seller = text(value.seller);
  const sellerUrl = httpsUrl(value.sellerUrl);
  const checkedAt = text(value.checkedAt);
  const amount = positiveNumber(value.amount);
  const currency = CURRENCIES.includes(value.currency as SealedCurrency)
    ? (value.currency as SealedCurrency)
    : null;
  const availability = AVAILABILITIES.includes(value.availability as SealedAvailability)
    ? (value.availability as SealedAvailability)
    : null;
  if (!name || !seller || !sellerUrl || !checkedAt || !amount || !currency || !availability) {
    return undefined;
  }
  return { name, amount, currency, seller, sellerUrl, checkedAt, availability };
}

/**
 * Validate and stage the bundled sealed dataset against the set ids the shipped
 * catalog holds. The envelope is checked first: a dataset with no recorded
 * permission is refused, never published with a warning.
 */
export function importSealedDataset(raw: unknown, setIds: Set<string>): SealedImportResult {
  const issues: SealedIssue[] = [];
  const refuse = (field: string, message: string): SealedImportResult => ({
    meta: null,
    products: null,
    issues: [...issues, { severity: 'error', productId: null, field, message }],
    stats: { accepted: 0, rejected: 0 },
  });

  if (!isRecord(raw)) return refuse('dataset', 'The sealed dataset is not an object.');

  const datasetId = text(raw.datasetId);
  if (!datasetId) return refuse('datasetId', 'The sealed dataset does not name itself.');

  const provenance = PROVENANCES.includes(raw.provenance as DatasetProvenance)
    ? (raw.provenance as DatasetProvenance)
    : null;
  if (!provenance) return refuse('provenance', 'The sealed dataset states no known provenance.');

  const datasetVersion = positiveNumber(raw.datasetVersion);
  const revision = positiveNumber(raw.revision);
  if (!datasetVersion) return refuse('datasetVersion', 'The sealed dataset states no version.');
  if (!revision) return refuse('revision', 'The sealed dataset states no revision.');

  if (!isRecord(raw.source)) return refuse('source', 'The sealed dataset has no source record.');
  const sourceId = text(raw.source.id);
  const licenseNotes = text(raw.source.licenseNotes);
  const sourceUrl = httpsUrl(raw.source.url);
  const accessedAt = text(raw.source.accessedAt);
  if (!sourceId) return refuse('source.id', 'The sealed dataset does not name its source.');
  if (!licenseNotes) {
    return refuse(
      'source.licenseNotes',
      'The sealed dataset has no recorded permission or licence note, so it is refused.',
    );
  }
  if (!sourceUrl) return refuse('source.url', 'The sealed dataset has no page it was read from.');
  if (!accessedAt) return refuse('source.accessedAt', 'The sealed dataset has no access date.');

  const source: CatalogSource = { id: sourceId, url: sourceUrl, accessedAt, licenseNotes };
  const meta: CatalogMeta = {
    datasetId,
    datasetVersion,
    revision,
    provenance,
    source,
  };

  if (!Array.isArray(raw.products)) {
    return { meta, products: [], issues, stats: { accepted: 0, rejected: 0 } };
  }

  const products: SealedProduct[] = [];
  const seen = new Set<string>();
  let rejected = 0;
  const drop = (productId: string | null, field: string, message: string) => {
    rejected += 1;
    issues.push({ severity: 'warning', productId, field, message });
  };

  for (const row of raw.products) {
    if (!isRecord(row)) {
      drop(null, 'products', 'A sealed product row is not an object; it was dropped.');
      continue;
    }
    const id = text(row.id);
    if (!id) {
      drop(null, 'id', 'A sealed product row has no id; it was dropped.');
      continue;
    }
    if (seen.has(id)) {
      drop(id, 'id', `The sealed product id "${id}" appears twice; the later row was dropped.`);
      continue;
    }

    const setId = text(row.setId);
    if (!setId || !setIds.has(setId)) {
      drop(id, 'setId', `The sealed product "${id}" references a set that is not in the catalog.`);
      continue;
    }
    const name = text(row.name);
    const model = text(row.model);
    const packagingSpec = text(row.packagingSpec);
    if (!name || !model || !packagingSpec) {
      drop(id, 'name', `The sealed product "${id}" is missing its name, model or packing spec.`);
      continue;
    }

    const region = REGIONS.includes(row.region as SealedRegion)
      ? (row.region as SealedRegion)
      : null;
    if (!region) {
      drop(id, 'region', `The sealed product "${id}" states no known region.`);
      continue;
    }
    const version = VERSIONS.includes(row.version as SealedVersion)
      ? (row.version as SealedVersion)
      : null;

    if (!isRecord(row.photo) || !text(row.photo.checkedAt)) {
      drop(id, 'photo', `The sealed product "${id}" has no checked packaging photo.`);
      continue;
    }
    const photo: SealedPhoto = { checkedAt: text(row.photo.checkedAt) as string };

    const listing = listingOf(row.listing);
    if (listing === undefined) {
      drop(
        id,
        'listing',
        `The sealed product "${id}" has a listing without a shop, price, currency, date or stock state.`,
      );
      continue;
    }

    seen.add(id);
    products.push({
      id,
      setId,
      name,
      model,
      region,
      version,
      packagingSpec,
      sourceId: text(row.sourceId) ?? sourceId,
      sourceUrl: httpsUrl(row.sourceUrl) ?? sourceUrl,
      photo,
      listing,
    });
  }

  return { meta, products, issues, stats: { accepted: products.length, rejected } };
}

/** One copy of a sealed product; zero removes the row like card inventory. */
export function setSealedQuantity(
  state: PersistedState,
  productId: string,
  quantity: number,
  now: string,
): PersistedState {
  const next = clampQuantity(quantity);
  const sealed = { ...state.sealed };

  if (next === 0) {
    if (!sealed[productId]) return state;
    delete sealed[productId];
    return { ...state, sealed };
  }

  const entry: SealedEntry = { productId, quantity: next, updatedAt: now };
  sealed[productId] = entry;
  return { ...state, sealed };
}

/** A shop's own amount in its own currency, never converted to another one. */
export function formatListingPrice(listing: SealedListing): string {
  const amount = listing.amount.toFixed(2);
  return listing.currency === 'AUD' ? `A$${amount}` : `$${amount}`;
}

export function listingStockLabel(listing: SealedListing): string {
  return listing.availability === 'in-stock' ? 'in stock' : 'out of stock';
}

/** The sealed wishlist is separate from the card wishlist: a box is not a card. */
export function toggleSealedWishlist(
  state: PersistedState,
  productId: string,
  now: string,
): PersistedState {
  const sealedWishlist = { ...state.sealedWishlist };
  if (sealedWishlist[productId]) {
    delete sealedWishlist[productId];
  } else {
    sealedWishlist[productId] = now;
  }
  return { ...state, sealedWishlist };
}
