import {
  amountText,
  cardPriceKey,
  collectCardPriceRecords,
  draftToRecord,
  isCalendarDate,
  isCardPriceKey,
  parseAmountCents,
  printingIdFromCardPriceKey,
  sanitizeCardPriceRecord,
} from '@/domain/cardPriceRecord';

describe('card price record', () => {
  it('reads a typed amount as cents', () => {
    expect(parseAmountCents('12.50')).toBe(1250);
    expect(parseAmountCents('$1,234.50')).toBe(123450);
    expect(parseAmountCents(' 7 ')).toBe(700);
    expect(parseAmountCents('0')).toBeNull();
    expect(parseAmountCents('-4')).toBeNull();
    expect(parseAmountCents('12.505')).toBeNull();
    expect(parseAmountCents('about ten')).toBeNull();
    expect(parseAmountCents('')).toBeNull();
  });

  it('accepts only real calendar days', () => {
    expect(isCalendarDate('2026-12-05')).toBe(true);
    expect(isCalendarDate('2024-02-29')).toBe(true);
    expect(isCalendarDate('2026-02-29')).toBe(false);
    expect(isCalendarDate('2026-02-30')).toBe(false);
    expect(isCalendarDate('2026-13-01')).toBe(false);
    expect(isCalendarDate('5 December 2026')).toBe(false);
    expect(isCalendarDate('')).toBe(false);
  });

  it('keys a record per printing, away from the collection document', () => {
    expect(cardPriceKey('mlp-moon-2-mlpme02-r-001l1')).toBe(
      'vellum.card-price.mlp-moon-2-mlpme02-r-001l1',
    );
  });

  it('builds a record from the form and names the field to fix', () => {
    expect(
      draftToRecord({ ownAmount: '', ownDate: '2026-12-05', askAmount: '', askDate: '2026-12-05' })
        .record,
    ).toBeNull();

    expect(
      draftToRecord({
        ownAmount: '18.25',
        ownDate: '2026-12-05',
        askAmount: '42',
        askDate: '2026-12-04',
      }).record,
    ).toEqual({ ownCents: 1825, ownDate: '2026-12-05', askCents: 4200, askDate: '2026-12-04' });

    // One field can be blank without taking the other with it.
    expect(
      draftToRecord({
        ownAmount: '18.25',
        ownDate: '2026-12-05',
        askAmount: '',
        askDate: '',
      }).record,
    ).toEqual({ ownCents: 1825, ownDate: '2026-12-05', askCents: null, askDate: null });

    expect(
      draftToRecord({ ownAmount: '18.25', ownDate: '', askAmount: '', askDate: '' }).problem,
    ).toBe('own-date');
    expect(
      draftToRecord({ ownAmount: 'eighteen', ownDate: '2026-12-05', askAmount: '', askDate: '' })
        .problem,
    ).toBe('own-amount');
    expect(
      draftToRecord({
        ownAmount: '',
        ownDate: '',
        askAmount: '42',
        askDate: '2026-02-30',
      }).problem,
    ).toBe('ask-date');
  });

  it('drops a stored record that lost its date rather than guessing one', () => {
    expect(
      sanitizeCardPriceRecord({ ownCents: 1825, ownDate: '2026-12-05', askCents: 4200, askDate: '2026-12-04' }),
    ).toEqual({ ownCents: 1825, ownDate: '2026-12-05', askCents: 4200, askDate: '2026-12-04' });

    expect(
      sanitizeCardPriceRecord({ ownCents: 1825, ownDate: null, askCents: 4200, askDate: '2026-12-04' }),
    ).toEqual({ ownCents: null, ownDate: null, askCents: 4200, askDate: '2026-12-04' });

    expect(sanitizeCardPriceRecord({ ownCents: 1825, ownDate: 'not a day' })).toBeNull();
    expect(sanitizeCardPriceRecord({ ownCents: -1, ownDate: '2026-12-05' })).toBeNull();
    expect(sanitizeCardPriceRecord('12.50')).toBeNull();
    expect(sanitizeCardPriceRecord(null)).toBeNull();
  });

  it('formats an amount back into the form field', () => {
    expect(amountText(1825)).toBe('18.25');
    expect(amountText(4200)).toBe('42.00');
    expect(amountText(null)).toBe('');
  });

  it('names the printing a stored key belongs to and refuses any other key', () => {
    expect(printingIdFromCardPriceKey(cardPriceKey('mlp-moon-2-mlpme02-r-001l1'))).toBe(
      'mlp-moon-2-mlpme02-r-001l1',
    );
    expect(printingIdFromCardPriceKey('vellum.card-price.')).toBeNull();
    expect(printingIdFromCardPriceKey('vellum.collection')).toBeNull();
    expect(printingIdFromCardPriceKey('vellum.prices.mlp-moon-2')).toBeNull();
    expect(isCardPriceKey(cardPriceKey('a'))).toBe(true);
    expect(isCardPriceKey('vellum.collection')).toBe(false);
  });

  it('collects stored records newest first and leaves other keys and bad rows out', () => {
    const rows = collectCardPriceRecords([
      {
        key: cardPriceKey('older'),
        value: JSON.stringify({ ownCents: 900, ownDate: '2026-11-01', askCents: null, askDate: null }),
      },
      {
        key: cardPriceKey('newer'),
        value: JSON.stringify({ ownCents: 1825, ownDate: '2026-12-05', askCents: 4200, askDate: '2026-12-04' }),
      },
      // The collection document and the cached set guides are not records.
      { key: 'vellum.collection', value: JSON.stringify({ version: 4 }) },
      { key: 'vellum.prices.mlp-moon-2', value: '{}' },
      // A record that lost its date, or its JSON, is dropped rather than guessed at.
      { key: cardPriceKey('undated'), value: JSON.stringify({ ownCents: 500 }) },
      { key: cardPriceKey('broken'), value: '{not json' },
      { key: cardPriceKey('empty'), value: null },
    ]);

    expect(rows.map((row) => row.printingId)).toEqual(['newer', 'older']);
    expect(rows[0]?.record).toEqual({
      ownCents: 1825,
      ownDate: '2026-12-05',
      askCents: 4200,
      askDate: '2026-12-04',
    });
  });
});
