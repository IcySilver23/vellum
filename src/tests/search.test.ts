import { compactCode, entryMatchesQuery, isCodeLikeQuery } from '@/domain/search';
import {
  DEFAULT_SEARCH_FILTERS,
  searchCatalog,
} from '@/repositories/catalogRepository';
import {
  DEMO_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';
import { createDemoState } from '@/repositories/persistence';

// Search cases assert the demo rows, so they select that dataset explicitly.
publishCatalogDataset(DEMO_CATALOG_DATASET);

const inventory = createDemoState('2026-01-01T00:00:00.000Z').inventory;

function run(query: string, overrides: Partial<typeof DEFAULT_SEARCH_FILTERS> = {}) {
  return searchCatalog(
    query,
    { ...DEFAULT_SEARCH_FILTERS, ...overrides },
    inventory,
  );
}

describe('query normalization', () => {
  it('strips punctuation from codes', () => {
    expect(compactCode('DEMO 003')).toBe('demo003');
    expect(compactCode('demo-003f')).toBe('demo003f');
  });

  it('recognises code-like input', () => {
    expect(isCodeLikeQuery('DEMO-003')).toBe(true);
    expect(isCodeLikeQuery('Luna')).toBe(false);
  });

  it('matches an empty query against everything', () => {
    expect(
      entryMatchesQuery(
        { code: 'DEMO-001', name: 'Twilight', aliases: [], characterNames: [], setNames: [] },
        '   ',
      ),
    ).toBe(true);
  });
});

describe('catalog search', () => {
  it('finds a code however it is typed', () => {
    const exact = run('DEMO-003');
    expect(exact.printings.map((printing) => printing.id)).toContain('d3');

    const spaced = run('demo 003');
    expect(spaced.printings.map((printing) => printing.id)).toContain('d3');
  });

  it('finds cards by character alias', () => {
    const result = run('Luna');
    expect(result.printings.map((printing) => printing.id)).toContain('d7');
  });

  it('finds sets by name', () => {
    const result = run('Moon-inspired');
    expect(result.sets.map((set) => set.id)).toContain('demo-set-1');
  });

  it('returns nothing for an unknown query', () => {
    const result = run('zzzz');
    expect(result.printings).toHaveLength(0);
    expect(result.sets).toHaveLength(0);
  });

  it('filters by language and ownership', () => {
    const chinese = run('', { language: 'zh' });
    expect(chinese.printings.every((printing) => printing.language === 'zh')).toBe(true);

    const owned = run('', { ownership: 'owned' });
    expect(owned.printings.map((printing) => printing.id).sort()).toEqual(['d1', 'd3', 'd5']);
  });
});
