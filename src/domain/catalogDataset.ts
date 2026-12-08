/**
 * Dataset import pipeline, following `kayou_kit/04_DATA.md`:
 *
 * source inventory → permission/source check → staging → normalize and dedupe
 * candidate review → validate references → drop missing or ambiguous rows with
 * a recorded issue → build the catalog index → publish, or roll back to the
 * last good dataset.
 *
 * Nothing here guesses. A row that fails a rule is dropped and reported; a
 * missing value stays null instead of being inferred, and artwork is rejected
 * until its rights are cleared. Printed codes are never treated as globally
 * unique ids.
 */

import { sortPrintings } from '@/domain/collection';
import { compactCode, normalizeQuery, type SearchableEntry } from '@/domain/search';
import type {
  CardIdentity,
  CatalogLine,
  CharacterRecord,
  DatePrecision,
  Edition,
  Finish,
  Franchise,
  InventoryEntry,
  Language,
  OwnershipFilter,
  Printing,
  Rarity,
  SetRecord,
  SetStatus,
  SortKey,
} from '@/domain/types';

export type DatasetProvenance = 'demo' | 'synthetic' | 'published';

export type CatalogEntity =
  | 'dataset'
  | 'source'
  | 'franchise'
  | 'edition'
  | 'set'
  | 'rarity'
  | 'character'
  | 'identity'
  | 'printing';

export type IssueConfidence = 'verified' | 'ambiguous' | 'unverified';

export interface CatalogIssue {
  severity: 'error' | 'warning';
  entity: CatalogEntity;
  entityId: string | null;
  field: string;
  message: string;
  sourceId: string | null;
  confidence: IssueConfidence;
}

export interface CatalogSource {
  id: string;
  url: string | null;
  accessedAt: string | null;
  licenseNotes: string;
}

export interface CatalogMeta {
  datasetId: string;
  datasetVersion: number;
  revision: number;
  provenance: DatasetProvenance;
  source: CatalogSource;
}

export interface DemoSeed {
  inventory: { printingId: string; quantity: number }[];
  wishlist: string[];
}

/** Search fields are normalized once per printing instead of once per query. */
export interface IndexedPrinting {
  printing: Printing;
  entry: SearchableEntry;
  compactCode: string;
  haystack: string[];
}

export interface IndexedSet {
  set: SetRecord;
  haystack: string[];
}

export interface CatalogSearchIndex {
  printings: IndexedPrinting[];
  sets: IndexedSet[];
}

export interface CatalogRecords {
  franchises: Franchise[];
  editions: Edition[];
  sets: SetRecord[];
  rarities: Rarity[];
  characters: CharacterRecord[];
  identities: CardIdentity[];
  printings: Printing[];
  demoSeed: DemoSeed;
}

export interface Catalog extends CatalogRecords {
  meta: CatalogMeta;
  printingById: Map<string, Printing>;
  setById: Map<string, SetRecord>;
  editionById: Map<string, Edition>;
  franchiseById: Map<string, Franchise>;
  rarityById: Map<string, Rarity>;
  identityById: Map<string, CardIdentity>;
  characterById: Map<string, CharacterRecord>;
  printingsBySetId: Map<string, Printing[]>;
  rarityOrder: string[];
  index: CatalogSearchIndex;
}

export interface CatalogImportStats {
  franchises: number;
  editions: number;
  sets: number;
  rarities: number;
  characters: number;
  identities: number;
  printings: number;
  rejected: number;
}

export interface CatalogImportResult {
  /** Null when the dataset envelope fails; callers keep the previous catalog. */
  catalog: Catalog | null;
  issues: CatalogIssue[];
  stats: CatalogImportStats;
}

export interface CatalogSearchFilters {
  language: Language | 'all';
  ownership: OwnershipFilter;
  sort: SortKey;
}

