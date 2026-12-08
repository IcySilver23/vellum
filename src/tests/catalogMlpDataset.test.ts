import { frontArtCredit } from '@/domain/artworkCredits';
import { importCatalogDataset } from '@/domain/catalogDataset';
import { releaseLabel } from '@/domain/labels';
import { isReferenceSource, printingSourceNote, setSourceNote } from '@/domain/provenance';
import { rarityLabel } from '@/repositories/catalogRepository';
import {
  bundledDatasets,
  DEMO_CATALOG_DATASET,
  MLP_CATALOG_DATASET,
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
    expect(result.catalog?.editions).toHaveLength(19);
    expect(result.catalog?.sets).toHaveLength(66);
    expect(result.catalog?.printings).toHaveLength(7444);
    expect(new Set(result.catalog?.printings.map((printing) => printing.id)).size).toBe(7444);

    const statedCards = result.catalog?.sets.reduce(
      (sum, set) => sum + (set.cardCount ?? 0),
      0,
    );
    expect(statedCards).toBe(7444);
    // Each set's rows must match the count its source states, per set.
    for (const set of result.catalog?.sets ?? []) {
      expect(result.catalog?.printingsBySetId.get(set.id)).toHaveLength(set.cardCount ?? 0);
    }
  });

  it('keeps the edition link and official count per series', () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    expect(catalog?.setById.get('mlp-moon-3')).toMatchObject({
      name: 'Series 3',
      editionId: 'mlp-moon',
      cardCount: 290,
      status: 'published',
    });
  });

  it('records the line of every edition instead of reading its subtitle', () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    const lines = Object.fromEntries(
      (catalog?.editions ?? []).map((edition) => [edition.id, edition.line]),
    );
    expect(lines).toMatchObject({
      'mlp-moon': 'collectible',
      'mlp-fun-moments': 'collectible',
      'mlp-rainbow': 'collectible',
      'mlp-star': 'collectible',
      'mlp-promo': 'collectible',
      'mlp-booster': 'tcg',
      'mlp-friendships-begin': 'tcg',
      'mlp-tcg-promo': 'tcg',
      // The Chinese sets are boxed collectible lines with no booster packs.
      'mlp-cn-moon': 'collectible',
      'mlp-cn-fun-moments': 'collectible',
      'mlp-cn-rainbow': 'collectible',
      'mlp-cn-star': 'collectible',
      'mlp-cn-funfair-party': 'collectible',
      'mlp-cn-good-fortune': 'collectible',
      'mlp-cn-twilight': 'collectible',
      'mlp-cn-promo': 'collectible',
      'mlp-cn-book-of-magic': 'collectible',
      'mlp-cn-wishing-star': 'collectible',
      'mlp-cn-soul-beat': 'collectible',
    });
  });

  it('keeps the release months its sources gave', () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    // Sourced beyond KAYOU's page: four distributor street dates on the Booster
    // Pack line, three retail launches on Friendship Eternal, ACD's March
    // street date for Fun Moments 2 and the distributors' April dates for the
    // seven Friendships Begin sets.
    const sourced: [string, string][] = [
      ['mlp-booster-fantasy-wonderland', '2026-04'],
      ['mlp-booster-discord', '2026-08'],
      ['mlp-booster-nightmare-night', '2026-09'],
      ['mlp-booster-hearths-warming-eve', '2026-10'],
      ['mlp-moon-2', '2026-02'],
      ['mlp-moon-3', '2026-06'],
      ['mlp-fun-moments-2', '2026-03'],
      ['mlp-fun-moments-3', '2026-09'],
      ['mlp-friendships-begin-twilight-sparkle', '2026-04'],
      ['mlp-friendships-begin-applejack', '2026-04'],
      ['mlp-friendships-begin-fluttershy', '2026-04'],
      ['mlp-friendships-begin-pinkie-pie', '2026-04'],
      ['mlp-friendships-begin-rainbow-dash', '2026-04'],
      ['mlp-friendships-begin-rarity', '2026-04'],
      ['mlp-friendships-begin-bonus-pack', '2026-04'],
    ];
    for (const [setId, month] of sourced) {
      expect(catalog?.setById.get(setId)).toMatchObject({
        releaseDate: month,
        datePrecision: 'month',
      });
    }
    // Moon 2 keeps February although ACD lists its Moon Edition 001 box for
    // 17 April 2026, and Fun Moments 4 keeps December although ACD lists 20
    // November 2026: both conflicts are recorded in the licence note, not
    // resolved by a guess.
    expect(catalog?.setById.get('mlp-fun-moments-4')).toMatchObject({
      releaseDate: '2026-12',
      datePrecision: 'month',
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

  it('states its own release month in every description', () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    const monthYear =
      /\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})\b/g;
    const mismatches: string[] = [];
    for (const set of catalog?.sets ?? []) {
      if (!set.releaseDate || set.datePrecision === 'none') continue;
      // The calendar's heading for the set, so a day-dated set compares on its
      // month rather than on its day.
      const expected = releaseLabel(set.releaseDate.slice(0, 7), 'month');
      const stated = [...set.description.matchAll(monthYear)].map((match) => match[0]);
      if (!expected || stated.length === 0 || stated.some((month) => month !== expected)) {
        mismatches.push(
          `${set.id}: describes ${stated.join(' and ') || 'no month'}, dated ${set.releaseDate}`,
        );
      }
    }
    expect(mismatches).toEqual([]);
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

    // Only the collector's reference among the English sets, and every
    // Chinese set, is left without a month to file it under.
    const undated = (catalog?.sets ?? []).filter((set) => set.releaseDate === null);
    expect(undated.map((set) => set.id).filter((id) => !id.startsWith('mlp-cn-'))).toEqual([
      'mlp-promo-1',
      'mlp-tcg-promos',
    ]);
    const chinese = (catalog?.sets ?? []).filter((set) => set.id.startsWith('mlp-cn-'));
    expect(chinese).toHaveLength(42);
    expect(
      chinese.every((set) => set.releaseDate === null && set.datePrecision === 'none'),
    ).toBe(true);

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

  it('transcribes the Chinese sets from Shimmer without inventing a month', () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    expect(catalog?.editionById.get('mlp-cn-moon')).toMatchObject({
      name: 'Moon Edition CN',
      line: 'collectible',
      subtitle: 'Friendship Eternal Cards',
    });
    expect(catalog?.setById.get('mlp-cn-moon-edition-vol-13')).toMatchObject({
      name: 'Vol.13',
      editionId: 'mlp-cn-moon',
      language: 'zh',
      region: 'CN',
      cardCount: 158,
      releaseDate: null,
      datePrecision: 'none',
    });

    const rows = catalog?.printingsBySetId.get('mlp-cn-moon-edition-vol-13') ?? [];
    expect(rows).toHaveLength(158);
    expect(rows[0]).toMatchObject({
      code: 'HY13-\u25c7ZR-001',
      name: 'Rarity',
      language: 'zh',
      region: 'CN',
      sourceId: 'shimmer-cn-checklist',
      frontImage: null,
      backImage: null,
    });
    // These rows say where they came from instead of borrowing the community
    // database's wording, and they claim no artwork they do not have.
    expect(setSourceNote(rows)).toContain('Shimmer');
    expect(setSourceNote(rows)).not.toContain('collector');
    expect(printingSourceNote('shimmer-cn-checklist')).toContain('Chinese checklist');
    expect(printingSourceNote('shimmer-cn-checklist')).not.toContain('promo');

    // The Chinese Moon `SR` is Super Rare, while the English Moon `SR` is
    // Secret Rare, so the two editions keep their own names.
    expect(
      catalog?.rarities.find((row) => row.scopeId === 'mlp-cn-moon' && row.code === 'SR'),
    ).toMatchObject({ label: 'Super Rare' });
    expect(
      catalog?.rarities.find((row) => row.scopeId === 'mlp-moon' && row.code === 'SR'),
    ).toMatchObject({ label: 'Secret Rare' });
  });

  it('adds the Order and Event Promos set from Shimmer', () => {
    const catalog = importCatalogDataset(MLP_CATALOG_DATASET).catalog;
    expect(catalog?.editionById.get('mlp-tcg-promo')).toMatchObject({
      name: 'Promo Cards',
      line: 'tcg',
      subtitle: 'Trading Card Game',
    });
    expect(catalog?.setById.get('mlp-tcg-promos')).toMatchObject({
      name: 'Order and Event Promos',
      waveLabel: 'Promo Cards',
      cardCount: 19,
      language: 'en',
      releaseDate: null,
      datePrecision: 'none',
    });
    expect(catalog?.setById.get('mlp-tcg-promos')?.description).toContain(
      'San Diego Comic-Con 2026',
    );

    const rows = catalog?.printingsBySetId.get('mlp-tcg-promos') ?? [];
    expect(rows).toHaveLength(19);
    expect(rows[0]).toMatchObject({
      code: 'PR01',
      name: 'Twilight Sparkle',
      sourceId: 'shimmer-tcg-promo',
    });
    expect(rows[rows.length - 1]).toMatchObject({ code: '\u203bTK-01', name: 'Treat' });

    // These rows say where they came from and who to credit for the photo.
    expect(setSourceNote(rows)).toContain("Shimmer's public TCG promo checklist");
    expect(printingSourceNote('shimmer-tcg-promo')).toContain('TCG promo checklist');
    expect(frontArtCredit('shimmer-tcg-promo')).toContain('Shimmer');
    expect(frontArtCredit('shimmer-cn-checklist')).toContain('Chinese');
    expect(
      catalog?.rarities.find(
        (row) => row.scopeId === 'mlp-tcg-promo' && row.code === '\u203bCR',
      ),
    ).toMatchObject({ label: 'Shining Colorful Rare' });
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

    for (const row of catalog?.rarities ?? []) {
      expect(catalog?.editionById.has(row.scopeId)).toBe(true);
      // A tier only keeps its bare code when the source publishes the code
      // without a name, and that row says so.
      if (row.label === row.code) {
        expect(row.description).toContain('without a tier name');
        continue;
      }
      expect(row.description).toContain('published');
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
    ]);
    expect(datasets.find((dataset) => dataset.datasetId === 'kayou-mlp')?.active).toBe(true);
    expect(datasets.find((dataset) => dataset.datasetId === 'kayou-mlp')).toMatchObject({
      sets: 66,
      printings: 7444,
      rejected: 0,
      errorCount: 0,
      active: true,
    });
    expect(datasets.find((dataset) => dataset.datasetId === 'kayou-demo')?.active).toBe(false);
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
