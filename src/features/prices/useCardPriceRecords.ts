import { useCallback, useState } from 'react';

import {
  cardPriceKey,
  collectCardPriceRecords,
  isCardPriceKey,
  type CardPriceRecord,
  type PrintingPriceRecord,
} from '@/domain/cardPriceRecord';
import { deviceStorage } from '@/repositories/deviceStorage';

/**
 * Every price record stored on the device, newest note first. It reads the
 * per-printing keys and never touches the collection document, so a record can
 * appear here without changing an ownership count or a set estimate. Removing
 * updates the list immediately and writes the deletion after.
 */
export function useCardPriceRecords() {
  const [entries, setEntries] = useState<PrintingPriceRecord[]>([]);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    const keys = (await deviceStorage.getAllKeys().catch(() => [])).filter(isCardPriceKey);
    const values = await Promise.all(
      keys.map((key) => deviceStorage.getItem(key).catch(() => null)),
    );
    setEntries(
      collectCardPriceRecords(keys.map((key, index) => ({ key, value: values[index] ?? null }))),
    );
    setReady(true);
  }, []);

  const remove = useCallback(async (printingId: string) => {
    setEntries((current) => current.filter((entry) => entry.printingId !== printingId));
    await deviceStorage.removeItem(cardPriceKey(printingId)).catch(() => undefined);
  }, []);

  /** Puts a removed record back exactly as it was, for the toast's Undo. */
  const restore = useCallback(
    async (printingId: string, record: CardPriceRecord) => {
      await deviceStorage
        .setItem(cardPriceKey(printingId), JSON.stringify(record))
        .catch(() => undefined);
      await load();
    },
    [load],
  );

  return { entries, ready, load, remove, restore };
}
