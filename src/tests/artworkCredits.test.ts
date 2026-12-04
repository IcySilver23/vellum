import { frontArtCredit } from '@/domain/artworkCredits';

describe('artwork credit', () => {
  it('credits promo fronts to Shimmer and every other front to MLP Merch', () => {
    expect(frontArtCredit('user-reference')).toContain('Shimmer');
    expect(frontArtCredit('mlpmerch-kayou')).toContain('MLP Merch');
  });

  it('marks both credits as bundled for personal use', () => {
    expect(frontArtCredit('user-reference')).toContain('personal use');
    expect(frontArtCredit('mlpmerch-kayou')).toContain('personal use');
  });
});
