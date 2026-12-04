/**
 * The active catalog is loaded at runtime from a versioned dataset instead of
 * being compiled into constant arrays. Publishing validates the new dataset
 * first; an invalid one is rejected and the last good catalog stays active
 * (rollback), with the issues returned for review.
 */

import demoDataset from '@/datasets/kayou-demo.v1.json';
import mlpCnDataset from '@/datasets/kayou-mlp-cn.v1.json';
import mlpDataset from '@/datasets/kayou-mlp.v1.json';
import {
  importCatalogDataset,
  type Catalog,
  type CatalogImportResult,
  type CatalogImportStats,
  type CatalogIssue,
  type CatalogMeta,
  type DatasetProvenance,
} from '@/domain/catalogDataset';

/** The bundled demo dataset, kept so tests and tools can restore it. */
export const DEMO_CATALOG_DATASET: unknown = demoDataset;

/** Official set metadata from KAYOU's product pages plus community card rows. */
export const MLP_CATALOG_DATASET: unknown = mlpDataset;

/** Chinese placeholder: empty until KAYOU and Shimmer record permission. */
export const MLP_CN_CATALOG_DATASET: unknown = mlpCnDataset;

const demoResult = importCatalogDataset(DEMO_CATALOG_DATASET);
const mlpResult = importCatalogDataset(MLP_CATALOG_DATASET);
const mlpCnResult = importCatalogDataset(MLP_CN_CATALOG_DATASET);

/** The shipped sets are the default; an invalid dataset falls back to the demo. */
let active: CatalogImportResult = mlpResult.catalog ? mlpResult : demoResult;

if (!demoResult.catalog) {
  // The bundled dataset is validated by the test suite; if it ever fails here the
  // screens fall back to their empty states instead of crashing on launch.
  console.warn(
    `[catalog] ${demoResult.issues.filter((issue) => issue.severity === 'error').length} error(s) in the bundled demo dataset`,
  );
}

/** Demo seed only ever references printings that passed validation. */
export const DEMO_INVENTORY_SEED = demoResult.catalog?.demoSeed.inventory ?? [];
export const DEMO_WISHLIST_SEED = demoResult.catalog?.demoSeed.wishlist ?? [];

export function currentCatalog(): Catalog | null {
  return active.catalog;
}

/** What the screens show instead of leaving provenance and dropped rows in the console. */
export interface CatalogDiagnostics {
  meta: CatalogMeta | null;
  issues: CatalogIssue[];
  stats: CatalogImportStats;
}

export function catalogDiagnostics(): CatalogDiagnostics {
  return {
    meta: active.catalog?.meta ?? null,
    issues: active.issues,
    stats: active.stats,
  };
}

/** What an imported but inactive dataset looks like in Settings. */
export interface BundledDatasetSummary {
  datasetId: string;
  revision: number;
  provenance: DatasetProvenance;
  sets: number;
  printings: number;
  rejected: number;
  errorCount: number;
  active: boolean;
}

/** Every dataset bundled with the app, active or not, with its import result. */
export function bundledDatasets(): BundledDatasetSummary[] {
  const activeId = active.catalog?.meta.datasetId ?? null;
  return [demoResult, mlpResult, mlpCnResult].flatMap((result) => {
    const meta = result.catalog?.meta;
    if (!meta) return [];
    return [
      {
        datasetId: meta.datasetId,
        revision: meta.revision,
        provenance: meta.provenance,
        sets: result.stats.sets,
        printings: result.stats.printings,
        rejected: result.stats.rejected,
        errorCount: result.issues.filter((issue) => issue.severity === 'error').length,
        active: meta.datasetId === activeId,
      },
    ];
  });
}

/**
 * Publish a new dataset. Returns `published: false` when the envelope fails;
 * the active catalog is then unchanged, which is the rollback path.
 */
export function publishCatalogDataset(
  raw: unknown,
): CatalogImportResult & { published: boolean } {
  const result = importCatalogDataset(raw);
  if (!result.catalog) {
    return { ...result, published: false };
  }
  active = result;
  return { ...result, published: true };
}