const PROVENANCES: DatasetProvenance[] = ['demo', 'synthetic', 'published'];
const LANGUAGES: Language[] = ['en', 'zh'];
const FINISHES: Finish[] = ['standard', 'foil'];
const LINES: CatalogLine[] = ['collectible', 'tcg'];
const DATE_PRECISIONS: DatePrecision[] = ['day', 'month', 'year', 'none'];
const SET_STATUSES: SetStatus[] = PROVENANCES;

const DATE_PATTERNS: Record<Exclude<DatePrecision, 'none'>, RegExp> = {
  day: /^\d{4}-\d{2}-\d{2}$/,
  month: /^\d{4}-\d{2}$/,
  year: /^\d{4}$/,
};

const FIELDS: Record<CatalogEntity, string[]> = {
  dataset: ['datasetId', 'datasetVersion', 'revision', 'provenance', 'source', 'records'],
  source: ['id', 'url', 'accessedAt', 'licenseNotes'],
  franchise: ['id', 'name'],
  edition: ['id', 'franchiseId', 'name', 'line', 'subtitle', 'description'],
  set: [
    'id',
    'editionId',
    'name',
    'waveLabel',
    'region',
    'language',
    'releaseDate',
    'datePrecision',
    'status',
    'description',
    'cardCount',
  ],
  rarity: ['id', 'code', 'label', 'description', 'scopeId'],
  character: ['id', 'franchiseId', 'name', 'aliases'],
  identity: ['id', 'franchiseId', 'name', 'aliases', 'characterIds'],
  printing: [
    'id',
    'identityId',
    'setId',
    'code',
    'rarityId',
    'language',
    'finish',
    'variantLabel',
    'frontImage',
    'backImage',
    'sourceId',
  ],
};


interface Reporter {
  error(
    entity: CatalogEntity,
    entityId: string | null,
    field: string,
    message: string,
    confidence?: IssueConfidence,
  ): void;
  warning(
    entity: CatalogEntity,
    entityId: string | null,
    field: string,
    message: string,
    confidence?: IssueConfidence,
  ): void;
}

function createReporter(sourceId: string | null, issues: CatalogIssue[]): Reporter {
  const push = (
    severity: CatalogIssue['severity'],
    entity: CatalogEntity,
    entityId: string | null,
    field: string,
    message: string,
    confidence: IssueConfidence,
  ) => {
    issues.push({ severity, entity, entityId, field, message, sourceId, confidence });
  };
  return {
    error: (entity, entityId, field, message, confidence = 'unverified') =>
      push('error', entity, entityId, field, message, confidence),
    warning: (entity, entityId, field, message, confidence = 'unverified') =>
      push('warning', entity, entityId, field, message, confidence),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function trimText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function trimNullableText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return trimText(value);
}

function listText(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    const text = trimText(item);
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(text);
  }
  return result;
}

function pickEnum<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  if (typeof value !== 'string') return null;
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

function positiveInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
}

function reportUnknownFields(
  row: Record<string, unknown>,
  entity: CatalogEntity,
  entityId: string | null,
  reporter: Reporter,
) {
  const known = FIELDS[entity];
  for (const key of Object.keys(row)) {
    if (!known.includes(key)) {
      reporter.warning(entity, entityId, key, `unknown field "${key}" was ignored`, 'ambiguous');
    }
  }
}

/** A stated count is kept; an absent one stays null rather than being guessed. */
function readCardCount(raw: unknown, id: string, reporter: Reporter): number | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0) return raw;
  reporter.warning(
    'set',
    id,
    'cardCount',
    'the official card count must be a positive integer; stored as null',
    'ambiguous',
  );
  return null;
}

function dateMatches(date: string, precision: DatePrecision): boolean {
  if (precision === 'none') return false;
  return DATE_PATTERNS[precision].test(date);
}

/** Report-and-drop for a required value; null means the row is dropped. */
function required<T>(
  entity: CatalogEntity,
  id: string | null,
  value: T | null | undefined,
  field: string,
  message: string,
  reporter: Reporter,
  stats: CatalogImportStats,
): T | null {
  if (value) return value;
  reporter.error(entity, id, field, message);
  stats.rejected += 1;
  return null;
}

