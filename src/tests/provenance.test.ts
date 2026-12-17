import { emptyExportMessage } from '@/features/export/collectionCsv';
import {
  isReferenceSource,
  printingSourceNote,
  provenanceLabel,
  provenanceNote,
  provenanceShortLabel,
  REFERENCE_LABEL,
  setSourceNote,
} from '@/domain/provenance';

describe('catalog provenance copy', () => {
  it('calls a sourced dataset unverified community data, never "sourced"', () => {
    expect(provenanceLabel('published')).toBe('Unverified community data');
    expect(provenanceShortLabel('published')).toBe('Unverified community');
    expect(provenanceLabel('published').toLowerCase()).not.toContain('sourced');
    expect(provenanceShortLabel('published').toLowerCase()).not.toContain('sourced');
    expect(provenanceLabel('synthetic')).toBe('Synthetic test data');
    expect(provenanceLabel('demo')).toBe('Demo data');
  });

  it('names which fields are official and which rows are unverified', () => {
    const sourcedWithCards = provenanceNote('published', true);
    expect(sourcedWithCards).toContain("KAYOU's product pages");
    expect(sourcedWithCards).toContain('unverified community data');
    expect(sourcedWithCards).not.toContain('No card list');

    const sourcedNoCards = provenanceNote('published', false);
    expect(sourcedNoCards).toContain('unverified community data');
    expect(sourcedNoCards).toContain('No card list is imported yet');

    const demoWithCards = provenanceNote('demo', true);
    expect(demoWithCards).toContain('synthetic demo data');
    expect(demoWithCards).not.toContain('No card list');
  });
});

describe("weaker rows from a collector's reference", () => {
  it('separates reference rows from the community checklist', () => {
    expect(isReferenceSource('user-reference')).toBe(true);
    expect(isReferenceSource('mlpmerch-kayou')).toBe(false);
    expect(REFERENCE_LABEL).toBe("Collector's reference");
  });

  it('says which source a card page is showing', () => {
    const note = printingSourceNote('user-reference');
    expect(note).toContain("collector's reference");
    expect(note).toContain('not the community checklist');
    expect(note).toContain('Shimmer');
    expect(note).toContain('stand-in');
    expect(note).not.toContain('no printed back');
    // Chinese rows carry a stand-in back; TCG promo rows carry Shimmer's own back.
    expect(printingSourceNote('shimmer-cn-checklist')).toContain('stand-in back');
    expect(printingSourceNote('shimmer-tcg-promo')).toContain('front and back');
    expect(printingSourceNote('shimmer-tcg-promo')).not.toContain('stand-in');
    // Community rows keep the catalog badge's wording; they get no extra note.
    expect(printingSourceNote('mlpmerch-kayou')).toBeNull();
  });

  it('names how much of a set the weaker rows cover', () => {
    const reference = { sourceId: 'user-reference' };
    const community = { sourceId: 'mlpmerch-kayou' };

    expect(setSourceNote([reference, reference])).toContain('Every printing in this set was added');
    expect(setSourceNote([reference, community, community])).toContain(
      '1 of 3 printings in this set were added',
    );
    expect(setSourceNote([{ sourceId: 'shimmer-cn-checklist' }])).toContain('stand-in backs');
    expect(setSourceNote([{ sourceId: 'shimmer-tcg-promo' }])).toContain('fronts, backs');
    expect(setSourceNote([{ sourceId: 'shimmer-tcg-promo' }])).not.toContain('stand-in');
    expect(setSourceNote([community])).toBeNull();
    expect(setSourceNote([])).toBeNull();
  });
});

describe('empty export explanation', () => {
  it('blames the empty collection when the catalog has card rows', () => {
    expect(emptyExportMessage(true)).toBe('Nothing is owned yet, so there is nothing to export.');
  });

  it('blames the missing card list when the catalog has none', () => {
    expect(emptyExportMessage(false)).toBe(
      'The dataset has no card rows yet, so there is nothing to export.',
    );
  });
});
