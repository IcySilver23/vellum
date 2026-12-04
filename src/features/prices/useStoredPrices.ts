import { useEffect, useState } from 'react';

import { matchPriceGuide } from '@/domain/pricecharting';
import { setPrintings } from '@/repositories/catalogRepository';
import { deviceStorage } from '@/repositories/deviceStorage';

import { parseStored, storageKey } from './storedGuide';

export interface StoredPriceValue {
  cents: number;
  /** The day the guide the value came from was read. */
  checkedAt: string;
}

/**
 * The values the device already keeps, by printing id, for the sets it is given,
 * so a caller can pass only the sets whose rows it will show.
 *
 * It only reads the copy of a guide the card page stored: it never fetches a
 * page, never refreshes a stale one and never writes, so opening a screen cannot
 * start a PriceCharting read of its own. A set the card page never stored shows
 * nothing, and a printing its guide leaves unpriced has no value here either.
 */
export function useStoredPrices(setIds: string[]): ReadonlyMap<string, StoredPriceValue> {
  const [values, setValues] = useState<ReadonlyMap<string, StoredPriceValue>>(() => new Map());
  // The joined ids stand in for the list, so a new array of the same ids does
  // not re-read the guides.
  const key = setIds.join('|');

  useEffect(() => {
    let cancelled = false;
    const ids = key.length === 0 ? [] : key.split('|');
    (async () => {
      const next = new Map<string, StoredPriceValue>();
      for (const setId of ids) {
        const stored = parseStored(
          await deviceStorage.getItem(storageKey(setId)).catch(() => null),
        );
        if (!stored) continue;
        const match = matchPriceGuide(setPrintings(setId), stored.entries);
        for (const [printingId, cents] of match.prices) {
          next.set(printingId, { cents, checkedAt: stored.fetchedAt });
        }
      }
      if (!cancelled) setValues(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [key]);

  return values;
}