function requiredText(
  entity: CatalogEntity,
  id: string,
  rawValue: unknown,
  field: string,
  message: string,
  reporter: Reporter,
  stats: CatalogImportStats,
): string | null {
  return required(entity, id, trimText(rawValue), field, message, reporter, stats);
}

interface RowRef {
  id: string;
  row: Record<string, unknown>;
}

/**
 * Staging: reject unusable rows, drop duplicate ids (first one wins) and flag
 * unknown fields so schema drift is reviewed rather than silently accepted.
 */
function collectRows(
  rawRows: unknown,
  entity: CatalogEntity,
  collectionKey: string,
  reporter: Reporter,
  stats: CatalogImportStats,
): RowRef[] {
  if (rawRows === undefined) return [];
  if (!Array.isArray(rawRows)) {
    reporter.error('dataset', null, collectionKey, `${collectionKey} must be an array`);
    return [];
  }

  const seen = new Set<string>();
  const rows: RowRef[] = [];
  for (const rawRow of rawRows) {
    if (!isRecord(rawRow)) {
      reporter.error(entity, null, collectionKey, 'record must be an object');
      stats.rejected += 1;
      continue;
    }
    const id = trimText(rawRow.id);
    if (!id) {
      reporter.error(entity, null, 'id', 'record has no usable id');
      stats.rejected += 1;
      continue;
    }
    if (seen.has(id)) {
      reporter.error(entity, id, 'id', `duplicate id "${id}" was dropped; the first row wins`, 'ambiguous');
      stats.rejected += 1;
      continue;
    }
    seen.add(id);
    reportUnknownFields(rawRow, entity, id, reporter);
    rows.push({ id, row: rawRow });
  }
  return rows;
}

function readEnvelope(
  input: unknown,
  reporter: Reporter,
): { meta: CatalogMeta; records: Record<string, unknown> } | null {
  if (!isRecord(input)) {
    reporter.error('dataset', null, 'root', 'the dataset must be a JSON object');
    return null;
  }
  reportUnknownFields(input, 'dataset', null, reporter);

  const datasetId = trimText(input.datasetId);
  const datasetVersion = positiveInt(input.datasetVersion);
  const revision = positiveInt(input.revision);
  const provenance = pickEnum(input.provenance, PROVENANCES);

  if (!datasetId) reporter.error('dataset', null, 'datasetId', 'the dataset needs a name');
  if (datasetVersion === null) {
    reporter.error('dataset', datasetId, 'datasetVersion', 'the dataset version must be a positive integer');
  }
  if (revision === null) {
    reporter.error('dataset', datasetId, 'revision', 'the revision must be a positive integer');
  }
  if (!provenance) {
    reporter.error(
      'dataset',
      datasetId,
      'provenance',
      `provenance must be one of ${PROVENANCES.join(', ')}`,
    );
  }

  const source = isRecord(input.source) ? input.source : null;
  if (!source) {
    reporter.error('dataset', datasetId, 'source', 'the dataset needs a source record');
  } else {
    reportUnknownFields(source, 'source', trimText(source.id) ?? datasetId, reporter);
  }
  const sourceId = source ? trimText(source.id) : null;
  const licenseNotes = source ? trimText(source.licenseNotes) : null;
  if (source && !sourceId) {
    reporter.error('dataset', datasetId, 'source.id', 'the source needs an id');
  }
  // Permission gate: a dataset without recorded licensing notes cannot publish.
  if (source && !licenseNotes) {
    reporter.error(
      'dataset',
      datasetId,
      'source.licenseNotes',
      'permission is not recorded: the source needs license notes before import',
    );
  }

  const records = isRecord(input.records) ? input.records : null;
  if (!records) {
    reporter.error('dataset', datasetId, 'records', 'the dataset needs a records object');
  }

  if (!datasetId || datasetVersion === null || revision === null || !provenance) return null;
  if (!source || !sourceId || !licenseNotes || !records) return null;

  return {
    meta: {
      datasetId,
      datasetVersion,
      revision,
      provenance,
      source: {
        id: sourceId,
        url: trimNullableText(source.url),
        accessedAt: trimNullableText(source.accessedAt),
        licenseNotes,
      },
    },
    records,
  };
}

