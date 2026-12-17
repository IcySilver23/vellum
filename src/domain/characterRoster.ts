/**
 * Character names used to resolve a card identity title into gallery entries.
 * The names and printed spellings come from this catalog's own identity titles;
 * this is not an artwork-subject index and does not claim background cameos.
 * A few identity titles in the source mislabel their card, and location or story
 * cards often name no character at all, so CHARACTER_OVERRIDES maps those
 * normalized titles to the characters actually pictured. An empty list drops
 * the card from the gallery.
 */
export interface CharacterMatch {
  id: string;
  name: string;
  aliases: string[];
}

const CHARACTER_NAMES = [
  'Ace Point',
  'Adagio Dazzle',
  'Ahuizotl',
  'Aloe',
  'Angel',
  'Angel Wings',
  'Apple Bloom',
  'Apple Strudel',
  'Applejack',
  'Aria Blaze',
  'Aunt Orange',
  'Auntie Applesauce',
  'Autumn Blaze',
  'Babs Seed',
  'Big McIntosh',
  'Bloofy',
  'Blossomforth',
  'Bow Hothoof',
  'Braeburn',
  'Breeze',
  'Bright Mac',
  'Bulk Biceps',
  'Chamomile',
  'Chancellor Neighsay',
  'Cheerilee',
  'Cheese Sandwich',
  'Cherry Jubilee',
  'Cloudchaser',
  'Cloudy Quartz',
  'Coco Pommel',
  'Coconut Cream',
  'Cookie Crumbles',
  'Coriander Cumin',
  'Countess Coloratura',
  'Cozy Glow',
  'Cranky Doodle Donkey',
  'Daisy',
  'Daring Do',
  'Daybreaker',
  'Diamond Tiara',
  'Discord',
  'DJ Pon-3',
  'Doctor Whooves',
  'Double Diamond',
  'Dr. Caballeron',
  'Echo',
  'Ember',
  'Fancy Pants',
  'Featherweight',
  'Filthy Rich',
  'Flam',
  'Flash Magnus',
  'Flash Sentry',
  'Fleetfoot',
  'Fleur de Lis',
  'Flim',
  'Flitter',
  'Flurry Heart',
  'Fluttershy',
  'Gabriella',
  'Gallus',
  'Garble',
  'Gilda',
  'Gladmane',
  'Golden Harvest',
  'Goldie Delicious',
  'Grandpa Gruff',
  'Granny Smith',
  'Gummy',
  'Hayseed Turnip Truck',
  'Hoity Toity',
  'Hondo Flanks',
  'Igneous Rock Pie',
  'Inky Rose',
  'Iron Will',
  'Jet Set',
  'Junebug',
  'King Sombra',
  'Leigh Stride',
  'Lemon Hearts',
  'Lightning Dust',
  'Lily Lace',
  'Lily Valley',
  'Limestone Pie',
  'Little Strongheart',
  'Lord Tirek',
  'Lotus Blossom',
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
  'Mr. Shy',
  'Mr. Stripes',
  'Mrs. Cake',
  'Mrs. Shy',
  'Ms. Harshwhinny',
  'Ms. Peachbottom',
  'Mudbriar',
  'Muffins',
  'Night Glider',
  'Night Light',
  'Nightmare Moon',
  'Nurse Redheart',
  'Ocellus',
  'Octavia',
  'Octavio Pie',
  'Opal',
  'Orthros',
  'Owlowiscious',
  'Party Favor',
  'Peachy Pie',
  'Pear Butter',
  'Peewee',
  'Penny-Pincher',
  'Philomena',
  'Photo Finish',
  'Pinkie Pie',
  'Pipsqueak',
  'Pizzelle',
  'Plaid Stripes',
  'Potion Nova',
  'Pound Cake',
  'Prim Hemline',
  'Prince Blueblood',
  'Prince Rutherford',
  'Princess Amore',
  'Princess Cadance',
  'Princess Celestia',
  'Princess Chaos',
  'Princess Luna',
  'Princess Skystar',
  'Princess Twilight Sparkle',
  'Professor Fossil',
  'Pulverizer',
  'Pumpkin Cake',
  'Queen Novo',
  'Quibble Pants',
  'Rain Shine',
  'Rainbow Dash',
  'Randolph',
  'Rarity',
  'Rockhoof',
  'Rose',
  'Rumble',
  'Saffron Masala',
  'Sandbar',
  'Sapphire Shores',
  'Sassy Saddles',
  'Scootaloo',
  'Seabreeze',
  'Seaspray',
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
  'Soarin\'',
  'Somnambula',
  'Sonata Dusk',
  'Songbird Serenade',
  'Spoiled Rich',
  'Spike',
  'Spitfire',
  'Star Swirl the Bearded',
  'Starlight Glimmer',
  'Steven Magnet',
  'Strawberry Sunrise',
  'Stygian',
  'Sugar Belle',
  'Sugar Snap',
  'Sunburst',
  'Sunny Daze',
  'Sunset Shimmer',
  'Suri Polomare',
  'Svengallop',
  'Sweetie Belle',
  'Sweetie Drops',
  'Tank',
  'Tempest Shadow',
  'Tender Taps',
  'Terramar',
  'Thorax',
  'Thunderlane',
  'Toola Roola',
  'Tree Hugger',
  'Trixie',
  'Trouble Shoes',
  'Twilight Velvet',
  'Twinkleshine',
  'Twirly',
  'Twist',
  'Uncle Orange',
  'Ursa Major',
  'Ursa Minor',
  'Vapor Trail',
  'Windy Whistles',
  'Winona',
  'Yona',
  'Zecora',
  'Zephyr Breeze',
  'Zipporwhill',
] as const;

