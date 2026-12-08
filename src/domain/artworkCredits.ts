import {
  CN_CHECKLIST_SOURCE_ID,
  isReferenceSource,
  TCG_PROMO_SOURCE_ID,
} from '@/domain/provenance';

const COMMUNITY_CREDIT = 'MLP Merch Kayou database, bundled for personal use';
const PROMO_CREDIT = "Shimmer's promo checklist, bundled for personal use";
const CN_CREDIT = "Shimmer's Chinese checklist, bundled for personal use";
const TCG_PROMO_CREDIT = "Shimmer's TCG promo checklist, bundled for personal use";

/**
 * Credit for a printing's bundled front photo. The twelve promo rows were added
 * from a collector's reference and their fronts come from Shimmer's promo
 * checklist; the Chinese rows and the Order and Event Promos set come from
 * Shimmer's own checklists; every other row's photo comes from the MLP Merch
 * Kayou database.
 */
export function frontArtCredit(sourceId: string): string {
  if (sourceId === CN_CHECKLIST_SOURCE_ID) return CN_CREDIT;
  if (sourceId === TCG_PROMO_SOURCE_ID) return TCG_PROMO_CREDIT;
  return isReferenceSource(sourceId) ? PROMO_CREDIT : COMMUNITY_CREDIT;
}
