import { useCallback } from 'react';

import { useCollection } from '@/features/collection/CollectionProvider';
import { useToast } from '@/features/feedback/ToastProvider';

/**
 * Bulk marks are one tap away from being wrong, so the master-set and per-tier
 * actions offer the same undo the single-card removals do. Undo takes back only
 * the entries this action created, so copies owned before it stay put.
 */
export function useOwnWithUndo() {
  const { state, markOwned, unmarkOwned } = useCollection();
  const { showToast } = useToast();

  return useCallback(
    (printingIds: string[], label?: string) => {
      const added = printingIds.filter(
        (printingId) => (state.inventory[printingId]?.quantity ?? 0) === 0,
      );
      if (added.length === 0) return;

      markOwned(printingIds);
      showToast({
        message: `${added.length}${label ? ` ${label}` : ''} ${
          added.length === 1 ? 'printing' : 'printings'
        } marked owned`,
        actionLabel: 'Undo',
        onAction: () => unmarkOwned(added),
      });
    },
    [state.inventory, markOwned, unmarkOwned, showToast],
  );
}
