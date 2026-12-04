import { ShieldCheck, Users } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { PageHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { DemoBadge, Panel } from '@/components/ui/Panel';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

const planned = [
  'Opt-in collector profiles with public fields only.',
  'Trade matching between duplicate and wishlist lists.',
  'Offers with explicit confirmation, separate from shipping.',
  'Reporting, blocking and moderation before any feed is public.',
];

export default function SocialScreen() {
  const { colors } = useTheme();

  return (
    <Screen>
      <PageHeader title="Social" subtitle="Preview · not available yet" />

      <Panel style={styles.hero}>
        <View style={[styles.iconWrap, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          <Users size={26} color={colors.textMuted} strokeWidth={1.7} />
        </View>
        <Text accessibilityRole="header" style={[typography.section, styles.title, { color: colors.text }]}>
          Trading needs accounts, moderation and legal review
        </Text>
        <Text style={[typography.body, styles.body, { color: colors.textMuted }]}>
          This tab is an honest placeholder. There is no feed, no profiles and no trade offers
          to interact with, so nothing here can pretend to succeed.
        </Text>
        <DemoBadge label="Preview only" />
      </Panel>

      <View style={styles.list}>
        <Text style={[typography.section, { color: colors.text }]}>What is planned</Text>
        {planned.map((item) => (
          <View key={item} style={styles.item}>
            <View style={[styles.bullet, { backgroundColor: colors.primaryDecorative }]} />
            <Text style={[typography.body, styles.itemText, { color: colors.text }]}>{item}</Text>
          </View>
        ))}
      </View>

      <Panel tone="muted" style={styles.privacy}>
        <View style={styles.privacyHeader}>
          <ShieldCheck size={15} color={colors.textMuted} strokeWidth={2} />
          <Text style={[typography.metaStrong, { color: colors.text }]}>Privacy first</Text>
        </View>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Your collection is private by default and stays on this device. Nothing is uploaded
          or shared, and there is no account to opt into yet.
        </Text>
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: radius.panel,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    maxWidth: 340,
  },
  body: {
    maxWidth: 420,
  },
  list: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
  },
  itemText: {
    flex: 1,
  },
  privacy: {
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
