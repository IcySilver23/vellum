import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import {
  CARD_SHIMMER,
  bandTravel,
  bandWidth,
  motionAllowed,
  startCardShimmer,
} from '@/components/ui/sweepMotion';
import { useMeasuredWidth } from '@/hooks/useMeasuredWidth';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/theme/ThemeProvider';

const GRADIENT_ID = 'card-shimmer';

interface ShimmerProps {
  /** Bump this to replay; 0 leaves the card still. */
  run: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * One pass of light across a card, played once when a copy is added. It is the
 * reward for the tap, not a loop: the card settles straight back to still.
 * Reduced motion skips the pass entirely.
 */
export function Shimmer({ run, style }: ShimmerProps) {
  const { isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const { nodeRef, width, onLayout } = useMeasuredWidth();
  const [progress] = useState(() => new Animated.Value(0));
  const band = bandWidth(CARD_SHIMMER.band, width);
  const playing = run > 0 && motionAllowed(reducedMotion, band);

  useEffect(() => {
    if (!playing) return;
    const pass = startCardShimmer(progress, run, reducedMotion);
    if (!pass) return;
    progress.setValue(0);
    pass.start();
    return () => pass.stop();
  }, [playing, progress, reducedMotion, run]);

  return (
    <View
      ref={nodeRef}
      onLayout={onLayout}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.shimmer, style]}
    >
      {playing ? (
        <Animated.View
          style={[
            styles.band,
            {
              width: band,
              transform: [
                {
                  translateX: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: bandTravel(band, width),
                  }),
                },
              ],
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={isDark ? 0.24 : 0.55} />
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
  shimmer: {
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
