import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

interface ContactShadowProps {
  /** Placement and size; the caller knows where its card's edge lands. */
  style?: StyleProp<ViewStyle>;
}

/**
 * The soft shadow a card casts on the surface under it. It is drawn outside
 * the card, so the card's own edge covers the top half exactly where a cast
 * shadow would stop, and the radial falloff needs no blur filter: it renders
 * the same on iOS, Android and web.
 */
export function ContactShadow({ style }: ContactShadowProps) {
  // Gradient ids are document-wide, so two cards on one page must not share.
  const gradientKey = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.shadow, style]}
    >
      {/* Percentages, not a bare viewBox: an SVG sized only by its viewBox
          makes a square canvas that spills far past a thin strip. */}
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <RadialGradient
            id={`${gradientKey}-shadow`}
            cx="50"
            cy="50"
            r="50"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor="#000000" stopOpacity={0.45} />
            <Stop offset="0.55" stopColor="#000000" stopOpacity={0.22} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${gradientKey}-shadow)`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    position: 'absolute',
  },
});
