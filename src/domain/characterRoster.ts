/**
 * Character names used to resolve a card identity title into gallery entries.
 * The names and printed spellings come from this catalog's own identity titles;
 * this is not an artwork-subject index and does not claim background cameos.
 */
export interface CharacterMatch {
  id: string;
  name: string;
  aliases: string[];
}

const CHARACTER_NAMES = [
  'Ahuizotl',
  'Angel',
  'Apple Bloom',
  'Apple Strudel',
  'Applejack',
  'Aunt Orange',
  'Auntie Applesauce',
  'Babs Seed',
  'Big McIntosh',
  'Blossomforth',
  'Braeburn',
  'Bright Mac',
  'Bulk Biceps',
  'Cheerilee',
  'Cheese Sandwich',
  'Cherry Jubilee',
  'Cloudy Quartz',
  'Coco Pommel',
  'Coconut Cream',
  'Coriander Cumin',
  'Countess Coloratura',
  'Cozy Glow',
  'Daisy',
  'Daring Do',
  'Diamond Tiara',
  'Discord',
  'DJ Pon-3',
  'Doctor Whooves',
  'Double Diamond',
  'Dr. Caballeron',
  'Ember',
  'Fancy Pants',
  'Filthy Rich',
  'Flam',
  'Flash Magnus',
  'Fleetfoot',
  'Fleur de Lis',
  'Flim',
  'Flurry Heart',
  'Fluttershy',
  'Gabriella',
  'Gallus',
  'Garble',
  'Gilda',
  'Gladmane',
  'Golden Harvest',
  'Goldie Delicious',
  'Granny Smith',
  'Gummy',
  'Hayseed Turnip Truck',
  'Hoity Toity',
  'Igneous Rock Pie',
  'Inky Rose',
  'Iron Will',
  'Junebug',
  'King Sombra',
  'Lemon Hearts',
  'Lightning Dust',
  'Lily Valley',
  'Limestone Pie',
  'Little Strongheart',
  'Lord Tirek',
  'Lotus Bloom',
  'Lyra Heartstrings',
  'Mage Meadowbrook',
  'Marble Pie',
  'Matilda',
  'Maud Pie',
  'Mayor Mare',
  'Minuette',
  'Mistmane',
  'Moon Dancer',
  'Mr. Carrot Cake',
  'Mrs. Cake',
  'Mrs. Cup Cake',
  'Ms. Harshwhinny',
  'Ms. Peachbottom',
  'Muffins',
  'Night Glider',
  'Night Light',
  'Nightmare Moon',
  'Nurse Redheart',
  'Ocellus',
  'Octavia',
  'Opal',
  'Orthros',
  'Owlowiscious',
  'Party Favor',
  'Peachy Pie',
  'Pear Butter',
  'Penny-Pincher',
  'Philomena',
  'Photo Finish',
  'Pinkie Pie',
  'Pipsqueak',
  'Pizzelle',
  'Prince Blueblood',
  'Prince Rutherford',
  'Princess Amore',
  'Princess Cadance',
  'Princess Celestia',
  'Princess Chaos',
  'Princess Luna',
  'Princess Twilight Sparkle',
  'Quibble Pants',
  'Rainbow Dash',
  'Rarity',
  'Rockhoof',
  'Rose',
  'Saffron Masala',
  'Sandbar',
  'Sapphire Shores',
  'Sassy Saddles',
  'Scootaloo',
  'Sheriff Silver Star',
  'Shining Armor',
  'Silver Spoon',
  'Silver Tongue',
  'Silverstream',
  'Sky Stinger',
  'Smolder',
  'Smooze',
  'Snails',
  'Snips',
  'Snowfall Frost',
  'Somnambula',
  'Songbird Serenade',
  'Spoiled Rich',
  'Spike',
  'Spitfire',
  'Star Swirl the Bearded',
  'Starlight Glimmer',
  'Steven Magnet',
  'Stygian',
  'Sugar Belle',
  'Sunburst',
  'Sunny Daze',
  'Sunset Shimmer',
  'Suri Polomare',
  'Svengallop',
  'Sweetie Belle',
  'Sweetie Drops',
  'Tank',
  'Tender Taps',
  'Thunderlane',
  'Toola Roola',
  'Tree Hugger',
  'Trixie',
  'Trouble Shoes',
  'Twilight Velvet',
  'Twinkleshine',
  'Uncle Orange',
  'Vapor Trail',
  'Windy Whistles',
  'Winona',
  'Yona',
  'Zecora',
  'Zephyr Breeze',
  'Zipporwhill',
] as const;

