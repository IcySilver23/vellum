/**
 * A synthetic catalog for scale testing only. Every id, code, name and date is
 * generated, the dataset is labelled `synthetic`, and it must never be shown as
 * Kayou data or packaged as the shipping catalog.
 *
 * Default scale: 3 editions × 12 sets × 70 printings = 2,520 printings.
 */

export interface SyntheticScale {
  editions: number;
  setsPerEdition: number;
  printingsPerSet: number;
}

export const SYNTHETIC_SCALE: SyntheticScale = {
  editions: 3,
  setsPerEdition: 12,
  printingsPerSet: 70,
};

const IDENTITIES_PER_EDITION = 20;
const RARITY_CODES = ['R', 'SR', 'SSR', 'UR'];

const FRANCHISE_ID = 'synthetic-franchise';

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

function editionId(index: number): string {
  return `synthetic-edition-${index}`;
}

function setId(edition: number, set: number): string {
  return `synthetic-set-${edition}-${pad(set, 2)}`;
}

function identityId(index: number): string {
  return `synthetic-identity-${index}`;
}

function characterId(index: number): string {
  return `synthetic-character-${index}`;
}

function rarityId(edition: number, code: string): string {
  return `synthetic-rarity-${edition}-${code.toLowerCase()}`;
}

export function buildSyntheticDataset(scale: SyntheticScale = SYNTHETIC_SCALE): unknown {
  const editions = Array.from({ length: scale.editions }, (_, editionIndex) => {
    const index = editionIndex + 1;
    return {
      id: editionId(index),
      franchiseId: FRANCHISE_ID,
      name: `Synthetic edition ${index}`,
      line: 'collectible',
      subtitle: 'Scale-test release',
      description: 'Generated catalog rows used to test lists, search and storage at realistic scale.',
    };
  });

  const sets = editions.flatMap((edition, editionIndex) => {
    const index = editionIndex + 1;
    return Array.from({ length: scale.setsPerEdition }, (_, setIndex) => {
      const hasDate = setIndex % 2 === 0;
      return {
        id: setId(index, setIndex + 1),
        editionId: edition.id,
        name: `Synthetic set ${index}-${pad(setIndex + 1, 2)}`,
        waveLabel: `Scale wave ${index}`,
        region: `Synthetic region ${index}`,
        language: setIndex % 2 === 0 ? 'en' : 'zh',
        releaseDate: hasDate ? `2021-${pad(index, 2)}-${pad(setIndex + 1, 2)}` : null,
        datePrecision: hasDate ? 'day' : 'none',
        status: 'synthetic',
      };
    });
  });

  const rarities = editions.flatMap((edition, editionIndex) =>
    RARITY_CODES.map((code) => ({
      id: rarityId(editionIndex + 1, code),
      code,
      label: `Synthetic ${code}`,
      description: `Generated ${code} code scoped to one edition; it is not comparable across editions.`,
      scopeId: edition.id,
    })),
  );

  const identityCount = scale.editions * IDENTITIES_PER_EDITION;
  const characters = Array.from({ length: identityCount }, (_, index) => ({
    id: characterId(index + 1),
    franchiseId: FRANCHISE_ID,
    name: `Synthetic character ${index + 1}`,
    aliases: [`SYN-ALIAS-${pad(index + 1, 3)}`],
  }));

  const identities = Array.from({ length: identityCount }, (_, index) => {
    const position = index + 1;
    const edition = Math.min(scale.editions, Math.floor(index / IDENTITIES_PER_EDITION) + 1);
    return {
      id: identityId(position),
      franchiseId: FRANCHISE_ID,
      name: `Synthetic identity ${position}`,
      aliases: [`SYN-ALIAS-${pad(position, 3)}`],
      characterIds: [characterId(position)],
      editionId: edition,
    };
  });

  const printings = sets.flatMap((set, setIndex) => {
    const edition = Math.floor(setIndex / scale.setsPerEdition) + 1;
    const setWithinEdition = setIndex % scale.setsPerEdition;
    return Array.from({ length: scale.printingsPerSet }, (_, printingIndex) => {
      const localIdentity = (printingIndex + setWithinEdition) % IDENTITIES_PER_EDITION;
      const identityPosition = (edition - 1) * IDENTITIES_PER_EDITION + localIdentity + 1;
      const code = `${RARITY_CODES[printingIndex % RARITY_CODES.length]}`;
      const isFoil = printingIndex % 7 === 0;
      return {
        id: `synthetic-printing-${edition}-${pad(setWithinEdition + 1, 2)}-${pad(printingIndex + 1, 3)}`,
        identityId: identityId(identityPosition),
        setId: set.id,
        code: `SYN-${edition}${pad(setWithinEdition + 1, 2)}-${pad(printingIndex + 1, 3)}`,
        rarityId: rarityId(edition, code),
        language: set.language,
        finish: isFoil ? 'foil' : 'standard',
        variantLabel: isFoil ? 'Foil' : null,
        frontImage: null,
        backImage: null,
        sourceId: 'synthetic-generator',
      };
    });
  });

  return {
    datasetId: 'kayou-synthetic',
    datasetVersion: 1,
    revision: 1,
    provenance: 'synthetic',
    source: {
      id: 'synthetic-generator',
      url: null,
      accessedAt: null,
      licenseNotes:
        'Generated in this repository for scale testing only. Not Kayou data and not for release.',
    },
    records: {
      franchises: [{ id: FRANCHISE_ID, name: 'Synthetic scale franchise' }],
      editions: editions.map(({ id, franchiseId, name, line, subtitle, description }) => ({
        id,
        franchiseId,
        name,
        line,
        subtitle,
        description,
      })),
      sets,
      rarities,
      characters,
      identities: identities.map(({ id, franchiseId, name, aliases, characterIds }) => ({
        id,
        franchiseId,
        name,
        aliases,
        characterIds,
      })),
      printings,
      demoSeed: { inventory: [], wishlist: [] },
    },
  };
}

export const SYNTHETIC_PRINTING_COUNT =
  SYNTHETIC_SCALE.editions * SYNTHETIC_SCALE.setsPerEdition * SYNTHETIC_SCALE.printingsPerSet;
