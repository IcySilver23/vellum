import { frontArtCredit } from '@/domain/artworkCredits';

describe('artwork credit', () => {
  it('credits promo fronts to Shimmer and every other front to MLP Merch', () => {
    expect(frontArtCredit('user-reference')).toContain('Shimmer');
    expect(frontArtCredit('mlpmerch-kayou')).toContain('MLP Merch');
  });

  it('credits the transcribed checklists to Shimmer', () => {
    expect(frontArtCredit('shimmer-cn-checklist')).toContain("Shimmer's Chinese");
    expect(frontArtCredit('shimmer-tcg-promo')).toContain("Shimmer's TCG promo");
  });

  it('marks both credits as bundled for personal use', () => {
    expect(frontArtCredit('user-reference')).toContain('personal use');
    expect(frontArtCredit('mlpmerch-kayou')).toContain('personal use');
    expect(frontArtCredit('shimmer-cn-checklist')).toContain('personal use');
    expect(frontArtCredit('shimmer-tcg-promo')).toContain('personal use');
  });
});
