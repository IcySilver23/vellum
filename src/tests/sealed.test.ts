import mlpDataset from '@/datasets/kayou-mlp.v1.json';
import {
  formatListingPrice,
  importSealedDataset,
  listingStockLabel,
  setSealedQuantity,
  toggleSealedWishlist,
  type SealedProduct,
} from '@/domain/sealed';
import { sealedArt, sealedArtSource } from '@/domain/sealedArtwork';
import { createDemoState } from '@/repositories/persistence';
import {
  allSealedProducts,
  hasSealedProduct,
  sealedDiagnostics,
  sealedForSet,
  sealedMeta,
  SEALED_ISSUES,
} from '@/repositories/sealedStore';

// Only the English sets publish a KAYOU product page; the Chinese sets are
// transcribed from Shimmer's checklist, which lists no box for them.
const shippedSets = (
  (mlpDataset as { records?: { sets?: { id: string; language: string }[] } }).records?.sets ?? []
)
  .filter((set) => set.language === 'en')
  .map((set) => set.id);

const chineseSets = (
  (mlpDataset as { records?: { sets?: { id: string; language: string }[] } }).records?.sets ?? []
)
  .filter((set) => set.language === 'zh')
  .map((set) => set.id);

function validRow(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    id: 'sealed-set-a',
    setId: 'set-a',
    name: 'My Little Pony-Test Edition-001A-NA',
    model: 'MLP-KP-TEST-001A-NA',
    region: 'NA',
    version: 'A',
    packagingSpec: '8 cards/pack; 20 packs/box; 24 boxes/carton',
    sourceId: 'test-source',
    sourceUrl: 'https://example.com/series/test',
    photo: { checkedAt: '2026-12-03' },
    listing: null,
    ...overrides,
  };
}

function envelope(products: unknown[]): Record<string, unknown> {
  return {
    datasetId: 'test-sealed',
    datasetVersion: 1,
    revision: 1,
    provenance: 'published',
    source: {
      id: 'test-source',
      url: 'https://example.com/series',
      accessedAt: '2026-12-03',
      licenseNotes: 'Transcribed for a test.',
    },
    products,
  };
}

describe('bundled sealed dataset', () => {
  it('imports with no issues against the shipped sets', () => {
    expect(SEALED_ISSUES).toEqual([]);
    const meta = sealedMeta();
    expect(meta?.provenance).toBe('published');
    expect(meta?.source.licenseNotes).toBeTruthy();
    expect(meta?.source.accessedAt).toBe('2026-12-03');
  });

  it('covers every set that publishes a product page, and the promo sets are absent', () => {
    const withProduct = shippedSets.filter((setId) => sealedForSet(setId).length > 0);
    expect(withProduct).toHaveLength(shippedSets.length - 2);
    // Both promo sets publish cards only, so neither has a product page here.
    expect(shippedSets).toContain('mlp-promo-1');
    expect(shippedSets).toContain('mlp-tcg-promos');
    expect(sealedForSet('mlp-promo-1')).toEqual([]);
    expect(sealedForSet('mlp-tcg-promos')).toEqual([]);
    // One product page per set: a second row would need its own source.
    for (const setId of withProduct) expect(sealedForSet(setId)).toHaveLength(1);
    // The Chinese sets publish no product page here, so they show no panel.
    expect(chineseSets.length).toBeGreaterThan(0);
    for (const setId of chineseSets) expect(sealedForSet(setId)).toEqual([]);
  });

  it('keeps the published model numbers unique and the packing specs in the source words', () => {
    const products = allSealedProducts();
    expect(products).toHaveLength(22);
    const models = new Set(products.map((product) => product.model));
    expect(models.size).toBe(products.length);

    for (const product of products) {
      expect(product.packagingSpec.length).toBeGreaterThan(0);
      // Every spec states a per-pack or per-box configuration, not a total.
      expect(product.packagingSpec).toMatch(/pack|box|Card/i);
      expect(product.model.startsWith('MLP-KP-')).toBe(true);
      expect(['A', 'B', null]).toContain(product.version);
      expect(product.sourceUrl.startsWith('https://')).toBe(true);
    }
  });

  it('reports the import to Settings, not just the console', () => {
    const diagnostics = sealedDiagnostics();
    expect(diagnostics.meta?.datasetId).toBe('kayou-sealed');
    expect(diagnostics.stats).toEqual({ accepted: 22, rejected: 0 });
    expect(diagnostics.issues).toEqual([]);
  });

  it('resolves every bundled product by id', () => {
    for (const product of allSealedProducts()) expect(hasSealedProduct(product.id)).toBe(true);
    expect(hasSealedProduct('sealed-not-bundled')).toBe(false);
  });
});

