import Constants from 'expo-constants';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { SOLD_WINDOW_DAYS } from '@/domain/soldListings';
import {
  parseStoredSales,
  salesOf,
  salesStorageKey,
  type StoredSoldListings,
} from '@/features/prices/storedSales';
import { deviceStorage } from '@/repositories/deviceStorage';

export type SoldCheckProblem = 'no-key' | 'unauthorized' | 'rate-limited' | 'unreachable' | 'invalid';

export interface SoldPrices {
  /** The copy on the device, or null when this printing has not been checked. */
  stored: StoredSoldListings | null;
  /** False while the device copy is still being read. */
  ready: boolean;
  checking: boolean;
  /** Why the last check failed; a stored copy stays on screen beside it. */
  problem: SoldCheckProblem | null;
  check(): void;
}

/**
 * The route lives on the dev server. Web reads it relative to the page origin;
 * a native build reads it from the host that served the bundle, because a phone
 * has no page origin to be relative to.
 */
function soldUrl(printingId: string, refresh: boolean): string {
  const query = `printing=${encodeURIComponent(printingId)}${refresh ? '&refresh=1' : ''}`;
  if (Platform.OS === 'web') return `/api/sold?${query}`;
  const host = Constants.expoConfig?.hostUri;
  return host ? `http://${host}/api/sold?${query}` : `/api/sold?${query}`;
}

const PROBLEMS: SoldCheckProblem[] = ['no-key', 'unauthorized', 'rate-limited', 'unreachable', 'invalid'];

function problemOf(value: unknown): SoldCheckProblem {
  return PROBLEMS.includes(value as SoldCheckProblem)
    ? (value as SoldCheckProblem)
    : 'unreachable';
}

/**
 * Sold listings for one printing. Opening a card reads only what the device
 * already keeps; a request is made only when the collector taps the check
 * button, because each one spends the free plan's monthly allowance. A check
 * that finds no sale is stored like one that finds several, and a failed check
 * keeps the copy already stored instead of dropping it.
 */
export function useSoldPrices(printingId: string): SoldPrices {
  const [storedFor, setStoredFor] = useState<{
    printingId: string;
    value: StoredSoldListings | null;
  } | null>(null);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [problemFor, setProblemFor] = useState<{
    printingId: string;
    problem: SoldCheckProblem;
  } | null>(null);

  const ready = storedFor?.printingId === printingId;
  const stored = ready ? storedFor.value : null;
  const checking = checkingId === printingId;
  const problem = problemFor?.printingId === printingId ? problemFor.problem : null;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const parsed = parseStoredSales(
        await deviceStorage.getItem(salesStorageKey(printingId)).catch(() => null),
      );
      if (!cancelled) setStoredFor({ printingId, value: parsed });
    })();
    return () => {
      cancelled = true;
    };
  }, [printingId]);

  const check = useCallback(() => {
    if (!printingId) return;
    const target = printingId;
    setCheckingId(target);
    setProblemFor((current) => (current?.printingId === target ? null : current));

    void (async () => {
      try {
        const response = await fetch(soldUrl(target, true));
        let body: Record<string, unknown> = {};
        try {
          body = (await response.json()) as Record<string, unknown>;
        } catch {
          body = {};
        }

        if (response.ok && body.status === 'ok' && typeof body.fetchedAt === 'string') {
          const next: StoredSoldListings = {
            fetchedAt: body.fetchedAt,
            windowDays:
              typeof body.windowDays === 'number' && Number.isFinite(body.windowDays)
                ? body.windowDays
                : SOLD_WINDOW_DAYS,
            items: salesOf(body.items),
          };
          setStoredFor({ printingId: target, value: next });
          setProblemFor((current) => (current?.printingId === target ? null : current));
          deviceStorage.setItem(salesStorageKey(target), JSON.stringify(next)).catch(() => {
            // A storage failure only costs the next visit its first paint.
          });
        } else {
          setProblemFor({ printingId: target, problem: problemOf(body.status) });
        }
      } catch {
        setProblemFor({ printingId: target, problem: 'unreachable' });
      } finally {
        setCheckingId((current) => (current === target ? null : current));
      }
    })();
  }, [printingId]);

  return { stored, ready, checking, problem, check };
}
