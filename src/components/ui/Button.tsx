import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useId, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import {
  HOLO_DRIFT,
  bandTravel,
  bandWidth,
  motionAllowed,
  startHoloDrift,
} from '@/components/ui/sweepMotion';
import { useMeasuredWidth } from '@/hooks/useMeasuredWidth';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/theme/ThemeProvider';
import { holo, minTarget, radius, spacing, typography } from '@/theme/tokens';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'holo';

const DRIFT_GRADIENT = 'holo-drift';

/**
 * A slow light passing over the holo pill, once every ten seconds. It is the
 * one place the app loops outside a loading state, so it stays one pill per
 * screen and stands still under reduced motion.
 */
function HoloDrift() {
  const { isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const { nodeRef, width, onLayout } = useMeasuredWidth();
  const [progress] = useState(() => new Animated.Value(0));
  const band = bandWidth(HOLO_DRIFT.band, width);
  const drifting = motionAllowed(reducedMotion, band);

  useEffect(() => {
    if (!drifting) return;
    const loop = startHoloDrift(progress, reducedMotion);
    if (!loop) return;
    progress.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [drifting, progress, reducedMotion]);

  return (
    <View ref={nodeRef} onLayout={onLayout} style={StyleSheet.absoluteFill}>
      {drifting ? (
        <Animated.View
          style={[
            styles.driftBand,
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
              <LinearGradient id={DRIFT_GRADIENT} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                <Stop
                  offset="0.5"
                  stopColor="#FFFFFF"
                  stopOpacity={isDark ? 0.24 : 0.42}
                />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100" height="100" fill={`url(#${DRIFT_GRADIENT})`} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress(): void;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityHint?: string;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon: Icon,
  disabled = false,
  fullWidth = true,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const { colors } = useTheme();
  // One holo pill per screen is the rule, but the id still has to be unique in
  // case a sheet renders a second one over the page.
  const gradientId = `holo-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const background =
    variant === 'primary'
      ? colors.primaryAction
      : variant === 'danger'
        ? colors.error
        : variant === 'secondary'
          ? colors.surface
          : 'transparent';
  const textColor =
    variant === 'holo'
      ? holo.ink
      : variant === 'primary' || variant === 'danger'
        ? colors.onPrimary
        : colors.text;
  const borderColor =
    variant === 'secondary' ? colors.border : variant === 'holo' ? holo.edge : 'transparent';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: background,
          borderColor,
          borderWidth: variant === 'secondary' || variant === 'holo' ? 1 : 0,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
      ]}
    >
      {variant === 'holo' ? (
        <View
          pointerEvents="none"
          accessible={false}
          style={[StyleSheet.absoluteFill, styles.holoClip]}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0.6">
                {holo.stops.map((stop, index) => (
                  <Stop
                    key={stop}
                    offset={index / (holo.stops.length - 1)}
                    stopColor={stop}
                  />
                ))}
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
          </Svg>
          <HoloDrift />
        </View>
      ) : null}
      {Icon ? <Icon size={18} color={textColor} strokeWidth={2} /> : null}
      <Text style={[typography.bodyStrong, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTarget + 4,
    borderRadius: radius.button,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  holoClip: {
    borderRadius: radius.button,
    overflow: 'hidden',
  },
  driftBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
});
