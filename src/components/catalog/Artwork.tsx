import { useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';

import { ArtworkPlaceholder } from '@/components/catalog/ArtworkPlaceholder';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

interface ArtworkProps {
  /** Bundled source from `@/domain/artwork`; missing art falls back to the placeholder. */
  source?: ImageSourcePropType;
  label: string;
  /** Printed code, when known: the fallback face names the card instead of a blank square. */
  code?: string;
  /** Draw the promo sleeve face for a row added from a collector's reference. */
  sleeve?: boolean;
  /** `product` keeps the 4:3 frame used for non-card artwork. */
  kind?: 'card' | 'product';
  /** Spoken label for a photo that is not a card front, like a box's packaging. */
  description?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Bundled card artwork at thumbnail size. Every printing gets its front image
 * from the MLP Merch Kayou database; when a source is ever missing the fallback
 * is shown instead of stretching another card's picture, and a reference row's
 * known printed code turns that fallback into the app's designed promo face.
 */
export function Artwork({
  source,
  label,
  code,
  sleeve,
  kind = 'card',
  description,
  style,
}: ArtworkProps) {
  const { colors } = useTheme();
  // The placeholder sits under the photo, so a fast local decode simply covers
  // it; a slow one keeps the frame filled instead of showing an empty box. The
  // source itself is the key, so a new photo starts unloaded without an effect.
  const [loadedSource, setLoadedSource] = useState<ImageSourcePropType | null>(null);
  const loaded = source != null && loadedSource === source;
  const markedLoaded = () => setLoadedSource(source ?? null);

  if (!source) {
    return (
      <ArtworkPlaceholder label={label} code={code} sleeve={sleeve} kind={kind} style={style} />
    );
  }

  return (
    <View
      style={[
        styles.frame,
        kind === 'card' ? styles.card : styles.product,
        { backgroundColor: colors.placeholderFill },
        style,
      ]}
    >
      {loaded ? null : <Skeleton />}
      <Image
        source={source}
        style={styles.image}
        resizeMode="cover"
        accessible
        accessibilityRole="image"
        accessibilityLabel={description ?? `${label}, front artwork`}
        onLoad={markedLoaded}
        onError={markedLoaded}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: radius.cardImage,
  },
  card: {
    aspectRatio: 5 / 7,
  },
  product: {
    aspectRatio: 4 / 3,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
