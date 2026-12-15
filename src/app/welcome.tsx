import { router } from 'expo-router';
import { ArrowRight, CircleHelp, ClipboardList, Search } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { BrandMark } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { CatalogBadge } from '@/components/catalog/CatalogBadge';
import { Panel } from '@/components/ui/Panel';
import { provenanceNote } from '@/domain/provenance';
import { useCollection } from '@/features/collection/CollectionProvider';
import { staticRelease } from '@/features/release/siteMode';
import { useDesktopLayout } from '@/hooks/useDesktopLayout';
import { allPrintings, currentCatalogMeta } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

const features = [
  {
    icon: ClipboardList,
    title: 'Track every printing',
    body: 'Owned, missing and duplicate copies, counted per printing rather than per card name.',
  },
  {
    icon: Search,
    title: 'Search the catalog',
    body: 'Printed code, card name or character alias, all stored on this device.',
  },
  {
    icon: CircleHelp,
    title: 'Know what is unknown',
    body: 'No invented prices. Unverified release dates and values stay labelled instead of guessed.',
  },
];

export default function WelcomeScreen() {
  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  const { state } = useCollection();
  const provenance = currentCatalogMeta()?.provenance ?? null;
  const hasCardRows = allPrintings().length > 0;

  const topRow = (
    <View style={styles.topRow}>
      <View style={styles.brandRow}>
        <BrandMark size={34} />
        <Text style={[typography.page, styles.brand, { color: colors.text }]}>Vellum</Text>
      </View>
      <CatalogBadge />
    </View>
  );

  const featureList = features.map((feature) => (
    <View key={feature.title} style={styles.feature}>
      <View
        style={[
          styles.featureIcon,
          { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        ]}
      >
        <feature.icon size={18} color={colors.primaryAction} strokeWidth={2} />
      </View>
      <View style={styles.featureText}>
        <Text style={[typography.bodyStrong, { color: colors.text }]}>{feature.title}</Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>{feature.body}</Text>
      </View>
    </View>
  ));

  const notice = (
    <Panel tone="muted" style={[styles.notice, desktop && styles.noticeDesktop]}>
      <Text style={[typography.metaStrong, { color: colors.text }]}>
        Public collector app · Phase 0–2
      </Text>
      <Text style={[typography.meta, { color: colors.textMuted }]}>
        {`${provenanceNote(provenance, hasCardRows)} ${
          staticRelease()
            ? 'PriceCharting values come from the snapshot taken when this site was built.'
            : 'PriceCharting values and eBay sold rows load only when you open a set or check a card.'
        } News, trading and photo recognition are not included yet.`}
      </Text>
    </Panel>
  );

  const actions = (
    <View style={styles.actions}>
      <Button
        label={state.onboardingComplete ? 'Continue to my collection' : 'Start collecting locally'}
        icon={ArrowRight}
        variant="holo"
        onPress={() => router.push(state.onboardingComplete ? '/home' : '/preferences')}
      />
      <Text
        style={[
          typography.meta,
          styles.footnote,
          desktop && styles.footnoteDesktop,
          { color: colors.textMuted },
        ]}
      >
        No sign-in for your collection. Your inventory is written to this device only.
      </Text>
    </View>
  );

  if (desktop) {
    return (
      <Screen padBottom>
        {topRow}
        <View style={styles.desktopHero}>
          <View style={styles.desktopCopy}>
            <Text
              style={[
                typography.display,
                styles.headline,
                styles.desktopHeadline,
                { color: colors.text },
              ]}
            >
              Your Kayou collection, properly organised.
            </Text>
            <Text
              style={[
                typography.body,
                styles.lede,
                styles.desktopLede,
                { color: colors.textMuted },
              ]}
            >
              A collector-first companion for checklisting cards, tracking quantities and keeping
              printings apart. Your collection works offline and needs no account.
            </Text>
            {actions}
          </View>
          <View style={styles.desktopSide}>
            <View
              style={[
                styles.desktopFeatures,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {featureList}
            </View>
            {notice}
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen padBottom>
      {topRow}

      <Text style={[typography.display, styles.headline, { color: colors.text }]}>
        Your Kayou collection, properly organised.
      </Text>
      <Text style={[typography.body, styles.lede, { color: colors.textMuted }]}>
        A collector-first companion for checklisting cards, tracking quantities and keeping
        printings apart. Your collection works offline and needs no account.
      </Text>

      <View style={styles.features}>{featureList}</View>

      {notice}

      {actions}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  brand: {
    fontSize: 24,
    letterSpacing: -0.8,
  },
  headline: {
    marginBottom: spacing.xs,
  },
  lede: {
    marginBottom: spacing.xl,
  },
  features: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  feature: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
    gap: 2,
  },
  notice: {
    gap: spacing.xxs,
    marginBottom: spacing.xl,
  },
  actions: {
    gap: spacing.sm,
  },
  footnote: {
    textAlign: 'center',
  },
  desktopHero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xxl,
  },
  desktopCopy: {
    flex: 1.1,
    minWidth: 0,
  },
  desktopSide: {
    flex: 0.9,
    minWidth: 300,
    maxWidth: 520,
    gap: spacing.lg,
  },
  desktopHeadline: {
    fontSize: 52,
    lineHeight: 56,
    letterSpacing: -1.6,
  },
  desktopLede: {
    fontSize: 16,
    lineHeight: 24,
    maxWidth: 520,
  },
  desktopFeatures: {
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.lg,
    gap: spacing.md,
  },
  noticeDesktop: {
    marginBottom: 0,
  },
  footnoteDesktop: {
    textAlign: 'left',
  },
});
