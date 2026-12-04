import { useReducedMotion } from '@/hooks/useReducedMotion';
import { router } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Keycap } from '@/components/ui/Keycap';
import { countLabel } from '@/domain/format';
import { releaseLabel } from '@/domain/labels';
import { useCollection } from '@/features/collection/CollectionProvider';
import { subscribeJumpPalette, useJumpEntry } from '@/features/jump/jumpPalette';
import {
  allPrintings,
  allSets,
  DEFAULT_SEARCH_FILTERS,
  findEdition,
  findSet,
  rarityLabel,
  searchCatalog,
} from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface JumpRow {
  id: string;
  kind: 'set' | 'card';
  title: string;
  detail: string;
}

/** One row holds a title over a single line of detail. */
const ROW_HEIGHT = 60;
/** Per kind, so a broad query cannot bury the sets under a wall of cards. */
const PER_KIND = 8;
/** The bottom bar's height, so the launcher sits above it, never on its labels. */
const TAB_BAR = 62;

/** One line of facts, leaving out the ones the catalog does not hold. */
function detailLine(...parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(' · ');
}

/**
 * The keyboard jump palette, web only. It reads the same catalog and the same
 * `searchCatalog` as the search screen, so a row can never point at a printing
 * the screens do not have; the footer names the whole indexed catalog so the
 * count is the dataset's, not the result list's.
 */