function parseFranchises(
  raw: unknown,
  reporter: Reporter,
  stats: CatalogImportStats,
): Franchise[] {
  const franchises: Franchise[] = [];
  for (const { id, row } of collectRows(raw, 'franchise', 'franchises', reporter, stats)) {
    const name = requiredText('franchise', id, row.name, 'name', 'franchise needs a name', reporter, stats);
    if (!name) continue;
    franchises.push({ id, name, demo: true });
    stats.franchises += 1;
  }
  return franchises;
}

function parseEditions(
  raw: unknown,
  franchiseIds: Set<string>,
  reporter: Reporter,
  stats: CatalogImportStats,
): Edition[] {
  const editions: Edition[] = [];
  for (const { id, row } of collectRows(raw, 'edition', 'editions', reporter, stats)) {
    const franchiseId = requiredText(
      'edition',
      id,
      row.franchiseId,
      'franchiseId',
      'edition needs a franchise',
      reporter,
      stats,
    );
    if (!franchiseId) continue;
    if (!franchiseIds.has(franchiseId)) {
      reporter.error('edition', id, 'franchiseId', `unknown franchise "${franchiseId}"`);
      stats.rejected += 1;
      continue;
    }
    const name = requiredText('edition', id, row.name, 'name', 'edition needs a name', reporter, stats);
    if (!name) continue;
    // The line is recorded in the dataset, so screens never have to read a
    // display subtitle to decide where an edition belongs.
    const line = required(
      'edition',
      id,
      pickEnum(row.line, LINES),
      'line',
      `line must be one of ${LINES.join(', ')}`,
      reporter,
      stats,
    );
    if (!line) continue;
    editions.push({
      id,
      franchiseId,
      name,
      line,
      subtitle: trimText(row.subtitle) ?? '',
      description: trimText(row.description) ?? '',
      demo: true,
    });
    stats.editions += 1;
  }
  return editions;
}

function parseSets(
  raw: unknown,
  editionIds: Set<string>,
  reporter: Reporter,
  stats: CatalogImportStats,
): SetRecord[] {
  const sets: SetRecord[] = [];
  for (const { id, row } of collectRows(raw, 'set', 'sets', reporter, stats)) {
    const editionId = requiredText(
      'set',
      id,
      row.editionId,
      'editionId',
      'set needs an edition',
      reporter,
      stats,
    );
    if (!editionId) continue;
    if (!editionIds.has(editionId)) {
      reporter.error('set', id, 'editionId', `unknown edition "${editionId}"`);
      stats.rejected += 1;
      continue;
    }

    const name = requiredText('set', id, row.name, 'name', 'set needs a name', reporter, stats);
    const language = required(
      'set',
      id,
      pickEnum(row.language, LANGUAGES),
      'language',
      `language must be one of ${LANGUAGES.join(', ')}`,
      reporter,
      stats,
    );
    const status = required(
      'set',
      id,
      pickEnum(row.status, SET_STATUSES),
      'status',
      `status must be one of ${SET_STATUSES.join(', ')}`,
      reporter,
      stats,
    );
    let datePrecision = required(
      'set',
      id,
      pickEnum(row.datePrecision, DATE_PRECISIONS),
      'datePrecision',
      `date precision must be one of ${DATE_PRECISIONS.join(', ')}`,
      reporter,
      stats,
    );
    let releaseDate = trimNullableText(row.releaseDate);
    const cardCount = readCardCount(row.cardCount, id, reporter);

    if (!name || !language || !status || !datePrecision) continue;

    if (!releaseDate && datePrecision !== 'none') {
      reporter.error(
        'set',
        id,
        'releaseDate',
        `precision "${datePrecision}" needs a release date; stored as null/none`,
        'ambiguous',
      );
      datePrecision = 'none';
    }
    if (releaseDate && datePrecision === 'none') {
      reporter.error(
        'set',
        id,
        'releaseDate',
        'a release date without precision was stored as null instead of guessing',
        'ambiguous',
      );
      releaseDate = null;
    }
    if (releaseDate && !dateMatches(releaseDate, datePrecision)) {
      reporter.error(
        'set',
        id,
        'releaseDate',
        `release date must match ${datePrecision} precision; stored as null`,
        'ambiguous',
      );
      releaseDate = null;
      datePrecision = 'none';
    }

    sets.push({
      id,
      editionId,
      name,
      waveLabel: trimText(row.waveLabel) ?? '',
      region: trimText(row.region) ?? '',
      language,
      releaseDate,
      datePrecision,
      status,
      description: trimText(row.description) ?? '',
      cardCount,
    });
    stats.sets += 1;
  }
  return sets;
}

