import {
  codeMatchParts,
  codeQueryForms,
  parseSoldResponse,
  RECENT_SALES_LIMIT,
  SOLD_PAGE_SIZE,
  SOLD_WINDOW_DAYS,
  titleMatchesCode,
} from '@/domain/soldListings';
import { parseStoredSales, salesOf, salesStorageKey } from '@/features/prices/storedSales';

const CODE = 'MLPME04-SC-001L5';

function sale(overrides: Record<string, unknown> = {}) {
  return {
    id: 'ebay-1001',
    platform: 'eBay',
    listing_type: 'fixed_price',
    title: `Kayou My Little Pony Moon 4 ${CODE} Princess Twilight Sparkle`,
    sale_date: '2026-12-10',
    sold_at: '2026-12-10T12:00:00Z',
    price: 18.5,
    currency: 'USD',
    price_confirmed: true,
    listing_url: 'https://www.ebay.com/itm/1001',
    ...overrides,
  };
}

describe('sold listing matching', () => {
  it('keeps the whole code and, for a prefixed code, its tier-and-number tail', () => {
    expect(codeMatchParts(CODE)).toEqual({ full: 'MLPME04SC001L5', tail: 'SC001L5' });
    expect(codeMatchParts('PR01')).toEqual({ full: 'PR01', tail: 'PR01' });
    // A two-part code keeps its whole self, so a short tail cannot over-match.
    expect(codeMatchParts('BP03-C32')).toEqual({ full: 'BP03C32', tail: 'BP03C32' });
    expect(codeMatchParts('   ')).toBeNull();
  });

  it('matches a title that carries the code, with any spacing, case or prefix', () => {
    expect(titleMatchesCode('Kayou MLP Moon 4 SC-001 L5 Princess Twilight Sparkle', CODE)).toBe(
      true,
    );
    expect(titleMatchesCode('kayou mlpme04-sc-001l5 card', CODE)).toBe(true);
    expect(titleMatchesCode('Rare SC-001L5 card', CODE)).toBe(true);
  });

  it('leaves out another printing and unrelated titles', () => {
    expect(titleMatchesCode('Kayou Moon 4 SC-001L1', CODE)).toBe(false);
    expect(titleMatchesCode('My Little Pony trading card bundle', CODE)).toBe(false);
  });

  it('asks for the full code first and the shorter form only when the code has a set prefix', () => {
    expect(codeQueryForms(CODE)).toEqual([CODE, 'SC-001L5']);
    expect(codeQueryForms('※BP01-GR01')).toEqual(['※BP01-GR01']);
    expect(codeQueryForms('BP03-C32')).toEqual(['BP03-C32']);
    expect(codeQueryForms('PR01')).toEqual(['PR01']);
    expect(codeQueryForms('   ')).toEqual([]);
  });
});

