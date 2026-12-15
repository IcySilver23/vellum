import Constants from 'expo-constants';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { siteAssetUrl, staticRelease } from '@/features/release/siteMode';
import { deviceStorage } from '@/repositories/deviceStorage';

import {
  entriesOf,
  parseStored,
  STALE_MS,
  storageKey,
  type StoredPriceGuide,
} from './storedGuide';

export type { StoredPriceGuide } from './storedGuide';

export type SetPricesStatus = 'loading' | 'ready' | 'unavailable';

export interface SetPrices {
  status: SetPricesStatus;
  /** The last guide read; a failed read keeps it rather than dropping it. */
  guide: StoredPriceGuide | null;
  checking: boolean;
  refresh(): void;
}

/**
 * The route lives on the dev server. Web reads it relative to the page origin;
 * a native build reads it from the host that served the bundle, because a phone
 * has no page origin to be relative to.
 */
function pricesUrl(setId: string, refresh: boolean): string {
  // The static site reads the guide snapshot built with the site. Dev and
  // native builds still ask the app's own route, which reads PriceCharting live.
  if (staticRelease()) return siteAssetUrl(`price-guides/${encodeURIComponent(setId)}.json`);
  const query = `set=${encodeURIComponent(setId)}${refresh ? '&refresh=1' : ''}`;
  if (Platform.OS === 'web') return `/api/prices?${query}`;
  const host = Constants.expoConfig?.hostUri;
  return host ? `http://${host}/api/prices?${query}` : `/api/prices?${query}`;
}

async function readGuide(setId: string, refresh: boolean): Promise<StoredPriceGuide | null> {
  const response = await fetch(pricesUrl(setId, refresh));
  if (!response.ok) return null;
  const body = (await response.json()) as {
    status?: unknown;
    fetchedAt?: unknown;
    entries?: unknown;
  };
  if (body.status !== 'ok') return null;
  const entries = entriesOf(body.entries);
  if (entries.length === 0) return null;
  return {
    fetchedAt:
      typeof body.fetchedAt === 'string' ? body.fetchedAt : new Date().toISOString(),
    entries,
  };
}

/**
 * The guide for one set, from the copy the device keeps. A stale copy is read
 * again in the background, and a page that fails keeps the last copy instead of
 * losing it; a read that never succeeded leaves the site unavailable rather
 * than showing a zero.
 */
export function useSetPrices(setId: string, slug: string | null): SetPrices {
  const [guide, setGuide] = useState<StoredPriceGuide | null>(null);
  const [failed, setFailed] = useState(false);
  const [checking, setChecking] = useState(false);
  const active = useRef(true);

  const load = useCallback(
    async (refresh: boolean) => {
      if (refresh) setChecking(true);
      try {
        const next = await readGuide(setId, refresh);
        if (!active.current) return;
        if (next) {
          setGuide(next);
          setFailed(false);
          deviceStorage.setItem(storageKey(setId), JSON.stringify(next)).catch(() => {
            // A storage failure only costs the next visit its first paint.
          });
        } else {
          setFailed(true);
        }
      } catch {
        if (active.current) setFailed(true);
      } finally {
        if (refresh && active.current) setChecking(false);
      }
    },
    [setId],
  );

  useEffect(() => {
    active.current = true;
    if (!setId || !slug) {
      // A screen without a guide shows nothing, so there is nothing to load.
      return () => {
        active.current = false;
      };
    }

    let cancelled = false;
    (async () => {
      const stored = parseStored(
        await deviceStorage.getItem(storageKey(setId)).catch(() => null),
      );
      if (cancelled || !active.current) return;
      if (stored) {
        setGuide(stored);
        setFailed(false);
      }
      const age = stored ? Date.now() - Date.parse(stored.fetchedAt) : Number.POSITIVE_INFINITY;
      if (!stored || !Number.isFinite(age) || age > STALE_MS) {
        await load(false);
      }
    })();

    return () => {
      cancelled = true;
      active.current = false;
    };
  }, [setId, slug, load]);

  const refresh = useCallback(() => {
    if (!setId || !slug) return;
    void load(true);
  }, [load, setId, slug]);

  const status: SetPricesStatus = guide
    ? 'ready'
    : failed
      ? 'unavailable'
      : 'loading';

  return { status, guide, checking, refresh };
}