describe('sealed dataset import', () => {
  const setIds = new Set(['set-a']);

  it('refuses a dataset with no recorded permission', () => {
    const raw = envelope([validRow()]);
    (raw.source as Record<string, unknown>).licenseNotes = '';
    const result = importSealedDataset(raw, setIds);
    expect(result.products).toBeNull();
    expect(result.meta).toBeNull();
    expect(result.issues[0]).toMatchObject({ severity: 'error', field: 'source.licenseNotes' });
  });

  it('refuses a dataset with an unknown provenance', () => {
    const raw = envelope([validRow()]);
    raw.provenance = 'borrowed';
    expect(importSealedDataset(raw, setIds).products).toBeNull();
  });

  it('drops rows that reference an unknown set, repeat an id or lack a spec', () => {
    const result = importSealedDataset(
      envelope([
        validRow(),
        validRow({ id: 'sealed-set-a' }),
        validRow({ id: 'sealed-set-b', setId: 'set-missing' }),
        validRow({ id: 'sealed-set-c', packagingSpec: '  ' }),
        validRow({ id: 'sealed-set-d', region: 'EARTH' }),
      ]),
      setIds,
    );
    expect(result.products?.map((product) => product.id)).toEqual(['sealed-set-a']);
    expect(result.issues).toHaveLength(4);
    expect(result.stats).toEqual({ accepted: 1, rejected: 4 });
  });

  it('bundles a packaging photo for every product and a shop price for 14', () => {
    const products = allSealedProducts();
    for (const product of products) {
      expect(product.photo.checkedAt).toBe('2026-12-03');
      expect(sealedArtSource(product.id)).toBeTruthy();
      expect(sealedArt).toHaveProperty(product.id);
    }

    const priced = products.filter((product) => product.listing !== null);
    expect(priced).toHaveLength(14);
    for (const product of priced) {
      expect(product.listing?.currency).toBe('USD');
      expect(product.listing?.amount).toBeGreaterThan(0);
      expect(product.listing?.sellerUrl.startsWith('https://')).toBe(true);
      expect(product.listing?.checkedAt).toBe('2026-12-03');
    }
    // The other eight have no shop listing, so they carry no price at all.
    expect(products.filter((product) => product.listing === null)).toHaveLength(8);
    expect(formatListingPrice({ ...priced[0]!.listing!, currency: 'AUD', amount: 82 })).toBe('A$82.00');
    expect(listingStockLabel({ ...priced[0]!.listing!, availability: 'in-stock' })).toBe('in stock');
  });

  it('drops a row with no packaging photo and one with a half-written listing', () => {
    const result = importSealedDataset(
      envelope([
        validRow({ id: 'sealed-photo-missing', photo: undefined }),
        validRow({ id: 'sealed-listing-broken', listing: { amount: 10, seller: 'Example Shop' } }),
        validRow({ id: 'sealed-no-listing' }),
      ]),
      setIds,
    );
    expect(result.products?.map((product) => product.id)).toEqual(['sealed-no-listing']);
    expect(result.issues.map((issue) => issue.field)).toEqual(['photo', 'listing']);
    expect(result.products?.[0]?.listing).toBeNull();
  });

  it('keeps a shop listing as the shop published it', () => {
    const listing = {
      name: 'Example box',
      amount: 39.99,
      currency: 'USD',
      seller: 'Example Shop',
      sellerUrl: 'https://example.com/products/box',
      checkedAt: '2026-12-03',
      availability: 'out-of-stock',
    };
    const [product] = (importSealedDataset(envelope([validRow({ listing })]), setIds).products ?? []);
    expect(product?.listing).toMatchObject({ amount: 39.99, currency: 'USD', availability: 'out-of-stock' });
    expect(formatListingPrice(product!.listing!)).toBe('$39.99');
    expect(listingStockLabel(product!.listing!)).toBe('out of stock');
  });

  it('accepts a row that publishes no version and keeps the source link', () => {
    const result = importSealedDataset(
      envelope([validRow({ version: null, sourceUrl: undefined })]),
      setIds,
    );
    const [product] = result.products ?? [];
    expect(product).toMatchObject({ version: null, region: 'NA' });
    expect(product?.sourceUrl).toBe('https://example.com/series');
  });
});

describe('sealed inventory', () => {
  const NOW = '2026-12-03T00:00:00.000Z';

  it('adds a box, clamps the count and removes the row at zero', () => {
    const start = createDemoState(NOW);
    const one = setSealedQuantity(start, 'sealed-mlp-moon-1', 1, NOW);
    expect(one.sealed['sealed-mlp-moon-1']).toMatchObject({ quantity: 1, updatedAt: NOW });

    const capped = setSealedQuantity(one, 'sealed-mlp-moon-1', 1000, NOW);
    expect(capped.sealed['sealed-mlp-moon-1']?.quantity).toBe(99);

    const empty = setSealedQuantity(capped, 'sealed-mlp-moon-1', 0, NOW);
    expect(empty.sealed['sealed-mlp-moon-1']).toBeUndefined();
    // Removing a box never touches the cards inside it.
    expect(empty.inventory).toEqual(start.inventory);
  });

  it('toggles the sealed wishlist apart from the card wishlist', () => {
    const start = createDemoState(NOW);
    const wished = toggleSealedWishlist(start, 'sealed-mlp-moon-1', NOW);
    expect(wished.sealedWishlist['sealed-mlp-moon-1']).toBe(NOW);
    expect(wished.wishlist).toEqual(start.wishlist);

    const unwished = toggleSealedWishlist(wished, 'sealed-mlp-moon-1', NOW);
    expect(unwished.sealedWishlist['sealed-mlp-moon-1']).toBeUndefined();
  });

  it('shows a product as a SealedProduct with the published details', () => {
    const [product] = sealedForSet('mlp-moon-3') as SealedProduct[];
    expect(product?.model).toBe('MLP-KP-YYYH-HY-003NA');
    expect(product?.packagingSpec).toBe('8 cards/pack, 24 packs per box, 8 boxes per carton');
  });
});
