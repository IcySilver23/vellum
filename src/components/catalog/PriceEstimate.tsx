import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Panel } from '@/components/ui/Panel';
import {
  formatUsd,
  priceGuideCheckedLabel,
  type SetCompletionEstimate,
} from '@/domain/pricecharting';
import type { SetPricesStatus } from '@/features/prices/useSetPrices';
import { staticRelease } from '@/features/release/siteMode';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

/**
 * What the rest of the set would cost at PriceCharting's current values.
 * A card the guide does not price is left out instead of counted as free, and a
 * failed read says so rather than showing the last number as if it were today's.
 */
export function PriceEstimate({
  estimate,
  status,
  checking,
  fetchedAt,
  onRefresh,
}: {
  estimate: SetCompletionEstimate | null;
  status: SetPricesStatus;
  checking: boolean;
  fetchedAt: string | null;
  onRefresh(): void;
}) {
  const { colors } = useTheme();
  const checked = priceGuideCheckedLabel(fetchedAt);

  return (
    <Panel style={styles.panel}>
      <View style={styles.head}>
        <Text style={[typography.bodyStrong, { color: colors.text }]}>Finish this set</Text>
        {staticRelease() ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Check PriceCharting prices again"
            accessibilityState={{ disabled: checking }}
            disabled={checking}
            hitSlop={4}
            onPress={onRefresh}
            style={({ pressed }) => [
              styles.check,
              { borderColor: colors.border, opacity: checking ? 0.55 : pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[typography.meta, { color: colors.text }]}>
              {checking ? 'Checking…' : 'Check again'}
            </Text>
          </Pressable>
        )}
      </View>

      {estimate ? (
        <View style={styles.body}>
          <Text
            accessibilityRole="text"
            accessibilityLabel={`Finish this set for about ${formatUsd(estimate.totalCents)}`}
            style={[typography.numberSmall, { color: colors.text }]}
          >
            {`~${formatUsd(estimate.totalCents)}`}
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {`${estimate.priced} of ${estimate.missing} missing printings priced`}
          </Text>
        </View>
      ) : status === 'loading' ? (
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Checking PriceCharting for prices…
        </Text>
      ) : status === 'unavailable' ? (
        <View style={styles.body}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>Prices unavailable</Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            PriceCharting did not answer, so no estimate is shown rather than a guess.
          </Text>
        </View>
      ) : (
        <Text style={[typography.body, { color: colors.textMuted }]}>
          PriceCharting prices none of the missing printings in this set, so there is no
          estimate to show.
        </Text>
      )}

      <Text style={[typography.meta, styles.note, { color: colors.textMuted }]}>
        {`PriceCharting's own current card values${checked ? `, checked ${checked}` : ''}. They are not sold history and not a quote; a card the guide leaves unpriced is left out of the estimate instead of counted as free.`}
      </Text>
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  check: {
    // The whole row is the tap target, so it keeps the 44 pt minimum.
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  body: {
    gap: 2,
  },
  note: {
    marginTop: 2,
  },
});
