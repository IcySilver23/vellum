import type { ThemePreference } from '@/theme/tokens';

export type Language = 'en' | 'zh';
export type Finish = 'standard' | 'foil';
/** The two lines a franchise's checklist is split into, as Shimmer splits its own. */
export type CatalogLine = 'collectible' | 'tcg';
export type CardCondition = 'NM' | 'LP' | 'MP' | 'HP';
export type DatePrecision = 'day' | 'month' | 'year' | 'none';
export type OwnershipFilter = 'all' | 'owned' | 'missing' | 'wishlist' | 'duplicates';
export type SortKey = 'code' | 'name' | 'rarity' | 'price';
/** How a dataset row is labelled; verified rows are marked `published`. */
export type SetStatus = 'demo' | 'synthetic' | 'published';

export interface Franchise {
  id: string;
  name: string;
  demo: true;
}

export interface Edition {
  id: string;
  franchiseId: string;
  name: string;
  /** Which line the edition sits on; screens read this, never the subtitle. */
  line: CatalogLine;
  subtitle: string;
  description: string;
  demo: true;
}

/**
 * A set is one printed release in a single language/region. A release date can be
 * unknown; `datePrecision` records how precise the known value is.
 */
export interface SetRecord {
  id: string;
  editionId: string;
  name: string;
  waveLabel: string;
  region: string;
  language: Language;
  releaseDate: string | null;
  datePrecision: DatePrecision;
  status: SetStatus;
  /** What the set is, in the words of its source; never a marketing guess. */
  description: string;
  /** Official number of card types, when a source states one; not a card list. */
  cardCount: number | null;
}

export interface Rarity {
  id: string;
  code: string;
  label: string;
  description: string;
  scopeId: string;
}

export interface CharacterRecord {
  id: string;
  franchiseId: string;
  name: string;
  aliases: string[];
}

/** The card itself, independent of the language/region/finish it was printed in. */
export interface CardIdentity {
  id: string;
  franchiseId: string;
  name: string;
  characterIds: string[];
  aliases: string[];
}

export interface Printing {
  id: string;
  identityId: string;
  setId: string;
  code: string;
  name: string;
  rarityId: string;
  language: Language;
  region: string;
  finish: Finish;
  variantLabel: string | null;
  /** Dataset rows carry no image URLs; bundled thumbnails live in `@/domain/artwork`. */
  frontImage: null;
  backImage: null;
  sourceId: string;
}

export interface InventoryEntry {
  printingId: string;
  quantity: number;
  condition: CardCondition;
  updatedAt: string;
}

export interface WishlistEntry {
  printingId: string;
  priority: 1 | 2 | 3;
  addedAt: string;
}

/** A sealed product the collector owns; separate from the cards inside it. */
export interface SealedEntry {
  productId: string;
  quantity: number;
  updatedAt: string;
}

export interface Binder {
  id: string;
  name: string;
  /** Ownership is tracked separately; a binder only records which printings belong to it. */
  printingIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Preferences {
  theme: ThemePreference;
  language: Language;
  franchiseId: string;
}

export interface PersistedState {
  version: number;
  onboardingComplete: boolean;
  preferences: Preferences;
  inventory: Record<string, InventoryEntry>;
  wishlist: Record<string, WishlistEntry>;
  binders: Record<string, Binder>;
  /** Sealed boxes on hand, keyed by product; separate from card inventory. */
  sealed: Record<string, SealedEntry>;
  /** Sealed boxes wanted, keyed by product with the date it was added. */
  sealedWishlist: Record<string, string>;
  recentSearches: string[];
}

export interface SetProgress {
  setId: string;
  owned: number;
  total: number;
  percent: number;
}

/** A series' progress: every set it holds counted together. */
export interface SeriesProgress {
  owned: number;
  total: number;
  percent: number;
}

export interface CollectionSummary {
  totalCards: number;
  uniquePrintings: number;
  duplicateCopies: number;
  setCount: number;
}
