import { router } from 'expo-router';
import { Filter, Layers } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CollectionRow } from '@/components/catalog/CollectionRow';
import { QuantityStepper } from '@/components/catalog/QuantityStepper';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterGroup } from '@/components/ui/FilterGroup';
import { FilterSheet } from '@/components/ui/FilterSheet';
import { PRICE_SORT_OPTIONS, SortControl } from '@/components/ui/SortControl';
import { CONDITION_LABELS, ownedEntries, sortPrintings } from '@/domain/collection';
import { countLabel } from '@/domain/format';
import { finishLabel } from '@/domain/labels';
import { formatUsd, priceGuideCheckedLabel } from '@/domain/pricecharting';
import type { InventoryEntry, Language, Printing, SortKey } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useRemoveWithUndo } from '@/features/collection/useRemoveWithUndo';
import { useStoredPrices } from '@/features/prices/useStoredPrices';
import {
  allRarities,
  findPrinting,
  getRarity,
  rarityLabel,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

export default function OwnedCardsScreen() {
  const { colors } = useTheme();
  const { state, setQuantity } = useCollection();
  const removeWithUndo = useRemoveWithUndo();

  const [sort, setSort] = useState<SortKey>('code');
  const [rarityId, setRarityId] = useState('all');
  const [language, setLanguage] = useState<Language | 'all'>('all');
  const [sheetOpen, setSheetOpen] = useState(false);

  const owned = useMemo(() => {
    const items: { entry: InventoryEntry; printing: Printing }[] = [];
    for (const entry of ownedEntries(state.inventory)) {
      const printing = findPrinting(entry.printingId);
      if (printing) items.push({ entry, printing });
    }
    return items;
  }, [state.inventory]);

  // Only the sets with an owned row need their guide, so opening the list
  // matches one guide's rows, not every set's printings. It still only reads
  // the copy the card page keeps: nothing is fetched, refreshed or written.
  const ownedSetIds = useMemo(
    () => [...new Set(owned.map(({ printing }) => printing.setId))],
    [owned],
  );
  const storedPrices = useStoredPrices(ownedSetIds);

  // The price sort reads the same stored values the rows show, in cents by
  // printing id; a card its guide leaves unpriced sorts after the priced ones.
  const priceCents = useMemo(() => {
    const cents = new Map<string, number>();
    for (const [printingId, value] of storedPrices) cents.set(printingId, value.cents);
    return cents;
  }, [storedPrices]);

  const visible = useMemo(() => {
    const filtered = owned.filter(
      ({ printing }) =>
        (rarityId === 'all' || printing.rarityId === rarityId) &&
        (language === 'all' || printing.language === language),
    );
    const byId = new Map(filtered.map((item) => [item.printing.id, item]));
    const ordered = sortPrintings(
      filtered.map((item) => item.printing),
      sort,
      allRarities().map((rarity) => rarity.id),
      priceCents,
    );
    return ordered.flatMap((printing) => {
      const item = byId.get(printing.id);
      return item ? [item] : [];
    });
  }, [owned, rarityId, language, sort, priceCents]);

  const totalCards = owned.reduce((sum, item) => sum + item.entry.quantity, 0);

  return (
    <Screen padBottom>
      <DetailHeader
        title="Owned cards"
        subtitle={`${countLabel(owned.length, 'printing')} · ${countLabel(totalCards, 'card')}`}
      />

      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open rarity and language filters"
          onPress={() => setSheetOpen(true)}
          style={({ pressed }) => [
            styles.control,
            { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Filter size={15} color={colors.text} strokeWidth={2} />
          <Text style={[typography.meta, { color: colors.text }]}>Filters</Text>
        </Pressable>
        <SortControl value={sort} onChange={setSort} options={PRICE_SORT_OPTIONS} />
      </View>

      {owned.length > 0 ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {"Prices are PriceCharting's own current card values, not sold history and not a quote, and a printing shows one only when its set's guide lists it. Nothing is fetched on this screen: a value appears once the card page has stored the guide."}
        </Text>
      ) : null}

      {owned.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Your shelf is empty"
          message="Add a card from Explore or the search screen and it will appear here."
          actionLabel="Browse the catalog"
          onAction={() => router.push('/explore')}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No owned cards match"
          message="Clear the rarity or language filter to see the rest of your collection."
          actionLabel="Reset filters"
          onAction={() => {
            setRarityId('all');
            setLanguage('all');
          }}
        />
      ) : (
        <View style={styles.list}>
          {visible.map(({ printing, entry }) => {
            const rarity = getRarity(printing.rarityId);
            const price = storedPrices.get(printing.id);
            return (
              <CollectionRow
                key={printing.id}
                printing={printing}
                detail={[
                  `${rarity?.code ?? 'Unrated'} · ${finishLabel(printing.finish)}`,
                  CONDITION_LABELS[entry.condition],
                  ...(price && priceGuideCheckedLabel(price.checkedAt)
                    ? [
                        `PriceCharting ${formatUsd(price.cents)} · checked ${priceGuideCheckedLabel(price.checkedAt)}`,
                      ]
                    : []),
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
            );
          })}
        </View>
      )}

      <FilterSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title="Filters">
        <FilterGroup title="Rarity">
          <Chip label="All" selected={rarityId === 'all'} onPress={() => setRarityId('all')} />
          {allRarities().map((rarity) => (
            <Chip
              key={rarity.id}
              label={rarity.code}
              selected={rarityId === rarity.id}
              onPress={() => setRarityId(rarity.id)}
              accessibilityLabel={`${rarity.code}, ${rarity.label}`}
            />
          ))}
        </FilterGroup>
        <Text style={[typography.meta, { color: colors.textMuted }]}>{rarityLabel(rarityId)}</Text>

        <FilterGroup title="Print language">
          <Chip
            label="All"
            selected={language === 'all'}
            onPress={() => setLanguage('all')}
          />
          <Chip label="English" selected={language === 'en'} onPress={() => setLanguage('en')} />
          <Chip label="中文" selected={language === 'zh'} onPress={() => setLanguage('zh')} />
        </FilterGroup>

        <Button label="Done" onPress={() => setSheetOpen(false)} />
      </FilterSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  control: {
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  list: {
    gap: spacing.xs,
  },
});