function parseRarities(
  raw: unknown,
  editionIds: Set<string>,
  reporter: Reporter,
  stats: CatalogImportStats,
): Rarity[] {
  const rarities: Rarity[] = [];
  for (const { id, row } of collectRows(raw, 'rarity', 'rarities', reporter, stats)) {
    const code = requiredText('rarity', id, row.code, 'code', 'rarity needs a code', reporter, stats);
    const label = requiredText('rarity', id, row.label, 'label', 'rarity needs a label', reporter, stats);
    if (!code || !label) continue;

    const scopeId = requiredText(
      'rarity',
      id,
      row.scopeId,
      'scopeId',
      'rarity needs a scope edition',
      reporter,
      stats,
    );
    if (!scopeId) continue;
    if (!editionIds.has(scopeId)) {
      reporter.error('rarity', id, 'scopeId', `unknown scope "${scopeId}"`);
      stats.rejected += 1;
      continue;
    }
    rarities.push({
      id,
      code,
      label,
      description: trimText(row.description) ?? '',
      scopeId,
    });
    stats.rarities += 1;
  }
  return rarities;
}

function parseCharacters(
  raw: unknown,
  franchiseIds: Set<string>,
  reporter: Reporter,
  stats: CatalogImportStats,
): CharacterRecord[] {
  const characters: CharacterRecord[] = [];
  for (const { id, row } of collectRows(raw, 'character', 'characters', reporter, stats)) {
    const franchiseId = requiredText(
      'character',
      id,
      row.franchiseId,
      'franchiseId',
      'character needs a franchise',
      reporter,
      stats,
    );
    if (!franchiseId) continue;
    if (!franchiseIds.has(franchiseId)) {
      reporter.error('character', id, 'franchiseId', `unknown franchise "${franchiseId}"`);
      stats.rejected += 1;
      continue;
    }
    const name = requiredText('character', id, row.name, 'name', 'character needs a name', reporter, stats);
    if (!name) continue;
    characters.push({ id, franchiseId, name, aliases: listText(row.aliases) });
    stats.characters += 1;
  }
  return characters;
}

