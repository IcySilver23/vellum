import { router, useLocalSearchParams } from 'expo-router';
import { Maximize2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlipSurface, type FlipSide } from '@/components/catalog/FlipSurface';
import { EmptyState } from '@/components/ui/EmptyState';
import { cardArtSource, cardBackArtSource, isStandInBack } from '@/domain/artwork';
import { backArtCredit, frontArtCredit } from '@/domain/artworkCredits';
import { useTheme } from '@/theme/ThemeProvider';
import { findPrinting } from '@/repositories/catalogRepository';
import { layout, minTarget, radius, spacing, typography } from '@/theme/tokens';

const sides: { value: FlipSide; label: string }[] = [
  { value: 'front', label: 'Front' },
  { value: 'back', label: 'Back' },
];

/** Credit line for the photo on screen, naming the missing back when there is none. */
function artworkCaption(
  side: FlipSide,
  hasBack: boolean,
  sourceId: string,
  standInBack: boolean,
): string {
  if (side === 'back') return `Back artwork · ${backArtCredit(sourceId, standInBack)}.`;
  const credit = `${frontArtCredit(sourceId)}.`;
  return hasBack
    ? `Front artwork · ${credit}`
    : `Front artwork · ${credit} No back is bundled for this printing.`;
}

/**
 * Full-screen artwork view for the bundled front and back. Each photo is
 * drawn whole inside the stage, so a landscape back is never cropped. The
 * shared flip surface does the turning: a printing with a back leans with the
 * pointer, and dragging or tapping the card turns it over; the Front/Back
 * control turns it without a gesture. Here the surface also carries the printed
 * foil and a glare that follows the lean. The contact shadow lives on the card
 * page instead: this stage's scrim is near-black, so a cast shadow cannot read.
 */
export default function InspectScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const printingId = Array.isArray(params.id) ? params.id[0] : params.id;
  const printing = printingId ? findPrinting(printingId) : undefined;

  const [side, setSide] = useState<FlipSide>('front');

  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const front = printing ? cardArtSource(printing.id) : undefined;
  const back = printing ? cardBackArtSource(printing.id) : undefined;

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/home');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.scrim }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close viewer"
          hitSlop={4}
          onPress={close}
          style={[styles.close, { backgroundColor: `${colors.onScrim}1A` }]}
        >
          <X size={22} color={colors.onScrim} strokeWidth={2} />
        </Pressable>
        {printing ? (
          <View style={styles.title}>
            <Text
              numberOfLines={1}
              accessibilityRole="header"
              style={[typography.bodyStrong, { color: colors.onScrim }]}
            >
              {printing.name}
            </Text>
            <Text style={[typography.meta, { color: colors.onScrimMuted }]}>
              {printing.code}
            </Text>
          </View>
        ) : null}
      </View>

      {printing ? (
        <View style={styles.stage}>
          {front ? (
            <FlipSurface
              front={front}
              back={back}
              label={`${printing.name}, ${printing.code}`}
              side={side}
              onSideChange={setSide}
              tilt
              sheen
              fit="contain"
              style={styles.frame}
            />
          ) : null}
        </View>
      ) : (
        <EmptyState
          icon={Maximize2}
          title="Nothing to view"
          message="This printing is no longer in the active catalog."
          actionLabel="Close"
          onAction={close}
          tone="onDark"
        />
      )}

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        {printing && back ? (
          <View
            accessibilityRole="tablist"
            accessibilityLabel="Artwork side"
            style={[styles.sides, { backgroundColor: `${colors.onScrim}1A` }]}
          >
            {sides.map((option) => {
              const selected = option.value === side;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="tab"
                  accessibilityLabel={`${option.label} artwork`}
                  accessibilityState={{ selected }}
                  onPress={() => setSide(option.value)}
                  style={[styles.side, selected && { backgroundColor: `${colors.onScrim}2E` }]}
                >
                  <Text
                    style={[
                      typography.metaStrong,
                      { color: selected ? colors.onScrim : colors.onScrimMuted },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <Text style={[typography.meta, styles.note, { color: colors.onScrimMuted }]}>
          {printing && front
            ? artworkCaption(side, Boolean(back), printing.sourceId, isStandInBack(printing.id))
            : 'No card art is published for this printing.'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  close: {
    width: minTarget,
    height: minTarget,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    gap: 1,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  frame: {
    maxWidth: layout.maxContentWidth,
    height: '100%',
  },
  footer: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  sides: {
    flexDirection: 'row',
    gap: 2,
    borderRadius: radius.chip,
    padding: 3,
  },
  side: {
    minHeight: minTarget,
    minWidth: 84,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    textAlign: 'center',
    maxWidth: 420,
    paddingHorizontal: spacing.md,
  },
});
