/**
 * A price the collector records for one printing: what they noted it at, and
 * what they saw it listed at. It is their own note, kept on the device, so it is
 * never merged with a published value, never treated as a sold price and never
 * called a market value. The date is part of the record: an amount without the
 * day it was read says too little to be useful, so the pair is stored together.
 */

export interface CardPriceRecord {
  /** What the collector recorded the card at, in cents. */
  ownCents: number | null;
  /** The day that price was recorded, `YYYY-MM-DD`. */
  ownDate: string | null;
  /** The asking price the collector saw, in cents. */
  askCents: number | null;
  /** The day that listing was seen, `YYYY-MM-DD`. */
  askDate: string | null;
}

export interface RecordDraft {
  ownAmount: string;
  ownDate: string;
  askAmount: string;
  askDate: string;
}

export type RecordProblem = 'own-amount' | 'own-date' | 'ask-amount' | 'ask-date';

const STORAGE_PREFIX = 'vellum.card-price.';
/** $1,000,000: a typo guard, not a valuation ceiling. */
const MAX_CENTS = 100_000_000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

export function cardPriceKey(printingId: string): string {
  return `${STORAGE_PREFIX}${printingId}`;
}

/** The printing a stored key belongs to; null for any other key on the device. */
export function printingIdFromCardPriceKey(key: string): string | null {
  if (!key.startsWith(STORAGE_PREFIX)) return null;
  const printingId = key.slice(STORAGE_PREFIX.length);
  return printingId.length > 0 ? printingId : null;
}

export function isCardPriceKey(key: string): boolean {
  return printingIdFromCardPriceKey(key) !== null;
}

/**
 * Dollars typed by hand, in cents. The field accepts a leading dollar sign,
 * thousands separators and at most two decimals; anything else is refused
 * rather than rounded into a number the collector did not type.
 */
export function parseAmountCents(input: string): number | null {
  const cleaned = input.replace(/[\s,$]/g, '');
  if (!AMOUNT_PATTERN.test(cleaned)) return null;
  const cents = Math.round(Number.parseFloat(cleaned) * 100);
  return cents > 0 && cents <= MAX_CENTS ? cents : null;
}

/** A real calendar day in `YYYY-MM-DD` form; `2026-02-30` is not a day. */
export function isCalendarDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function storedPair(cents: unknown, date: unknown): { cents: number; date: string } | null {
  if (typeof cents !== 'number' || !Number.isInteger(cents)) return null;
  if (cents <= 0 || cents > MAX_CENTS) return null;
  if (typeof date !== 'string' || !isCalendarDate(date)) return null;
  return { cents, date };
}

/**
 * A stored record, read defensively: a row written by another version, or one
 * whose date no longer parses, is dropped rather than shown as if it were typed
 * today. Null means the collector has recorded nothing.
 */
export function sanitizeCardPriceRecord(raw: unknown): CardPriceRecord | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  const own = storedPair(value.ownCents, value.ownDate);
  const ask = storedPair(value.askCents, value.askDate);
  if (!own && !ask) return null;
  return {
    ownCents: own?.cents ?? null,
    ownDate: own?.date ?? null,
    askCents: ask?.cents ?? null,
    askDate: ask?.date ?? null,
  };
}

function pairFromDraft(
  amount: string,
  date: string,
  which: 'own' | 'ask',
): { pair: { cents: number; date: string } | null; problem: RecordProblem | null } {
  const trimmedAmount = amount.trim();
  const trimmedDate = date.trim();
  // Both blank is a cleared field, not a mistake.
  if (trimmedAmount.length === 0 && trimmedDate.length === 0) {
    return { pair: null, problem: null };
  }
  if (trimmedAmount.length === 0) return { pair: null, problem: `${which}-amount` };
  const cents = parseAmountCents(trimmedAmount);
  if (cents === null) return { pair: null, problem: `${which}-amount` };
  if (!isCalendarDate(trimmedDate)) return { pair: null, problem: `${which}-date` };
  return { pair: { cents, date: trimmedDate }, problem: null };
}

/**
 * The form's text as a record to save. Null with no problem means every field
 * was cleared, which removes the record; a problem names the field to fix.
 */
export function draftToRecord(draft: RecordDraft): {
  record: CardPriceRecord | null;
  problem: RecordProblem | null;
} {
  const own = pairFromDraft(draft.ownAmount, draft.ownDate, 'own');
  if (own.problem) return { record: null, problem: own.problem };
  const ask = pairFromDraft(draft.askAmount, draft.askDate, 'ask');
  if (ask.problem) return { record: null, problem: ask.problem };
  if (!own.pair && !ask.pair) return { record: null, problem: null };
  return {
    record: {
      ownCents: own.pair?.cents ?? null,
      ownDate: own.pair?.date ?? null,
      askCents: ask.pair?.cents ?? null,
      askDate: ask.pair?.date ?? null,
    },
    problem: null,
  };
}

/** The amount a form starts with; an empty field for a price not recorded. */
export function amountText(cents: number | null): string {
  return cents === null ? '' : (cents / 100).toFixed(2);
}

export interface PrintingPriceRecord {
  printingId: string;
  record: CardPriceRecord;
}

/** The newer of the two days a record names; `YYYY-MM-DD` strings compare as text. */
function noteDay(record: CardPriceRecord): string {
  const own = record.ownDate ?? '';
  const ask = record.askDate ?? '';
  return own > ask ? own : ask;
}

/**
 * Every readable record among the device's stored entries, newest note first.
 * Keys that are not price records are ignored, and a record that no longer
 * parses is left out rather than shown with a guessed amount or day.
 */
export function collectCardPriceRecords(
  entries: readonly { key: string; value: string | null }[],
): PrintingPriceRecord[] {
  const records: PrintingPriceRecord[] = [];
  for (const { key, value } of entries) {
    const printingId = printingIdFromCardPriceKey(key);
    if (!printingId || !value) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      continue;
    }
    const record = sanitizeCardPriceRecord(parsed);
    if (record) records.push({ printingId, record });
  }
  return records.sort(
    (a, b) =>
      noteDay(b.record).localeCompare(noteDay(a.record)) ||
      a.printingId.localeCompare(b.printingId),
  );
}