const CHARACTER_ALIASES: Readonly<Record<string, string>> = {
  'A. K. Yearling': 'Daring Do',
  'A.K. Yearling': 'Daring Do',
  'Apple jack': 'Applejack',
  'Big Mac': 'Big McIntosh',
  'Cadance': 'Princess Cadance',
  'Cadence': 'Princess Cadance',
  'Celestia': 'Princess Celestia',
  'Cheeriliee': 'Cheerilee',
  'Chrysalis': 'Queen Chrysalis',
  'Coloratura': 'Countess Coloratura',
  'Lotus Bloom': 'Lotus Blossom',
  'Luna': 'Princess Luna',
  'Mayor': 'Mayor Mare',
  'Moondancer': 'Moon Dancer',
  'Mrs. Cup Cake': 'Mrs. Cake',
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
  'Rainshine': 'Rain Shine',
  'Sheriff Silverstar': 'Sheriff Silver Star',
  'Sombra': 'King Sombra',
  'Star Swirl': 'Star Swirl the Bearded',
  'Starlight': 'Starlight Glimmer',
  'Sunset': 'Sunset Shimmer',
  'Tirek': 'Lord Tirek',
  'Twilight': 'Princess Twilight Sparkle',
  'Twilight Sparkle': 'Princess Twilight Sparkle',
};

const CHARACTER_GROUPS: readonly { term: string; names: readonly string[] }[] = [
  {
    term: 'Cutie Mark Crusaders',
    names: ['Apple Bloom', 'Scootaloo', 'Sweetie Belle'],
  },
  {
    term: 'Mane Six',
    names: [
      'Applejack',
      'Fluttershy',
      'Pinkie Pie',
      'Rainbow Dash',
      'Rarity',
      'Princess Twilight Sparkle',
    ],
  },
  {
    term: 'Power Ponies',
    names: [
      'Applejack',
      'Fluttershy',
      'Pinkie Pie',
      'Rainbow Dash',
      'Rarity',
      'Princess Twilight Sparkle',
      'Spike',
    ],
  },
  {
    term: 'Royal Sisters',
    names: ['Princess Celestia', 'Princess Luna'],
  },
];

