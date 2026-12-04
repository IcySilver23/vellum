import { Platform, useWindowDimensions } from 'react-native';

import { layout } from '@/theme/tokens';

/**
 * The margin the centred content leaves before the floating pill fits: it is
 * 115 px wide and sits 16 px from the edge, so 150 px leaves it clear of a row.
 */
const FLOATING_PILL_MARGIN = 150;

type Listener = () => void;
const listeners = new Set<Listener>();

/** Opens the web jump palette from anywhere that can see it. */
export function openJumpPalette() {
  for (const listener of listeners) listener();
}

/** Lets the palette, mounted once in the root layout, hear those requests. */
export function subscribeJumpPalette(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * One visible entry point at a time, web only: the floating pill where a wide
 * window leaves margin for it, and the Explore header chip where it does not.
 */
export function useJumpEntry() {
  const { width } = useWindowDimensions();
  const margin = (width - Math.min(width, layout.maxContentWidth)) / 2;
  const web = Platform.OS === 'web';
  const floating = margin >= FLOATING_PILL_MARGIN;
  // `narrow` is the header chip's side of the rule: no margin, so no pill.
  return { web, floating, narrow: web && !floating };
}
