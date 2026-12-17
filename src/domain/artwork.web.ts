/**
 * Web artwork is served from the root `public` directory, not bundled.
 *
 * Metro turns every `require()` of a photo into a module, so the native
 * registry in `artwork.ts` would put every bundled photo into each web
 * route's bundle and into the server render, where every menu re-walked them.
 * Expo serves `public/` at the root URL in development and copies it into
 * `dist` on export, so this module only names the files already on disk.
 */
import type { ImageSourcePropType } from 'react-native';

import { webPath } from '@/domain/webPath';
import rawManifest from '../../public/artwork/manifest.json';

// The JSON import narrows to its literal keys; the app looks ids up at runtime.
const manifest = rawManifest as {
  cards: Record<string, string>;
  backs: Record<string, string>;
  standInBacks: string[];
  sets: Record<string, string>;
};

// One cached source per file: `Artwork` compares the source object to know
// when a photo has loaded, so a new object on every render would keep the
// skeleton up forever.
const sources = new Map<string, ImageSourcePropType>();
const standInBacks = new Set(manifest.standInBacks);

function sourceFor(file: string | undefined): ImageSourcePropType | undefined {
  if (!file) return undefined;
  const uri = webPath(`artwork/${file}`);
  const cached = sources.get(uri);
  if (cached) return cached;
  const source: ImageSourcePropType = { uri };
  sources.set(uri, source);
  return source;
}

export function cardArtSource(printingId: string): ImageSourcePropType | undefined {
  return sourceFor(manifest.cards[printingId]);
}

export function cardBackArtSource(printingId: string): ImageSourcePropType | undefined {
  return sourceFor(manifest.backs[printingId]);
}

export function isStandInBack(printingId: string): boolean {
  return standInBacks.has(printingId);
}

export function setArtSource(setId: string): ImageSourcePropType | undefined {
  return sourceFor(manifest.sets[setId]);
}
