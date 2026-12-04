import { importCatalogDataset } from '@/domain/catalogDataset';
import { isReferenceSource, printingSourceNote, setSourceNote } from '@/domain/provenance';
import { rarityLabel } from '@/repositories/catalogRepository';
import {
  bundledDatasets,
  DEMO_CATALOG_DATASET,
  MLP_CATALOG_DATASET,
  MLP_CN_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';

describe('My Little Pony dataset', () => {
  it('imports every official set with its community card list', () => {
    const result = importCatalogDataset(MLP_CATALOG_DATASET);
    expect(result.catalog).not.toBeNull();
    expect(result.issues).toEqual([]);
    expect(result.catalog?.meta).toMatchObject({
      datasetId: 'kayou-mlp',
      provenance: 'published',
      source: { id: 'kayou-mlp-cards' },
    });
    expect(result.catalog?.editions).toHaveLength(7);
    expect(result.catalog?.sets).toHaveLength(23);
    expect(result.catalog?.printings).toHaveLength(2921);
    expect(new Set(result.catalog?.printings.map((printing) => printing.id)).size).toBe(2921);

    const statedCards = result.catalog?.sets.reduce(
      (sum, set) => sum + (set.cardCount ?? 0),
      0,
    );
    expect(statedCards).toBe(2921);
    // Each set's rows must match the count its source states, per set.
    for (const set of result.catalog?.sets ?? []) {
      expect(result.catalog?.printingsBySetId.get(set.id)).toHaveLength(set.cardCount ?? 0);
    }
  });

  it('keeps the edition link, release month and official count per series', () => {
    const set = importCatalogDataset(MLP_CATALOG_DATASET).catalog?.setById.get('mlp-moon-3');
    expect(set).toMatchObject({
      name: 'Series 3',
      editionId: 'mlp-moon',
      releaseDate: '2026-03',
      datePrecision: 'month',
      cardCount: 290,
      status: 'published',
    });
  });

  it('covers every remaining official line: boosters and Friendships Begin', () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    const expected: [string, number][] = [
      ['mlp-booster-fantasy-wonderland', 191],
      ['mlp-booster-discord', 191],
      ['mlp-booster-nightmare-night', 190],
      ['mlp-booster-hearths-warming-eve', 197],
      ['mlp-friendships-begin-twilight-sparkle', 21],
      ['mlp-friendships-begin-applejack', 21],
      ['mlp-friendships-begin-fluttershy', 21],
      ['mlp-friendships-begin-pinkie-pie', 21],
      ['mlp-friendships-begin-rainbow-dash', 21],
      ['mlp-friendships-begin-rarity', 21],
      ['mlp-friendships-begin-bonus-pack', 68],
    ];
    for (const [setId, count] of expected) {
      expect(catalog?.setById.get(setId)).toMatchObject({
        cardCount: count,
        status: 'published',
        language: 'en',
      });
      expect(catalog?.printingsBySetId.get(setId)).toHaveLength(count);
    }

    expect(catalog?.editionById.get('mlp-booster')?.name).toBe('Booster Pack');
    expect(catalog?.editionById.get('mlp-friendships-begin')?.name).toBe(
      'Friendships Begin',
    );

    // KAYOU gives Discord!!! no release date yet, so none is invented.
    const discord = catalog?.setById.get('mlp-booster-discord');
    expect(discord?.releaseDate).toBeNull();
    expect(discord?.datePrecision).toBe('none');
  });

  it('describes every set on its own page', () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    for (const set of catalog?.sets ?? []) {
      expect(set.description.length).toBeGreaterThan(60);
    }
    // The promo description is the collector's reference's own text.
    expect(catalog?.setById.get('mlp-promo-1')?.description).toContain(
      'San Diego Comic-Con 2026',
    );
    expect(catalog?.setById.get('mlp-moon-3')?.description).toContain('290 printings');

    // A description may state the release month, the row count and the tier
    // spread of its own set, never how it compares to other sets: "the largest"
    // or "the first with" stops being true as soon as another set ships. The
    // promo line keeps the collector's reference's own wording.
    const comparative = /\b(first|only|largest|smallest|biggest|fewer|opening)\b/i;
    for (const set of catalog?.sets ?? []) {
      if (set.id === 'mlp-promo-1') continue;
      expect(set.description).not.toMatch(comparative);
    }
  });

  it('keeps the promo set as transcribed, without inventing its release', () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    expect(catalog?.setById.get('mlp-promo-1')).toMatchObject({
      name: 'Promo Cards',
      editionId: 'mlp-promo',
      waveLabel: 'Box and Event Promos',
      cardCount: 12,
      releaseDate: null,
      datePrecision: 'none',
      status: 'synthetic',
    });
    expect(catalog?.editionById.get('mlp-promo')?.name).toBe('Promo Cards');

    const rows = catalog?.printingsBySetId.get('mlp-promo-1') ?? [];
    expect(rows.map((row) => row.code)).toEqual([
      'MLPE-PR-002',
      'MLPE-PR-003',
      'MLPE-PR-004',
      'MLPE-PR-005',
      'MLPE-PR-007',
      'MLPE-PR-009',
      'SDCC-001',
      'SDCC-002',
      'SDCC-003',
      'SDCC-004',
      'SDCC-005',
      'SDCC-006',
    ]);
    // These rows came from a collector's reference, so they do not borrow the
    // community database's source id or claim artwork they do not have.
    expect(new Set(rows.map((row) => row.sourceId))).toEqual(new Set(['user-reference']));
    expect(rows.every((row) => row.frontImage === null && row.backImage === null)).toBe(true);
    // These twelve are the only reference rows, and every one of them says so on
    // its set page and card page instead of carrying the community wording.
    const referenceRows = catalog?.printings.filter((row) => isReferenceSource(row.sourceId)) ?? [];
    expect(referenceRows.map((row) => row.id).sort()).toEqual(
      rows.map((row) => row.id).sort(),
    );
    for (const row of referenceRows) expect(printingSourceNote(row.sourceId)).not.toBeNull();
    expect(setSourceNote(rows)).toContain('Every printing in this set was added');
    expect(setSourceNote(catalog?.printingsBySetId.get('mlp-moon-4') ?? [])).toBeNull();

    expect(catalog?.rarities.find((row) => row.id === 'rarity-mlp-promo-pr')).toMatchObject({
      code: 'PR',
      label: 'Promo',
      scopeId: 'mlp-promo',
    });
  });

  it("uses each edition's own rarity names, not another line's", () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    const rarity = (scopeId: string, code: string) =>
      catalog?.rarities.find((row) => row.scopeId === scopeId && row.code === code);

    expect(rarity('mlp-booster', 'SR')).toMatchObject({ label: 'Silver Rare' });
    expect(rarity('mlp-friendships-begin', 'SR')).toMatchObject({ label: 'Silver Rare' });

    // Moon Edition's SR is Secret Rare; the shipped label used to say Super Rare.
    expect(rarity('mlp-moon', 'SR')).toMatchObject({ label: 'Secret Rare' });
    expect(rarity('mlp-moon', 'SSR')).toMatchObject({ label: 'Super Secret Rare' });
    expect(rarity('mlp-moon', 'LSR')).toMatchObject({ label: 'Limited Secret Rare' });
    expect(rarity('mlp-moon', 'ZR')).toMatchObject({ label: 'Zenith Card' });
    expect(rarity('mlp-fun-moments', 'CR')).toMatchObject({ label: 'Creative Rare' });
    expect(rarity('mlp-fun-moments', '◇CR')).toMatchObject({
      label: 'Parallel Creative Rare',
    });
    expect(rarity('mlp-rainbow', 'XR')).toMatchObject({ label: 'Extreme Rare' });
    expect(rarity('mlp-rainbow', 'ST')).toMatchObject({ label: 'Special Transparent' });
    expect(rarity('mlp-star', '◇AR')).toMatchObject({ label: 'Parallel Artist Rare' });
    expect(rarity('mlp-star', 'SCR')).toMatchObject({ label: 'Sketch Rare' });

    const base = rarity('mlp-rainbow', 'BASE');
    for (const row of catalog?.rarities ?? []) {
      expect(catalog?.editionById.has(row.scopeId)).toBe(true);
      // Only the tier KAYOU publishes by code alone may keep its bare code.
      if (base && row.id === base.id) {
        expect(row.label).toBe('BASE');
        continue;
      }
      expect(row.label).not.toBe(row.code);
    }
  });

  it('shows the published tier name next to the code', () => {
    expect(rarityLabel('rarity-mlp-moon-sr')).toBe('SR — Secret Rare');
    expect(rarityLabel('rarity-mlp-fun-moments-cr')).toBe('CR — Creative Rare');
    expect(rarityLabel('rarity-mlp-star-dz-ar')).toBe('◇AR — Parallel Artist Rare');
  });

  it('lists every bundled dataset and marks only the loaded one active', () => {
    const datasets = bundledDatasets();
    expect(datasets.map((dataset) => dataset.datasetId).sort()).toEqual([
      'kayou-demo',
      'kayou-mlp',
      'kayou-mlp-cn',
    ]);
    expect(datasets.find((dataset) => dataset.datasetId === 'kayou-mlp')?.active).toBe(true);
    expect(datasets.find((dataset) => dataset.datasetId === 'kayou-mlp')).toMatchObject({
      sets: 23,
      printings: 2921,
      rejected: 0,
      errorCount: 0,
      active: true,
    });
    expect(datasets.find((dataset) => dataset.datasetId === 'kayou-demo')?.active).toBe(false);
    expect(datasets.find((dataset) => dataset.datasetId === 'kayou-mlp-cn')).toMatchObject({
      sets: 0,
      printings: 0,
      rejected: 0,
      errorCount: 0,
      active: false,
    });
  });

  it('loads the empty Chinese placeholder without a row or an issue', () => {
    const result = importCatalogDataset(MLP_CN_CATALOG_DATASET);
    expect(result.catalog).not.toBeNull();
    expect(result.issues).toEqual([]);
    expect(result.catalog?.meta).toMatchObject({
      datasetId: 'kayou-mlp-cn',
      provenance: 'synthetic',
      source: { id: 'kayou-mlp-cn-pending' },
    });
    expect(result.catalog?.sets).toEqual([]);
    expect(result.catalog?.printings).toEqual([]);
    expect(result.stats.sets).toBe(0);
    expect(result.stats.printings).toBe(0);
  });

  it('can load the shipped sets, then roll back to the demo catalog', () => {
    const published = publishCatalogDataset(MLP_CATALOG_DATASET);
    expect(published.published).toBe(true);
    expect(bundledDatasets().find((dataset) => dataset.datasetId === 'kayou-mlp')?.active).toBe(
      true,
    );

    publishCatalogDataset(DEMO_CATALOG_DATASET);
    expect(bundledDatasets().find((dataset) => dataset.datasetId === 'kayou-demo')?.active).toBe(
      true,
    );
  });
});
