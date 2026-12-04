import { compareCodes } from '@/domain/collection';
import { finishLabel, languageLabel } from '@/domain/labels';
import type { InventoryEntry } from '@/domain/types';
import {
  findPrinting,
  findSet,
  getRarity,
} from '@/repositories/catalogRepository';

const HEADER = [
  'Code',
  'Name',
  'Set',
  'Language',
  'Finish',
  'Rarity',
  'Condition',
  'Quantity',
  'Updated',
];

/** RFC 4180: quote a field only when it contains a delimiter, quote or newline. */
export function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * One row per owned printing, spreadsheet-ready. Rows for printings that are no
 * longer in the catalog are skipped, matching how the collection screens count.
 */
export function buildCollectionCsv(
  inventory: Record<string, InventoryEntry>,
): string {
  const rows = Object.values(inventory)
    .flatMap((entry) => {
      if (entry.quantity <= 0) return [];
      const printing = findPrinting(entry.printingId);
      return printing ? [{ entry, printing }] : [];
    })
    .sort((a, b) => {
      const bySet = (findSet(a.printing.setId)?.name ?? '').localeCompare(
        findSet(b.printing.setId)?.name ?? '',
      );
      return bySet !== 0 ? bySet : compareCodes(a.printing.code, b.printing.code);
    })
    .map(({ entry, printing }) => {
      const rarity = getRarity(printing.rarityId);
      return [
        printing.code,
        printing.name,
        findSet(printing.setId)?.name ?? 'Unknown set',
        languageLabel(printing.language),
        finishLabel(printing.finish),
        rarity ? `${rarity.code} (${rarity.label})` : 'Unverified rarity',
        entry.condition,
        entry.quantity,
        entry.updatedAt,
      ].map(csvCell);
    });

  return [HEADER, ...rows].map((row) => row.join(',')).join('\r\n');
}

/** Why the export is unavailable, based on the collection and the catalog's rows. */
export function emptyExportMessage(hasCardRows: boolean): string {
  return hasCardRows
    ? 'Nothing is owned yet, so there is nothing to export.'
    : 'The dataset has no card rows yet, so there is nothing to export.';
}

/** `vellum-collection-2026-12-02.csv` — a new file per day, no overwriting. */
export function collectionExportFileName(date: Date = new Date()): string {
  return `vellum-collection-${date.toISOString().slice(0, 10)}.csv`;
}
