import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

import { RISE, riseDelay, shouldRise } from '@/components/ui/riseInTiming';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface RiseInProps {
  /** Position in the grid; the first items lead and the rest follow. */
  index?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** A hidden tab draws no frames, so an entrance started there never lands. */
function pageIsVisible(): boolean {
  if (Platform.OS !== 'web') return true;
  if (typeof document === 'undefined') return false;
  return document.visibilityState === 'visible';
}

/**
 * One shared entrance for the set grids and the Explore rows. It sits inside
 * the tile's own width (not on it), so the layout and any row measurement are
 * unchanged; reduced motion renders the row in place with no animation.
 */
export function RiseIn({ index = 0, children, style }: RiseInProps) {
  const reducedMotion = useReducedMotion();
  // State, not a ref: the interpolated style is read during render. A row that
  // mounts in a hidden tab starts at rest, because waiting for a frame there
  // would leave it invisible until the tab is shown.
  const [progress] = useState(() => new Animated.Value(pageIsVisible() ? 0 : 1));

  useEffect(() => {
    if (!shouldRise(reducedMotion, pageIsVisible())) {
      progress.stopAnimation();
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: RISE.duration,
      delay: riseDelay(index, false),
      easing: Easing.out(Easing.cubic),
      // React Native Web has no native driver for these values.
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [index, progress, reducedMotion]);

  // Hiding the tab mid-rise lands the row instead of freezing it half-lit.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const landIfHidden = () => {
      if (document.visibilityState !== 'hidden') return;
      progress.stopAnimation();
      progress.setValue(1);
    };
    document.addEventListener('visibilitychange', landIfHidden);
    return () => document.removeEventListener('visibilitychange', landIfHidden);
  }, [progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [RISE.distance, 0],
  });

  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
