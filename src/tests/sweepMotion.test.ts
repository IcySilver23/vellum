import { Animated } from 'react-native';

import {
  CARD_SHIMMER,
  HOLO_DRIFT,
  SKELETON_SWEEP,
  bandTravel,
  bandWidth,
  motionAllowed,
  startCardShimmer,
  startHoloDrift,
  startSkeletonSweep,
} from '@/components/ui/sweepMotion';

describe('sweep motion', () => {
  describe('with reduced motion forced on', () => {
    it('draws no moving band for the skeleton, the holo pill or the shimmer', () => {
      // The same guard decides the animation and whether the band renders, so
      // these are the widths each one would have had on screen.
      expect(motionAllowed(true, bandWidth(SKELETON_SWEEP.band, 250))).toBe(false);
      expect(motionAllowed(true, bandWidth(HOLO_DRIFT.band, 322))).toBe(false);
      expect(motionAllowed(true, bandWidth(CARD_SHIMMER.band, 250))).toBe(false);
    });

    it('starts no skeleton sweep and no holo drift', () => {
      const value = new Animated.Value(0);
      expect(startSkeletonSweep(value, true)).toBeNull();
      expect(startHoloDrift(value, true)).toBeNull();
    });

    it('starts no shimmer, even after a card has been added', () => {
      const value = new Animated.Value(0);
      expect(startCardShimmer(value, 3, true)).toBeNull();
    });

    it('creates no loop at all', () => {
      const loop = jest.spyOn(Animated, 'loop');
      const value = new Animated.Value(0);
      startSkeletonSweep(value, true);
      startHoloDrift(value, true);
      expect(loop).not.toHaveBeenCalled();
      loop.mockRestore();
    });
  });

  describe('with motion allowed', () => {
    it('loops the skeleton sweep and the holo drift once each, not once per tile', () => {
      const loop = jest.spyOn(Animated, 'loop');
      const value = new Animated.Value(0);
      expect(startSkeletonSweep(value, false)).not.toBeNull();
      expect(startHoloDrift(value, false)).not.toBeNull();
      expect(loop).toHaveBeenCalledTimes(2);
      loop.mockRestore();
    });

    it('plays the card shimmer once, and only for a real add', () => {
      const value = new Animated.Value(0);
      expect(startCardShimmer(value, 0, false)).toBeNull();
      const pass = startCardShimmer(value, 1, false);
      expect(pass).not.toBeNull();
      pass?.stop();
    });

    it('still waits for a measured width before drawing a band', () => {
      expect(bandWidth(SKELETON_SWEEP.band, 0)).toBe(0);
      expect(motionAllowed(false, 0)).toBe(false);
    });
  });

  it('keeps the shipped timings', () => {
    expect(SKELETON_SWEEP).toEqual({ durationMs: 1200, band: 0.55 });
    expect(HOLO_DRIFT).toEqual({ passMs: 3400, holdMs: 6600, band: 0.4 });
    expect(CARD_SHIMMER).toEqual({ durationMs: 700, band: 0.5 });
    // The drift is the only loop outside a loading state; it completes a cycle
    // every ten seconds, most of it held still.
    expect(HOLO_DRIFT.passMs + HOLO_DRIFT.holdMs).toBe(10000);
  });

  it('travels from off the left edge to past the right edge', () => {
    expect(bandWidth(CARD_SHIMMER.band, 250)).toBe(125);
    expect(bandTravel(125, 250)).toEqual([-125, 250]);
  });
});
