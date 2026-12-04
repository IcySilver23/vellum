import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

/** Rows listed before the rest are counted; a broken dataset can drop hundreds. */
const MAX_LISTED_ISSUES = 8;

/** One dropped or checked row, named the way its own dataset names rows. */
export interface DatasetIssueItem {
  severity: 'error' | 'warning';
  /** What the row is, e.g. “Set mlp-moon-1 · releaseDate” or “packagingSpec”. */
  subject: string;
  message: string;
}

/**
 * The validation issues of one dataset. Both bundled imports drop a bad row
 * with a recorded issue, so the card catalog panel and the sealed products
 * panel say it the same way: what was dropped, which row, and why.
 */
export function DatasetIssues({ issues }: { issues: DatasetIssueItem[] }) {
  const { colors } = useTheme();

  if (issues.length === 0) {
    return (
      <Text style={[typography.meta, { color: colors.textMuted }]}>
        No validation issues recorded.
      </Text>
    );
  }

  const listed = issues.slice(0, MAX_LISTED_ISSUES);

  return (
    <View style={styles.issues}>
      <Text style={[typography.metaStrong, { color: colors.text }]}>
        {issues.length} validation issue{issues.length === 1 ? '' : 's'}
      </Text>
      {listed.map((issue, index) => (
        <View key={`${issue.subject}-${index}`} style={styles.row}>
          <Text
            style={[
              typography.metaStrong,
              { color: issue.severity === 'error' ? colors.error : colors.text },
            ]}
          >
            {issue.severity === 'error' ? 'Dropped' : 'Check'} · {issue.subject}
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>{issue.message}</Text>
        </View>
      ))}
      {issues.length > listed.length ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {issues.length - listed.length} more not listed here.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  issues: {
    gap: spacing.xs,
  },
  row: {
    gap: 2,
  },
});
