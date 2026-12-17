import { router } from 'expo-router';
import {
  BookOpen,
  CalendarDays,
  Compass,
  House,
  Layers,
  Search,
  Settings,
  SlidersHorizontal,
  Users,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/layout/Headers';
import { socialEnabled } from '@/features/release/siteMode';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, spacing, typography } from '@/theme/tokens';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

function isActivePath(href: string, clean: string): boolean {
  if (href === '/home') return clean === '/home' || clean === '/';
  if (href === '/explore') {
    return (
      clean === '/explore' ||
      clean.startsWith('/set/') ||
      clean.startsWith('/series/') ||
      clean.startsWith('/card/')
    );
  }
  if (href === '/collection') {
    return (
      clean === '/collection' ||
      clean.startsWith('/collection/') ||
      clean.startsWith('/binder/') ||
      clean === '/prices'
    );
  }
  if (href === '/social') {
    return (
      clean === '/social' ||
      clean.startsWith('/post/') ||
      clean.startsWith('/u/') ||
      clean.startsWith('/messages') ||
      clean === '/people' ||
      clean === '/compose' ||
      clean.startsWith('/profile/')
    );
  }
  if (href === '/characters') {
    return clean === '/characters' || clean.startsWith('/character/');
  }
  return clean === href;
}

/**
 * Desktop-only sidebar. It replaces the bottom tab bar on wide web windows and
 * stays in place on detail pages, so the main sections are always one tap away.
 */
export function DesktopSidebar({ pathname }: { pathname: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const clean = pathname.replace(/\/+$/, '') || '/';

  const primaryLinks: NavItem[] = [
    { href: '/home', label: 'Home', icon: House },
    { href: '/explore', label: 'Explore', icon: Compass },
    { href: '/collection', label: 'Collection', icon: Layers },
    ...(socialEnabled() ? [{ href: '/social', label: 'Social', icon: Users }] : []),
  ];
  const catalogLinks: NavItem[] = [
    { href: '/search', label: 'Search', icon: Search },
    { href: '/releases', label: 'Releases', icon: CalendarDays },
    { href: '/rarities', label: 'Rarities', icon: SlidersHorizontal },
    { href: '/characters', label: 'Characters', icon: BookOpen },
  ];
  const settingsActive = clean === '/settings';

  const renderLink = (item: NavItem) => {
    const active = isActivePath(item.href, clean);
    // A detail page keeps its section highlighted, but the link still needs to
    // return to the section's top page when clicked.
    const onSectionRoot = clean === item.href;
    const Icon = item.icon;
    return (
      <Pressable
        key={item.href}
        accessibilityRole="link"
        accessibilityLabel={item.label}
        accessibilityState={{ selected: active }}
        testID={`desktop-nav-${item.href.slice(1)}`}
        onPress={() => {
          if (!onSectionRoot) router.replace(item.href as never);
        }}
        style={({ pressed }) => [
          styles.link,
          active && { backgroundColor: colors.primaryAction },
          { opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <Icon
          size={18}
          color={active ? colors.onPrimary : colors.textMuted}
          strokeWidth={active ? 2.3 : 1.9}
        />
        <Text
          style={[
            typography.bodyStrong,
            styles.linkLabel,
            { color: active ? colors.onPrimary : colors.text },
          ]}
        >
          {item.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      accessibilityRole="navigation"
      accessibilityLabel="Desktop navigation"
      style={[
        styles.sidebar,
        { backgroundColor: colors.surface, borderRightColor: colors.border },
      ]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.brand}>
        <BrandMark size={32} />
        <View style={styles.brandText}>
          <Text style={[typography.section, styles.wordmark, { color: colors.text }]}>
            Vellum
          </Text>
          <Text style={[typography.eyebrow, { color: colors.textMuted }]}>Kayou catalog</Text>
        </View>
      </View>

      <View style={styles.group}>
        <Text style={[typography.eyebrow, styles.groupLabel, { color: colors.textMuted }]}>
          Collect
        </Text>
        {primaryLinks.map(renderLink)}
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.group}>
        <Text style={[typography.eyebrow, styles.groupLabel, { color: colors.textMuted }]}>
          Catalog
        </Text>
        {catalogLinks.map(renderLink)}
      </View>

      <View style={styles.spacer} />

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Your collection stays on this device.
        </Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Settings"
          accessibilityState={{ selected: settingsActive }}
          testID="desktop-nav-settings"
          onPress={() => {
            if (!settingsActive) router.replace('/settings' as never);
          }}
          style={({ pressed }) => [
            styles.link,
            settingsActive && { backgroundColor: colors.primaryAction },
            { opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Settings
            size={18}
            color={settingsActive ? colors.onPrimary : colors.textMuted}
            strokeWidth={settingsActive ? 2.3 : 1.9}
          />
          <Text
            style={[
              typography.bodyStrong,
              styles.linkLabel,
              { color: settingsActive ? colors.onPrimary : colors.text },
            ]}
          >
            Settings
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: layout.desktopSidebarWidth,
    maxWidth: layout.desktopSidebarWidth,
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: layout.desktopSidebarWidth,
    borderRightWidth: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.xl,
  },
  brandText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  wordmark: {
    fontSize: 22,
    letterSpacing: -0.6,
  },
  group: {
    gap: 4,
  },
  groupLabel: {
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.xs,
  },
  link: {
    minHeight: 44,
    borderRadius: radius.panel,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  linkLabel: {
    flexShrink: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.md,
  },
  spacer: {
    flex: 1,
    minHeight: spacing.lg,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
});
