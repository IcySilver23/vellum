import { router, useLocalSearchParams } from 'expo-router';
import { BookOpen, Plus, Trash2, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CollectionRow } from '@/components/catalog/CollectionRow';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterSheet } from '@/components/ui/FilterSheet';
import { IconButton } from '@/components/ui/IconButton';
import { Panel } from '@/components/ui/Panel';
import { ownedEntries, sortPrintings } from '@/domain/collection';
import { countLabel } from '@/domain/format';
import { useCollection } from '@/features/collection/CollectionProvider';
import { finishLabel, languageLabel } from '@/domain/labels';
import { findPrinting, getRarity } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

export default function BinderScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const binderId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { colors } = useTheme();
  const { state, deleteBinder, toggleBinderPrinting, quantityFor } = useCollection();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const binder = binderId ? state.binders[binderId] : undefined;

  const contents = useMemo(() => {
    if (!binder) return [];
    return sortPrintings(
      binder.printingIds.flatMap((printingId) => {
        const printing = findPrinting(printingId);
        return printing ? [printing] : [];
      }),
      'code',
    );
  }, [binder]);

  // Only owned printings can be added, and only once.
  const candidates = useMemo(() => {
    if (!binder) return [];
    return sortPrintings(
      ownedEntries(state.inventory).flatMap((entry) => {
        if (binder.printingIds.includes(entry.printingId)) return [];
        const printing = findPrinting(entry.printingId);
        return printing ? [printing] : [];
      }),
      'code',
    );
  }, [binder, state.inventory]);

  if (!binder) {
    return (
      <Screen padBottom>
        <DetailHeader title="Binder" />
        <EmptyState
          icon={BookOpen}
          title="Binder not found"
          message="This binder is no longer in the local collection. It may have been deleted."
          actionLabel="Back to collection"
          onAction={() => router.replace('/collection')}
        />
      </Screen>
    );
  }

  return (
    <Screen padBottom>
      <DetailHeader
        title={binder.name}
        subtitle={`${countLabel(contents.length, 'card')} in this binder`}
      />

      {contents.length === 0 ? null : (
        <Button
          label="Add owned cards"
          variant="secondary"
          icon={Plus}
          onPress={() => setSheetOpen(true)}
        />
      )}

      {contents.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Nothing in this binder yet"
          message="Add cards you already own. Membership is separate from quantity, so one card can sit in several binders."
          actionLabel="Add owned cards"
          onAction={() => setSheetOpen(true)}
        />
      ) : (
        <View style={styles.list}>
          {contents.map((printing) => {
            const rarity = getRarity(printing.rarityId);
            const quantity = quantityFor(printing.id);
            return (
              <CollectionRow
                key={printing.id}
                printing={printing}
                detail={[
                  `${rarity?.code ?? 'Unrated'} · ${finishLabel(printing.finish)}`,
                  quantity > 0 ? `${quantity} owned` : 'Not owned',
                ]}
              >
                <IconButton
                  icon={X}
                  label={`Remove ${printing.name} from ${binder.name}`}
                  onPress={() => toggleBinderPrinting(binder.id, printing.id)}
                />
              </CollectionRow>
            );
          })}
        </View>
      )}

      <View style={styles.footer}>
        {confirmingDelete ? (
          <Panel style={styles.confirmBox}>
            <Text style={[typography.metaStrong, { color: colors.text }]}>
              Delete “{binder.name}”?
            </Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              The cards stay in your collection; only this binder is removed. It cannot be undone.
            </Text>
            <Button
              label="Delete binder"
              variant="danger"
              icon={Trash2}
              onPress={() => {
                deleteBinder(binder.id);
                router.replace('/collection');
              }}
            />
            <Button label="Cancel" variant="ghost" onPress={() => setConfirmingDelete(false)} />
          </Panel>
        ) : (
          <Button
            label="Delete binder"
            variant="secondary"
            icon={Trash2}
            onPress={() => setConfirmingDelete(true)}
          />
        )}
      </View>

      <FilterSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Add owned cards"
      >
        {candidates.length === 0 ? (
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            Every printing you own is already in this binder.
          </Text>
        ) : (
          <View style={styles.pickerContent}>
            {candidates.map((printing) => (
              <Pressable
                key={printing.id}
                accessibilityRole="button"
                accessibilityLabel={`Add ${printing.name}, ${printing.code} to ${binder.name}`}
                onPress={() => toggleBinderPrinting(binder.id, printing.id)}
                style={({ pressed }) => [
                  styles.pickRow,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceMuted,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <View style={styles.pickText}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>
                    {printing.name}
                  </Text>
                  <Text style={[typography.meta, { color: colors.textMuted }]}>
                    {printing.code} · {languageLabel(printing.language)}
                  </Text>
                </View>
                <Plus size={18} color={colors.primaryAction} strokeWidth={2} />
              </Pressable>
            ))}
          </View>
        )}
        <Button label="Done" onPress={() => setSheetOpen(false)} />
      </FilterSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  footer: {
    marginTop: spacing.xl,
  },
  confirmBox: {
    gap: spacing.xs,
  },
  pickerContent: {
    gap: spacing.xs,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
    minHeight: 56,
  },
  pickText: {
    flex: 1,
    gap: 1,
  },
});
