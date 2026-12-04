/**
 * The bundled scans are trimmed cards photographed on white, so the card's own
 * corner is baked into the photo: a white wedge roughly 8px deep on a 240px
 * front. A clip tighter than that wedge cuts the photo straight across the
 * white, and a clip looser than it leaves the white slivers showing on the
 * page — the former 5%-of-width guess did the latter.
 *
 * Measured from the scans: at the 54 top corners whose white wedge narrows to
 * nothing (a printed white border keeps its width and only looks like a
 * corner), the white ends by 5 rows in half of them, by 7 rows in three
 * quarters and by 8 rows in nine of ten, on a 240px front. So the corner is
 * about 8px, or 1/30 of the front's width, not the 12px the former guess
 * clipped — which was nearly half again as deep as the widest common corner.
 */
export const bakedCorner = { width: 240, radius: 8 } as const;

/**
 * The radius that clips a photo's baked corner exactly: the wedge scales with
 * the drawn photo, so this is proportional to how wide it is drawn, rounded up
 * to whole pixels. It never goes below the frame's own rounding, so a small
 * tile keeps the app's corner rather than clipping the art harder than needed.
 */
export function photoCornerRadius(drawnWidth: number, frameRadius: number): number {
  const baked = Math.ceil((drawnWidth * bakedCorner.radius) / bakedCorner.width);
  return Math.max(frameRadius, baked);
}
