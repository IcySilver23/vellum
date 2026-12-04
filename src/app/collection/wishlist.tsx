import { router } from 'expo-router';
import { Heart, Plus, X } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CollectionRow } from '@/components/catalog/CollectionRow';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { wishlistEntries } from '@/domain/collection';
import { countLabel } from '@/domain/format';
import type { Printing } from '@/domain/types';
import { useToast } from '@/features/feedback/ToastProvider';
import { useCollection } from '@/features/collection/CollectionProvider';
import { findPrinting } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

export default function WishlistScreen() {
  const { colors } = useTheme();
  const { state, quantityFor, setQuantity, toggleWishlist } = useCollection();
  const { showToast } = useToast();

  const items = useMemo(() => {
    const result: Printing[] = [];
    for (const entry of wishlistEntries(state.wishlist)) {
      const printing = findPrinting(entry.printingId);
      if (printing) result.push(printing);
    }
    return result;
  }, [state.wishlist]);

  const acquire = (printing: Printing) => {
    const previous = quantityFor(printing.id);
    setQuantity(printing.id, previous + 1);
    toggleWishlist(printing.id);
    showToast({
      message: `${printing.name} added to your collection`,
      actionLabel: 'Undo',
      onAction: () => {
        setQuantity(printing.id, previous);
        toggleWishlist(printing.id);
      },
    });
  };

  const remove = (printing: Printing) => {
    toggleWishlist(printing.id);
    showToast({
      message: `${printing.name} removed from your wishlist`,
      actionLabel: 'Undo',
      onAction: () => toggleWishlist(printing.id),
    });
  };

  return (
    <Screen padBottom>
      <DetailHeader
        title="Wishlist"
        subtitle={`${countLabel(items.length, 'printing')} · separate from ownership`}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Nothing on the wishlist"
          message="Add printings you are chasing from any card page. Wanting a card and owning it are tracked separately."
          actionLabel="Browse the catalog"
          onAction={() => router.push('/explore')}
        />
      ) : (
        <View style={styles.list}>
          {items.map((printing) => {
            const owned = quantityFor(printing.id);
            return (
              <CollectionRow
                key={printing.id}
                printing={printing}
                detail={[
                  owned > 0
                    ? `You already own ${countLabel(owned, 'copy', 'copies')}`
                    : 'Not owned',
                ]}
              >
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Add a copy of ${printing.name} and mark it acquired`}
                    onPress={() => acquire(printing)}
                    style={({ pressed }) => [
                      styles.acquire,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.surfaceMuted,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Plus size={14} color={colors.text} strokeWidth={2.4} />
                    <Text style={[typography.meta, { color: colors.text }]}>Acquire</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${printing.name} from the wishlist`}
                    hitSlop={6}
                    onPress={() => remove(printing)}
                    style={styles.removeButton}
                  >
                    <X size={17} color={colors.textMuted} strokeWidth={2} />
                  </Pressable>
                </View>
              </CollectionRow>
            );
          })}
        </View>
      )}

      <Text style={[typography.meta, styles.note, { color: colors.textMuted }]}>
        Wishlist entries never change your owned quantities. Acquiring adds one near-mint copy
        and removes the wishlist entry; both can be undone.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.xs,
  },
  actions: {
    alignItems: 'flex-end',
    gap: spacing.xxs,
  },
  acquire: {
    minHeight: 36,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.button,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  removeButton: {
    width: 36,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    marginTop: spacing.lg,
  },
});
