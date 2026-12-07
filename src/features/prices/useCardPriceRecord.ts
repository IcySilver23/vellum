import { useCallback, useEffect, useState } from 'react';

import {
  cardPriceKey,
  sanitizeCardPriceRecord,
  type CardPriceRecord,
} from '@/domain/cardPriceRecord';
import { deviceStorage } from '@/repositories/deviceStorage';

/**
 * The price record for one printing. It lives under its own storage key rather
 * than in the collection document, so a price never changes an ownership count
 * and a corrupt record can only lose that one printing's note. Saving is
 * optimistic: the panel shows what was typed even if the device write fails.
 */
export function useCardPriceRecord(printingId: string) {
  const [record, setRecord] = useState<CardPriceRecord | null>(null);
  // Readiness follows the key that was loaded, so a different printing starts
  // out unready without a state write inside the effect.
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const ready = loadedKey === printingId;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const raw = await deviceStorage.getItem(cardPriceKey(printingId)).catch(() => null);
      if (cancelled) return;
      let parsed: unknown = null;
      if (raw) {
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = null;
        }
      }
      setRecord(sanitizeCardPriceRecord(parsed));
      setLoadedKey(printingId);
    })();
    return () => {
      cancelled = true;
    };
  }, [printingId]);

  const save = useCallback(
    async (next: CardPriceRecord | null) => {
      setRecord(next);
      try {
        if (next) {
          await deviceStorage.setItem(cardPriceKey(printingId), JSON.stringify(next));
        } else {
          await deviceStorage.removeItem(cardPriceKey(printingId));
        }
      } catch {
        // A failed write leaves the record on screen for this visit only.
      }
    },
    [printingId],
  );

  return { record, ready, save };
}