const CHARACTER_ALIASES: Readonly<Record<string, string>> = {
  'Apple jack': 'Applejack',
  'Big Mac': 'Big McIntosh',
  'Cadance': 'Princess Cadance',
  'Cadence': 'Princess Cadance',
  'Celestia': 'Princess Celestia',
  'Cheeriliee': 'Cheerilee',
  'Chrysalis': 'Queen Chrysalis',
  'Luna': 'Princess Luna',
  'Moondancer': 'Moon Dancer',
  'Opalescence': 'Opal',
  'Peachbottom': 'Ms. Peachbottom',
  'Pinkie': 'Pinkie Pie',
  'Pip Squeak': 'Pipsqueak',
  'Pipsquear': 'Pipsqueak',
  'Princess Cadence': 'Princess Cadance',
  'PrincessCadance': 'Princess Cadance',
  'PrincessLuna': 'Princess Luna',
  'PrincessTwilight Sparkle': 'Princess Twilight Sparkle',
  'Queeen Chrysalis': 'Queen Chrysalis',
  'Sheriff Silverstar': 'Sheriff Silver Star',
  'Sombra': 'King Sombra',
  'Star Swirl': 'Star Swirl the Bearded',
  'Starlight': 'Starlight Glimmer',
  'Sunset': 'Sunset Shimmer',
  'Tirek': 'Lord Tirek',
  'Twilight Sparkle': 'Princess Twilight Sparkle',
};

const CHARACTER_GROUPS: readonly { term: string; names: readonly string[] }[] = [
  {
    term: 'Cutie Mark Crusaders',
    names: ['Apple Bloom', 'Scootaloo', 'Sweetie Belle'],
  },
];

const ALIASES_BY_NAME = new Map<string, string[]>();
const MATCH_TERMS: { key: string; name: string }[] = [];

function termPattern(key: string): RegExp {
  return new RegExp(
    `(^|[^a-z0-9])${escapeRegExp(key)}($|[^a-z0-9])`,
    'i',
  );
}

function normalizeText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function addAlias(canonical: string, alias: string) {
  const aliases = ALIASES_BY_NAME.get(canonical) ?? [];
  if (alias !== canonical && !aliases.includes(alias)) aliases.push(alias);
  ALIASES_BY_NAME.set(canonical, aliases);
}

function matchFor(name: string): CharacterMatch {
  return {
    id: characterPageId(name),
    name,
    aliases: ALIASES_BY_NAME.get(name) ?? [],
  };
}

for (const name of CHARACTER_NAMES) {
  MATCH_TERMS.push({ key: normalizeText(name), name });
}

for (const [alias, canonical] of Object.entries(CHARACTER_ALIASES)) {
  MATCH_TERMS.push({ key: normalizeText(alias), name: canonical });
  addAlias(canonical, alias);
}

// Longest first so a longer printed name can claim a title before a shorter one.
MATCH_TERMS.sort((a, b) => b.key.length - a.key.length);

const MATCH_PATTERNS = MATCH_TERMS.map((term) => ({
  ...term,
  pattern: termPattern(term.key),
}));
const GROUP_PATTERNS = CHARACTER_GROUPS.map((group) => ({
  ...group,
  pattern: termPattern(normalizeText(group.term)),
}));

/** Stable slug used by `/character/[id]` for roster-only characters. */
export function characterPageId(name: string): string {
  const slug = normalizeText(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `ch-${slug}`;
}

/** All resolved characters whose names appear in one identity title. */
export function charactersInIdentity(name: string): CharacterMatch[] {
  const normalized = normalizeText(name);
  const matched = new Map<string, CharacterMatch>();

  for (const { pattern, name: canonical } of MATCH_PATTERNS) {
    if (pattern.test(normalized)) matched.set(canonical, matchFor(canonical));
  }

  for (const group of GROUP_PATTERNS) {
    if (!group.pattern.test(normalized)) continue;
    for (const member of group.names) matched.set(member, matchFor(member));
  }

  return [...matched.values()];
}
