import { useEffect } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import {
  SKELETON_SWEEP,
  bandTravel,
  bandWidth,
  motionAllowed,
  startSkeletonSweep,
} from '@/components/ui/sweepMotion';
import { useMeasuredWidth } from '@/hooks/useMeasuredWidth';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/theme/ThemeProvider';

/** Every placeholder draws the same sweep, so one definition serves them all. */
const GRADIENT_ID = 'skeleton-sweep';

/**
 * One sweep timeline for every placeholder on screen. A set grid can mount a
 * couple of hundred skeletons at once, so one loop is driven and each band
 * reads its own slice of it instead of starting a loop per tile. Reduced
 * motion starts no loop at all.
 */
const sweep = new Animated.Value(0);
let sweepUsers = 0;
let sweepLoop: Animated.CompositeAnimation | null = null;

function useSweepTimeline(reducedMotion: boolean): Animated.Value {
  useEffect(() => {
    if (reducedMotion) return;
    sweepUsers += 1;
    if (!sweepLoop) {
      sweep.setValue(0);
      sweepLoop = startSkeletonSweep(sweep, reducedMotion);
      sweepLoop?.start();
    }
    return () => {
      sweepUsers -= 1;
      if (sweepUsers === 0) {
        sweepLoop?.stop();
        sweepLoop = null;
        sweep.setValue(0);
      }
    };
  }, [reducedMotion]);
  return sweep;
}

interface SkeletonProps {
  style?: StyleProp<ViewStyle>;
}

/**
 * Placeholder for artwork while its photo decodes: the app's own tint, swept
 * by a soft highlight, so a grid never pops in all at once. Decorative, so it
 * is hidden from accessibility and never takes the pointer. Reduced motion
 * keeps the tint and drops the sweep.
 */
export function Skeleton({ style }: SkeletonProps) {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const { nodeRef, width, onLayout } = useMeasuredWidth();
  const timeline = useSweepTimeline(reducedMotion);
  const band = bandWidth(SKELETON_SWEEP.band, width);
  const translateX = timeline.interpolate({
    inputRange: [0, 1],
    outputRange: bandTravel(band, width),
  });

  return (
    <View
      ref={nodeRef}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={onLayout}
      style={[styles.skeleton, { backgroundColor: colors.placeholderFill }, style]}
    >
      {motionAllowed(reducedMotion, band) ? (
        <Animated.View
          style={[styles.band, { width: band, transform: [{ translateX }] }]}
        >
          <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={isDark ? 0.13 : 0.6} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100" height="100" fill={`url(#${GRADIENT_ID})`} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  band: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
});
