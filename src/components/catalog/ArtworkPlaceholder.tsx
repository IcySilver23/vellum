import { ImageOff, PackageOpen } from 'lucide-react-native';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface ArtworkPlaceholderProps {
  /** Describes the missing artwork for screen readers, e.g. "Twilight Sparkle, front". */
  label: string;
  /** Printed code when it is known. It names the card. */
  code?: string;
  /**
   * Draw the promo sleeve face. Only a row added from a collector's reference
   * carries it; every other card without a bundled photo keeps the plain frame,
   * even when its printed code is known.
   */
  sleeve?: boolean;
  kind?: 'card' | 'product';
  style?: StyleProp<ViewStyle>;
  hideCaption?: boolean;
}

/**
 * Where artwork would go, stated plainly. A row from a collector's reference —
 * the twelve promo rows, which have a code and no photo in any source used here —
 * gets a designed sleeve face carrying that code instead of a blank square. It is
 * the app's own drawing, never a stand-in for a photo of the card.
 */
export function ArtworkPlaceholder({
  label,
  code,
  sleeve = false,
  kind = 'card',
  style,
  hideCaption = false,
}: ArtworkPlaceholderProps) {
  const { colors } = useTheme();
  const Icon = kind === 'card' ? ImageOff : PackageOpen;
  const parts = code?.split('-') ?? [];
  const tail = parts.length > 1 ? parts[parts.length - 1] : code;
  const stem = parts.length > 1 ? parts.slice(0, -1).join('-') : '';

  if (code && sleeve && kind === 'card') {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${label}. Promo card face, no card art published.`}
        style={[
          styles.frame,
          styles.card,
          styles.sleeve,
          { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
          style,
        ]}
      >
        <View pointerEvents="none" style={styles.stripes}>
          <View
            style={[styles.stripe, styles.stripeFirst, { backgroundColor: colors.primaryDecorative }]}
          />
          <View
            style={[styles.stripe, styles.stripeSecond, { backgroundColor: colors.secondary }]}
          />
          <View
            style={[styles.stripe, styles.stripeThird, { backgroundColor: colors.accent }]}
          />
        </View>
        <View
          style={[styles.band, { borderColor: colors.border, backgroundColor: colors.placeholderFill }]}
        >
          <Text style={[typography.meta, styles.bandText, { color: colors.primaryDecorative }]}>
            Promo
          </Text>
        </View>
        {stem ? (
          <Text style={[typography.meta, styles.stem, { color: colors.textMuted }]}>{stem}</Text>
        ) : null}
        <Text style={[typography.bodyStrong, styles.code, { color: colors.text }]}>{tail}</Text>
      </View>
    );
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${label}. Artwork placeholder, no image available.`}
      style={[
        styles.frame,
        { borderColor: colors.border, backgroundColor: colors.placeholderFill },
        kind === 'card' ? styles.card : styles.product,
        style,
      ]}
    >
      <Icon size={kind === 'card' ? 18 : 20} color={colors.textMuted} strokeWidth={1.6} />
      {hideCaption ? null : (
        <>
          <Text style={[typography.meta, styles.title, { color: colors.textMuted }]}>
            No artwork
          </Text>
          <Text style={[typography.meta, styles.caption, { color: colors.textMuted }]}>
            Placeholder
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.cardImage,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: spacing.xxs,
    overflow: 'hidden',
  },
  card: {
    aspectRatio: 5 / 7,
    width: '100%',
  },
  product: {
    aspectRatio: 4 / 3,
    width: '100%',
  },
  sleeve: {
    borderStyle: 'solid',
    gap: 1,
  },
  stripes: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.14,
  },
  // Three translucent bars read as a printed promo sleeve, not as artwork.
  stripe: {
    position: 'absolute',
    left: '-30%',
    width: '160%',
    height: 8,
  },
  stripeFirst: {
    top: '24%',
    transform: [{ rotate: '-16deg' }],
  },
  stripeSecond: {
    top: '54%',
    transform: [{ rotate: '-16deg' }],
  },
  stripeThird: {
    top: '84%',
    transform: [{ rotate: '-16deg' }],
  },
  band: {
    position: 'absolute',
    top: 6,
    left: 6,
    borderWidth: 1,
    borderRadius: 3,
    paddingHorizontal: 3,
    paddingVertical: 1,
  },
  bandText: {
    fontSize: 5.5,
    lineHeight: 7,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  stem: {
    fontSize: 7,
    lineHeight: 9,
    letterSpacing: 0.4,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  code: {
    fontSize: 15,
    lineHeight: 18,
    letterSpacing: 0.5,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  title: {
    fontSize: 10.5,
    lineHeight: 13,
    textAlign: 'center',
  },
  caption: {
    fontSize: 9,
    lineHeight: 11,
    textAlign: 'center',
    opacity: 0.75,
  },
});
