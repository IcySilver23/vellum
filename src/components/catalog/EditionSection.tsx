import { StyleSheet, Text, View } from 'react-native';

import { SetTile } from '@/components/catalog/SetTile';
import { countLabel } from '@/domain/format';
import type { Edition, SetProgress, SetRecord } from '@/domain/types';
import { useDesktopLayout } from '@/hooks/useDesktopLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

interface EditionSectionProps {
  edition: Edition;
  sets: SetRecord[];
  progressFor(set: SetRecord): SetProgress;
  onOpenSet(set: SetRecord): void;
}

/**
 * One edition's sets under its name, the way Shimmer's checklist reads: the
 * line in the eyebrow, the edition in the serif heading, and its set and card
 * counts on the right.
 */
export function EditionSection({ edition, sets, progressFor, onOpenSet }: EditionSectionProps) {
  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  // A total that skipped a set whose source states no count would understate
  // the edition, so the cards figure shows only when every set states one.
  const counted = sets.every((set) => set.cardCount !== null);
  const cards = sets.reduce((sum, set) => sum + (set.cardCount ?? 0), 0);
  const summary = counted
    ? `${countLabel(sets.length, 'set')} · ${countLabel(cards, 'card')}`
    : countLabel(sets.length, 'set');

  return (
    <View style={styles.edition}>
      <View style={styles.heading}>
        <View style={styles.headingText}>
          <Text style={[typography.eyebrow, { color: colors.textMuted }]}>
            {edition.subtitle}
          </Text>
          <Text accessibilityRole="header" style={[typography.page, { color: colors.text }]}>
            {edition.name}
          </Text>
        </View>
        <Text style={[typography.meta, { color: colors.textMuted }]}>{summary}</Text>
      </View>

      <View style={[styles.list, desktop && styles.listDesktop]}>
        {sets.map((set) => (
          <View key={set.id} style={desktop ? styles.cellDesktop : undefined}>
            <SetTile
              set={set}
              progress={progressFor(set)}
              onPress={() => onOpenSet(set)}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edition: {
    gap: spacing.sm,
  },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  headingText: {
    flexShrink: 1,
    gap: 2,
  },
  list: {
    gap: spacing.xs,
  },
  listDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
  },
  cellDesktop: {
    width: '48.8%',
    minWidth: 0,
  },
});
