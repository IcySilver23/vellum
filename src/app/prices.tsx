import { router, useFocusEffect } from 'expo-router';
import { Pencil, Tag, Trash2 } from 'lucide-react-native';
import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel } from '@/components/ui/Panel';
import type { CardPriceRecord } from '@/domain/cardPriceRecord';
import { releaseLabel } from '@/domain/labels';
import { formatUsd } from '@/domain/pricecharting';
import { useToast } from '@/features/feedback/ToastProvider';
import { recordRemovedToast } from '@/features/prices/recordRemovedToast';
import { useCardPriceRecords } from '@/features/prices/useCardPriceRecords';
import { findPrinting, findSet } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

/** One amount and the day it was noted; a pair the record does not hold is left out. */
function Note({ heading, cents, date }: { heading: string; cents: number | null; date: string | null }) {
  const { colors } = useTheme();
  const day = date ? releaseLabel(date, 'day') : null;
  if (cents === null || !day) return null;

  return (
    <View style={styles.note}>
      <Text style={[typography.meta, { color: colors.textMuted }]}>{heading}</Text>
      <Text style={[typography.bodyStrong, { color: colors.text }]}>{formatUsd(cents)}</Text>
      <Text style={[typography.meta, { color: colors.textMuted }]}>{day}</Text>
    </View>
  );
}

interface PriceRow {
  printingId: string;
  record: CardPriceRecord;
  name: string;
  /** Null when the catalog no longer holds the printing: there is no card page. */
  code: string | null;
  setLabel: string | null;
}

function PriceNoteRow({
  row,
  onEdit,
  onRemove,
}: {
  row: PriceRow;
  onEdit(): void;
  onRemove(): void;
}) {
  const { colors } = useTheme();

  return (
    <Panel style={styles.panel}>
      <View style={styles.panelHead}>
        <Text style={[typography.bodyStrong, { color: colors.text }]}>{row.name}</Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {row.code ?? 'Not in the active catalog'}
        </Text>
      </View>
      {row.setLabel ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>{row.setLabel}</Text>
      ) : null}

      <View style={styles.notes}>
        <Note heading="Your price" cents={row.record.ownCents} date={row.record.ownDate} />
        <Note heading="Listed at" cents={row.record.askCents} date={row.record.askDate} />
      </View>

      <View style={styles.actions}>
        {/* A printing the catalog no longer holds has no card page to edit on,
            so its note can still be read and removed but not rewritten here. */}
        {row.code !== null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit the price record for ${row.name}`}
            accessibilityHint="Opens the card page where the amount and day can be changed"
            onPress={onEdit}
            testID={`price-edit-${row.printingId}`}
            style={({ pressed }) => [
              styles.chip,
              { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Pencil size={14} color={colors.text} strokeWidth={2} />
            <Text style={[typography.meta, { color: colors.text }]}>Edit</Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove the price record for ${row.name}`}
          onPress={onRemove}
          testID={`price-remove-${row.printingId}`}
          style={({ pressed }) => [
            styles.chip,
            { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Trash2 size={14} color={colors.error} strokeWidth={2} />
          <Text style={[typography.meta, { color: colors.error }]}>Remove</Text>
        </Pressable>
      </View>
    </Panel>
  );
}

export default function PricesScreen() {
  const { colors } = useTheme();
  const { entries, ready, load, remove, restore } = useCardPriceRecords();
  const { showToast } = useToast();

  // Reloads on every visit, so a record changed on a card page is current when
  // the collector comes back to the list.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const rows = useMemo(
    () =>
      entries.map(({ printingId, record }): PriceRow => {
        const printing = findPrinting(printingId);
        const set = printing ? findSet(printing.setId) : undefined;
        // A printing that left the catalog is still listed by its id, so the
        // note stays visible and removable instead of becoming unreachable.
        return {
          printingId,
          record,
          name: printing?.name ?? printingId,
          code: printing?.code ?? null,
          setLabel: set ? `${set.name} · ${set.waveLabel}` : null,
        };
      }),
    [entries],
  );

  return (
    <Screen padBottom>
      <DetailHeader title="My prices" subtitle="Stored on this device" />

      {!ready ? (
        <Text style={[typography.body, { color: colors.textMuted }]}>Reading your prices…</Text>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No prices recorded"
          message="Open a card and record your own price, with the day you noted it. It stays here, apart from PriceCharting's values."
          actionLabel="Find a card"
          onAction={() => router.push('/search')}
        />
      ) : (
        <>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {`${rows.length} ${rows.length === 1 ? 'printing' : 'printings'} with a note. These are amounts you noted yourself: they are not market values, and they are kept out of every estimate and collection count.`}
          </Text>
          <View style={styles.list}>
            {rows.map((row) => (
              <PriceNoteRow
                key={row.printingId}
                row={row}
                onEdit={() =>
                  router.push({
                    pathname: '/card/[id]',
                    params: { id: row.printingId },
                  })
                }
                onRemove={() => {
                  void remove(row.printingId);
                  showToast(
                    recordRemovedToast(row.name, () => {
                      void restore(row.printingId, row.record);
                    }),
                  );
                }}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  panel: {
    gap: spacing.xs,
  },
  panelHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  notes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
    marginTop: spacing.xxs,
  },
  note: {
    gap: 1,
    minWidth: 96,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  chip: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});