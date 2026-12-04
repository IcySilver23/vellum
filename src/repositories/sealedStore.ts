/**
 * Sealed products load at runtime from their own versioned dataset, validated
 * against the set ids the shipped catalog holds. An invalid dataset leaves the
 * app with no sealed products instead of crashing or showing unverified rows.
 */

import sealedDataset from '@/datasets/kayou-sealed.v1.json';
import mlpDataset from '@/datasets/kayou-mlp.v1.json';
import type { CatalogMeta } from '@/domain/catalogDataset';
import {
  importSealedDataset,
  type SealedImportStats,
  type SealedIssue,
  type SealedProduct,
} from '@/domain/sealed';

/** The bundled shipping catalog, read only for the sets sealed rows refer to. */
export const SEALED_DATASET: unknown = sealedDataset;

const shipped = mlpDataset as { records?: { sets?: { id?: unknown }[] } };
const setIds = new Set<string>(
  (shipped.records?.sets ?? []).flatMap((set) =>
    typeof set.id === 'string' ? [set.id] : [],
  ),
);

const result = importSealedDataset(SEALED_DATASET, setIds);

if (!result.products) {
  console.warn(
    `[sealed] the bundled sealed dataset was refused: ${result.issues
      .filter((issue) => issue.severity === 'error')
      .map((issue) => issue.message)
      .join(' ')}`,
  );
}

export const SEALED_ISSUES: SealedIssue[] = result.issues;

const products = [...(result.products ?? [])].sort((a, b) => a.setId.localeCompare(b.setId));
const productById = new Map(products.map((product) => [product.id, product]));
const productsBySetId = new Map<string, SealedProduct[]>();
for (const product of products) {
  const rows = productsBySetId.get(product.setId) ?? [];
  rows.push(product);
  productsBySetId.set(product.setId, rows);
}

/** What the screens say instead of naming a page the dataset did not come from. */
export function sealedMeta(): CatalogMeta | null {
  return result.meta;
}

/**
 * The import result Settings reads. A refused sealed dataset used to reach the
 * console only, so nobody could tell why no set page showed a sealed panel.
 */
export interface SealedDiagnostics {
  meta: CatalogMeta | null;
  issues: SealedIssue[];
  stats: SealedImportStats;
}

export function sealedDiagnostics(): SealedDiagnostics {
  return { meta: result.meta, issues: result.issues, stats: result.stats };
}

export function allSealedProducts(): SealedProduct[] {
  return products;
}

/** The sealed products a set page shows; none for a set with no published one. */
export function sealedForSet(setId: string): SealedProduct[] {
  return productsBySetId.get(setId) ?? [];
}

/** Persistence keeps only rows this dataset still publishes. */
export function hasSealedProduct(productId: string): boolean {
  return productById.has(productId);
}
