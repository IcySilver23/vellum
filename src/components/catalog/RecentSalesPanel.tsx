import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Panel } from '@/components/ui/Panel';
import { releaseLabel } from '@/domain/labels';
import { formatUsd } from '@/domain/pricecharting';
import {
  SOLD_PAGE_SIZE,
  SOLD_WINDOW_DAYS,
  soldDayLabel,
  type SoldListing,
} from '@/domain/soldListings';
import { useSoldPrices, type SoldCheckProblem } from '@/features/prices/useSoldPrices';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

const PROBLEM_COPY: Record<SoldCheckProblem, { title: string; detail: string }> = {
  'no-key': {
    title: 'Sold prices are not set up',
    detail:
      'This server has no key for The Card API. Add CARD_API_KEY to its environment and restart the server.',
  },
  unauthorized: {
    title: 'Sold prices unavailable',
    detail: 'The Card API refused the API key. Check CARD_API_KEY on the server.',
  },
  'rate-limited': {
    title: 'Sold price check limit reached',
    detail:
      'The Card API refused the check. Its free tier allows 2,000 sales rows a day, so the daily allowance may be used up. Try again the next day.',
  },
  unreachable: {
    title: 'Sold prices unavailable',
    detail: 'The Card API did not answer, so no sold price is shown rather than a guess.',
  },
  invalid: {
    title: 'Sold prices unavailable',
    detail: 'The Card API sent an answer the app could not read, so no sold price is shown.',
  },
};

function windowText(days: number): string {
  const years = Math.round(days / 365);
  if (years >= 1) return `the last ${years === 1 ? 'year' : `${years} years`}`;
  return `the last ${days} ${days === 1 ? 'day' : 'days'}`;
}

/** One sale: the price paid and the day on its first line, the title below. */
function SaleRow({ sale, index }: { sale: SoldListing; index: number }) {
  const { colors } = useTheme();
  const day = soldDayLabel(sale.soldAt) ?? sale.soldAt;

  const body = (
    <>
      <View style={styles.saleHead}>
        <Text style={[typography.bodyStrong, { color: colors.text }]}>
          {formatUsd(sale.priceCents)}
        </Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>{day}</Text>
      </View>
      <Text
        style={[typography.meta, styles.saleTitle, { color: colors.textMuted }]}
        numberOfLines={2}
      >
        {sale.title}
      </Text>
      {sale.bestOffer ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>Accepted Best Offer</Text>
      ) : null}
    </>
  );

  const url = sale.url;
  if (!url) {
    return (
      <View
        testID={`sold-row-${index}`}
        style={[styles.saleRow, { borderColor: colors.border }]}
      >
        {body}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Sale on ${day} for ${formatUsd(sale.priceCents)}: ${sale.title}`}
      accessibilityHint="Opens the eBay sale in your browser"
      testID={`sold-row-${index}`}
      onPress={() => {
        Linking.openURL(url).catch(() => undefined);
      }}
      style={({ pressed }) => [
        styles.saleRow,
        { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      {body}
    </Pressable>
  );
}

/**
 * eBay sold listings for one printing, read through The Card API only when the
 * collector asks. The newest sale is stated as "Last sold ... for ...", the
 * rows keep their titles so the card can be checked, and each row opens the
 * sale on eBay. Nothing here is averaged or treated as a valuation.
 */
export function RecentSalesPanel({ printingId, label }: { printingId: string; label: string }) {
  const { colors } = useTheme();
  const { stored, ready, checking, problem, check } = useSoldPrices(printingId);

  const checked = stored ? releaseLabel(stored.fetchedAt.slice(0, 10), 'day') : null;
  const latest = stored?.items[0] ?? null;
  const problemCopy = problem ? PROBLEM_COPY[problem] : null;
  const disabled = checking || !ready;
  const buttonLabel = checking ? 'Checking…' : stored ? 'Check again' : 'Look up recent sales';

  return (
    <Panel style={styles.panel}>
      <View style={styles.head}>
        <Text style={[typography.bodyStrong, { color: colors.text }]}>Recent sales</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            checking ? 'Checking sold prices' : `Look up recent sold prices for ${label}`
          }
          accessibilityState={{ disabled }}
          disabled={disabled}
          hitSlop={4}
          onPress={check}
          testID="sold-check"
          style={({ pressed }) => [
            styles.check,
            { borderColor: colors.border, opacity: disabled ? 0.55 : pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[typography.meta, { color: colors.text }]}>{buttonLabel}</Text>
        </Pressable>
      </View>

      {problemCopy ? (
        <View style={styles.block}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>{problemCopy.title}</Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>{problemCopy.detail}</Text>
        </View>
      ) : null}

      {!ready ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>Reading stored sales…</Text>
      ) : checking && !stored ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Checking eBay sold listings…
        </Text>
      ) : stored ? (
        latest ? (
          <>
            <View style={styles.block}>
              <Text style={[typography.meta, { color: colors.textMuted }]}>Last sold</Text>
              <Text style={[typography.section, { color: colors.text }]}>
                {`${soldDayLabel(latest.soldAt) ?? latest.soldAt} · ${formatUsd(latest.priceCents)}`}
              </Text>
            </View>
            <View style={styles.rows}>
              {stored.items.map((sale, index) => (
                <SaleRow
                  key={`${sale.soldAt}-${sale.priceCents}-${sale.title}`}
                  sale={sale}
                  index={index}
                />
              ))}
            </View>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              {`eBay sold listings for this card's code${checked ? `, read through The Card API on ${checked}` : ''}. The price is what the buyer paid for the item before shipping; tap a row to open the sale. Not a valuation.`}
            </Text>
          </>
        ) : (
          <View style={styles.block}>
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              No sold listings found
            </Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              {`The Card API found no confirmed eBay sale whose title carried this card's code in ${windowText(stored.windowDays)}${checked ? ` (checked ${checked})` : ''}. The eBay link above opens the live search page.`}
            </Text>
          </View>
        )
      ) : problemCopy ? null : (
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {`See when this card last sold on eBay and for how much. Each look-up asks The Card API for up to ${SOLD_PAGE_SIZE} sales rows, and asks again with the short code if the full code finds nothing; its free tier allows 2,000 rows a day and covers the last ${SOLD_WINDOW_DAYS} days.`}
        </Text>
      )}

      {checking && stored ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Checking for more recent sales…
        </Text>
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  check: {
    // The whole control is the tap target, so it keeps the 44 pt minimum.
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  block: {
    gap: 2,
  },
  rows: {
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  saleRow: {
    borderWidth: 1,
    borderRadius: radius.button,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 2,
    minHeight: 44,
    justifyContent: 'center',
  },
  saleHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  saleTitle: {
    flexShrink: 1,
  },
});
