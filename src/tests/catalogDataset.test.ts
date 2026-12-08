import { importCatalogDataset } from '@/domain/catalogDataset';
import {
  catalogDiagnostics,
  currentCatalog,
  DEMO_CATALOG_DATASET,
  DEMO_INVENTORY_SEED,
  publishCatalogDataset,
} from '@/repositories/catalogStore';
import { buildSyntheticDataset } from '@/tests/support/syntheticCatalog';

interface RawDemoDataset {
  datasetId: string;
  datasetVersion: number;
  revision: number;
  provenance: string;
  source: Record<string, unknown>;
  records: Record<string, unknown> & { printings: Record<string, unknown>[] };
}

function cloneDemo(): RawDemoDataset {
  return JSON.parse(JSON.stringify(DEMO_CATALOG_DATASET)) as RawDemoDataset;
}

function printing(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    id: 'demo-extra',
    identityId: 'identity-twilight',
    setId: 'demo-set-1',
    code: 'DEMO-900',
    rarityId: 'rarity-r',
    language: 'en',
    finish: 'standard',
    variantLabel: null,
    frontImage: null,
    backImage: null,
    sourceId: 'demo-fixture',
    ...overrides,
  };
}

// These cases assert the demo dataset; the app now ships the My Little Pony sets.
publishCatalogDataset(DEMO_CATALOG_DATASET);

describe('dataset envelope', () => {
  it('imports the bundled demo dataset without errors', () => {
    const result = importCatalogDataset(DEMO_CATALOG_DATASET);
    expect(result.catalog).not.toBeNull();
    expect(result.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
    expect(result.stats.printings).toBe(14);
    expect(result.catalog?.meta.datasetId).toBe('kayou-demo');
    expect(DEMO_INVENTORY_SEED).toHaveLength(3);
    expect(catalogDiagnostics().stats.printings).toBe(14);
  });

  it('refuses a dataset whose permission is not recorded', () => {
    const dataset = cloneDemo();
    delete dataset.source.licenseNotes;
    const result = importCatalogDataset(dataset);
    expect(result.catalog).toBeNull();
    expect(result.issues).toContainEqual(
      expect.objectContaining({ severity: 'error', field: 'source.licenseNotes' }),
    );
  });

  it('refuses an unknown provenance or version', () => {
    const provenance = cloneDemo();
    provenance.provenance = 'invented';
    expect(importCatalogDataset(provenance).catalog).toBeNull();

    const version = cloneDemo();
    version.datasetVersion = 0;
    expect(importCatalogDataset(version).catalog).toBeNull();
  });
});

describe('row validation', () => {
  it('drops a printing whose set is not in the dataset', () => {
    const dataset = cloneDemo();
    dataset.records.printings.push(
      printing({ id: 'ghost-printing', setId: 'no-such-set' }),
    );
    const result = importCatalogDataset(dataset);
    expect(result.catalog).not.toBeNull();
    expect(result.catalog?.printingById.has('ghost-printing')).toBe(false);
    expect(result.stats.rejected).toBeGreaterThan(0);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        severity: 'error',
        entity: 'printing',
        entityId: 'ghost-printing',
        field: 'setId',
      }),
    );
  });

  it('rejects artwork until its rights are cleared', () => {
    const dataset = cloneDemo();
    dataset.records.printings.push(
      printing({ id: 'art-printing', frontImage: 'https://example.com/card.jpg' }),
    );
    const result = importCatalogDataset(dataset);
    expect(result.catalog?.printingById.has('art-printing')).toBe(false);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ severity: 'error', entityId: 'art-printing', field: 'frontImage' }),
    );
  });

  it('keeps the first row when an id is duplicated', () => {
    const dataset = cloneDemo();
    const before = dataset.records.printings.length;
    dataset.records.printings.push(printing({ id: 'd1', code: 'DEMO-500' }));
    const result = importCatalogDataset(dataset);
    expect(result.catalog?.printings).toHaveLength(before);
    expect(result.catalog?.printingById.get('d1')?.code).toBe('DEMO-001');
    expect(result.issues).toContainEqual(
      expect.objectContaining({ severity: 'error', entityId: 'd1', field: 'id' }),
    );
  });

  it('warns but keeps a printed code reused in the same set', () => {
    const dataset = cloneDemo();
    dataset.records.printings.push(
      printing({ id: 'demo-dup-code', code: 'DEMO-001', setId: 'demo-set-1' }),
    );
    const result = importCatalogDataset(dataset);
    expect(result.catalog?.printingById.has('demo-dup-code')).toBe(true);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        severity: 'warning',
        entityId: 'demo-dup-code',
        field: 'code',
        confidence: 'ambiguous',
      }),
    );
  });

  it('stores a release date without precision as null', () => {
    const dataset = cloneDemo();
    const sets = dataset.records.sets as Record<string, unknown>[];
    const first = sets[0];
    if (!first) throw new Error('demo dataset has no sets');
    first.releaseDate = '2026-12-02';
    const result = importCatalogDataset(dataset);
    const set = result.catalog?.setById.get('demo-set-1');
    expect(set?.releaseDate).toBeNull();
    expect(set?.datePrecision).toBe('none');
    expect(result.issues).toContainEqual(
      expect.objectContaining({ severity: 'error', entityId: 'demo-set-1', field: 'releaseDate' }),
    );
  });

  it('drops an edition whose line is not one of the two', () => {
    const dataset = cloneDemo();
    const editions = dataset.records.editions as Record<string, unknown>[];
    const first = editions[0];
    if (!first) throw new Error('demo dataset has no editions');
    first.line = 'collector';
    const result = importCatalogDataset(dataset);
    expect(result.catalog).not.toBeNull();
    expect(result.catalog?.editionById.has('demo-edition-1')).toBe(false);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        severity: 'error',
        entity: 'edition',
        entityId: 'demo-edition-1',
        field: 'line',
      }),
    );
  });

  it('drops demo seed rows for printings that failed validation', () => {
    const dataset = cloneDemo();
    dataset.records.printings.push(printing({ id: 'ghost-seed', setId: 'no-such-set' }));
    dataset.records.demoSeed = {
      inventory: [
        { printingId: 'd1', quantity: 2 },
        { printingId: 'ghost-seed', quantity: 5 },
      ],
      wishlist: ['d2', 'ghost-seed'],
    };
    const result = importCatalogDataset(dataset);
    expect(result.catalog?.demoSeed.inventory.map((row) => row.printingId)).toEqual(['d1']);
    expect(result.catalog?.demoSeed.wishlist).toEqual(['d2']);
  });
});