function parseIdentities(
  raw: unknown,
  franchiseIds: Set<string>,
  characterIds: Set<string>,
  reporter: Reporter,
  stats: CatalogImportStats,
): CardIdentity[] {
  const identities: CardIdentity[] = [];
  for (const { id, row } of collectRows(raw, 'identity', 'identities', reporter, stats)) {
    const franchiseId = requiredText(
      'identity',
      id,
      row.franchiseId,
      'franchiseId',
      'card identity needs a franchise',
      reporter,
      stats,
    );
    if (!franchiseId) continue;
    if (!franchiseIds.has(franchiseId)) {
      reporter.error('identity', id, 'franchiseId', `unknown franchise "${franchiseId}"`);
      stats.rejected += 1;
      continue;
    }
    const name = requiredText(
      'identity',
      id,
      row.name,
      'name',
      'card identity needs a name',
      reporter,
      stats,
    );
    if (!name) continue;

    const linked: string[] = [];
    for (const characterId of listText(row.characterIds)) {
      if (!characterIds.has(characterId)) {
        reporter.error('identity', id, 'characterIds', `unknown character "${characterId}"; reference dropped`);
        continue;
      }
      linked.push(characterId);
    }

    identities.push({
      id,
      franchiseId,
      name,
      aliases: listText(row.aliases),
      characterIds: linked,
    });
    stats.identities += 1;
  }
  return identities;
}

interface PrintingContext {
  setById: Map<string, SetRecord>;
  identityById: Map<string, CardIdentity>;
  rarityById: Map<string, Rarity>;
  sourceId: string;
}

function parsePrintings(
  raw: unknown,
  context: PrintingContext,
  reporter: Reporter,
  stats: CatalogImportStats,
): Printing[] {
  const printings: Printing[] = [];
  const codeOwners = new Map<string, string>();

  for (const { id, row } of collectRows(raw, 'printing', 'printings', reporter, stats)) {
    const identityId = trimText(row.identityId);
    const setId = trimText(row.setId);
    const rarityId = trimText(row.rarityId);

    const identity = required(
      'printing',
      id,
      identityId ? context.identityById.get(identityId) : undefined,
      'identityId',
      `unknown card identity "${String(row.identityId)}"`,
      reporter,
      stats,
    );
    const set = required(
      'printing',
      id,
      setId ? context.setById.get(setId) : undefined,
      'setId',
      `unknown set "${String(row.setId)}"`,
      reporter,
      stats,
    );
    const rarity = required(
      'printing',
      id,
      rarityId ? context.rarityById.get(rarityId) : undefined,
      'rarityId',
      `unknown rarity "${String(row.rarityId)}"`,
      reporter,
      stats,
    );
    const code = requiredText(
      'printing',
      id,
      row.code,
      'code',
      'printing needs a printed code',
      reporter,
      stats,
    );
    const language = required(
      'printing',
      id,
      pickEnum(row.language, LANGUAGES),
      'language',
      'printing needs a known language',
      reporter,
      stats,
    );
    const finish = required(
      'printing',
      id,
      pickEnum(row.finish, FINISHES),
      'finish',
      'printing needs a known finish',
      reporter,
      stats,
    );

    if (!identity || !set || !rarity || !code || !language || !finish) continue;

    // Artwork rights gate: no unlicensed images enter the catalog.
    const frontImage = trimNullableText(row.frontImage);
    const backImage = trimNullableText(row.backImage);
    if (frontImage || backImage) {
      reporter.error(
        'printing',
        id,
        'frontImage',
        'artwork was rejected: images need cleared rights before they can be bundled',
      );
      stats.rejected += 1;
      continue;
    }

    if (rarity.scopeId !== set.editionId) {
      reporter.warning(
        'printing',
        id,
        'rarityId',
        `rarity "${rarity.code}" is scoped to another edition; confirm it means the same thing here`,
        'ambiguous',
      );
    }

    // Compare the printed code, not its compact search form: the leading ◇
    // distinguishes tiers such as ZR and ◇ZR, which are different cards.
    const codeKey = `${setId}:${code.trim().toLowerCase()}`;
    const codeOwner = codeOwners.get(codeKey);
    if (codeOwner) {
      reporter.warning(
        'printing',
        id,
        'code',
        `printed code "${code}" is already used by "${codeOwner}" in this set; codes are not unique and need confirmation`,
        'ambiguous',
      );
    } else {
      codeOwners.set(codeKey, id);
    }

    printings.push({
      id,
      identityId: identity.id,
      setId: set.id,
      code,
      name: identity.name,
      rarityId: rarity.id,
      language,
      region: set.region,
      finish,
      variantLabel: trimNullableText(row.variantLabel),
      frontImage: null,
      backImage: null,
      sourceId: trimText(row.sourceId) ?? context.sourceId,
    });
    stats.printings += 1;
  }

  return printings;
}