describe('sold answer parsing', () => {
  it('keeps matching rows, newest first, and cuts the list to the limit', () => {
    const data = [
      ...Array.from({ length: RECENT_SALES_LIMIT + 1 }, (_, index) =>
        sale({
          id: `row-${index}`,
          sale_date: `2026-12-0${index + 1}`,
          sold_at: `2026-12-0${index + 1}T12:00:00Z`,
          price: 10 + index,
        }),
      ),
      sale({ title: 'Kayou Moon 4 SC-001L1', sold_at: '2026-12-20T12:00:00Z', price: 99 }),
    ];

    const rows = parseSoldResponse({ data }, CODE);

    expect(rows).toHaveLength(RECENT_SALES_LIMIT);
    expect(rows?.map((row) => row.soldAt)).toEqual([
      '2026-12-06T12:00:00Z',
      '2026-12-05T12:00:00Z',
      '2026-12-04T12:00:00Z',
      '2026-12-03T12:00:00Z',
      '2026-12-02T12:00:00Z',
    ]);
    expect(rows?.[0]).toEqual({
      soldAt: '2026-12-06T12:00:00Z',
      priceCents: 1500,
      title: `Kayou My Little Pony Moon 4 ${CODE} Princess Twilight Sparkle`,
      url: 'https://www.ebay.com/itm/1001',
      bestOffer: false,
    });
  });

  it('keeps only confirmed eBay sales in US dollars, and reads an accepted offer', () => {
    const rows = parseSoldResponse(
      {
        data: [
          sale({
            price: 24.99,
            listing_type: 'best_offer',
            listing_url: 'https://www.ebay.com/itm/2002',
          }),
          sale({ title: 'Unconfirmed price', price_confirmed: false }),
          sale({ title: 'TCGplayer sale', platform: 'TCGplayer' }),
          sale({ title: 'Pounds sterling', currency: 'GBP' }),
          sale({ title: 'No price here', price: null }),
          sale({ title: 'Zero price', price: 0 }),
          sale({ title: 'No sale day', sold_at: null, sale_date: 'not a date' }),
          sale({ title: '' }),
          sale({
            title: 'Day only SC-001L5, no link',
            price: 5.5,
            sold_at: null,
            sale_date: '2026-12-01',
            listing_url: 'javascript:alert(1)',
          }),
        ],
      },
      CODE,
    );

    expect(rows).toHaveLength(2);
    expect(rows?.[0]).toEqual({
      soldAt: '2026-12-10T12:00:00Z',
      priceCents: 2499,
      title: `Kayou My Little Pony Moon 4 ${CODE} Princess Twilight Sparkle`,
      url: 'https://www.ebay.com/itm/2002',
      bestOffer: true,
    });
    expect(rows?.[1]).toEqual({
      soldAt: '2026-12-01T00:00:00Z',
      priceCents: 550,
      title: 'Day only SC-001L5, no link',
      url: null,
      bestOffer: false,
    });
  });

  it('answers an empty list when no returned sale matches the code', () => {
    expect(
      parseSoldResponse({ data: [sale({ title: 'Kayou Moon 3 R-005L1', price: 4 })] }, CODE),
    ).toEqual([]);
  });

  it('returns null when the answer is not a sales list', () => {
    expect(parseSoldResponse(null, CODE)).toBeNull();
    expect(parseSoldResponse({ data: null }, CODE)).toBeNull();
    expect(parseSoldResponse({ items: [sale()] }, CODE)).toBeNull();
    expect(parseSoldResponse({ status: 'ok' }, CODE)).toBeNull();
  });

  it('names the free tier window and page size', () => {
    expect(SOLD_WINDOW_DAYS).toBe(30);
    expect(SOLD_PAGE_SIZE).toBe(50);
  });
});

describe('stored sold listings', () => {
  const stored = {
    fetchedAt: '2026-12-15T10:00:00.000Z',
    windowDays: 30,
    items: [
      {
        soldAt: '2026-12-10T12:00:00Z',
        priceCents: 1850,
        title: `Kayou Moon 4 ${CODE}`,
        url: 'https://www.ebay.com/itm/1001',
        bestOffer: false,
      },
    ],
  };

  it('names the key a printing is stored under', () => {
    expect(salesStorageKey('mlp-moon-4-mlpme04-sc-001l5')).toBe(
      'vellum.sold.mlp-moon-4-mlpme04-sc-001l5',
    );
  });

  it('reads back the copy the card page stored', () => {
    expect(parseStoredSales(JSON.stringify(stored))).toEqual(stored);
  });

  it('keeps an empty answer, because a check that found no sale was still a check', () => {
    expect(parseStoredSales(JSON.stringify({ ...stored, items: [] }))).toEqual({
      ...stored,
      items: [],
    });
  });

  it('drops a copy it cannot read instead of showing a zero', () => {
    expect(parseStoredSales(null)).toBeNull();
    expect(parseStoredSales('not json')).toBeNull();
    expect(parseStoredSales('{"items":[]}')).toBeNull();
    expect(parseStoredSales('{"fetchedAt":"2026-12-15","items":null}')).toBeNull();
  });

  it('drops a row with no usable day, price, title or link scheme', () => {
    expect(
      salesOf([
        stored.items[0],
        { soldAt: 'nope', priceCents: 500, title: 'x' },
        { soldAt: '2026-12-01', priceCents: 0, title: 'x' },
        { soldAt: '2026-12-01', priceCents: 500, title: '  ' },
        { soldAt: '2026-12-01', priceCents: 700, title: 'Ok', url: 'http://example.com' },
      ]),
    ).toEqual([
      stored.items[0],
      {
        soldAt: '2026-12-01',
        priceCents: 700,
        title: 'Ok',
        url: null,
        bestOffer: false,
      },
    ]);
  });
});
