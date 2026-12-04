import { router } from 'expo-router';
import {
  ArrowUpRight,
  Copy,
  Heart,
  ScanLine,
  Search,
  Settings as SettingsIcon,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { SetTile } from '@/components/catalog/SetTile';
import { PageHeader, SectionHeader, Wordmark } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { IconButton } from '@/components/ui/IconButton';
import { CatalogBadge } from '@/components/catalog/CatalogBadge';
import { Panel, Stat } from '@/components/ui/Panel';
import { calcSetProgress, collectionSummary } from '@/domain/collection';
import { provenanceShortLabel } from '@/domain/provenance';
import { useCollection } from '@/features/collection/CollectionProvider';
import {
  allPrintings,
  allSets,
  currentCatalogMeta,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface QuickAction {
  icon: LucideIcon;
  label: string;
  hint: string;
  href: string;
}

const quickActions: QuickAction[] = [
  { icon: Search, label: 'Search', hint: 'Find a code or name', href: '/search' },
  { icon: ScanLine, label: 'Scan', hint: 'Manual code lookup', href: '/scan' },
  { icon: Heart, label: 'Wishlist', hint: 'Cards you are chasing', href: '/collection/wishlist' },
  { icon: Copy, label: 'Duplicates', hint: 'Extra copies to sort', href: '/collection/duplicates' },
];

export default function HomeScreen() {
  const { colors } = useTheme();
  const { state } = useCollection();
  const { width } = useWindowDimensions();
  const twoColumnActions = width < 380;

  const meta = currentCatalogMeta();
  const printings = useMemo(() => allPrintings(), []);
  const sets = useMemo(() => allSets(), []);

  const summary = useMemo(() => collectionSummary(state, printings), [state, printings]);
  const progressBySet = useMemo(
    () =>
      sets.map((set) => ({
        set,
        progress: calcSetProgress(set.id, printings, state.inventory, set.cardCount),
      })),
    [sets, printings, state.inventory],
  );

  return (
    <Screen>
      <View style={styles.topBar}>
        <Wordmark />
        <View style={styles.topActions}>
          <CatalogBadge />
          <IconButton
            icon={SettingsIcon}
            label="Settings"
            onPress={() => router.push('/settings')}
          />
        </View>
      </View>

      <PageHeader
        accessory={
          <Text style={[typography.eyebrow, { color: colors.textMuted }]}>
            My Little Pony · {provenanceShortLabel(meta?.provenance ?? null)}
          </Text>
        }
        title="Welcome back"
        subtitle="Your collection, stored on this device"
      />

      <Panel style={styles.hero}>
        <Text style={[typography.eyebrow, { color: colors.textMuted }]}>Cards collected</Text>
        <Text style={[typography.display, styles.heroNumber, { color: colors.text }]}>
          {summary.totalCards}
        </Text>
        <View style={styles.heroStats}>
          <Stat label="Unique" value={summary.uniquePrintings} />
          <Stat label="Duplicates" value={summary.duplicateCopies} />
          <Stat label="Sets" value={sets.length} />
        </View>
        <View style={[styles.heroDivider, { backgroundColor: colors.border }]} />
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {provenanceShortLabel(meta?.provenance ?? null)} catalog · no market valuation available
        </Text>
      </Panel>

      <SectionHeader title="Quick actions" />
      <View style={styles.quickRow}>
        {quickActions.map((action) => (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            accessibilityLabel={`${action.label}. ${action.hint}`}
            onPress={() => router.push(action.href as never)}
            style={({ pressed }) => [
              styles.quick,
              twoColumnActions && styles.quickHalf,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.82 : 1,
              },
            ]}
          >
            <action.icon size={19} color={colors.primaryAction} strokeWidth={2} />
            <Text style={[typography.metaStrong, { color: colors.text }]}>{action.label}</Text>
            <Text numberOfLines={2} style={[typography.meta, styles.quickHint, { color: colors.textMuted }]}>
              {action.hint}
            </Text>
          </Pressable>
        ))}
      </View>

      {summary.duplicateCopies > 0 ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${summary.duplicateCopies} duplicate ${summary.duplicateCopies === 1 ? 'copy' : 'copies'}. Review them`}
          onPress={() => router.push('/collection/duplicates')}
          style={({ pressed }) => [
            styles.duplicateRow,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Copy size={16} color={colors.text} strokeWidth={2} />
          <Text style={[typography.meta, styles.duplicateText, { color: colors.text }]}>
            {summary.duplicateCopies} duplicate {summary.duplicateCopies === 1 ? 'copy' : 'copies'} to sort
          </Text>
          <ArrowUpRight size={15} color={colors.textMuted} strokeWidth={2} />
        </Pressable>
      ) : null}

      <SectionHeader
        title="Continue collecting"
        action={
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Open the full collection"
            onPress={() => router.push('/collection')}
            hitSlop={8}
          >
            <Text style={[typography.meta, { color: colors.textMuted }]}>All</Text>
          </Pressable>
        }
      />
      <View style={styles.setList}>
        {progressBySet.map(({ set, progress }) => (
          <SetTile
            key={set.id}
            set={set}
            progress={progress}
            onPress={() => router.push({ pathname: '/set/[id]', params: { id: set.id } })}
          />
        ))}
      </View>

      <Text style={[typography.meta, { color: colors.textMuted }]}>
        Prices, news and trading are not part of this build. Release dates follow the dataset
        source and stay labelled with their precision.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  hero: {
    gap: spacing.xxs,
    marginBottom: spacing.xl,
  },
  heroNumber: {
    fontSize: 44,
    lineHeight: 48,
  },
  heroStats: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.xs,
  },
  heroDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.xs,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xl,
  },
  quick: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.panel,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    gap: 3,
    minHeight: 84,
  },
  quickHalf: {
    flexBasis: '47%',
    flexGrow: 1,
  },
  quickHint: {
    fontSize: 11,
    lineHeight: 14,
  },
  duplicateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.button,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    minHeight: 44,
  },
  duplicateText: {
    flex: 1,
  },
  setList: {
    gap: spacing.xs,
    marginBottom: spacing.xl,
  },
});
