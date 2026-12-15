import { Check, Heart } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FlipSurface, type FlipSide } from '@/components/catalog/FlipSurface';
import { QuantityStepper } from '@/components/catalog/QuantityStepper';
import { RarityBadge } from '@/components/catalog/RarityBadge';
import { getRarity } from '@/repositories/catalogRepository';
import { cardArtSource, cardBackArtSource } from '@/domain/artwork';
import { isReferenceSource } from '@/domain/provenance';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';
import type { Printing } from '@/domain/types';

/** Grid tiles use the compact language code so the code stays readable at 3-up. */
const shortLanguage: Record<string, string> = { en: 'EN', zh: '中文' };

/**
 * A code that wraps at 3-up must not split 中文 between its two lines, the way
 * a CJK line break may: the word joiner keeps the two characters on one line.
 */
function keepTogether(text: string): string {
  return [...text].join('\u2060');
}

interface CardTileProps {
  printing: Printing;
  quantity: number;
  wishlisted?: boolean;
  onChangeQuantity(next: number): void;
  onOpen(): void;
  density?: 'three' | 'two';
}

export function CardTile({
  printing,
  quantity,
  wishlisted = false,
  onChangeQuantity,
  onOpen,
  density = 'three',
}: CardTileProps) {
  const { colors } = useTheme();
  const [side, setSide] = useState<FlipSide>('front');
  const rarity = getRarity(printing.rarityId);
  const ownedLabel =
    quantity === 0 ? 'not owned' : `${quantity} ${quantity === 1 ? 'copy' : 'copies'} owned`;

  return (
    <View style={[styles.tile, density === 'two' && styles.tileWide]}>
      <View style={styles.artWrap}>
        <FlipSurface
          front={cardArtSource(printing.id)}
          back={cardBackArtSource(printing.id)}
          label={`${printing.name}, ${printing.code}`}
          code={printing.code}
          sleeve={isReferenceSource(printing.sourceId)}
          side={side}
          onSideChange={setSide}
          faceRadius={radius.cardImage}
          onOpen={onOpen}
          style={styles.art}
        />
        {wishlisted ? (
          <View
            accessible
            accessibilityLabel="On your wishlist"
            style={[styles.wishMark, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Heart size={12} color={colors.primaryAction} strokeWidth={2.4} />
          </View>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${printing.name}, ${printing.code}, ${rarity?.label ?? 'demo rarity'}, ${printing.language === 'zh' ? 'Chinese' : 'English'}. ${ownedLabel}`}
        accessibilityHint="Opens card details"
        onPress={onOpen}
        style={({ pressed }) => [styles.tilePress, { opacity: pressed ? 0.85 : 1 }]}
      >
        <Text
          numberOfLines={2}
          style={[typography.tile, styles.name, { color: colors.text }]}
        >
          {printing.name}
        </Text>
        <Text numberOfLines={3} style={[typography.meta, styles.code, { color: colors.textMuted }]}>
          {printing.code} · {keepTogether(shortLanguage[printing.language] ?? printing.language)}
        </Text>
      </Pressable>

      <View style={styles.statusRow}>
        {rarity ? (
          <RarityBadge code={rarity.code} label={rarity.label} />
        ) : (
          <View />
        )}
        <View accessible accessibilityLabel={ownedLabel} style={styles.ownedRow}>
          {quantity > 0 ? (
            <Check size={11} color={colors.success} strokeWidth={3} />
          ) : null}
          <Text
            numberOfLines={1}
            style={[
              typography.meta,
              styles.ownedText,
              { color: quantity > 0 ? colors.success : colors.textMuted },
            ]}
          >
            {quantity > 0 ? `${quantity} owned` : 'Missing'}
          </Text>
        </View>
      </View>

      <QuantityStepper
        compact
        quantity={quantity}
        onChange={onChangeQuantity}
        label={`${printing.name} (${printing.code})`}
        testID={`stepper-${printing.id}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 0,
  },
  tileWide: {
    flexBasis: '48%',
  },
  tilePress: {
    gap: 3,
  },
  artWrap: {
    marginBottom: spacing.xxs,
  },
  art: {
    aspectRatio: 5 / 7,
  },
  wishMark: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: radius.cardImage,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    minHeight: 40,
  },
  code: {
    fontSize: 11.5,
    lineHeight: 15,
    // Two lines are reserved so every tile stays level at the design size. A
    // third line is allowed: at a large text size a 3-up code needs it, and a
    // code that loses its tail no longer names the card.
    minHeight: 30,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: 2,
    rowGap: 2,
    marginTop: spacing.xxs,
    marginBottom: 2,
    minHeight: 20,
  },
  ownedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 1,
  },
  ownedText: {
    fontSize: 10.5,
    lineHeight: 13,
  },
});
