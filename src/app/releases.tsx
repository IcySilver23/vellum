import { router } from 'expo-router';
import { CalendarDays, Info, SearchX } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { setArtSource } from '@/domain/artwork';
import { countLabel } from '@/domain/format';
import { languageLabel, releaseLabel } from '@/domain/labels';
import { provenanceNote } from '@/domain/provenance';
import { releaseCalendar, UPCOMING_RELEASE_LABEL } from '@/domain/releases';
import type { SetRecord } from '@/domain/types';
import { useLocalDay } from '@/hooks/useLocalDay';
import {
  allPrintings,
  allSets,
  currentCatalogMeta,
  findEdition,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

/** One set in a month: its artwork, name and what the dataset records for it. */
function ReleaseRow({ set, onPress }: { set: SetRecord; onPress(): void }) {
  const { colors } = useTheme();
  const edition = findEdition(set.editionId);
  //…but a set that shares its edition's name only needs it once.
  const title = edition && edition.name !== set.name ? `${edition.name} · ${set.name}` : set.name;
  const release = releaseLabel(set.releaseDate, set.datePrecision);
  const cards = set.cardCount ? `${set.cardCount} cards` : 'Card count not stated';

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}, ${release ?? 'no release month published'}, ${cards}, ${languageLabel(set.language)}`}
      accessibilityHint="Opens the set checklist"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.art}>
        <Artwork source={setArtSource(set.id)} label={`${set.name} set artwork`} />
      </View>
      <View style={styles.body}>
        <Text numberOfLines={2} style={[typography.tile, { color: colors.text }]}>
          {title}
        </Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {release ?? 'No release month published'} · {cards}
        </Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {set.waveLabel} · {languageLabel(set.language)}
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * Every set in the active catalog, filed under the release month its source
 * publishes. The month is the finest date the dataset carries: no exact day is
 * bundled, so none is shown, and the sets the source leaves undated keep their
 * own heading instead of being fitted into a neighbouring month.
 */
export default function ReleasesScreen() {
  const { colors } = useTheme();
  const meta = currentCatalogMeta();
  const sets = useMemo(() => allSets(), []);
  const printings = useMemo(() => allPrintings(), []);
  const today = useLocalDay();
  const calendar = useMemo(() => releaseCalendar(sets, today), [sets, today]);

  // Upcoming is one more section above the months, so one block renders all of
  // them and no heading can drift from the rows beneath it.
  const sections = useMemo(() => {
    const { upcoming, groups } = calendar;
    return [
      ...(upcoming.length > 0
        ? [
            {
              key: 'upcoming',
              label: UPCOMING_RELEASE_LABEL,
              sets: upcoming,
              note: 'Announced sets whose release month has not passed; the source records the month, not the day.',
            },
          ]
        : []),
      ...groups.map((group) => ({
        key: group.key ?? 'undated',
        label: group.label,
        sets: group.sets,
        note:
          group.key === null
            ? `The source gives no release month for ${countLabel(group.sets.length, 'set')}.`
            : null,
      })),
    ];
  }, [calendar]);

  if (sets.length === 0) {
    return (
      <Screen padBottom>
        <DetailHeader title="Release calendar" />
        <EmptyState
          icon={SearchX}
          title="No sets in the active catalog"
          message="This dataset holds no sets, so there is no release month to list. Load the bundled catalog to see them."
          actionLabel="Browse sets"
          onAction={() => router.replace('/explore')}
        />
      </Screen>
    );
  }

  return (
    <Screen padBottom>
      <DetailHeader
        title="Release calendar"
        subtitle={`${countLabel(sets.length, 'set')} by release month`}
      />

      <View
        style={[styles.sourceNote, { borderColor: colors.border, backgroundColor: colors.surface }]}
      >
        <Info size={14} color={colors.textMuted} strokeWidth={1.8} />
        <View style={styles.sourceText}>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {provenanceNote(meta?.provenance ?? null, printings.length > 0)}
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            Dates keep the precision the source records. A month stays a month, and a set with no
            month published is listed as unrecorded rather than guessed.
          </Text>
        </View>
      </View>

      {sections.map((section) => (
        <View key={section.key} style={styles.group}>
          <View style={styles.groupHead}>
            <Text accessibilityRole="header" style={[typography.section, { color: colors.text }]}>
              {section.label}
            </Text>
            <Text style={[typography.meta, styles.groupCount, { color: colors.textMuted }]}>
              {countLabel(section.sets.length, 'set')}
            </Text>
          </View>
          {section.note ? (
            <Text style={[typography.meta, { color: colors.textMuted }]}>{section.note}</Text>
          ) : null}
          {section.sets.map((set) => (
            <ReleaseRow
              key={set.id}
              set={set}
              onPress={() => router.push({ pathname: '/set/[id]', params: { id: set.id } })}
            />
          ))}
        </View>
      ))}

      <View style={styles.footer}>
        <CalendarDays size={14} color={colors.textMuted} strokeWidth={1.8} />
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          An announced set leaves Upcoming once its month has passed, and a month can list
          several sets. Tap one for its checklist.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sourceNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
    marginBottom: spacing.lg,
  },
  sourceText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  group: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  groupHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  groupCount: {
    fontVariant: ['tabular-nums'],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
  },
  art: {
    width: 54,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
