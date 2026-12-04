import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  createBinder as createBinderInState,
  deleteBinder as deleteBinderInState,
  toggleBinderPrinting as toggleBinderPrintingInState,
} from '@/domain/binders';
import {
  markPrintingsOwned as markPrintingsOwnedInState,
  unmarkPrintingsOwned as unmarkPrintingsOwnedInState,
  setCondition as setConditionInState,
  setQuantity as setQuantityInState,
  toggleWishlist as toggleWishlistInState,
  wishlistPrintings as wishlistPrintingsInState,
} from '@/domain/collection';
import {
  setSealedQuantity as setSealedQuantityInState,
  toggleSealedWishlist as toggleSealedWishlistInState,
} from '@/domain/sealed';
import type {
  CardCondition,
  InventoryEntry,
  PersistedState,
  Preferences,
} from '@/domain/types';
import { deviceStorage } from '@/repositories/deviceStorage';
import {
  createDemoState,
  loadPersistedState,
  savePersistedState,
  MAX_RECENT_SEARCHES,
  type KeyValueStorage,
} from '@/repositories/persistence';

interface CollectionContextValue {
  hydrated: boolean;
  state: PersistedState;
  preferences: Preferences;
  quantityFor(printingId: string): number;
  entryFor(printingId: string): InventoryEntry | undefined;
  isWishlisted(printingId: string): boolean;
  setQuantity(printingId: string, quantity: number, condition?: CardCondition): void;
  /** One state write for a whole set, so a bulk mark saves once. */
  markOwned(printingIds: string[]): void;
  /** One state write that takes back the entries a bulk mark added. */
  unmarkOwned(printingIds: string[]): void;
  updateCondition(printingId: string, condition: CardCondition): void;
  toggleWishlist(printingId: string): void;
  /** Add a whole batch to the wishlist in one state write. */
  wishlistAll(printingIds: string[]): void;
  createBinder(name: string): void;
  deleteBinder(binderId: string): void;
  toggleBinderPrinting(binderId: string, printingId: string): void;
  /** Sealed boxes are tracked separately from the cards inside them. */
  sealedQuantityFor(productId: string): number;
  setSealedQuantity(productId: string, quantity: number): void;
  isSealedWishlisted(productId: string): boolean;
  toggleSealedWishlist(productId: string): void;
  updatePreferences(patch: Partial<Preferences>): void;
  completeOnboarding(): void;
  addRecentSearch(query: string): void;
  clearRecentSearches(): void;
  resetDemoData(): void;
}

const CollectionContext = createContext<CollectionContextValue | null>(null);

