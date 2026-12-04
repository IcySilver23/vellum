import { Animated, Easing, Platform } from 'react-native';

/** The placeholder sweep: one band across the frame, once per 1.2s. */
export const SKELETON_SWEEP = { durationMs: 1200, band: 0.55 } as const;
/** The holo pill: a pass, then a long still hold, inside a ten-second cycle. */
export const HOLO_DRIFT = { passMs: 3400, holdMs: 6600, band: 0.4 } as const;
/** One pass of light across a card when a copy is added. */
export const CARD_SHIMMER = { durationMs: 700, band: 0.5 } as const;

/** React Native Web has no native driver for these values. */
const useNativeDriver = Platform.OS !== 'web';

/** Whole pixels of the travelling band; 0 until the view has been measured. */
export function bandWidth(share: number, width: number): number {
  if (!(width > 0)) return 0;
  return Math.round(width * share);
}

/** A band travels from off the left edge to fully past the right edge. */
export function bandTravel(band: number, width: number): [number, number] {
  return [-band, width];
}

/**
 * Nothing moves under reduced motion, and an unmeasured band has nowhere to
 * travel. The components use this for the animation and for drawing the band,
 * so the two can never disagree.
 */
export function motionAllowed(reducedMotion: boolean, band: number): boolean {
  return !reducedMotion && band > 0;
}

/**
 * Every skeleton shares one timeline, so its loop is built once for the whole
 * screen. Returns null under reduced motion: no loop is created at all.
 */
export function startSkeletonSweep(
  value: Animated.Value,
  reducedMotion: boolean,
): Animated.CompositeAnimation | null {
  if (reducedMotion) return null;
  return Animated.loop(
    Animated.timing(value, {
      toValue: 1,
      duration: SKELETON_SWEEP.durationMs,
      easing: Easing.linear,
      useNativeDriver,
    }),
  );
}

/** The holo pill's slow drift, or null under reduced motion. */
export function startHoloDrift(
  value: Animated.Value,
  reducedMotion: boolean,
): Animated.CompositeAnimation | null {
  if (reducedMotion) return null;
  return Animated.loop(
    Animated.sequence([
      Animated.timing(value, {
        toValue: 1,
        duration: HOLO_DRIFT.passMs,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver,
      }),
      Animated.delay(HOLO_DRIFT.holdMs),
    ]),
  );
}

/**
 * The one-shot pass across a just-added card. It needs a reason to play (an
 * add) and returns null under reduced motion.
 */
export function startCardShimmer(
  value: Animated.Value,
  run: number,
  reducedMotion: boolean,
): Animated.CompositeAnimation | null {
  if (run <= 0 || reducedMotion) return null;
  return Animated.timing(value, {
    toValue: 1,
    duration: CARD_SHIMMER.durationMs,
    easing: Easing.inOut(Easing.cubic),
    useNativeDriver,
  });
}