function parseDemoSeed(
  raw: unknown,
  printingById: Map<string, Printing>,
  reporter: Reporter,
): DemoSeed {
  const seed: DemoSeed = { inventory: [], wishlist: [] };
  if (raw === undefined) return seed;
  if (!isRecord(raw)) {
    reporter.warning('dataset', null, 'demoSeed', 'demo seed must be an object and was ignored');
    return seed;
  }

  if (Array.isArray(raw.inventory)) {
    for (const item of raw.inventory) {
      if (!isRecord(item)) {
        reporter.warning('dataset', null, 'demoSeed.inventory', 'seed row must be an object');
        continue;
      }
      const printingId = trimText(item.printingId);
      const quantity = typeof item.quantity === 'number' ? Math.trunc(item.quantity) : 0;
      if (!printingId || !printingById.has(printingId) || quantity <= 0) {
        reporter.warning(
          'dataset',
          null,
          'demoSeed.inventory',
          'seed row references a printing that is not in the validated catalog and was dropped',
          'ambiguous',
        );
        continue;
      }
      seed.inventory.push({ printingId, quantity });
    }
  }

  if (Array.isArray(raw.wishlist)) {
    for (const item of raw.wishlist) {
      const printingId = trimText(item);
      if (!printingId || !printingById.has(printingId)) {
        reporter.warning(
          'dataset',
          null,
          'demoSeed.wishlist',
          `seed wishlist entry "${String(item)}" is not in the validated catalog and was dropped`,
          'ambiguous',
        );
        continue;
      }
      seed.wishlist.push(printingId);
    }
  }

  return seed;
}

function mapById<T extends { id: string }>(rows: T[]): Map<string, T> {
  return new Map(rows.map((row) => [row.id, row]));
}

function buildIndex(
  printings: Printing[],
  setById: Map<string, SetRecord>,
  identities: Map<string, CardIdentity>,
  editions: Map<string, Edition>,
): CatalogSearchIndex {
  const indexedPrintings = printings.map((printing) => {
    const identity = identities.get(printing.identityId);
    const set = setById.get(printing.setId);
    const edition = set ? editions.get(set.editionId) : undefined;
    const entry: SearchableEntry = {
      code: printing.code,
      name: printing.name,
      aliases: identity?.aliases ?? [],
      characterNames: identity ? [identity.name] : [],
      setNames: [set?.name ?? '', edition?.name ?? ''].filter(Boolean),
    };
    const haystack = [
      entry.name,
      ...entry.aliases,
      ...entry.characterNames,
      ...entry.setNames,
    ].map((value) => value.toLowerCase());
    return { printing, entry, compactCode: compactCode(entry.code), haystack };
  });

  const indexedSets = [...setById.values()].map((set) => {
    const edition = editions.get(set.editionId);
    return {
      set,
      haystack: [set.name, edition?.name ?? ''].map((value) => value.toLowerCase()),
    };
  });

  return { printings: indexedPrintings, sets: indexedSets };
}

export function createCatalog(meta: CatalogMeta, records: CatalogRecords): Catalog {
  const printingById = mapById(records.printings);
  const setById = mapById(records.sets);
  const editionById = mapById(records.editions);
  const franchiseById = mapById(records.franchises);
  const rarityById = mapById(records.rarities);
  const identityById = mapById(records.identities);
  const characterById = mapById(records.characters);

  const printingsBySetId = new Map<string, Printing[]>();
  for (const printing of records.printings) {
    const list = printingsBySetId.get(printing.setId);
    if (list) list.push(printing);
    else printingsBySetId.set(printing.setId, [printing]);
  }

  return {
    meta,
    franchises: records.franchises,
    editions: records.editions,
    sets: records.sets,
    rarities: records.rarities,
    characters: records.characters,
    identities: records.identities,
    printings: records.printings,
    demoSeed: records.demoSeed,
    printingById,
    setById,
    editionById,
    franchiseById,
    rarityById,
    identityById,
    characterById,
    printingsBySetId,
    rarityOrder: records.rarities.map((rarity) => rarity.id),
    index: buildIndex(records.printings, setById, identityById, editionById),
  };
}