// Repeated casts, kept in alphabetical order like every override list below.
const MANE_SIX: readonly string[] = [
  'Applejack',
  'Fluttershy',
  'Pinkie Pie',
  'Princess Twilight Sparkle',
  'Rainbow Dash',
  'Rarity',
];
const MANE_SIX_WITH_SPIKE: readonly string[] = [...MANE_SIX, 'Spike'];
const APPLE_FAMILY: readonly string[] = [
  'Apple Bloom',
  'Applejack',
  'Big McIntosh',
  'Granny Smith',
];
const YOUNG_SIX: readonly string[] = [
  'Gallus',
  'Ocellus',
  'Sandbar',
  'Silverstream',
  'Smolder',
  'Yona',
];

// Some source titles name a place, gift, joke or different card, and location
// or story cards often name no character at all. Map each normalized title to
// the characters actually pictured, or to an empty list when none fits.
const CHARACTER_OVERRIDES: Readonly<Record<string, readonly string[]>> = {
  'apple bloom\'s bedroom': ['Apple Bloom', 'Sweetie Belle'],
  'applejack\'s classroom': [],
  'applejack\'s present': [],
  'cheese sandwich amusement factory': ['Cheese Sandwich', 'Pinkie Pie'],
  'courtyard, fluttershy\'s cottage': ['Fluttershy'],
  'daring do\'s adventure': [],
  'daring do\'s cottage': ['Princess Twilight Sparkle', 'Rainbow Dash'],
  'fluttershy\'s classroom': [],
  'fluttershy\'s cottage': [],
  'fluttershy\'s cottage backyard': ['Discord', 'Princess Twilight Sparkle'],
  'fluttershy\'s cottage windowsill': ['Fluttershy'],
  'fluttershy\'s present': [],
  'goldie delicious\' cabin': [
    'Apple Bloom',
    'Applejack',
    'Big McIntosh',
    'Goldie Delicious',
    'Granny Smith',
    'Pinkie Pie',
  ],
  'goldie delicious\'cabin': [
    'Apple Bloom',
    'Applejack',
    'Big McIntosh',
    'Goldie Delicious',
    'Granny Smith',
    'Pinkie Pie',
  ],
  'living room of fluttershy\'s cottage': [],
  'lotus bloom': ['Aloe', 'Lotus Blossom'],
  'phantom flitter': ['Nurse Redheart'],
  'pinkie pie\'s classroom': [],
  'pinkie pie\'s magic room': ['Pinkie Pie', 'Princess Twilight Sparkle'],
  'pinkie pie\'s party': ['Pinkie Pie', 'Princess Twilight Sparkle', 'Rarity'],
  'pinkie pie\'s present': [],
  'pinkie surprise': ['Rainbow Dash'],
  'pinkie\'s flying balloon': ['Pinkie Pie'],
  'pinkie\'s tent': [],
  'princess celestia\'s bedchamber': ['Princess Celestia'],
  'princess twilight sparkle\'s bedchamber': [
    'Princess Celestia',
    'Princess Twilight Sparkle',
  ],
  'quell the angel': [],
  'rainbow dash fan club': ['Rainbow Dash', 'Scootaloo'],
  'rainbow dash\'s bedroom': MANE_SIX,
  'rainbow dash\'s bedroom, cloudsdale': ['Rainbow Dash', 'Scootaloo'],
  'rainbow dash\'s classroom': [],
  'rainbow dash\'s present': [],
  'rarity\'s boutique': ['Fluttershy', 'Rarity'],
  'rarity\'s classroom': [],
  'rarity\'s present': [],
  'rarity\'s tent': [],
  'star gazer': ['Fluttershy', 'Rarity'],
  'star swirl the bearded traveling museum': [
    'Princess Twilight Sparkle',
    'Star Swirl the Bearded',
    'Starlight Glimmer',
  ],
  'star swirl the bearded wing': ['Princess Twilight Sparkle', 'Spike'],
  'starlight glimmer\'s home': ['Starlight Glimmer'],
  'sunburst\'s house': ['Starlight Glimmer', 'Sunburst'],
  'twilight sparkle\'s bedroom': ['Princess Twilight Sparkle', 'Spike'],
  'twilight sparkle\'s childhood bedroom': [
    'Princess Twilight Sparkle',
    'Twilight Velvet',
  ],
  'twilight sparkle\'s classroom': [],
  'twilight sparkle\'s present': [],
  'zecora\'s tree house': ['Apple Bloom', 'Zecora'],

  // Location and story cards checked against their bundled artwork.
  'a dog and pony show -- back with full load': MANE_SIX_WITH_SPIKE,
  'a dog and pony show -- hunt for gems': ['Rarity', 'Spike'],
  'a dog and pony show -- outwitting the hounds': ['Rarity'],
  'a dog and pony show -- rarity gets ponynapped': ['Rarity'],
  'applebuck season -- appreciation and apology': MANE_SIX,
  'applebuck season -- asking for help': [
    'Fluttershy',
    'Pinkie Pie',
    'Rainbow Dash',
    'Rarity',
  ],
  'applebuck season -- harvest of one': ['Applejack', 'Big McIntosh'],
  'applebuck season -- stubborn applejack': ['Applejack'],
  'applejack and the very fancy feast-an elegant welcome': [
    'Apple Bloom',
    'Applejack',
    'Big McIntosh',
  ],
  'applejack and the very fancy feast-bedazzling the barn': ['Big McIntosh'],
  'applejack and the very fancy feast-confusion on the farm': APPLE_FAMILY,
  'applejack and the very fancy feast-honest to the core': APPLE_FAMILY,
  'baby cakes - fast asleep': [
    'Mr. Carrot Cake',
    'Mrs. Cake',
    'Pound Cake',
    'Pumpkin Cake',
  ],
  'baby cakes - leave it to pinkie!': [
    'Mr. Carrot Cake',
    'Pinkie Pie',
    'Pound Cake',
    'Pumpkin Cake',
  ],
  'baby cakes - little big trouble': [
    'Pinkie Pie',
    'Pound Cake',
    'Pumpkin Cake',
  ],
  "baby cakes - under 'control'": [
    'Pinkie Pie',
    'Pound Cake',
    'Pumpkin Cake',
  ],
  'carousel boutique': [
    'Apple Bloom',
    'Rarity',
    'Scootaloo',
    'Spike',
    'Sweetie Belle',
  ],
  'castle of friendship': ['Starlight Glimmer', 'Trixie'],
  'dining room, sweet apple acres farmhouse': APPLE_FAMILY,
  'dragon lands': [
    'Ember',
    'Garble',
    'Spike',
  ],
  'dragonshy -- facing the dragon': MANE_SIX,
  'dragonshy -- ominous black smoke': ['Fluttershy'],
  'dragonshy -- over the gorge': ['Fluttershy', 'Pinkie Pie', 'Rainbow Dash'],
  'dragonshy -- towards the cliff': MANE_SIX,
  'fluttershy and the discord dinner-a sprinkle of kindness': [
    'Angel',
    'Discord',
    'Fluttershy',
    'Mr. Shy',
    'Mrs. Shy',
  ],
  'fluttershy and the discord dinner-chaos in the kitchen': [
    'Angel',
    'Discord',
    'Fluttershy',
    'Mr. Shy',
    'Mrs. Shy',
  ],
  'fluttershy and the discord dinner-discord at the dinner party': [
    'Discord',
    'Fluttershy',
    'Mr. Shy',
    'Mrs. Shy',
  ],
  'fluttershy and the discord dinner-the snowflake mistake': [
    'Angel',
    'Discord',
    'Fluttershy',
    'Mr. Shy',
    'Mrs. Shy',
  ],
  "fluttershy's firefly fright -the glow of friendship": MANE_SIX,
  "fluttershy's firefly fright -the shape in the shadows": ['Angel', 'Fluttershy'],
  "fluttershy's firefly fright-anti-nightmare night": ['Angel', 'Fluttershy'],
  "fluttershy's firefly fright-moonlight reveal": ['Angel', 'Fluttershy'],
  'golden oak library': [
    'Applejack',
    'Fluttershy',
    'Pinkie Pie',
    'Rainbow Dash',
    'Rarity',
    'Spike',
  ],
  'griffon the brush off——losing her temper': [
    'Gilda',
    'Pinkie Pie',
    'Princess Twilight Sparkle',
    'Rainbow Dash',
    'Spike',
  ],
  'griffon the brush off——old pal here': [
    'Gilda',
    'Pinkie Pie',
    'Rainbow Dash',
  ],
  'griffon the brush off——the party goes on': MANE_SIX,
  'griffon the brush off——welcome party': [
    'Gilda',
    'Pinkie Pie',
    'Rainbow Dash',
  ],
  'hallway, school of friendship': YOUNG_SIX,
  'hurricane fluttershy - a step further': ['Fluttershy', 'Rainbow Dash'],
  'hurricane fluttershy - flight training': ['Fluttershy'],
  'hurricane fluttershy - no. 1 flyer': ['Blossomforth', 'Fluttershy', 'Thunderlane'],
  'hurricane fluttershy - sick day': ['Fluttershy', 'Rainbow Dash'],
  'lesson zero - a desperate situation': MANE_SIX,
  'lesson zero - a lesson learned': MANE_SIX_WITH_SPIKE,
  'lesson zero - deadline dilemma': ['Princess Twilight Sparkle', 'Spike'],
  'lesson zero - the wrong solution': [
    'Apple Bloom',
    'Princess Twilight Sparkle',
    'Scootaloo',
    'Sweetie Belle',
  ],
  'may the best pet win! - pet contest': ['Rainbow Dash', 'Tank'],
  'may the best pet win! - so many choices': ['Fluttershy', 'Rainbow Dash'],
  "may the best pet win! - tank's tenocity": [
    'Angel',
    'Applejack',
    'Fluttershy',
    'Gummy',
    'Opal',
    'Pinkie Pie',
    'Princess Twilight Sparkle',
    'Rainbow Dash',
    'Rarity',
    'Spike',
    'Tank',
    'Winona',
  ],
  'may the best pet win! - the accident': ['Rainbow Dash'],
  'over a barrel——bedtime story': ['Applejack'],
  'over a barrel——bury the hatchet': ['Applejack', 'Little Strongheart'],
  'over a barrel——tit for tat': ['Applejack', 'Little Strongheart'],
  'over a barrel——train heist': ['Little Strongheart'],
  'party of one -- invitation declined': [
    'Fluttershy',
    'Pinkie Pie',
    'Rainbow Dash',
  ],
  'party of one -- sad & lonely pinkie': [
    'Gummy',
    'Pinkie Pie',
    'Spike',
  ],
  'party of one -- something fishy': ['Pinkie Pie', 'Princess Twilight Sparkle'],
  'party of one -- surprise birthday party': [
    'Fluttershy',
    'Pinkie Pie',
    'Princess Twilight Sparkle',
    'Rainbow Dash',
  ],
  "pinkie pie's haunted kitchen-a ghostly encounter": ['Pinkie Pie'],
  "pinkie pie's haunted kitchen-ghostprints": ['Pinkie Pie'],
  "pinkie pie's haunted kitchen-suspicion at sugarcube": ['Pinkie Pie'],
  "pinkie pie's haunted kitchen-twin pony ghosties": [
    'Pinkie Pie',
    'Pound Cake',
    'Pumpkin Cake',
  ],
  "pinkie pie's warm gummy welcome-a chip off the old rock": [
    'Gummy',
    'Maud Pie',
    'Pinkie Pie',
  ],
  "pinkie pie's warm gummy welcome-a squishy solution": [
    'Gummy',
    'Igneous Rock Pie',
    'Limestone Pie',
    'Maud Pie',
    'Pinkie Pie',
    'Rarity',
  ],
  "pinkie pie's warm gummy welcome-gummy's debut": [
    'Cloudy Quartz',
    'Gummy',
    'Igneous Rock Pie',
    'Limestone Pie',
    'Marble Pie',
    'Maud Pie',
    'Pinkie Pie',
  ],
  "pinkie pie's warm gummy welcome-the rock soup problem": [
    'Gummy',
    'Igneous Rock Pie',
    'Maud Pie',
    'Pinkie Pie',
  ],
  'pony tones stage': ['Big McIntosh', 'Rarity'],
  'ponyville cafe': ['Princess Twilight Sparkle'],
  'ponyville hospital': [
    'Flurry Heart',
    'Princess Twilight Sparkle',
    'Spike',
  ],
  'rainbow dash and the snowfall showdown-cloudy chaos': ['Rainbow Dash'],
  'rainbow dash and the snowfall showdown-hailstorm heroes': ['Rainbow Dash'],
  'rainbow dash and the snowfall showdown-race to cloudsdale': ['Rainbow Dash', 'Scootaloo'],
  'rainbow dash and the snowfall showdown-the spirit of loyalty': ['Rainbow Dash', 'Scootaloo'],
  "rarity's carousel boo-tique -a smashing success": ['Rarity', 'Spike'],
  "rarity's carousel boo-tique -scaring away business": ['Rarity', 'Spike'],
  "rarity's carousel boo-tique -special effects": [
    'Applejack',
    'Opal',
    'Rarity',
    'Spike',
  ],
  "rarity's carousel boo-tique -spooktacular glam": [],
  'searching for elements of harmony -- consulting the guide': [
    'Applejack',
    'Fluttershy',
    'Pinkie Pie',
    'Princess Twilight Sparkle',
    'Rarity',
  ],
  'searching for elements of harmony -- facing nightmare moon': ['Princess Twilight Sparkle'],
  'searching for elements of harmony -- igniting the sixth element': ['Princess Celestia', 'Princess Twilight Sparkle'],
  'searching for elements of harmony -- through the everfree forest': MANE_SIX,
  'style with heart-cozy chic': [
    'Hondo Flanks',
    'Pinkie Pie',
    'Rarity',
    'Spike',
    'Sweetie Belle',
  ],
  'style with heart-season of style': [
    'Hondo Flanks',
    'Pinkie Pie',
    'Rarity',
    'Spike',
    'Sweetie Belle',
  ],
  'style with heart-sweater weather': [
    'Hondo Flanks',
    'Pinkie Pie',
    'Rarity',
    'Sweetie Belle',
  ],
  'style with heart-the warmth we share': [
    'Hondo Flanks',
    'Pinkie Pie',
    'Rarity',
    'Spike',
    'Sweetie Belle',
  ],
  'sugarcube corner': ['Apple Bloom', 'Pinkie Pie'],
  'suited for success——fashion flops': ['Rarity'],
  'suited for success——first edition': [ // copy-guard-allow
    'Applejack',
    'Fluttershy',
    'Pinkie Pie',
    'Princess Twilight Sparkle',
    'Rarity',
  ],
  'suited for success——suited up!': MANE_SIX,
  'suited for success——too much advice': MANE_SIX,
  'sweet and elite - a newcomer': [
    'Jet Set',
    'Opal',
    'Rarity',
  ],
  'sweet and elite - double booked': [
    'Applejack',
    'Fluttershy',
    'Opal',
    'Pinkie Pie',
    'Princess Twilight Sparkle',
    'Rainbow Dash',
    'Rarity',
  ],
  'sweet and elite - the hot spot': ['Fancy Pants', 'Rarity'],
  'sweet and elite- best friends ever!': [
    'Applejack',
    'Fancy Pants',
    'Fluttershy',
    'Opal',
    'Pinkie Pie',
    'Princess Twilight Sparkle',
    'Rainbow Dash',
    'Rarity',
  ],
  'sweet apple acres farm': ['Applejack', 'Big McIntosh'],
  'the best young flyer -- anxious rainbow dash': ['Rainbow Dash'],
  'the best young flyer -- grand prize': [
    'Applejack',
    'Fluttershy',
    'Pinkie Pie',
    'Rainbow Dash',
  ],
  'the best young flyer -- sonic rainboom': ['Rainbow Dash'],
  'the best young flyer -- the competition': ['Rainbow Dash'],
  'the last roundup - her lips are sealed': ['Applejack'],
  'the last roundup - no return': [
    'Applejack',
    'Princess Twilight Sparkle',
    'Rainbow Dash',
    'Rarity',
  ],
  'the last roundup - to the rodeo': [
    'Applejack',
    'Fluttershy',
    'Pinkie Pie',
  ],
  'the last roundup - you are still no. 1!': [
    'Applejack',
    'Fluttershy',
    'Princess Twilight Sparkle',
  ],
  'the ticket master -- all or none': MANE_SIX_WITH_SPIKE,
  'the ticket master -- friends frenzy': MANE_SIX,
  'the ticket master -- two tickets to the gala': ['Princess Twilight Sparkle', 'Spike'],
  'the ticket master -- wish granted': MANE_SIX,
  'throne room, royal castle': MANE_SIX_WITH_SPIKE,
  'train, ponyville': MANE_SIX_WITH_SPIKE,
  'tree of harmony, everfree forest': [
    'Gallus',
    'Ocellus',
    'Princess Twilight Sparkle',
    'Sandbar',
    'Silverstream',
    'Smolder',
    'Yona',
  ],
  "twilight sparkle's new tradition-crystal cutie mark tree": [
    'Flurry Heart',
    'Princess Twilight Sparkle',
    'Shining Armor',
  ],
  "twilight sparkle's new tradition-joy throughout the empire": [
    'Night Light',
    'Princess Cadance',
    'Princess Twilight Sparkle',
    'Shining Armor',
    'Twilight Velvet',
  ],
  "twilight sparkle's new tradition-shining shimmering welcome": [
    'Night Light',
    'Princess Cadance',
    'Princess Twilight Sparkle',
    'Shining Armor',
    'Twilight Velvet',
  ],
  "twilight sparkle's new tradition-the heart shines brighter": [
    'Applejack',
    'Flurry Heart',
    'Fluttershy',
    'Night Light',
    'Pinkie Pie',
    'Princess Cadance',
    'Princess Twilight Sparkle',
    'Rainbow Dash',
    'Rarity',
    'Shining Armor',
    'Twilight Velvet',
  ],
  'wonderbolts': [
    'Fleetfoot',
    'Rainbow Dash',
    "Soarin'",
    'Spitfire',
  ],
  'wonderbolts academy': ['Rainbow Dash', 'Spitfire'],
};

