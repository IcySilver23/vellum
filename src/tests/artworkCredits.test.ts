import { backArtCredit, frontArtCredit } from '@/domain/artworkCredits';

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

  it('labels stand-in backs as stand-ins and credits own backs', () => {
    expect(backArtCredit('shimmer-cn-checklist', true)).toContain('Stand-in from Shimmer');
    expect(backArtCredit('shimmer-cn-checklist', true)).toContain('personal use');
    expect(backArtCredit('mlpmerch-kayou', true)).toContain('Stand-in from Shimmer');
    expect(backArtCredit('mlpmerch-kayou', false)).toContain('MLP Merch');
    expect(backArtCredit('mlpmerch-kayou', false)).toContain('Shimmer');
    expect(backArtCredit('shimmer-tcg-promo', false)).toContain("Shimmer's TCG promo");
    expect(backArtCredit('shimmer-tcg-promo', false)).not.toContain('Stand-in');
  });
});
