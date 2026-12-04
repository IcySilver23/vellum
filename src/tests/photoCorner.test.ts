import { bakedCorner, photoCornerRadius } from '@/components/catalog/photoCorner';

describe('photo corner', () => {
  it('uses the radius measured from the scans, not the guessed twentieth of a width', () => {
    // The scans are 240px wide and their corner wedges fit a radius of about
    // 8px; the old guess clipped 12px, well past the white and into the art.
    expect(bakedCorner).toEqual({ width: 240, radius: 8 });
    expect(photoCornerRadius(240, 0)).toBe(8);
    expect(photoCornerRadius(240, 0)).toBeLessThan(Math.round(240 * 0.05));
  });

  it('scales the corner with the drawn photo, so a larger card is not clipped short', () => {
    // The card page draws a 240px front at about 249px wide and the viewer at
    // about 358px; the baked wedge grows with it.
    for (const width of [249, 358, 520]) {
      const baked = (width * bakedCorner.radius) / bakedCorner.width;
      expect(photoCornerRadius(width, 0)).toBeGreaterThanOrEqual(baked);
    }
    expect(photoCornerRadius(358, 0)).toBe(12);
  });

  it('keeps the frame rounding on small tiles, where the baked corner is smaller', () => {
    // A grid tile draws the same front at about 113px, so its baked corner is
    // under 4px and the tile's designed 8px corner stays.
    expect(photoCornerRadius(113, 8)).toBe(8);
    expect(photoCornerRadius(0, 8)).toBe(8);
  });
});
