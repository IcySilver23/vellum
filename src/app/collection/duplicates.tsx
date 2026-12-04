import { router } from 'expo-router';
import { Copy } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CollectionRow } from '@/components/catalog/CollectionRow';
import { QuantityStepper } from '@/components/catalog/QuantityStepper';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { duplicateEntries } from '@/domain/collection';
import { countLabel } from '@/domain/format';
import type { InventoryEntry, Printing } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useRemoveWithUndo } from '@/features/collection/useRemoveWithUndo';
import { findPrinting } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

export default function DuplicatesScreen() {
  const { colors } = useTheme();
  const { state, setQuantity } = useCollection();
  const removeWithUndo = useRemoveWithUndo();

  const items = useMemo(() => {
    const result: { entry: InventoryEntry; printing: Printing }[] = [];
    for (const entry of duplicateEntries(state.inventory)) {
      const printing = findPrinting(entry.printingId);
      if (printing) result.push({ entry, printing });
    }
    return result;
  }, [state.inventory]);

  const extraCopies = items.reduce((sum, item) => sum + item.entry.quantity - 1, 0);

  return (
    <Screen padBottom>
      <DetailHeader
        title="Duplicates"
        subtitle={`${countLabel(extraCopies, 'extra copy', 'extra copies')} across ${countLabel(items.length, 'printing')}`}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Copy}
          title="No duplicates"
          message="A printing becomes a duplicate when you own more than one copy of that exact printing. Owning a second language version is not a duplicate."
          actionLabel="Back to the collection"
          onAction={() => router.replace('/collection')}
        />
      ) : (
        <View style={styles.list}>
          {items.map(({ entry, printing }) => (
            <CollectionRow
              key={printing.id}
              printing={printing}
              detail={[
                `${countLabel(entry.quantity, 'copy', 'copies')} · ${entry.quantity - 1} extra`,
              ]}
            >
              <QuantityStepper
                compact
                quantity={entry.quantity}
                label={`${printing.name}, ${printing.code}`}
                onChange={(next) =>
                  next === 0
                    ? removeWithUndo(printing.id, printing.name)
                    : setQuantity(printing.id, next)
                }
              />
            </CollectionRow>
          ))}
        </View>
      )}

      <Text style={[typography.meta, styles.note, { color: colors.textMuted }]}>
        Extra copies do not raise set completion. Nothing here is shared from this build.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.xs,
  },
  note: {
    marginTop: spacing.lg,
  },
});
