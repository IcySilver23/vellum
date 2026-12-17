import {
  buildCharacterPages,
  characterMatchesQuery,
  characterProgress,
  sortCharacterPages,
  type CharacterPageSource,
} from '@/domain/characters';
import { charactersInIdentity } from '@/domain/characterRoster';
import type { InventoryEntry, Printing } from '@/domain/types';
import {
  allCharacterPages,
  allPrintings,
  characterProfile,
} from '@/repositories/catalogRepository';
import {
  DEMO_CATALOG_DATASET,
  MLP_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';

function entry(printingId: string, quantity: number): InventoryEntry {
  return {
    printingId,
    quantity,
    condition: 'NM',
    updatedAt: '2026-12-04T00:00:00.000Z',
  };
}

function printing(id: string, identityId: string, setId: string): Printing {
  return {
    id,
    identityId,
    setId,
    code: id.toUpperCase(),
    name: id,
    rarityId: 'rarity-test',
    language: 'en',
    region: 'test',
    finish: 'standard',
    variantLabel: null,
    frontImage: null,
    backImage: null,
    sourceId: 'test',
  };
}

function sharedSource(): CharacterPageSource {
  return {
    characters: [
      { id: 'character-shared', franchiseId: 'test', name: 'Shared', aliases: ['S'] },
      { id: 'character-empty', franchiseId: 'test', name: 'Empty', aliases: [] },
    ],
    identities: [
      {
        id: 'identity-one',
        franchiseId: 'test',
        name: 'One',
        aliases: [],
        // A stale reference should not turn this into an identity row.
        characterIds: ['missing-character', 'character-shared'],
      },
      {
        id: 'identity-two',
        franchiseId: 'test',
        name: 'Two',
        aliases: [],
        characterIds: ['character-shared'],
      },
      {
        id: 'identity-three',
        franchiseId: 'test',
        name: 'Third',
        aliases: ['Three'],
        characterIds: [],
      },
    ],
    printings: [
      printing('p1', 'identity-one', 'set-a'),
      printing('p2', 'identity-two', 'set-b'),
      printing('p3', 'identity-three', 'set-c'),
    ],
  };
}

describe('character pages', () => {
  afterEach(() => {
    publishCatalogDataset(MLP_CATALOG_DATASET);
  });

  it('builds one picture per actual character and filters story identities', () => {
    const printings = allPrintings();
    const pages = allCharacterPages();

    expect(pages).toHaveLength(214);
    expect(new Set(pages.map((page) => page.id)).size).toBe(214);

    const linkedIds = new Set(pages.flatMap((page) => page.printingIds));
    expect(linkedIds.size).toBeGreaterThan(0);
    expect(linkedIds.size).toBeLessThan(printings.length);

    expect(pages.some((page) => page.name === 'Applejack')).toBe(true);
    expect(pages.some((page) => page.name.includes('&'))).toBe(false);
    expect(pages.some((page) => page.name === 'A Brand New Dau')).toBe(false);
  });

  it('never renders a stringified object or a story title as a character', () => {
    const pages = allCharacterPages();
    expect(pages.some((page) => page.name === '[object Object]')).toBe(false);
    expect(pages.some((page) => page.name === 'Unknown character')).toBe(false);
    expect(pages.some((page) => page.name === 'A Brand New Dau')).toBe(false);
    expect(pages.some((page) => page.name === 'The Ticket Master')).toBe(false);
  });

  it('maps overlapping names, aliases and mislabeled titles accurately', () => {
    const names = (title: string) =>
      charactersInIdentity(title).map((match) => match.name);

    expect(names('Inky Rose')).toEqual(['Inky Rose']);
    expect(names('Angel Wings')).toEqual(['Angel Wings']);
    expect(names('Coloratura')).toEqual(['Countess Coloratura']);
    expect(names('Mrs. Cup Cake')).toEqual(['Mrs. Cake']);
    expect(names('Lotus Blossom & Aloe')).toEqual(['Lotus Blossom', 'Aloe']);
    expect(names('A. K. Yearling')).toEqual(['Daring Do']);
    expect(names('Twilight\'s Royal Trickery-Familiar Foes')).toEqual([
      'Princess Twilight Sparkle',
    ]);
    expect(names('Pinkie Surprise')).toEqual(['Rainbow Dash']);
    expect(names('Phantom Flitter')).toEqual(['Nurse Redheart']);
    expect(names('Star Swirl the Bearded Wing')).toEqual([
      'Princess Twilight Sparkle',
      'Spike',
    ]);
    expect(names('Quell the Angel')).toEqual([]);
    expect(names('Fluttershy\'s Cottage')).toEqual([]);
    expect(names('Twilight Sparkle\'s Present')).toEqual([]);
    expect(names('Twilight Sparkle\'s Classroom')).toEqual([]);
    expect(names('Daring Do\'s Adventure')).toEqual([]);
    expect(names('Star Gazer')).toEqual(['Fluttershy', 'Rarity']);
    expect(names('Mane Six')).toHaveLength(6);
    expect(names('Carousel Boutique')).toEqual([
      'Apple Bloom',
      'Rarity',
      'Scootaloo',
      'Spike',
      'Sweetie Belle',
    ]);
    expect(names('Golden Oak Library')).toEqual([
      'Applejack',
      'Fluttershy',
      'Pinkie Pie',
      'Rainbow Dash',
      'Rarity',
      'Spike',
    ]);
    expect(names('Sugarcube Corner')).toEqual(['Apple Bloom', 'Pinkie Pie']);
    expect(names('Wonderbolts')).toEqual([
      'Fleetfoot',
      'Rainbow Dash',
      "Soarin'",
      'Spitfire',
    ]);
    expect(names("Rarity's Carousel Boo-tique -Special Effects")).toEqual([
      'Applejack',
      'Opal',
      'Rarity',
      'Spike',
    ]);
    expect(names("Rarity's Carousel Boo-tique -Spooktacular Glam")).toEqual([]);
    expect(names('Style with Heart-Sweater Weather')).toEqual([
      'Hondo Flanks',
      'Pinkie Pie',
      'Rarity',
      'Sweetie Belle',
    ]);
    expect(
      names('Twilight Sparkle’s New Tradition-The Heart Shines Brighter'),
    ).toContain('Twilight Velvet');
    expect(names('Hurricane Fluttershy - Sick Day')).toEqual(['Fluttershy', 'Rainbow Dash']);
    expect(names('Hurricane Fluttershy - No. 1 Flyer')).toEqual([
      'Blossomforth',
      'Fluttershy',
      'Thunderlane',
    ]);
    expect(names('Dragonshy -- Over the Gorge')).toEqual([
      'Fluttershy',
      'Pinkie Pie',
      'Rainbow Dash',
    ]);
    expect(names('A Dog and Pony Show -- Outwitting the Hounds')).toEqual(['Rarity']);
    expect(names('Over a Barrel——Tit for Tat')).toEqual(['Applejack', 'Little Strongheart']);
    expect(names('Rainbow Dash and the Snowfall Showdown-Hailstorm Heroes')).toEqual([
      'Rainbow Dash',
    ]);
    expect(names('The Ticket Master -- Wish Granted')).toHaveLength(6);
    expect(names('The Ticket Master -- Friends Frenzy')).toEqual([
      'Applejack',
      'Fluttershy',
      'Pinkie Pie',
      'Princess Twilight Sparkle',
      'Rainbow Dash',
      'Rarity',
    ]);
    expect(names('May the Best Pet Win! - Tank\'s Tenocity')).toContain('Tank');
    expect(names('May the Best Pet Win! - Tank\'s Tenocity')).not.toContain('Owlowiscious');
    expect(names("Pinkie Pie's Haunted Kitchen-Twin Pony Ghosties")).toEqual([
      'Pinkie Pie',
      'Pound Cake',
      'Pumpkin Cake',
    ]);
    expect(names('Fluttershy and the Discord Dinner-Discord at the Dinner Party')).toEqual([
      'Discord',
      'Fluttershy',
      'Mr. Shy',
      'Mrs. Shy',
    ]);
    expect(names('Fluttershy and the Discord Dinner-A Sprinkle of Kindness')).toEqual([
      'Angel',
      'Discord',
      'Fluttershy',
      'Mr. Shy',
      'Mrs. Shy',
    ]);
    expect(names('Fluttershy and the Discord Dinner-The Snowflake Mistake')).toEqual([
      'Angel',
      'Discord',
      'Fluttershy',
      'Mr. Shy',
      'Mrs. Shy',
    ]);
    expect(names("Twilight Sparkle's New Tradition-Shining Shimmering Welcome")).toEqual([
      'Night Light',
      'Princess Cadance',
      'Princess Twilight Sparkle',
      'Shining Armor',
      'Twilight Velvet',
    ]);
    expect(names('Constructor')).toEqual([]);

    const pages = allCharacterPages();
    expect(pages.some((page) => page.name === 'Mrs. Cup Cake')).toBe(false);
    expect(pages.some((page) => page.name === 'Lotus Bloom')).toBe(false);
    expect(pages.some((page) => page.name === 'Rainshine')).toBe(false);
    expect(pages.some((page) => page.name === 'Mayor')).toBe(false);
  });

  it('uses the same page membership as characterProfile', () => {
    const page = allCharacterPages().find((candidate) => candidate.printingIds.length > 1);
    expect(page).toBeDefined();
    if (!page) throw new Error('shipping catalog has no multi-printing character');

    const profile = characterProfile(page.id);
    expect(profile).toBeDefined();
    expect(profile?.id).toBe(page.id);
    expect(profile?.name).toBe(page.name);
    expect(profile?.aliases).toEqual(page.aliases);
    expect(profile?.printings.map((row) => row.id)).toEqual(page.printingIds);
  });

  it('caches pages for the active catalog and rebuilds after publishing', () => {
    const shipping = allCharacterPages();
    expect(allCharacterPages()).toBe(shipping);

    const published = publishCatalogDataset(DEMO_CATALOG_DATASET);
    expect(published.published).toBe(true);

    const demo = allCharacterPages();
    expect(demo).not.toBe(shipping);
    expect(demo).toHaveLength(7);
    expect(demo.some((page) => page.id === 'ch-pinkie')).toBe(true);
    expect(demo.some((page) => page.id === 'identity-pinkie')).toBe(false);

    const rejected = publishCatalogDataset({});
    expect(rejected.published).toBe(false);
    expect(allCharacterPages()).toBe(demo);
  });

  it('prefers character records and keeps their aliases', () => {
    const published = publishCatalogDataset(DEMO_CATALOG_DATASET);
    expect(published.published).toBe(true);

    const pages = allCharacterPages();
    const pinkie = pages.find((page) => page.id === 'ch-pinkie');
    expect(pinkie).toBeDefined();
    expect(pinkie?.name).toBe('Pinkie Pie');
    expect(pinkie?.aliases).toEqual(['Pinkie']);
    expect(pinkie?.printingIds).toEqual(['d3', 'd3-foil', 'd3-zh']);
    expect(pinkie?.setIds).toEqual(['demo-set-1', 'demo-set-2']);
    expect(pinkie?.coverPrintingId).toBe('d3');

    const profile = characterProfile('ch-pinkie');
    expect(profile?.aliases).toEqual(['Pinkie']);
    expect(profile?.printings.map((row) => row.id)).toEqual([
      'd3',
      'd3-foil',
      'd3-zh',
    ]);
  });

  it('merges identities, drops stale refs and omits an unlinked identity', () => {
    const pages = buildCharacterPages(sharedSource());
    const shared = pages.find((page) => page.id === 'character-shared');
    const empty = pages.find((page) => page.id === 'character-empty');

    expect(pages.map((page) => page.id)).toEqual([
      'character-shared',
      'character-empty',
    ]);
    expect(shared?.printingIds).toEqual(['p1', 'p2']);
    expect(shared?.setIds).toEqual(['set-a', 'set-b']);
    expect(shared?.coverPrintingId).toBe('p1');
    expect(empty?.printingIds).toEqual([]);
    expect(empty?.setIds).toEqual([]);
    expect(empty?.coverPrintingId).toBeNull();
    expect(pages.some((page) => page.id === 'identity-one')).toBe(false);
    expect(pages.some((page) => page.id === 'identity-two')).toBe(false);
    expect(pages.some((page) => page.id === 'identity-three')).toBe(false);
  });

  it('counts unique owned printings and never quantities', () => {
    const pages = buildCharacterPages(sharedSource());
    const shared = pages.find((page) => page.id === 'character-shared');
    const empty = pages.find((page) => page.id === 'character-empty');
    expect(shared).toBeDefined();
    expect(empty).toBeDefined();
    if (!shared || !empty) throw new Error('shared fixture pages are missing');

    expect(characterProgress(shared, {})).toEqual({
      owned: 0,
      missing: 2,
      total: 2,
      percent: 0,
      complete: false,
    });

    const oneOwned = { p1: entry('p1', 9), p2: entry('p2', 0) };
    expect(characterProgress(shared, oneOwned)).toEqual({
      owned: 1,
      missing: 1,
      total: 2,
      percent: 50,
      complete: false,
    });

    const bothOwned = { p1: entry('p1', 1), p2: entry('p2', 4) };
    expect(characterProgress(shared, bothOwned)).toEqual({
      owned: 2,
      missing: 0,
      total: 2,
      percent: 100,
      complete: true,
    });

    expect(characterProgress(empty, bothOwned)).toEqual({
      owned: 0,
      missing: 0,
      total: 0,
      percent: 0,
      complete: false,
    });
  });

  it('matches names and aliases case-insensitively', () => {
    const published = publishCatalogDataset(DEMO_CATALOG_DATASET);
    expect(published.published).toBe(true);

    const pages = allCharacterPages();
    expect(
      pages.filter((page) => characterMatchesQuery(page, 'PINKIE')).map((page) => page.id),
    ).toEqual(['ch-pinkie']);
    expect(
      pages.filter((page) => characterMatchesQuery(page, 'dash')).map((page) => page.id),
    ).toEqual(['ch-rainbow']);
    expect(pages.filter((page) => characterMatchesQuery(page, '  '))).toHaveLength(
      pages.length,
    );
    expect(pages.filter((page) => characterMatchesQuery(page, 'nobody'))).toEqual([]);
  });

  it('sorts by name or most printings without mutating the cached pages', () => {
    const pages = buildCharacterPages(sharedSource());

    expect(sortCharacterPages(pages, 'name').map((page) => page.id)).toEqual([
      'character-empty',
      'character-shared',
    ]);
    expect(sortCharacterPages(pages, 'printings').map((page) => page.id)).toEqual([
      'character-shared',
      'character-empty',
    ]);
    expect(pages.map((page) => page.id)).toEqual([
      'character-shared',
      'character-empty',
    ]);
  });
});
