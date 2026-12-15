import { router } from 'expo-router';
import { SearchX } from 'lucide-react-native';
import { useMemo, useRef, type ReactNode } from 'react';
import {
  FlatList,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  CHARACTER_GRID_ITEM_FRACTION,
  CharacterTile,
} from '@/components/catalog/CharacterTile';
import { useScreenContentStyle } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import type { CharacterPageSummary } from '@/domain/characters';
import { desktopContentWidth, useDesktopLayout } from '@/hooks/useDesktopLayout';
import { allCharacterPages } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, spacing } from '@/theme/tokens';

const GRID_COLUMNS = 2;

interface CharacterIndexProps {
  /** Own scroll padding for a screen outside the tab bar. */
  padBottom?: boolean;
  /** Page chrome placed above the pictures, such as a detail header. */
  top?(pageCount: number): ReactNode;
  /** Where the empty state goes when there are no character pictures. */
  onBrowseSets?(): void;
}

/** The portrait-and-name character gallery shared by `/characters` and Explore. */
export function CharacterIndex({ padBottom = false, top, onBrowseSets }: CharacterIndexProps) {
  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  const contentStyle = useScreenContentStyle(padBottom);
  const { width: windowWidth } = useWindowDimensions();
  const pages = useMemo(() => allCharacterPages(), []);
  const listRef = useRef<FlatList<CharacterPageSummary>>(null);
  const contentWidth = desktop
    ? desktopContentWidth(windowWidth)
    : Math.min(windowWidth, layout.maxContentWidth) - layout.gutter * 2;
  const columns = desktop ? 4 : GRID_COLUMNS;
  const itemFraction = desktop ? 0.235 : CHARACTER_GRID_ITEM_FRACTION;
  const browseSets = onBrowseSets ?? (() => router.replace('/explore'));

  return (
    <FlatList
      ref={listRef}
      style={[styles.fill, { backgroundColor: colors.background }]}
      contentContainerStyle={contentStyle}
      data={pages}
      keyExtractor={(page) => page.id}
      numColumns={columns}
      columnWrapperStyle={styles.gridRow}
      ListHeaderComponent={
        top ? <View style={styles.header}>{top(pages.length)}</View> : undefined
      }
      ListEmptyComponent={
        <EmptyState
          icon={SearchX}
          title="No characters in this catalog"
          message="The active catalog has no character names in its card identities yet."
          actionLabel="Browse sets"
          onAction={browseSets}
        />
      }
      renderItem={({ item }) => (
        <View style={{ width: contentWidth * itemFraction }}>
          <CharacterTile
            page={item}
            onOpen={() =>
              router.push({ pathname: '/character/[id]', params: { id: item.id } })
            }
          />
        </View>
      )}
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  header: {
    marginBottom: spacing.md,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
});
