import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { layout } from '@/theme/tokens';

const subscribeToHydration = () => () => {};

function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
}

/**
 * True on a wide web browser window. Native builds keep the phone and tablet
 * layout. The web export waits for hydration so the server and client trees
 * agree on the first render.
 */
export function useDesktopLayout(): boolean {
  const { width } = useWindowDimensions();
  const hydrated = useHydrated();
  return Platform.OS === 'web' && hydrated && width >= layout.desktopBreakpoint;
}

/** Content width inside the wide desktop layout, with the sidebar and gutters removed. */
export function desktopContentWidth(windowWidth: number): number {
  return Math.max(
    0,
    Math.min(windowWidth - layout.desktopSidebarWidth, layout.desktopMaxContentWidth) -
      layout.desktopGutter * 2,
  );
}
