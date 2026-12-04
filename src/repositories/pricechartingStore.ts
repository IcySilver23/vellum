/**
 * PriceCharting consoles load from their own versioned dataset, validated
 * against the set ids the shipped catalog holds. A guide is only ever the
 * console a set was checked against; a set with no row here has no guide at all,
 * so its page shows no estimate instead of an empty one.
 */

import mlpDataset from '@/datasets/kayou-mlp.v1.json';
import pricechartingDataset from '@/datasets/pricecharting-sets.v1.json';
import type { CatalogMeta } from '@/domain/catalogDataset';
import {
  importPricechartingDataset,
  type PricechartingGuide,
  type PricechartingImportStats,
  type PricechartingIssue,
} from '@/domain/pricecharting';

/** The bundled mapping, kept so tests can read the file that ships. */
export const PRICECHARTING_DATASET: unknown = pricechartingDataset;

const shipped = mlpDataset as { records?: { sets?: { id?: unknown }[] } };
const setIds = new Set<string>(
  (shipped.records?.sets ?? []).flatMap((set) =>
    typeof set.id === 'string' ? [set.id] : [],
  ),
);

const result = importPricechartingDataset(PRICECHARTING_DATASET, setIds);

if (!result.guides) {
  console.warn(
    `[prices] the bundled price guide dataset was refused: ${result.issues
      .filter((issue) => issue.severity === 'error')
      .map((issue) => issue.message)
      .join(' ')}`,
  );
}

export const PRICECHARTING_ISSUES: PricechartingIssue[] = result.issues;

const guides = [...(result.guides ?? [])].sort((a, b) => a.setId.localeCompare(b.setId));
const guideBySetId = new Map(guides.map((guide) => [guide.setId, guide]));

export interface PricechartingDiagnostics {
  meta: CatalogMeta | null;
  issues: PricechartingIssue[];
  stats: PricechartingImportStats;
}

export function pricechartingDiagnostics(): PricechartingDiagnostics {
  return { meta: result.meta, issues: result.issues, stats: result.stats };
}

export function pricechartingMeta(): CatalogMeta | null {
  return result.meta;
}

export function allPricechartingGuides(): PricechartingGuide[] {
  return guides;
}

/** The console a set page reads prices from; none for a set without a guide. */
export function pricechartingGuideFor(setId: string): PricechartingGuide | undefined {
  return guideBySetId.get(setId);
}
