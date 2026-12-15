import { Database, Download, Info, Layers, Package, RotateCcw, SearchX } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { CatalogBadge } from '@/components/catalog/CatalogBadge';
import { DatasetIssues } from '@/components/catalog/DatasetIssues';
import { DemoBadge, Panel } from '@/components/ui/Panel';
import { ownedEntries } from '@/domain/collection';
import { releaseLabel } from '@/domain/labels';
import { useToast } from '@/features/feedback/ToastProvider';
import { useCollection } from '@/features/collection/CollectionProvider';
import { socialEnabled, staticRelease } from '@/features/release/siteMode';
import {
  buildCollectionCsv,
  collectionExportFileName,
  emptyExportMessage,
} from '@/features/export/collectionCsv';
import { saveExport } from '@/features/export/saveExport';
import { useTheme } from '@/theme/ThemeProvider';
import { allPrintings } from '@/repositories/catalogRepository';
import { bundledDatasets, catalogDiagnostics } from '@/repositories/catalogStore';
import { sealedDiagnostics } from '@/repositories/sealedStore';
import { spacing, typography, type ThemePreference } from '@/theme/tokens';
import type { Language } from '@/domain/types';

const themeOptions: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export default function SettingsScreen() {
  const { colors } = useTheme();
  const {
    preferences,
    updatePreferences,
    resetDemoData,
    clearRecentSearches,
    state,
  } = useCollection();
  const { showToast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [exporting, setExporting] = useState(false);
  const ownedCount = ownedEntries(state.inventory).length;
  const hasCardRows = allPrintings().length > 0;
  const { meta, issues, stats } = catalogDiagnostics();
  const acceptedRows =
    stats.franchises +
    stats.editions +
    stats.sets +
    stats.rarities +
    stats.characters +
    stats.identities +
    stats.printings;
  const isDemoCatalog = meta?.provenance === 'demo';
  const otherDatasets = bundledDatasets().filter((dataset) => !dataset.active);
  const sealed = sealedDiagnostics();
  const sealedChecked = sealed.meta
    ? releaseLabel(sealed.meta.source.accessedAt, 'day') ?? sealed.meta.source.accessedAt
    : null;
  // Both panels hand their own rows to the one issue list, so a dropped set and
  // a dropped box are named the same way.
  const cardIssues = issues.map((issue) => ({
    severity: issue.severity,
    subject: `${issue.entity}${issue.entityId ? ` ${issue.entityId}` : ''} · ${issue.field}`,
    message: issue.message,
  }));
  const sealedIssues = sealed.issues.map((issue) => ({
    severity: issue.severity,
    subject: issue.productId ? `${issue.field} · ${issue.productId}` : issue.field,
    message: issue.message,
  }));

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await saveExport(
        collectionExportFileName(),
        buildCollectionCsv(state.inventory),
        'text/csv',
      );
      showToast({ message: 'Collection exported as CSV' });
    } catch {
      showToast({ message: 'Export failed. Nothing was changed.' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Screen padBottom>
      <DetailHeader title="Settings" subtitle="Stored on this device" />

      <View style={styles.section}>
        <Text style={[typography.section, { color: colors.text }]}>Appearance</Text>
        <View style={styles.chipRow}>
          {themeOptions.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={preferences.theme === option.value}
              onPress={() => updatePreferences({ theme: option.value })}
            />
          ))}
        </View>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Both themes use the same tokens. System follows the device and respects reduced
          motion.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[typography.section, { color: colors.text }]}>Print language</Text>
        <View style={styles.chipRow}>
          <Chip
            label="English"
            selected={preferences.language === 'en'}
            onPress={() => updatePreferences({ language: 'en' as Language })}
          />
          <Chip
            label="中文"
            selected={preferences.language === 'zh'}
            onPress={() => updatePreferences({ language: 'zh' as Language })}
          />
        </View>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Used as the starting language filter on Explore. Switching it never removes printings
          from the catalog.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[typography.section, { color: colors.text }]}>Catalog dataset</Text>

        <Panel style={styles.catalogPanel}>
          <View style={styles.dataHeader}>
            <Layers size={16} color={colors.textMuted} strokeWidth={2} />
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              {meta?.datasetId ?? 'No dataset loaded'}
            </Text>
            <CatalogBadge />
          </View>

          {meta ? (
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              Revision {meta.revision} · dataset version {meta.datasetVersion} · source
              {' '}{meta.source.id}
            </Text>
          ) : (
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              The bundled dataset failed validation, so the screens fell back to their empty
              states.
            </Text>
          )}

          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {acceptedRows} rows accepted, {stats.rejected} dropped. Import checks cover ids,
            references, release dates and artwork rights.
          </Text>

          <DatasetIssues issues={cardIssues} />

          {otherDatasets.length > 0 ? (
            <View style={styles.issues}>
              <Text style={[typography.metaStrong, { color: colors.text }]}>
                Also bundled
              </Text>
              {otherDatasets.map((dataset) => (
                <View key={dataset.datasetId} style={styles.issueRow}>
                  <Text style={[typography.metaStrong, { color: colors.text }]}>
                    {dataset.datasetId} · {dataset.provenance}
                  </Text>
                  <Text style={[typography.meta, { color: colors.textMuted }]}>
                    {dataset.sets} sets · {dataset.printings} card rows · validated, not loaded
                    {dataset.errorCount > 0 ? ` · ${dataset.errorCount} errors` : ''}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </Panel>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          This is the dataset the screens are reading, not a second copy.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[typography.section, { color: colors.text }]}>Sealed products dataset</Text>

        <Panel style={styles.catalogPanel}>
          <View style={styles.dataHeader}>
            <Package size={16} color={colors.textMuted} strokeWidth={2} />
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              {sealed.meta?.datasetId ?? 'No sealed dataset'}
            </Text>
          </View>

          {sealed.meta ? (
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              Revision {sealed.meta.revision} · dataset version {sealed.meta.datasetVersion} ·
              source {sealed.meta.source.id} · read {sealedChecked}
            </Text>
          ) : (
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              The bundled sealed dataset was refused, so no set page shows a sealed panel.
            </Text>
          )}

          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {sealed.stats.accepted} products accepted, {sealed.stats.rejected} dropped. A row
            that names a set this catalog does not hold, repeats a product id or lacks a packing
            spec is dropped, never guessed.
          </Text>

          <DatasetIssues issues={sealedIssues} />
        </Panel>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          These rows are read on the set pages; a box count never changes a card count.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[typography.section, { color: colors.text }]}>Data</Text>

        <Panel style={styles.dataPanel}>
          <View style={styles.dataHeader}>
            <Database size={16} color={colors.textMuted} strokeWidth={2} />
            <Text style={[typography.bodyStrong, { color: colors.text }]}>Local collection</Text>
            <DemoBadge label="On device" />
          </View>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {Object.keys(state.inventory).length} printings owned,{' '}
            {Object.keys(state.wishlist).length} on the wishlist. Saved on this device only.
          </Text>

          {confirming ? (
            <View style={styles.confirmBox}>
              <Text style={[typography.metaStrong, { color: colors.text }]}>
                {isDemoCatalog ? 'Reset to the demo collection?' : 'Clear the local collection?'}
              </Text>
              <Text style={[typography.meta, { color: colors.textMuted }]}>
                {isDemoCatalog
                  ? 'This replaces your quantities, conditions and wishlist with the demo fixture. It cannot be undone.'
                  : 'This removes every quantity, condition and wishlist entry stored on this device. It cannot be undone.'}
              </Text>
              <Button
                label={isDemoCatalog ? 'Reset collection' : 'Clear collection'}
                variant="danger"
                icon={RotateCcw}
                onPress={() => {
                  resetDemoData();
                  setConfirming(false);
                  showToast({
                    message: isDemoCatalog ? 'Demo collection restored' : 'Collection cleared',
                  });
                }}
              />
              <Button label="Cancel" variant="ghost" onPress={() => setConfirming(false)} />
            </View>
          ) : (
            <Button
              label={isDemoCatalog ? 'Reset to demo collection' : 'Clear collection'}
              variant="secondary"
              icon={RotateCcw}
              onPress={() => setConfirming(true)}
            />
          )}
        </Panel>

        <Button
          label="Export collection as CSV"
          variant="secondary"
          icon={Download}
          disabled={exporting || ownedCount === 0}
          onPress={() => void handleExport()}
          accessibilityHint="Saves a spreadsheet of owned printings, quantities and conditions"
        />
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          One row per owned printing: code, name, set, language, finish, rarity, condition,
          quantity and last update. Values stay on this device; nothing is uploaded.
        </Text>
        {ownedCount === 0 ? (
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {emptyExportMessage(hasCardRows)}
          </Text>
        ) : null}

        <Button
          label="Clear recent searches"
          variant="secondary"
          icon={SearchX}
          onPress={() => {
            clearRecentSearches();
            showToast({ message: 'Recent searches cleared' });
          }}
          accessibilityHint="Removes the saved query history from this device"
        />
      </View>

      <View style={styles.section}>
        <Text style={[typography.section, { color: colors.text }]}>About</Text>
        <Panel tone="muted" style={styles.aboutPanel}>
          <View style={styles.aboutHeader}>
            <Info size={15} color={colors.textMuted} strokeWidth={2} />
            <Text style={[typography.metaStrong, { color: colors.text }]}>
              Vellum · Phase 0–2
            </Text>
          </View>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            An independent collector prototype. Sets, dates and counts come from the active
            dataset ({meta?.datasetId ?? 'none'}), validated when the app loads. Release dates
            follow the months its source lists.
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {`Your collection has no account and no sync, and there is no marketplace checkout.${
              socialEnabled() ? ' Social posts and messages use a separate optional account.' : ''
            } ${
              staticRelease()
                ? 'PriceCharting values come from the snapshot taken when this site was built. Sold-price lookups are not available on this static site.'
                : 'PriceCharting values load when you open a set, and eBay sold rows from The Card API load only when you tap to check a card.'
            } Card fronts and printed backs are bundled at thumbnail size from the MLP Merch Kayou database, and the promo fronts from the Shimmer promo checklist, for personal use.`}
          </Text>
        </Panel>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.xs,
    marginBottom: spacing.xl,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  dataPanel: {
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  dataHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  confirmBox: {
    gap: spacing.xs,
  },
  catalogPanel: {
    gap: spacing.xs,
  },
  issues: {
    gap: spacing.xs,
    paddingTop: spacing.xxs,
  },
  issueRow: {
    gap: 1,
  },
  aboutPanel: {
    gap: spacing.xs,
  },
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
