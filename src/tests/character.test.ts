import {
  allPrintings,
  characterProfile,
  characterRefsFor,
} from '@/repositories/catalogRepository';
import {
  DEMO_CATALOG_DATASET,
  MLP_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';

describe('character profiles', () => {
  afterEach(() => {
    publishCatalogDataset(MLP_CATALOG_DATASET);
  });

  it('resolves every card link to a character profile', () => {
    const ids = new Set(
      allPrintings().flatMap((printing) =>
        characterRefsFor(printing).map((ref) => ref.id),
      ),
    );

    expect(ids.size).toBeGreaterThan(0);
    for (const id of ids) {
      expect(characterProfile(id)).toBeDefined();
    }
  });

  it('never uses a card identity as a character fallback', () => {
    const printings = allPrintings();
    expect(printings.some((row) => characterRefsFor(row).length > 0)).toBe(true);

    for (const printing of printings) {
      expect(
        characterRefsFor(printing).some((ref) => ref.id === printing.identityId),
      ).toBe(false);
    }
  });

  it('adds a multi-character card to every named character page', () => {
    const printing = allPrintings().find(
      (row) => characterRefsFor(row).length > 1,
    );
    expect(printing).toBeDefined();
    if (!printing) throw new Error('shipping catalog has no multi-character printing');

    const refs = characterRefsFor(printing);
    expect(new Set(refs.map((ref) => ref.id)).size).toBe(refs.length);

    for (const ref of refs) {
      const profile = characterProfile(ref.id);
      expect(profile).toBeDefined();
      if (!profile) throw new Error('character ref has no profile');
      expect(profile.name).toBe(ref.name);
      expect(profile.printings.map((row) => row.id)).toContain(printing.id);
    }
  });

  it('prefers character records when the dataset provides them', () => {
    const published = publishCatalogDataset(DEMO_CATALOG_DATASET);
    expect(published.published).toBe(true);

    const printing = allPrintings().find((row) =>
      characterRefsFor(row).some((ref) => ref.id !== row.identityId),
    );
    expect(printing).toBeDefined();
    if (!printing) throw new Error('demo catalog has no character printing');

    const ref = characterRefsFor(printing).find(
      (candidate) => candidate.id !== printing.identityId,
    );
    expect(ref).toBeDefined();
    if (!ref) throw new Error('demo printing has no character ref');

    const profile = characterProfile(ref.id);
    expect(profile).toBeDefined();
    if (!profile) throw new Error('character ref has no profile');

    expect(profile.id).toBe(ref.id);
    expect(profile.name).toBe(ref.name);
    expect(profile.printings.map((row) => row.id)).toContain(printing.id);
  });
});
