import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import dataset from '@/datasets/kayou-mlp.v1.json';

const root = process.cwd();
const manifest = JSON.parse(
  readFileSync(path.join(root, 'assets/artwork/manifest.json'), 'utf8'),
) as {
  source: string;
  rights: string;
  cards: Record<string, string>;
  backs: Record<string, string>;
  sets: Record<string, string>;
};

const printings = dataset.records.printings;
const sets = dataset.records.sets;
// The promo set was added from a collector's reference; its twelve fronts come
// from Shimmer's promo checklist, which publishes no backs. Its set thumbnail
// is one of its own fronts.
const PROMO_SET_ID = 'mlp-promo-1';
const promoPrintings = printings.filter((printing) => printing.setId === PROMO_SET_ID);

describe('bundled artwork', () => {
  it('covers every printing and set that has bundled artwork', () => {
    expect(promoPrintings).toHaveLength(12);
    expect(Object.keys(manifest.cards)).toHaveLength(printings.length);
    expect(Object.keys(manifest.sets)).toHaveLength(sets.length);

    // Thumbnails are JPEGs; the one card whose source photo is gone uses KAYOU's PNG.
    for (const printing of printings) {
      expect(manifest.cards[printing.id]).toMatch(
        new RegExp(`^cards/${printing.id}\\.(jpg|png)$`),
      );
    }
    for (const set of sets) {
      expect(manifest.sets[set.id]).toMatch(new RegExp(`^sets/${set.id}\\.(jpg|png)$`));
    }
  });

  it('files every back photo under a printing that carries it', () => {
    // 132 printings have no back photo on the source page and three show the
    // neighbouring card's back, and the promo rows have no photo, so a
    // small tail has no back bundled.
    const backed = Object.keys(manifest.backs);
    expect(printings.length - backed.length).toBeLessThan(200);

    for (const [id, file] of Object.entries(manifest.backs)) {
      expect(manifest.cards[id]).toBeDefined();
      expect(file).toMatch(/^backs\/[a-z0-9-]+\.jpg$/);

      const owner = file.slice('backs/'.length, -'.jpg'.length);
      expect(manifest.cards[owner]).toBeDefined();
    }
  });

  it('ships a real image file for every manifest entry', () => {
    const files = [
      ...Object.values(manifest.cards),
      ...Object.values(manifest.backs),
      ...Object.values(manifest.sets),
    ];
    const missing = files.filter((file) => {
      const absolute = path.join(root, 'assets/artwork', file);
      return !existsSync(absolute) || statSync(absolute).size < 5_000;
    });

    expect(missing).toEqual([]);
  });

  it('generates one require per bundled image', () => {
    const moduleSource = readFileSync(path.join(root, 'src/domain/artwork.ts'), 'utf8');
    const cardRequires =
      moduleSource.match(/require\('\.\.\/\.\.\/assets\/artwork\/cards\//g) ?? [];
    const setRequires =
      moduleSource.match(/require\('\.\.\/\.\.\/assets\/artwork\/sets\//g) ?? [];
    const backRequires =
      moduleSource.match(/require\('\.\.\/\.\.\/assets\/artwork\/backs\/[a-z0-9-]+\.jpg'\)/g) ?? [];

    expect(cardRequires).toHaveLength(printings.length);
    expect(setRequires).toHaveLength(sets.length);
    expect(backRequires).toHaveLength(Object.keys(manifest.backs).length);
    // Sharing a back photo means repeating its require, not shipping it twice.
    expect(new Set(backRequires).size).toBe(new Set(Object.values(manifest.backs)).size);
  });

  it('records where the artwork came from', () => {
    expect(manifest.source).toContain('data.mlpmerch.com');
    expect(manifest.source).toContain('shimmer.cards');
    expect(manifest.rights).toContain('KAYOU');
    expect(manifest.rights).toContain('backs');
    expect(manifest.rights).toContain('personal');
  });
});
