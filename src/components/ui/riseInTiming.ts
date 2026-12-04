/**
 * The teardown's rise-in: a grid row lifts 14px into place once, over 350ms,
 * each one 40ms after the one before it. It is an entrance, never a loop.
 */
export const RISE = {
  distance: 14,
  duration: 350,
  stagger: 40,
  /** A long list stops staggering here rather than waiting seconds to appear. */
  maxSteps: 8,
} as const;

/** How long a row waits before it rises; reduced motion never waits. */
export function riseDelay(index: number, reducedMotion: boolean): number {
  if (reducedMotion) return 0;
  return Math.min(Math.max(index, 0), RISE.maxSteps) * RISE.stagger;
}

/** A hidden tab has no frames, so a row there must be drawn at rest instead. */
export function shouldRise(reducedMotion: boolean, pageVisible: boolean): boolean {
  return !reducedMotion && pageVisible;
}