describe('diagnostics', () => {
  it('reports the active dataset, revision and clean demo import', () => {
    const diagnostics = catalogDiagnostics();
    expect(diagnostics.meta).toMatchObject({
      datasetId: 'kayou-demo',
      revision: 2,
      provenance: 'demo',
    });
    expect(diagnostics.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
    expect(diagnostics.stats.printings).toBe(14);
    expect(diagnostics.stats.rejected).toBe(0);
  });

  it('surfaces dropped rows after a published dataset and clears on rollback', () => {
    const dataset = cloneDemo();
    dataset.records.printings.push(printing({ id: 'issue-row', setId: 'no-such-set' }));
    const published = publishCatalogDataset(dataset);
    expect(published.published).toBe(true);

    const diagnostics = catalogDiagnostics();
    expect(diagnostics.stats.rejected).toBe(1);
    expect(diagnostics.issues).toContainEqual(
      expect.objectContaining({
        severity: 'error',
        entity: 'printing',
        entityId: 'issue-row',
        field: 'setId',
      }),
    );

    publishCatalogDataset(DEMO_CATALOG_DATASET);
    expect(catalogDiagnostics().issues).toEqual([]);
    expect(catalogDiagnostics().meta?.datasetId).toBe('kayou-demo');
  });
});

describe('publish and rollback', () => {
  it('keeps the active catalog when a new dataset is invalid', () => {
    const before = currentCatalog()?.meta.datasetId;
    const rejected = publishCatalogDataset({ nonsense: true });
    expect(rejected.published).toBe(false);
    expect(currentCatalog()?.meta.datasetId).toBe(before);

    const accepted = publishCatalogDataset(
      buildSyntheticDataset({ editions: 1, setsPerEdition: 1, printingsPerSet: 2 }),
    );
    expect(accepted.published).toBe(true);
    expect(currentCatalog()?.meta.provenance).toBe('synthetic');

    publishCatalogDataset(DEMO_CATALOG_DATASET);
    expect(currentCatalog()?.meta.datasetId).toBe('kayou-demo');
  });
});
