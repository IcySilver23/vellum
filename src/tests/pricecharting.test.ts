import mlpDataset from '@/datasets/kayou-mlp.v1.json';
import pricechartingDataset from '@/datasets/pricecharting-sets.v1.json';
import {
  estimateSetCompletion,
  formatUsd,
  importPricechartingDataset,
  matchPriceGuide,
  parsePriceGuide,
  parsePrintedCode,
  priceGuideCheckedLabel,
} from '@/domain/pricecharting';
import type { Printing } from '@/domain/types';
import {
  PRICECHARTING_ISSUES,
  pricechartingGuideFor,
} from '@/repositories/pricechartingStore';

const shippedSets = (
  (mlpDataset as { records?: { sets?: { id: string }[] } }).records?.sets ?? []
).map((set) => set.id);

function printing(code: string, overrides: Partial<Printing> = {}): Printing {
  return {
    id: overrides.id ?? `${overrides.setId ?? 'set-a'}-${code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    identityId: overrides.identityId ?? 'identity-a',
    setId: overrides.setId ?? 'set-a',
    code: overrides.code ?? code,
    name: overrides.name ?? code,
    rarityId: overrides.rarityId ?? 'rarity-a',
    language: overrides.language ?? 'en',
    region: overrides.region ?? 'NA',
    finish: overrides.finish ?? 'standard',
    variantLabel: overrides.variantLabel ?? null,
    frontImage: overrides.frontImage ?? null,
    backImage: overrides.backImage ?? null,
    sourceId: overrides.sourceId ?? 'test-source',
  };
}

const GUIDE_HTML = [
  '<table>',
  '<tr id="product-1" data-product="1">',
  '<td class="title" title="1">',
  '<a href="/game/console/rainbow">Rainbow Dash SC #MLPME04- SC-003</a>',
  '</td>',
  '<td class="price numeric used_price"><span class="js-price">$1,234.56</span></td>',
  '</tr>',
  '<tr id="product-2" data-product="2">',
  '<td class="title" title="2">',
  '<a href="/game/console/pinkie">Pinkie Pie *ZR #MLPME04-*ZR-001</a>',
  '</td>',
  '<td class="price numeric used_price"><span class="js-price"></span></td>',
  '</tr>',
  '</table>',
].join('\n');

describe('PriceCharting guide', () => {
  it('reads a priced row and an unpriced starred row', () => {
    expect(parsePriceGuide(GUIDE_HTML)).toEqual([
      { code: 'MLPME04- SC-003', parallel: false, cents: 123456 },
      { code: 'MLPME04-*ZR-001', parallel: true, cents: null },
    ]);
  });

  it('keeps a starred row away from the plain printing', () => {
    const plain = printing('MLPME04-ZR-001L5');
    const parallel = printing('MLPME04-◇ZR-001L5', {
      id: 'set-a-parallel',
      rarityId: 'rarity-dz',
    });

    const match = matchPriceGuide(
      [plain, parallel],
      [{ code: 'MLPME04-*ZR-001', parallel: true, cents: 12460 }],
    );

    expect(match.prices.has(parallel.id)).toBe(true);
    expect(match.prices.has(plain.id)).toBe(false);
    expect(match.matched).toBe(1);
  });

  it('prices one printing per row instead of every variant', () => {
    const first = printing('MLPME04-ZR-001L1', { id: 'variant-1' });
    const second = printing('MLPME04-ZR-001L5', { id: 'variant-5' });

    const match = matchPriceGuide(
      [first, second],
      [{ code: 'MLPME04-ZR-001', parallel: false, cents: 1499 }],
    );

    expect(match.priced).toBe(1);
    expect(match.prices.get('variant-1')).toBe(1499);
    expect(match.prices.has('variant-5')).toBe(false);
  });

  it('matches a console that leaves the set prefix off', () => {
    const card = printing('MLPME01-SGR-006L5', { id: 'moon-1-sgr-6' });

    const match = matchPriceGuide([card], [{ code: 'SGR-6', parallel: false, cents: 1000 }]);

    expect(match.prices.get('moon-1-sgr-6')).toBe(1000);
  });

  it('reads a variant and a parallel off a printed code', () => {
    expect(parsePrintedCode('MLPME04-◇ZR-001L5')).toEqual({
      parallel: true,
      tier: 'ZR',
      number: 1,
      variant: '5',
    });
    expect(parsePrintedCode('#')).toBeNull();
  });

  it('sums the missing priced cards and leaves the unpriced ones out', () => {
    const owned = printing('MLPME04-SC-001', { id: 'owned' });
    const missingPriced = printing('MLPME04-SC-002', { id: 'missing-priced' });
    const missingUnpriced = printing('MLPME04-SC-003', { id: 'missing-unpriced' });
    const prices = new Map([['missing-priced', 2000]]);

    expect(
      estimateSetCompletion([owned, missingPriced, missingUnpriced], new Set(['owned']), prices),
    ).toEqual({ totalCents: 2000, priced: 1, missing: 2 });

    expect(
      estimateSetCompletion(
        [owned, missingUnpriced],
        new Set(['owned']),
        new Map([['owned', 5000]]),
      ),
    ).toBeNull();
  });

  it('formats cents with a thousands separator', () => {
    expect(formatUsd(103621)).toBe('$1,036.21');
    expect(formatUsd(599)).toBe('$5.99');
    expect(priceGuideCheckedLabel('2026-12-03T20:11:00.000Z')).toBe('3 December 2026');
    expect(priceGuideCheckedLabel(null)).toBeNull();
  });

  it('keeps the shipped console mapping valid', () => {
    expect(PRICECHARTING_ISSUES).toEqual([]);
    const guides = ['mlp-moon-1', 'mlp-moon-2', 'mlp-moon-3', 'mlp-moon-4', 'mlp-rainbow-1'].map(
      (setId) => pricechartingGuideFor(setId),
    );
    expect(guides.map((guide) => guide?.slug)).toEqual([
      '2025-kayou-my-little-pony-friendship-eternal-moon-edition',
      '2025-kayou-my-little-pony-friendship-eternal-moon-edition-series-2',
      '2026-kayou-my-little-pony-friendship-eternal-moon-edition-series-3',
      '2026-kayou-my-little-pony-friendship-eternal-moon-edition-series-4',
      '2025-kayou-my-little-pony-friendship-eternal-rainbow-edition',
    ]);
    for (const guide of guides) {
      expect(guide?.nameMatches).toBeLessThanOrEqual(guide?.nameChecked ?? 0);
      expect(shippedSets).toContain(guide?.setId);
    }
    // Series 2 and Rainbow Edition Series 1 are mapped although their console
    // pages price nothing, so their card pages can say the page exists rather
    // than that it does not.
    expect(pricechartingGuideFor('mlp-moon-2')?.consoleId).toBe('G100585');
    expect(pricechartingGuideFor('mlp-rainbow-1')?.consoleId).toBe('G100586');
  });

  it('drops a guide for a set the catalog does not hold', () => {
    const raw = {
      ...(pricechartingDataset as Record<string, unknown>),
      guides: [
        {
          setId: 'set-not-shipped',
          consoleId: 'G1',
          slug: 'a-console',
          name: 'A console',
          checkedAt: '2026-12-03',
          nameMatches: 2,
          nameChecked: 3,
        },
      ],
    };

    const result = importPricechartingDataset(raw, new Set(shippedSets));

    expect(result.guides).toEqual([]);
    expect(result.issues.map((issue) => issue.setId)).toEqual(['set-not-shipped']);
  });

  it('refuses a dataset with no recorded permission', () => {
    const raw = {
      ...(pricechartingDataset as Record<string, unknown>),
      source: { id: 'pricecharting', url: 'https://example.com', accessedAt: '2026-12-03' },
    };

    const result = importPricechartingDataset(raw, new Set(shippedSets));

    expect(result.guides).toBeNull();
    expect(result.issues[0]?.message).toContain('permission');
  });
});