export function CollectionProvider({
  children,
  storage = deviceStorage,
}: {
  children: ReactNode;
  storage?: KeyValueStorage;
}) {
  const [state, setState] = useState<PersistedState>(() => createDemoState());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    loadPersistedState(storage)
      .then((loaded) => {
        if (!active) return;
        setState(loaded);
        setHydrated(true);
      })
      .catch(() => {
        if (!active) return;
        setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, [storage]);

  useEffect(() => {
    if (!hydrated) return;
    savePersistedState(storage, state).catch(() => {
      // Storage failures stay silent for the collector; the next edit retries.
    });
  }, [hydrated, state, storage]);

  const setQuantity = useCallback(
    (printingId: string, quantity: number, condition?: CardCondition) => {
      setState((current) =>
        setQuantityInState(current, printingId, quantity, {
          now: new Date().toISOString(),
          condition,
        }),
      );
    },
    [],
  );

  const markOwned = useCallback((printingIds: string[]) => {
    setState((current) =>
      markPrintingsOwnedInState(current, printingIds, new Date().toISOString()),
    );
  }, []);

  const unmarkOwned = useCallback((printingIds: string[]) => {
    setState((current) => unmarkPrintingsOwnedInState(current, printingIds));
  }, []);

  const updateCondition = useCallback((printingId: string, condition: CardCondition) => {
    setState((current) =>
      setConditionInState(current, printingId, condition, new Date().toISOString()),
    );
  }, []);

  const wishlistAll = useCallback((printingIds: string[]) => {
    setState((current) =>
      wishlistPrintingsInState(current, printingIds, new Date().toISOString()),
    );
  }, []);

  const toggleWishlist = useCallback((printingId: string) => {
    setState((current) =>
      toggleWishlistInState(current, printingId, new Date().toISOString()),
    );
  }, []);

  const createBinder = useCallback((name: string) => {
    setState((current) => createBinderInState(current, name, new Date().toISOString()));
  }, []);

  const deleteBinder = useCallback((binderId: string) => {
    setState((current) => deleteBinderInState(current, binderId));
  }, []);

  const toggleBinderPrinting = useCallback((binderId: string, printingId: string) => {
    setState((current) =>
      toggleBinderPrintingInState(current, binderId, printingId, new Date().toISOString()),
    );
  }, []);

  const setSealedQuantity = useCallback((productId: string, quantity: number) => {
    setState((current) =>
      setSealedQuantityInState(current, productId, quantity, new Date().toISOString()),
    );
  }, []);

  const toggleSealedWishlist = useCallback((productId: string) => {
    setState((current) =>
      toggleSealedWishlistInState(current, productId, new Date().toISOString()),
    );
  }, []);

  const updatePreferences = useCallback((patch: Partial<Preferences>) => {
    setState((current) => ({
      ...current,
      preferences: { ...current.preferences, ...patch },
    }));
  }, []);

  const completeOnboarding = useCallback(() => {
    setState((current) => ({ ...current, onboardingComplete: true }));
  }, []);

  const addRecentSearch = useCallback((query: string) => {
    const trimmed = query.trim();
    if (trimmed.length === 0) return;
    setState((current) => {
      const deduped = current.recentSearches.filter(
        (item) => item.toLowerCase() !== trimmed.toLowerCase(),
      );
      return {
        ...current,
        recentSearches: [trimmed, ...deduped].slice(0, MAX_RECENT_SEARCHES),
      };
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setState((current) => ({ ...current, recentSearches: [] }));
  }, []);

  const resetDemoData = useCallback(() => {
    // Resetting inventory must not send the collector back through onboarding or
    // discard their appearance/language choices.
    setState((current) => ({
      ...createDemoState(),
      onboardingComplete: current.onboardingComplete,
      preferences: current.preferences,
    }));
  }, []);

  const value = useMemo<CollectionContextValue>(
    () => ({
      hydrated,
      state,
      preferences: state.preferences,
      quantityFor: (printingId) => state.inventory[printingId]?.quantity ?? 0,
      entryFor: (printingId) => state.inventory[printingId],
      isWishlisted: (printingId) => Boolean(state.wishlist[printingId]),
      setQuantity,
      markOwned,
      unmarkOwned,
      updateCondition,
      toggleWishlist,
      wishlistAll,
      createBinder,
      deleteBinder,
      toggleBinderPrinting,
      sealedQuantityFor: (productId) => state.sealed[productId]?.quantity ?? 0,
      setSealedQuantity,
      isSealedWishlisted: (productId) => Boolean(state.sealedWishlist[productId]),
      toggleSealedWishlist,
      updatePreferences,
      completeOnboarding,
      addRecentSearch,
      clearRecentSearches,
      resetDemoData,
    }),
    [
      hydrated,
      state,
      setQuantity,
      markOwned,
      unmarkOwned,
      updateCondition,
      toggleWishlist,
      wishlistAll,
      createBinder,
      deleteBinder,
      toggleBinderPrinting,
      setSealedQuantity,
      toggleSealedWishlist,
      updatePreferences,
      completeOnboarding,
      addRecentSearch,
      clearRecentSearches,
      resetDemoData,
    ],
  );

  return <CollectionContext.Provider value={value}>{children}</CollectionContext.Provider>;
}

export function useCollection(): CollectionContextValue {
  const context = useContext(CollectionContext);
  if (!context) {
    throw new Error('useCollection must be used inside CollectionProvider');
  }
  return context;
}

