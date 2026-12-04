import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { minTarget, radius, spacing, typography } from '@/theme/tokens';

/** Original mark: a rounded card glyph with a mint swipe. */
export function BrandMark({ size = 26 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessible={false}
      importantForAccessibility="no"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: colors.primaryDecorative,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.42,
          height: size * 0.58,
          borderRadius: size * 0.08,
          backgroundColor: colors.surface,
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: size * 0.22,
          width: size * 0.26,
          height: size * 0.07,
          borderRadius: size * 0.05,
          backgroundColor: colors.accent,
        }}
      />
    </View>
  );
}

export function Wordmark() {
  const { colors } = useTheme();
  return (
    <View style={styles.wordmarkRow}>
      <BrandMark />
      <Text style={[typography.section, styles.wordmarkText, { color: colors.text }]}>
        Vellum
      </Text>
    </View>
  );
}

export function PageHeader({
  title,
  subtitle,
  right,
  accessory,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  accessory?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.pageHeader}>
      <View style={styles.pageHeaderRow}>
        <View style={styles.pageHeaderText}>
          {accessory}
          <Text accessibilityRole="header" style={[typography.page, { color: colors.text }]}>
            {title}
          </Text>
        </View>
        {right}
      </View>
      {subtitle ? (
        <Text style={[typography.body, { color: colors.textMuted }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

export function DetailHeader({
  title,
  subtitle,
  right,
  onBack,
}: {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  onBack?(): void;
}) {
  const { colors } = useTheme();

  const goBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/home');
    }
  };

  return (
    <View style={styles.detailHeader}>
      <View style={styles.detailRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={4}
          onPress={goBack}
          style={({ pressed }) => [
            styles.back,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <ChevronLeft size={20} color={colors.text} strokeWidth={2.2} />
        </Pressable>
        <View style={styles.detailTitleWrap}>
          {title ? (
            <Text
              numberOfLines={1}
              accessibilityRole="header"
              style={[typography.bodyStrong, { color: colors.text }]}
            >
              {title}
            </Text>
          ) : null}
          {subtitle ? (
            <Text numberOfLines={1} style={[typography.meta, { color: colors.textMuted }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right ?? <View style={styles.backSpacer} />}
      </View>
    </View>
  );
}

export function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text accessibilityRole="header" style={[typography.section, { color: colors.text }]}>
        {title}
      </Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  wordmarkText: {
    fontSize: 20,
    letterSpacing: -0.5,
  },
  pageHeader: {
    gap: spacing.xxs,
    marginBottom: spacing.lg,
  },
  pageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // A header with several actions (Explore has two catalog references) wraps
    // under the title at 320 px instead of squeezing the title off the row.
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pageHeaderText: {
    flexShrink: 1,
    gap: spacing.xs,
  },
  detailHeader: {
    marginBottom: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  back: {
    width: minTarget,
    height: minTarget,
    borderRadius: radius.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backSpacer: {
    width: minTarget,
    height: minTarget,
  },
  detailTitleWrap: {
    flex: 1,
    gap: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
});
