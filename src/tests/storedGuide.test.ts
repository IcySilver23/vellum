import { entriesOf, parseStored, storageKey } from '@/features/prices/storedGuide';

describe('stored set guide', () => {
  it('names the key a set guide is stored under', () => {
    expect(storageKey('mlp-moon-1')).toBe('vellum.prices.mlp-moon-1');
  });

  it('reads back a guide the card page stored', () => {
    const raw = JSON.stringify({
      fetchedAt: '2026-12-03T10:00:00.000Z',
      entries: [
        { code: 'MLP-36', parallel: false, cents: 1234 },
        { code: 'MLP-36 ◇', parallel: true, cents: null },
      ],
    });
    expect(parseStored(raw)).toEqual({
      fetchedAt: '2026-12-03T10:00:00.000Z',
      entries: [
        { code: 'MLP-36', parallel: false, cents: 1234 },
        { code: 'MLP-36 ◇', parallel: true, cents: null },
      ],
    });
  });

  it('drops a guide it cannot read instead of showing a zero', () => {
    expect(parseStored(null)).toBeNull();
    expect(parseStored('not json')).toBeNull();
    expect(parseStored('{"entries":[]}')).toBeNull();
    expect(parseStored('{"fetchedAt":"2026-12-03","entries":[]}')).toBeNull();
  });

  it('drops a row with no code and keeps a listed but unpriced one', () => {
    const entries = entriesOf([
      { code: 'MLP-36', parallel: false, cents: 1234 },
      { parallel: false, cents: 10 },
      { code: 'MLP-36 ◇', parallel: true, cents: null },
    ]);
    expect(entries).toEqual([
      { code: 'MLP-36', parallel: false, cents: 1234 },
      { code: 'MLP-36 ◇', parallel: true, cents: null },
    ]);
  });
});
