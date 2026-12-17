import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import dataset from '@/datasets/kayou-mlp.v1.json';
import { isStandInBack } from '@/domain/artwork';

const root = process.cwd();
const manifest = JSON.parse(
  readFileSync(path.join(root, 'public/artwork/manifest.json'), 'utf8'),
) as {
  source: string;
  rights: string;
  cards: Record<string, string>;
  backs: Record<string, string>;
  standInBacks: string[];
  sets: Record<string, string>;
};

// The Chinese rows and the Order and Event Promos set were transcribed from
// Shimmer's checklists. Chinese rows carry Shimmer's stand-in backs, the TCG
// promo rows carry Shimmer's own backs, and the twelve promo rows share a
// stand-in; every printing has a back.
const printings = dataset.records.printings;
const sets = dataset.records.sets;
const chinesePrintings = printings.filter((printing) => printing.language === 'zh');
// The promo set was added from a collector's reference; its twelve fronts come
// from Shimmer's promo checklist and its back is a stand-in from Shimmer. Its
// set thumbnail is one of its own fronts.
const promoPrintings = printings.filter((printing) => printing.setId === 'mlp-promo-1');

describe('bundled artwork', () => {
  it('covers every printing and set that has bundled artwork', () => {
    expect(promoPrintings).toHaveLength(12);
    expect(Object.keys(manifest.cards)).toHaveLength(printings.length);
    expect(Object.keys(manifest.sets)).toHaveLength(sets.length);
    // The transcribed rows carry the same thumbnail files as the sourced ones.
    expect(
      Object.keys(manifest.cards).filter((id) => id.startsWith('mlp-cn-')).length,
    ).toBe(4504);
    expect(Object.keys(manifest.sets).filter((id) => id.startsWith('mlp-cn-')).length).toBe(42);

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
    // Every printing has a back: the database's own photos, Shimmer's backs for
    // the rows it covers, and a stand-in for the rows neither source backs.
    for (const printing of printings) expect(manifest.backs[printing.id]).toBeDefined();

    // Chinese rows carry Shimmer's stand-in backs, and the twelve promo rows a
    // stand-in from Shimmer's Chinese promo checklist; TCG promo backs are real.
    const standIns = new Set(manifest.standInBacks);
    for (const id of manifest.standInBacks) expect(manifest.backs[id]).toBeDefined();
    // The web manifest and the native registry agree on every printing.
    expect(
      printings.filter((printing) => isStandInBack(printing.id) !== standIns.has(printing.id)),
    ).toEqual([]);
    expect(chinesePrintings.every((printing) => standIns.has(printing.id))).toBe(true);
    expect(promoPrintings.every((printing) => standIns.has(printing.id))).toBe(true);
    for (const printing of printings.filter((row) => row.setId === 'mlp-tcg-promos')) {
      expect(standIns.has(printing.id)).toBe(false);
    }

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
      const absolute = path.join(root, 'public/artwork', file);
      return !existsSync(absolute) || statSync(absolute).size < 5_000;
    });

    expect(missing).toEqual([]);
  });

  it('generates one require per bundled native image', () => {
    const moduleSource = readFileSync(path.join(root, 'src/domain/artwork.ts'), 'utf8');
    const cardRequires =
      moduleSource.match(/require\('\.\.\/\.\.\/public\/artwork\/cards\//g) ?? [];
    const setRequires =
      moduleSource.match(/require\('\.\.\/\.\.\/public\/artwork\/sets\//g) ?? [];
    const backRequires =
      moduleSource.match(/require\('\.\.\/\.\.\/public\/artwork\/backs\/[a-z0-9-]+\.jpg'\)/g) ?? [];

    expect(cardRequires).toHaveLength(printings.length);
    expect(setRequires).toHaveLength(sets.length);
    expect(backRequires).toHaveLength(printings.length);
    // Sharing a back photo means repeating its require, not shipping it twice.
    expect(new Set(backRequires).size).toBe(new Set(Object.values(manifest.backs)).size);
  });

  // Web bundles get no photo modules at all, so one photo per printing cannot
  // land in every menu's bundle again.
  it('serves web artwork from the public directory instead of bundling it', () => {
    const webSource = readFileSync(path.join(root, 'src/domain/artwork.web.ts'), 'utf8');

    expect(webSource).not.toContain("require('../../public/artwork");
    expect(webSource).toContain('/artwork/');
    expect(webSource).toContain('export function isStandInBack');
  });

  it('records where the artwork came from', () => {
    expect(manifest.source).toContain('data.mlpmerch.com');
    expect(manifest.source).toContain('shimmer.cards');
    expect(manifest.rights).toContain('KAYOU');
    expect(manifest.rights).toContain('backs');
    expect(manifest.rights).toContain('personal');
  });
});
