import { router } from 'expo-router';
import { CameraOff, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PageHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { DemoBadge, Panel } from '@/components/ui/Panel';
import { SearchField } from '@/components/ui/SearchField';
import { DEFAULT_SEARCH_FILTERS, searchCatalog } from '@/repositories/catalogRepository';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useDesktopLayout } from '@/hooks/useDesktopLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

export default function ScanScreen() {
  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  const { state } = useCollection();
  const [code, setCode] = useState('');

  const candidates = useMemo(
    () =>
      code.trim().length === 0
        ? []
        : searchCatalog(code, { ...DEFAULT_SEARCH_FILTERS, ownership: 'all' }, state.inventory)
            .printings,
    [code, state.inventory],
  );

  const submit = () => {
    const trimmed = code.trim();
    if (trimmed.length === 0) return;
    router.push({ pathname: '/search', params: { q: trimmed } });
  };

  return (
    <Screen>
      <PageHeader
        title="Scan"
        subtitle="Manual lookup shell · recognition not enabled"
      />

      <View style={desktop ? styles.desktopRow : undefined}>
        <View style={desktop ? styles.desktopColumn : undefined}>
          <Panel style={styles.cameraPanel}>
        <View style={[styles.cameraShell, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}>
          <CameraOff size={30} color={colors.textMuted} strokeWidth={1.6} />
          <Text style={[typography.bodyStrong, styles.cameraTitle, { color: colors.text }]}>
            Camera scanning is not in this build
          </Text>
          <Text style={[typography.meta, styles.cameraBody, { color: colors.textMuted }]}>
            There is no OCR or image matching here yet, and nothing is added automatically.
            Camera permission is not requested.
          </Text>
        </View>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Type the printed code instead. You will always confirm a candidate before a copy is
          added.
        </Text>
          </Panel>
        </View>

        <View style={desktop ? styles.desktopColumn : undefined}>
          <View
            style={[
              styles.lookup,
              desktop && [
                styles.lookupDesktop,
                { borderColor: colors.border, backgroundColor: colors.surface },
              ],
            ]}
          >
        <Text style={[typography.section, { color: colors.text }]}>Manual code lookup</Text>
        <SearchField
          value={code}
          onChangeText={setCode}
          onSubmit={submit}
          placeholder="Try DEMO-003"
          accessibilityLabel="Printed card code"
          testID="scan-code-input"
        />
        <Button
          label="Look up code"
          icon={Search}
          disabled={code.trim().length === 0}
          onPress={submit}
          accessibilityHint="Opens search results for this code"
        />
        {code.trim().length > 0 ? (
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {candidates.length === 0
              ? 'No printing in the active catalog matches that code yet.'
              : `${candidates.length} candidate ${candidates.length === 1 ? 'printing' : 'printings'} match in the active catalog.`}
          </Text>
        ) : (
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            Codes are not globally unique, so matches are shown as candidates rather than
            being trusted outright.
          </Text>
        )}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <DemoBadge label="Phase 1 shell" />
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Recognition is intentionally deferred. When it arrives it will run locally where
          possible, ask before uploading images, and still require confirmation.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  desktopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xl,
  },
  desktopColumn: {
    flex: 1,
    minWidth: 0,
  },
  cameraPanel: {
    gap: spacing.sm,
  },
  cameraShell: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.panel,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  cameraTitle: {
    textAlign: 'center',
  },
  cameraBody: {
    textAlign: 'center',
    maxWidth: 320,
  },
  lookup: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  lookupDesktop: {
    marginTop: 0,
    padding: spacing.lg,
    borderWidth: 1,
    borderRadius: radius.panel,
  },
  footer: {
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
});
