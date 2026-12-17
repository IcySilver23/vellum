import type { CatalogMeta, DatasetProvenance } from '@/domain/catalogDataset';
import { releaseLabel } from '@/domain/labels';

/** Rows added from a collector's reference instead of the imported checklist. */
export const REFERENCE_SOURCE_ID = 'user-reference';

/** Chinese rows transcribed from Shimmer's public checklist, not the community database. */
export const CN_CHECKLIST_SOURCE_ID = 'shimmer-cn-checklist';

/** The Order and Event Promos set, transcribed from Shimmer's TCG promo checklist. */
export const TCG_PROMO_SOURCE_ID = 'shimmer-tcg-promo';

/** How each transcribed checklist is named in a note. */
const CHECKLIST_LABELS: Record<string, string> = {
  [CN_CHECKLIST_SOURCE_ID]: "Shimmer's public Chinese checklist",
  [TCG_PROMO_SOURCE_ID]: "Shimmer's public TCG promo checklist",
};

function checklistLabel(sourceId: string): string | null {
  return CHECKLIST_LABELS[sourceId] ?? null;
}

/** The label a weaker row carries wherever it is shown. */
export const REFERENCE_LABEL = "Collector's reference";

/** True when a printing's row did not come from the community checklist. */
export function isReferenceSource(sourceId: string): boolean {
  return sourceId === REFERENCE_SOURCE_ID;
}

/**
 * One sentence for a card page, so a reference row says which source it has
 * instead of borrowing the catalog badge's community wording. Null for the
 * community checklist rows, which the catalog badge already describes.
 */
export function printingSourceNote(sourceId: string): string | null {
  const checklist = checklistLabel(sourceId);
  if (checklist) {
    const frontAndBack =
      sourceId === CN_CHECKLIST_SOURCE_ID ? 'front and a stand-in back' : 'front and back';
    return `Transcribed from ${checklist}, not the community database. Its ${frontAndBack} come from that checklist at thumbnail size; no price is bundled for it.`;
  }
  return isReferenceSource(sourceId)
    ? `Added from a collector's reference, not the community checklist. Its front comes from Shimmer's promo checklist and its back is a stand-in from Shimmer's checklists; no price or pull rate is bundled.`
    : null;
}

/**
 * The same statement for a whole set, naming how many of its rows it covers:
 * a set can mix sourced rows with reference rows.
 */
export function setSourceNote(printings: { sourceId: string }[]): string | null {
  const checklists = new Map<string, number>();
  for (const printing of printings) {
    const label = checklistLabel(printing.sourceId);
    if (label) checklists.set(label, (checklists.get(label) ?? 0) + 1);
  }
  if (checklists.size > 0) {
    const label = [...checklists.keys()].join(' and ');
    const rows = [...checklists.values()].reduce((sum, count) => sum + count, 0);
    const backs = printings.some((printing) => printing.sourceId === CN_CHECKLIST_SOURCE_ID)
      ? 'stand-in backs'
      : 'backs';
    return rows === printings.length
      ? `Every printing in this set was transcribed from ${label}, not the community database. Its fronts, ${backs} and the set's box photo come from that checklist at thumbnail size; no release month or price is bundled for them.`
      : `${rows} of ${printings.length} printings in this set were transcribed from ${label}, not the community database; their fronts and ${backs} come from that checklist at thumbnail size; no release month or price is bundled for them.`;
  }

  const reference = printings.filter((printing) => isReferenceSource(printing.sourceId)).length;
  if (reference === 0) return null;

  if (reference === printings.length) {
    return `Every printing in this set was added from a collector's reference, not the community checklist. No release month or price is bundled for it.`;
  }
  return `${reference} of ${printings.length} printings in this set were added from a collector's reference, not the community checklist. No release month or price is bundled for them.`;
}

/**
 * One sentence over the sealed panel: what the product rows are and what they
 * never carry. The access date is read from the dataset, so the date is stated
 * once, in the file the rows came from, instead of being copied into a screen.
 */
export function sealedSourceNote(meta: CatalogMeta | null): string {
  const checked = meta ? releaseLabel(meta.source.accessedAt, 'day') : null;
  return `Product names, models, packing specs and the packaging photo come from KAYOU's own product pages${
    checked ? `, checked ${checked}` : ''
  }. A price is the named shop's own asking price for its own product, checked the same
  day — not sold history and not a quote — and no pull rate is bundled.`;
}

/**
 * Badges and notices read the active dataset's provenance instead of assuming
 * "demo". A sourced dataset is still not a verified card list: its card rows are
 * transcribed from a community checklist, so the label says so plainly.
 */
export function provenanceLabel(provenance: DatasetProvenance | null): string {
  if (provenance === 'published') return 'Unverified community data';
  if (provenance === 'synthetic') return 'Synthetic test data';
  return 'Demo data';
}

export function provenanceShortLabel(provenance: DatasetProvenance | null): string {
  if (provenance === 'published') return 'Unverified community';
  if (provenance === 'synthetic') return 'Synthetic';
  return 'Demo';
}

/**
 * One sentence about what the dataset claims, naming which fields are official
 * and which rows are not. The card-list caveat depends on the rows actually
 * loaded, not on provenance: a sourced dataset that ships card rows must not
 * claim its card list is still missing.
 */
export function provenanceNote(
  provenance: DatasetProvenance | null,
  hasCardRows: boolean,
): string {
  const claim =
    provenance === 'published'
      ? "Set names, counts and release months come from KAYOU's product pages; card rows are unverified community data."
      : provenance === 'synthetic'
        ? 'Every row is generated scale-test data, not Kayou data.'
        : 'Every row is synthetic demo data.';
  return hasCardRows ? claim : `${claim} No card list is imported yet.`;
}