export function JumpPalette() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const jumpEntry = useJumpEntry();
  const { state } = useCollection();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const listRef = useRef<FlatList<JumpRow>>(null);

  const isWeb = Platform.OS === 'web';
  // Every screen caps its content and centres it, so a wide window leaves
  // margin beside every row, which is where the pill goes. A narrow one has no
  // margin; the Explore header chip opens the palette there instead.
  const showLauncher = jumpEntry.web && jumpEntry.floating && !open;

  // The palette only searches once it is open: the catalog is large enough that
  // running a match on every launch would be wasted work.
  const rows = useMemo<JumpRow[]>(() => {
    if (!open || !isWeb) return [];
    const results = searchCatalog(query, DEFAULT_SEARCH_FILTERS, state.inventory);

    const setRows = results.sets.slice(0, PER_KIND).map((set): JumpRow => {
      return {
        id: set.id,
        kind: 'set',
        title: set.name,
        detail: detailLine(
          findEdition(set.editionId)?.name,
          releaseLabel(set.releaseDate, set.datePrecision),
          set.cardCount ? countLabel(set.cardCount, 'card') : null,
        ),
      };
    });

    const cardRows = results.printings.slice(0, PER_KIND).map((printing): JumpRow => {
      return {
        id: printing.id,
        kind: 'card',
        title: printing.name,
        detail: detailLine(
          printing.code,
          findSet(printing.setId)?.name,
          rarityLabel(printing.rarityId),
        ),
      };
    });

    return [...setRows, ...cardRows];
  }, [open, isWeb, query, state.inventory]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setSelected(0);
  }, []);

  const openRow = useCallback(
    (row: JumpRow) => {
      close();
      if (row.kind === 'set') {
        router.push({ pathname: '/set/[id]', params: { id: row.id } });
        return;
      }
      router.push({ pathname: '/card/[id]', params: { id: row.id } });
    },
    [close],
  );

  // The Explore header chip asks for the same palette from outside this tree.
  useEffect(() => subscribeJumpPalette(() => setOpen(true)), []);

  // ⌘K / Ctrl+K opens and closes it from anywhere on web. Capture phase:
  // react-native-web's TextInput stops keydown propagation, so a bubble-phase
  // listener would go deaf while the caret sits in any field on the screen.
  useEffect(() => {
    if (!isWeb || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      if (open) {
        close();
        return;
      }
      setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isWeb, open, close]);

  // While it is open the arrow keys move, Enter opens and Esc closes. The input
  // keeps focus, so typing always lands in the field, and the handler runs in
  // the capture phase because the input stops those keys bubbling.
  useEffect(() => {
    if (!open || !isWeb || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setSelected((current) => Math.min(current + 1, Math.max(rows.length - 1, 0)));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSelected((current) => Math.max(current - 1, 0));
        return;
      }
      if (event.key === 'Enter') {
        const row = rows[Math.min(selected, rows.length - 1)];
        if (!row) return;
        event.preventDefault();
        openRow(row);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, isWeb, rows, selected, close, openRow]);

  // The highlight follows the keys even when the row is below the fold.
  useEffect(() => {
    if (!open || rows.length === 0) return;
    listRef.current?.scrollToOffset({
      offset: Math.max(0, Math.min(selected, rows.length - 1) * ROW_HEIGHT - ROW_HEIGHT),
      animated: !reducedMotion,
    });
  }, [open, selected, rows.length, reducedMotion]);

  if (!isWeb) return null;

  return (
    <>
      <Modal
        visible={open}
        transparent
        animationType={reducedMotion ? 'none' : 'fade'}
        onRequestClose={close}
      >
        <View style={styles.root}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close the jump palette"
            style={[styles.backdrop, { backgroundColor: `${colors.scrim}CC` }]}
            onPress={close}
          />
          <View
            accessibilityViewIsModal
            accessibilityLabel="Jump to a set or card"
            testID="jump-palette"
            style={[styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.inputRow, { borderColor: colors.border }]}>
              <Search size={16} color={colors.textMuted} strokeWidth={2} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                autoFocus
                placeholder="Jump to a set or card"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Jump to a set or card"
                testID="jump-palette-input"
                // The caret is the focus signal here; the browser's own ring
                // would draw a second box inside the field's border.
                style={[styles.input, { color: colors.text, outlineWidth: 0 }]}
              />
            </View>

            {rows.length === 0 ? (
              <View style={styles.empty}>
                <Text style={[typography.meta, { color: colors.textMuted }]}>
                  No set or card in the active catalog matches “{query.trim()}”.
                </Text>
              </View>
            ) : (
              <FlatList
                ref={listRef}
                data={rows}
                keyExtractor={(row) => `${row.kind}-${row.id}`}
                getItemLayout={(_data, index) => ({
                  length: ROW_HEIGHT,
                  offset: ROW_HEIGHT * index,
                  index,
                })}
                keyboardShouldPersistTaps="handled"
                style={styles.list}
                renderItem={({ item, index }) => (
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`${item.kind === 'set' ? 'Set' : 'Card'} ${item.title}. ${item.detail}`}
                    onPress={() => openRow(item)}
                    style={[styles.row, index === selected && { backgroundColor: colors.surfaceMuted }]}
                  >
                    <View style={styles.rowText}>
                      <Text numberOfLines={1} style={[typography.bodyStrong, { color: colors.text }]}>
                        {item.title}
                      </Text>
                      <Text numberOfLines={1} style={[typography.meta, { color: colors.textMuted }]}>
                        {item.detail}
                      </Text>
                    </View>
                    <Text style={[styles.kind, { color: colors.textMuted }]}>
                      {item.kind === 'set' ? 'SET' : 'CARD'}
                    </Text>
                  </Pressable>
                )}
              />
            )}

            <View style={[styles.footer, { borderColor: colors.border }]}>
              <Text style={[typography.meta, styles.hint, { color: colors.textMuted }]}>
                ↑↓ move · ↵ open · esc close
              </Text>
              <Text style={[typography.meta, styles.indexed, { color: colors.textMuted }]}>
                {countLabel(allSets().length, 'set')} ·{' '}
                {countLabel(allPrintings().length, 'card')} indexed
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      {showLauncher ? (
        <View style={[styles.launcherLayer, { bottom: TAB_BAR + insets.bottom + spacing.sm }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Jump to a set or card"
            accessibilityHint="Opens the jump palette, also on ⌘K"
            testID="jump-palette-launcher"
            hitSlop={4}
            onPress={() => setOpen(true)}
            style={({ pressed }) => [
              styles.launcher,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Search size={13} color={colors.textMuted} strokeWidth={2} />
            <Text style={[typography.metaStrong, { color: colors.text }]}>Jump</Text>
            <Keycap label="⌘K" />
          </Pressable>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  dialog: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '80%',
    borderWidth: 1,
    borderRadius: radius.sheet,
    overflow: 'hidden',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    minHeight: 52,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: spacing.sm,
    fontSize: 15,
  },
  empty: {
    padding: spacing.md,
  },
  list: {
    maxHeight: 480,
  },
  row: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  kind: {
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 0.8,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  hint: {
    flexShrink: 1,
  },
  indexed: {
    flexShrink: 1,
  },
  launcherLayer: {
    position: 'absolute',
    right: spacing.md,
  },
  launcher: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
  },
});
