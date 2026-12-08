import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { cardArtSource } from '@/domain/artwork';
import { languageLabel } from '@/domain/labels';
import { isReferenceSource } from '@/domain/provenance';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';
import type { Printing } from '@/domain/types';

/**
 * The one row layout used by owned cards, wishlist and duplicates: thumb, name,
 * code/language, then screen-specific detail lines and actions.
 */
export function CollectionRow({
  printing,
  detail,
  children,
}: {
  printing: Printing;
  detail?: string[];
  children?: ReactNode;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${printing.name}, ${printing.code}`}
        onPress={() => router.push({ pathname: '/card/[id]', params: { id: printing.id } })}
        style={styles.main}
      >
        <View style={styles.thumb}>
          <Artwork
            source={cardArtSource(printing.id)}
            label={`${printing.name} artwork`}
            code={printing.code}
            sleeve={isReferenceSource(printing.sourceId)}
          />
        </View>
        <View style={styles.text}>
          <Text numberOfLines={2} style={[typography.bodyStrong, { color: colors.text }]}>
            {printing.name}
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {printing.code} · {languageLabel(printing.language)}
          </Text>
          {detail?.map((line) => (
            <Text key={line} style={[typography.meta, { color: colors.textMuted }]}>
              {line}
            </Text>
          ))}
        </View>
      </Pressable>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.panel,
    padding: spacing.xs,
    minHeight: 76,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  thumb: {
    width: 42,
  },
  text: {
    flex: 1,
    gap: 1,
  },
});
