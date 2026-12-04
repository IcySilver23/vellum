import { useCallback } from 'react';

import { useCollection } from '@/features/collection/CollectionProvider';
import { useToast } from '@/features/feedback/ToastProvider';

/**
 * Removing the last copy is the one destructive quantity edit, so every screen
 * offers the same undo instead of re-implementing the toast.
 */
export function useRemoveWithUndo() {
  const { state, setQuantity } = useCollection();
  const { showToast } = useToast();

  return useCallback(
    (printingId: string, name: string) => {
      const previous = state.inventory[printingId]?.quantity ?? 0;
      setQuantity(printingId, 0);
      if (previous > 0) {
        showToast({
          message: `${name} removed from your collection`,
          actionLabel: 'Undo',
          onAction: () => setQuantity(printingId, previous),
        });
      }
    },
    [state.inventory, setQuantity, showToast],
  );
}
