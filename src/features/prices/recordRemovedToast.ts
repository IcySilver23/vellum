import type { ToastOptions } from '@/features/feedback/ToastProvider';

/**
 * The message both record surfaces show after a removal. Undo writes the record
 * back, and the window is long enough to notice and reach after a mistap.
 */
export function recordRemovedToast(label: string, onUndo: () => void): ToastOptions {
  return {
    message: `Removed your note for ${label}`,
    actionLabel: 'Undo',
    onAction: onUndo,
    durationMs: 8000,
  };
}
