import type { InventoryEntry } from '@/domain/types';
import {
  buildCollectionCsv,
  collectionExportFileName,
  csvCell,
} from '@/features/export/collectionCsv';
import {
  DEMO_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';

// The rows come from the demo dataset, so select it explicitly.
publishCatalogDataset(DEMO_CATALOG_DATASET);

const NOW = '2026-02-02T00:00:00.000Z';

function entry(printingId: string, quantity: number, condition: InventoryEntry['condition'] = 'NM') {
  return { printingId, quantity, condition, updatedAt: NOW };
}

describe('collection csv', () => {
  it('writes a header row when nothing is owned', () => {
    expect(buildCollectionCsv({})).toBe(
      'Code,Name,Set,Language,Finish,Rarity,Condition,Quantity,Updated',
    );
  });

  it('writes one row per owned printing, ordered by set then code', () => {
    const csv = buildCollectionCsv({
      d5: entry('d5', 1),
      d1: entry('d1', 2),
      d7: entry('d7', 1),
    });
    const rows = csv.split('\r\n');
    expect(rows).toHaveLength(4);
    expect(rows[1]).toBe(
      `DEMO-001,Twilight Sparkle,Moon-inspired demo,English,Standard,R (Rare),NM,2,${NOW}`,
    );
    expect(rows[2]).toContain('DEMO-005');
    // demo set 2 is Chinese, so language and finish come from the printing.
    expect(rows[3]).toBe(
      `DEMO-007,Princess Luna,Rainbow-inspired demo,Chinese,Standard,DEMO (Demo printing),NM,1,${NOW}`,
    );
  });

  it('lists foil printings with their finish', () => {
    const rows = buildCollectionCsv({ 'd3-foil': entry('d3-foil', 1) }).split('\r\n');
    expect(rows[1]).toContain(',English,Foil,');
  });

  it('skips zero quantities and printings missing from the catalog', () => {
    const csv = buildCollectionCsv({
      d1: entry('d1', 0),
      ghost: entry('ghost', 3),
      d3: entry('d3', 1),
    });
    const rows = csv.split('\r\n');
    expect(rows).toHaveLength(2);
    expect(rows[1]).toContain('DEMO-003');
  });

  it('quotes only the fields that need it', () => {
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell(4)).toBe('4');
    expect(csvCell('Rare, foil')).toBe('"Rare, foil"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
  });

  it('names one file per day', () => {
    expect(collectionExportFileName(new Date('2026-12-02T15:30:00.000Z'))).toBe(
      'vellum-collection-2026-12-02.csv',
    );
  });
});
