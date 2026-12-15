import { router } from 'expo-router';
import { BookOpen, ChevronRight, Copy, Heart, Layers, Plus, Tag } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { SetTile } from '@/components/catalog/SetTile';
import { PageHeader, SectionHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Panel, Stat } from '@/components/ui/Panel';
import { sortBinders } from '@/domain/binders';
import {
  calcSetProgress,
  collectionSummary,
  duplicateEntries,
} from '@/domain/collection';
import { countLabel } from '@/domain/format';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useDesktopLayout } from '@/hooks/useDesktopLayout';
import { allPrintings, allSets } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface CollectionLink {
  icon: LucideIcon;
  label: string;
  detail: string;
  href: string;
}

export default function CollectionScreen() {
  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  const { state, createBinder } = useCollection();
  const [creating, setCreating] = useState(false);
  const [binderName, setBinderName] = useState('');

  const printings = useMemo(() => allPrintings(), []);
  const sets = useMemo(() => allSets(), []);
  const summary = useMemo(() => collectionSummary(state, printings), [state, printings]);
  const duplicates = useMemo(() => duplicateEntries(state.inventory), [state.inventory]);
  const wishCount = Object.keys(state.wishlist).length;
  const binders = useMemo(() => sortBinders(state.binders), [state.binders]);

  const submitBinder = () => {
    createBinder(binderName);
    setBinderName('');
    setCreating(false);
  };

  const links: CollectionLink[] = [
    {
      icon: Layers,
      label: 'All owned cards',
      detail: `${summary.uniquePrintings} printings · ${summary.totalCards} cards`,
      href: '/collection/cards',
    },
    {
      icon: Heart,
      label: 'Wishlist',
      detail: wishCount === 0 ? 'Nothing yet' : `${wishCount} printings`,
      href: '/collection/wishlist',
    },
    {
      icon: Tag,
      label: 'My prices',
      detail: 'Your own notes, apart from estimates',
      href: '/prices',
    },
    {
      icon: Copy,
      label: 'Duplicates',
      detail:
        summary.duplicateCopies === 0
          ? 'No extra copies'
          : `${duplicates.length} ${duplicates.length === 1 ? 'printing' : 'printings'} · ${summary.duplicateCopies} extra`,
      // Only one printing has extra copies in the demo collection today.
      href: '/collection/duplicates',
    },
  ];

  return (
    <Screen>
      <PageHeader title="Collection" subtitle="Stored on this device" />

      <Panel style={styles.overview}>
        <View style={styles.overviewRow}>
          <Stat label="Total cards" value={summary.totalCards} />
          <Stat label="Unique printings" value={summary.uniquePrintings} />
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.overviewRow}>
          <Stat label="Duplicate copies" value={summary.duplicateCopies} />
          <Stat label="Sets started" value={summary.setCount} />
        </View>
      </Panel>

      <View style={[styles.links, desktop && styles.linksDesktop]}>
        {links.map((link) => (
          <Pressable
            key={link.label}
            accessibilityRole="link"
            accessibilityLabel={`${link.label}. ${link.detail}`}
            onPress={() => router.push(link.href as never)}
            style={({ pressed }) => [
              styles.link,
              desktop && styles.linkDesktop,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={[styles.linkIcon, { backgroundColor: colors.surfaceMuted }]}>
              <link.icon size={17} color={colors.primaryAction} strokeWidth={2} />
            </View>
            <View style={styles.linkText}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>{link.label}</Text>
              <Text style={[typography.meta, { color: colors.textMuted }]}>{link.detail}</Text>
            </View>
            <ChevronRight size={17} color={colors.textMuted} strokeWidth={2} />
          </Pressable>
        ))}
      </View>

      <View style={styles.binderBlock}>
        <SectionHeader title="Binders" />
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Binders group cards you already own. Adding a card to a binder never changes how many
          copies you own.
        </Text>

        {binders.length > 0 ? (
          <View style={styles.binderList}>
            {binders.map((binder) => (
              <Pressable
                key={binder.id}
                accessibilityRole="link"
                accessibilityLabel={`${binder.name}. ${countLabel(binder.printingIds.length, 'card')}`}
                onPress={() =>
                  router.push({ pathname: '/binder/[id]', params: { id: binder.id } })
                }
                style={({ pressed }) => [
                  styles.link,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                    marginTop: 0,
                  },
                ]}
              >
                <View style={[styles.linkIcon, { backgroundColor: colors.surfaceMuted }]}> 
                  <BookOpen size={17} color={colors.primaryAction} strokeWidth={2} />
                </View>
                <View style={styles.linkText}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>
                    {binder.name}
                  </Text>
                  <Text style={[typography.meta, { color: colors.textMuted }]}>
                    {countLabel(binder.printingIds.length, 'card')}
                  </Text>
                </View>
                <ChevronRight size={17} color={colors.textMuted} strokeWidth={2} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {creating ? (
          <Panel tone="muted" style={styles.createPanel}>
            <Text style={[typography.metaStrong, { color: colors.text }]}>Name this binder</Text>
            <TextInput
              value={binderName}
              onChangeText={setBinderName}
              placeholder="Trade pile"
              placeholderTextColor={colors.textMuted}
              autoFocus
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={submitBinder}
              accessibilityLabel="Binder name"
              style={[
                typography.body,
                styles.binderInput,
                { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            />
            <Button
              label="Create binder"
              onPress={submitBinder}
              disabled={binderName.trim().length === 0}
            />
            <Button
              label="Cancel"
              variant="ghost"
              onPress={() => {
                setCreating(false);
                setBinderName('');
              }}
            />
          </Panel>
        ) : (
          <Button
            label={binders.length === 0 ? 'Create a binder' : 'New binder'}
            variant="secondary"
            icon={Plus}
            onPress={() => setCreating(true)}
            accessibilityHint="Opens a name field, then creates an empty binder"
          />
        )}
      </View>

      <SectionHeader title="Set progress" />
      <View style={[styles.setList, desktop && styles.setListDesktop]}>
        {sets.map((set) => (
          <View key={set.id} style={desktop ? styles.setCellDesktop : undefined}>
            <SetTile
              set={set}
              progress={calcSetProgress(set.id, printings, state.inventory, set.cardCount)}
              onPress={() => router.push({ pathname: '/set/[id]', params: { id: set.id } })}
            />
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  overview: {
    gap: spacing.sm,
  },
  overviewRow: {
    flexDirection: 'row',
    // Two stats share the row when they fit and take a line each when they do
    // not: at a large text size "Unique printings" is wider than half the panel.
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  links: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  linksDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  linkDesktop: {
    width: '48.8%',
    minWidth: 0,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.sm,
    minHeight: 60,
  },
  linkIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    flex: 1,
    gap: 1,
  },
  setList: {
    gap: spacing.xs,
  },
  setListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  setCellDesktop: {
    width: '48.8%',
    minWidth: 0,
  },
  binderBlock: {
    gap: spacing.xs,
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  binderList: {
    gap: spacing.xs,
  },
  createPanel: {
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  binderInput: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
