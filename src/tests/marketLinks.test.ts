import { ebayListingsUrl, ebaySoldSearchUrl } from '@/domain/marketLinks';

describe('market links', () => {
  it("searches eBay's sold listings for the card code", () => {
    const url = new URL(ebaySoldSearchUrl('MLPME04-ZR-007L5'));

    expect(url.origin).toBe('https://www.ebay.com');
    expect(url.pathname).toBe('/sch/i.html');
    expect(url.searchParams.get('_nkw')).toBe('MLPME04-ZR-007L5');
    expect(url.searchParams.get('LH_Sold')).toBe('1');
    expect(url.searchParams.get('LH_Complete')).toBe('1');
  });

  it('keeps a code with punctuation inside one search term', () => {
    expect(ebaySoldSearchUrl('A&B #1')).toContain('_nkw=A%26B%20%231');
  });

  it("opens eBay's current listings for the same code, with no sold filter", () => {
    const url = new URL(ebayListingsUrl('MLPME04-ZR-007L5'));

    expect(url.origin).toBe('https://www.ebay.com');
    expect(url.pathname).toBe('/sch/i.html');
    expect(url.searchParams.get('_nkw')).toBe('MLPME04-ZR-007L5');
    expect(url.searchParams.get('LH_Sold')).toBeNull();
    expect(url.searchParams.get('LH_Complete')).toBeNull();
  });
});
