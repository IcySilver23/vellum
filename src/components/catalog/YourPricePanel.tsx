import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import {
  amountText,
  draftToRecord,
  type RecordDraft,
  type RecordProblem,
} from '@/domain/cardPriceRecord';
import { releaseLabel } from '@/domain/labels';
import { formatUsd } from '@/domain/pricecharting';
import { useToast } from '@/features/feedback/ToastProvider';
import { recordRemovedToast } from '@/features/prices/recordRemovedToast';
import { useCardPriceRecord } from '@/features/prices/useCardPriceRecord';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

const PROBLEM_TEXT: Record<RecordProblem, string> = {
  'own-amount': 'Enter your price as a number above zero. Clear both fields to remove it.',
  'own-date': 'Enter the day you recorded it as YYYY-MM-DD.',
  'ask-amount': 'Enter the asking price as a number above zero. Clear both fields to remove it.',
  'ask-date': 'Enter the day you saw the listing as YYYY-MM-DD.',
};

const EMPTY_DRAFT: RecordDraft = { ownAmount: '', ownDate: '', askAmount: '', askDate: '' };

/** One text field of the form, so the amount and the day share a style. */
function Field({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  decimal = false,
  style,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  decimal?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      keyboardType={decimal ? 'decimal-pad' : 'default'}
      inputMode={decimal ? 'decimal' : 'text'}
      autoCapitalize="none"
      autoCorrect={false}
      accessibilityLabel={accessibilityLabel}
      style={[
        typography.body,
        styles.input,
        style,
        { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
      ]}
    />
  );
}

function RecordRow({
  heading,
  cents,
  date,
  note,
}: {
  heading: string;
  cents: number | null;
  date: string | null;
  note(day: string): string;
}) {
  const { colors } = useTheme();
  const day = date ? releaseLabel(date, 'day') : null;

  return (
    <View style={styles.recordRow}>
      <Text style={[typography.meta, { color: colors.textMuted }]}>{heading}</Text>
      {cents !== null && day ? (
        <>
          <Text style={[typography.section, { color: colors.text }]}>{formatUsd(cents)}</Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>{note(day)}</Text>
        </>
      ) : (
        <Text style={[typography.body, { color: colors.textMuted }]}>Not recorded</Text>
      )}
    </View>
  );
}

/**
 * The collector's own numbers for one printing: the price they recorded and the
 * asking price they saw, each with its day. They sit in their own panel beside
 * PriceCharting's value, are labelled as the collector's notes, and are never
 * shown as a market value or added to a published figure.
 */
export function YourPricePanel({ printingId, label }: { printingId: string; label: string }) {
  const { colors } = useTheme();
  const { record, ready, save } = useCardPriceRecord(printingId);
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<RecordDraft>(EMPTY_DRAFT);
  const [problem, setProblem] = useState<RecordProblem | null>(null);

  const begin = () => {
    // Only a pair that was recorded gets a day back: pre-filling today's date
    // for a blank half would demand an asking price the collector never saw.
    setDraft({
      ownAmount: amountText(record?.ownCents ?? null),
      ownDate: record?.ownDate ?? '',
      askAmount: amountText(record?.askCents ?? null),
      askDate: record?.askDate ?? '',
    });
    setProblem(null);
    setEditing(true);
  };

  const commit = () => {
    const { record: next, problem: issue } = draftToRecord(draft);
    if (issue) {
      setProblem(issue);
      return;
    }
    void save(next);
    setEditing(false);
  };

  const remove = () => {
    const previous = record;
    if (!previous) return;
    void save(null);
    setEditing(false);
    showToast(
      recordRemovedToast(label, () => {
        void save(previous);
      }),
    );
  };

  const pairFields = (
    amountKey: 'ownAmount' | 'askAmount',
    dateKey: 'ownDate' | 'askDate',
    amountLabel: string,
    dateLabel: string,
  ) => (
    <View style={styles.fields}>
      <Field
        value={draft[amountKey]}
        onChangeText={(text) => setDraft((current) => ({ ...current, [amountKey]: text }))}
        placeholder="0.00"
        accessibilityLabel={amountLabel}
        decimal
        style={styles.amountField}
      />
      <Field
        value={draft[dateKey]}
        onChangeText={(text) => setDraft((current) => ({ ...current, [dateKey]: text }))}
        placeholder="YYYY-MM-DD"
        accessibilityLabel={dateLabel}
        style={styles.dateField}
      />
    </View>
  );

  return (
    <Panel style={styles.panel}>
      <Text style={[typography.bodyStrong, { color: colors.text }]}>Your record</Text>
      <Text style={[typography.meta, { color: colors.textMuted }]}>
        Prices you noted yourself, kept on this device. They are not PriceCharting&apos;s
        values and not market values.
      </Text>

      {!ready ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>Reading your record…</Text>
      ) : editing ? (
        <View style={styles.form}>
          <Text style={[typography.meta, { color: colors.textMuted }]}>Your price</Text>
          {pairFields('ownAmount', 'ownDate', 'Your price in dollars', 'Day you recorded it')}
          {problem === 'own-amount' || problem === 'own-date' ? (
            <Text style={[typography.meta, { color: colors.error }]}>{PROBLEM_TEXT[problem]}</Text>
          ) : null}

          <Text style={[typography.meta, { color: colors.textMuted }]}>Listed at</Text>
          {pairFields(
            'askAmount',
            'askDate',
            'Asking price you saw in dollars',
            'Day you saw the listing',
          )}
          {problem === 'ask-amount' || problem === 'ask-date' ? (
            <Text style={[typography.meta, { color: colors.error }]}>{PROBLEM_TEXT[problem]}</Text>
          ) : null}

          <View style={styles.actions}>
            <Button
              label="Save record"
              onPress={commit}
              variant="primary"
              fullWidth={false}
              accessibilityHint={`Saves your price and asking price for ${label}`}
              testID="card-price-save"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel editing your record"
              onPress={() => setEditing(false)}
              style={({ pressed }) => [
                styles.chip,
                { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text style={[typography.meta, { color: colors.text }]}>Cancel</Text>
            </Pressable>
          </View>
          {record ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove your price record for ${label}`}
              onPress={remove}
              style={({ pressed }) => [
                styles.chip,
                styles.dangerChip,
                { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text style={[typography.meta, { color: colors.error }]}>Remove record</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={styles.rows}>
          <RecordRow
            heading="Your price"
            cents={record?.ownCents ?? null}
            date={record?.ownDate ?? null}
            note={(day) => `Recorded ${day}. Your own note, not a market value.`}
          />
          <RecordRow
            heading="Listed at"
            cents={record?.askCents ?? null}
            date={record?.askDate ?? null}
            note={(day) => `An asking price you saw on ${day}. An ask is not a sale.`}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              record ? 'Edit your price record' : 'Record a price for this card'
            }
            onPress={begin}
            style={({ pressed }) => [
              styles.chip,
              { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
            ]}
            testID="card-price-edit"
          >
            <Text style={[typography.meta, { color: colors.text }]}>
              {record ? 'Edit record' : 'Record a price'}
            </Text>
          </Pressable>
        </View>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  rows: {
    gap: spacing.sm,
    marginTop: spacing.xxs,
  },
  recordRow: {
    gap: 2,
  },
  form: {
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  fields: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  // TextInput keeps an intrinsic browser width on web unless it may shrink.
  amountField: {
    flex: 1,
    minWidth: 0,
  },
  dateField: {
    flex: 1.4,
    minWidth: 0,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
    marginTop: spacing.xxs,
  },
  chip: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerChip: {
    marginTop: 2,
  },
});
