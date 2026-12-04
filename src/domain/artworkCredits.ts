import { isReferenceSource } from '@/domain/provenance';

const COMMUNITY_CREDIT = 'MLP Merch Kayou database, bundled for personal use';
const PROMO_CREDIT = "Shimmer's promo checklist, bundled for personal use";

/**
 * Credit for a printing's bundled front photo. The twelve promo rows were added
 * from a collector's reference and their fronts come from Shimmer's promo
 * checklist; every other row's photo comes from the MLP Merch Kayou database.
 */
export function frontArtCredit(sourceId: string): string {
  return isReferenceSource(sourceId) ? PROMO_CREDIT : COMMUNITY_CREDIT;
}
