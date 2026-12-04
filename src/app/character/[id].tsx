import { router, useLocalSearchParams } from 'expo-router';
import { Filter, SearchX } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CardTile } from '@/components/catalog/CardTile';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterGroup } from '@/components/ui/FilterGroup';
import { FilterSheet } from '@/components/ui/FilterSheet';
import { countLabel } from '@/domain/format';
import type { Language } from '@/domain/types';
import { useCollection } from '@/features/collection/CollectionProvider';
import {
  characterProfile,
  findEdition,
  findSet,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { minTarget, radius, spacing, typography } from '@/theme/tokens';

type CharacterOwnership = 'all' | 'owned' | 'missing';

/**
 * Every printing of one character, with the collector's counts. Follow and the
 * character index are deliberately absent: local follow state does not exist yet,
 * and Explore still reaches a character through its card.
 */
export default function CharacterScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const characterId = Array.isArray(params.id) ? params.id[0] : params.id;
  const profile = characterId ? characterProfile(characterId) : undefined;
  const printings = profile?.printings ?? [];

  const { colors } = useTheme();
  const { quantityFor, isWishlisted, setQuantity } = useCollection();
  const [ownership, setOwnership] = useState<CharacterOwnership>('all');
  const [setId, setSetId] = useState('all');
  const [language, setLanguage] = useState<Language | 'all'>('all');
  const [sheetOpen, setSheetOpen] = useState(false);

  const seenSets = new Set<string>();
  const setOptions = printings.flatMap((printing) => {
    if (seenSets.has(printing.setId)) return [];
    seenSets.add(printing.setId);
    const set = findSet(printing.setId);
    if (!set) return [];
    const edition = findEdition(set.editionId);
    const qualifier = edition?.name ?? set.editionId;
    return [
      {
        id: set.id,
        name: qualifier === set.name ? set.name : `${set.name} · ${qualifier}`,
      },
    ];
  });

  const ownedCount = printings.filter((printing) => quantityFor(printing.id) > 0).length;

  const visible = printings.filter(
    (printing) =>
      (ownership === 'all' ||
        (ownership === 'owned'
          ? quantityFor(printing.id) > 0
          : quantityFor(printing.id) === 0)) &&
      (setId === 'all' || printing.setId === setId) &&
      (language === 'all' || printing.language === language),
  );

  // The sheet owns set and language only; ownership is a separate tab bar.
  const filtersActive = setId !== 'all' || language !== 'all';

  const resetFilters = () => {
    setOwnership('all');
    setSetId('all');
    setLanguage('all');
  };

  if (!profile) {
    return (
      <Screen padBottom>
        <DetailHeader title="Character" />
        <EmptyState
          icon={SearchX}
          title="Character not found"
          message="This character is not in the active catalog. It may have been removed."
          actionLabel="Browse sets"
          onAction={() => router.replace('/explore')}
        />
      </Screen>
    );
  }

  return (
    <Screen padBottom>
            <DetailHeader
        title={profile.name}
        subtitle={`${countLabel(printings.length, 'printing')} · ${countLabel(setOptions.length, 'set')}`}
      />

      {profile.aliases.length > 0 ? (
        <Text style={[typography.meta, styles.alias, { color: colors.textMuted }]}> 
          Also known as {profile.aliases.join(', ')}
        </Text>
      ) : null}

      <View
        role="group"
        accessibilityLabel="Ownership"
        testID="ownership-group"
        style={styles.counts}
      >
        <Chip
          label="All"
          count={String(printings.length)}
          accessibilityRole="togglebutton"
          selected={ownership === 'all'}
          testID="ownership-all"
          onPress={() => setOwnership('all')}
        />
        <Chip
          label="Owned"
          count={String(ownedCount)}
          accessibilityRole="togglebutton"
          selected={ownership === 'owned'}
          testID="ownership-owned"
          onPress={() => setOwnership('owned')}
        />
        <Chip
          label="Missing"
          count={String(printings.length - ownedCount)}
          accessibilityRole="togglebutton"
          selected={ownership === 'missing'}
          testID="ownership-missing"
          onPress={() => setOwnership('missing')}
        />
      </View>

      <View style={styles.controlRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Filters${filtersActive ? ', active' : ''}`}
          hitSlop={4}
          testID="character-filters"
          onPress={() => setSheetOpen(true)}
          style={({ pressed }) => [
            styles.control,
            {
              borderColor: colors.border,
              backgroundColor: colors.surface,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Filter
            size={15}
            color={filtersActive ? colors.text : colors.textMuted}
            strokeWidth={2}
          />
          <Text style={[typography.meta, { color: colors.text }]}>Filters</Text>
        </Pressable>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {visible.length} of {printings.length} printings
        </Text>
      </View>

      {printings.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No printings for this character"
          message="The active catalog links no printing to this character yet."
          actionLabel="Browse sets"
          onAction={() => router.replace('/explore')}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No printings match these filters"
          message="Clear the ownership, set or language filter to see the rest of this character."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <View style={styles.grid}>
          {visible.map((printing) => (
            <View key={printing.id} style={styles.gridItem}>
              <CardTile
                printing={printing}
                density="two"
                quantity={quantityFor(printing.id)}
                wishlisted={isWishlisted(printing.id)}
                onChangeQuantity={(next) => setQuantity(printing.id, next)}
                onOpen={() =>
                  router.push({
                    pathname: '/card/[id]',
                    params: { id: printing.id },
                  })
                }
              />
            </View>
          ))}
        </View>
      )}

      <FilterSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Filters"
      >
        <FilterGroup title="Set">
          <Chip
            label="All"
            selected={setId === 'all'}
            onPress={() => setSetId('all')}
          />
          {setOptions.map((set) => (
            <Chip
              key={set.id}
              label={set.name}
              selected={setId === set.id}
              testID={`set-filter-${set.id}`}
              onPress={() => setSetId(set.id)}
            />
          ))}
        </FilterGroup>

        <FilterGroup title="Print language">
          <Chip
            label="All"
            selected={language === 'all'}
            onPress={() => setLanguage('all')}
          />
          <Chip
            label="English"
            selected={language === 'en'}
            onPress={() => setLanguage('en')}
          />
          <Chip
            label="中文"
            selected={language === 'zh'}
            onPress={() => setLanguage('zh')}
          />
        </FilterGroup>

        <Button label="Done" onPress={() => setSheetOpen(false)} />
      </FilterSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  alias: {
    marginBottom: spacing.sm,
  },
  counts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  controlRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  control: {
    minHeight: minTarget,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  gridItem: {
    width: '48%',
  },
});