/**
 * Import a versioned dataset. The envelope must be valid for a catalog to be
 * produced; otherwise callers roll back to the last good dataset.
 */
export function importCatalogDataset(input: unknown): CatalogImportResult {
  const issues: CatalogIssue[] = [];
  const stats: CatalogImportStats = {
    franchises: 0,
    editions: 0,
    sets: 0,
    rarities: 0,
    characters: 0,
    identities: 0,
    printings: 0,
    rejected: 0,
  };

  const envelope = readEnvelope(input, createReporter(null, issues));
  if (!envelope) return { catalog: null, issues, stats };

  const reporter = createReporter(envelope.meta.source.id, issues);
  const records = envelope.records;

  const franchises = parseFranchises(records.franchises, reporter, stats);
  const franchiseIds = new Set(franchises.map((row) => row.id));

  const editions = parseEditions(records.editions, franchiseIds, reporter, stats);
  const editionById = mapById(editions);

  const sets = parseSets(records.sets, new Set(editionById.keys()), reporter, stats);
  const setById = mapById(sets);

  const rarities = parseRarities(records.rarities, new Set(editionById.keys()), reporter, stats);
  const rarityById = mapById(rarities);

  const characters = parseCharacters(records.characters, franchiseIds, reporter, stats);
  const characterIds = new Set(characters.map((row) => row.id));

  const identities = parseIdentities(records.identities, franchiseIds, characterIds, reporter, stats);
  const identityById = mapById(identities);

  const printings = parsePrintings(
    records.printings,
    { setById, identityById, rarityById, sourceId: envelope.meta.source.id },
    reporter,
    stats,
  );
  const printingById = mapById(printings);

  const demoSeed = parseDemoSeed(records.demoSeed, printingById, reporter);

  return {
    catalog: createCatalog(envelope.meta, {
      franchises,
      editions,
      sets,
      rarities,
      characters,
      identities,
      printings,
      demoSeed,
    }),
    issues,
    stats,
  };
}

/** Candidate matches only: the collector confirms before anything is added. */
export function searchCatalogIn(
  catalog: Catalog,
  query: string,
  filters: CatalogSearchFilters,
  inventory: Record<string, InventoryEntry>,
): { printings: Printing[]; sets: SetRecord[] } {
  const normalized = normalizeQuery(query);
  const compact = compactCode(query);

  const matchedPrintings: Printing[] = [];
  for (const indexed of catalog.index.printings) {
    const { printing, haystack } = indexed;
    if (filters.language !== 'all' && printing.language !== filters.language) continue;

    const quantity = inventory[printing.id]?.quantity ?? 0;
    if (filters.ownership === 'owned' && quantity === 0) continue;
    if (filters.ownership === 'missing' && quantity > 0) continue;
    if (filters.ownership === 'duplicates' && quantity < 2) continue;

    if (normalized !== '') {
      const codeHit = compact.length > 0 && indexed.compactCode.includes(compact);
      const textHit = haystack.some((value) => value.includes(normalized));
      if (!codeHit && !textHit) continue;
    }
    matchedPrintings.push(printing);
  }

  const matchedSets = catalog.index.sets.flatMap(({ set, haystack }) =>
    normalized === '' || haystack.some((value) => value.includes(normalized)) ? [set] : [],
  );

  return {
    printings: sortPrintings(matchedPrintings, filters.sort, catalog.rarityOrder),
    sets: matchedSets,
  };
}

