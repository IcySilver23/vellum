import type { Binder, PersistedState } from '@/domain/types';

export const MAX_BINDERS = 20;
export const MAX_BINDER_NAME_LENGTH = 40;

/** Creation order, oldest first. Binders are a shelf, not a feed. */
export function sortBinders(binders: Record<string, Binder>): Binder[] {
  return Object.values(binders).sort((a, b) => {
    if (a.createdAt !== b.createdAt) return a.createdAt.localeCompare(b.createdAt);
    return a.id.localeCompare(b.id);
  });
}

export function cleanBinderName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').slice(0, MAX_BINDER_NAME_LENGTH);
}

function nextBinderId(binders: Record<string, Binder>): string {
  let index = 1;
  while (binders[`binder-${index}`]) index += 1;
  return `binder-${index}`;
}

/** A blank name or a full shelf leaves the state untouched, so the UI can stay simple. */
export function createBinder(
  state: PersistedState,
  name: string,
  now: string,
): PersistedState {
  const clean = cleanBinderName(name);
  if (!clean) return state;
  if (Object.keys(state.binders).length >= MAX_BINDERS) return state;

  const id = nextBinderId(state.binders);
  const binder: Binder = {
    id,
    name: clean,
    printingIds: [],
    createdAt: now,
    updatedAt: now,
  };
  return { ...state, binders: { ...state.binders, [id]: binder } };
}

export function deleteBinder(state: PersistedState, binderId: string): PersistedState {
  if (!state.binders[binderId]) return state;
  const binders = { ...state.binders };
  delete binders[binderId];
  return { ...state, binders };
}

/** Membership only: removing from a binder never changes the quantity owned. */
export function toggleBinderPrinting(
  state: PersistedState,
  binderId: string,
  printingId: string,
  now: string,
): PersistedState {
  const binder = state.binders[binderId];
  if (!binder) return state;

  const printingIds = binder.printingIds.includes(printingId)
    ? binder.printingIds.filter((id) => id !== printingId)
    : [...binder.printingIds, printingId];

  return {
    ...state,
    binders: { ...state.binders, [binderId]: { ...binder, printingIds, updatedAt: now } },
  };
}