const ALIASES_BY_NAME = new Map<string, string[]>();
const MATCH_TERMS: { key: string; name: string }[] = [];

function normalizeText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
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

type Span = readonly [start: number, end: number];

/** Whole-word matches for one term, as character spans in the normalized text. */
function findSpans(text: string, key: string): Span[] {
  const spans: Span[] = [];
  let from = 0;
  while (from <= text.length - key.length) {
    const index = text.indexOf(key, from);
    if (index < 0) break;
    const before = index === 0 ? '' : (text[index - 1] ?? '');
    const after = text[index + key.length] ?? '';
    if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) {
      spans.push([index, index + key.length]);
    }
    from = index + Math.max(key.length, 1);
  }
  return spans;
}

function overlaps(span: Span, claimed: readonly Span[]): boolean {
  return claimed.some(([start, end]) => span[0] < end && span[1] > start);
}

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
  const overrideNames = Object.hasOwn(CHARACTER_OVERRIDES, normalized)
    ? CHARACTER_OVERRIDES[normalized]
    : undefined;
  if (overrideNames) return overrideNames.map((canonical) => matchFor(canonical));

  const matched = new Map<string, CharacterMatch>();
  const claimed: Span[] = [];

  for (const term of MATCH_TERMS) {
    for (const span of findSpans(normalized, term.key)) {
      if (overlaps(span, claimed)) continue;
      claimed.push(span);
      if (!matched.has(term.name)) matched.set(term.name, matchFor(term.name));
    }
  }

  for (const group of CHARACTER_GROUPS) {
    for (const span of findSpans(normalized, normalizeText(group.term))) {
      if (overlaps(span, claimed)) continue;
      claimed.push(span);
      for (const member of group.names) {
        if (!matched.has(member)) matched.set(member, matchFor(member));
      }
    }
  }

  return [...matched.values()];
}
