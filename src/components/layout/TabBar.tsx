import type { BottomTabBarProps } from 'expo-router/tabs';
import { Compass, House, Layers, ScanLine, Users } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { socialEnabled } from '@/features/release/siteMode';
import { useDesktopLayout } from '@/hooks/useDesktopLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, typography } from '@/theme/tokens';

const icons: Record<string, LucideIcon> = {
  home: House,
  explore: Compass,
  scan: ScanLine,
  collection: Layers,
  social: Users,
};

/**
 * Original bottom navigation. Built by hand so the bar height, label size and
 * tap targets are predictable on every platform, including web.
 */
export function TabBar({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  const socialIsOn = socialEnabled();
  const visibleRoutes = state.routes.filter((route) => socialIsOn || route.name !== 'social');
  const focusedKey = state.routes[state.index]?.key;

  // Desktop uses the fixed sidebar instead of the bottom bar.
  if (desktop) return null;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: insets.bottom + 6,
        },
      ]}
    >
      {visibleRoutes.map((route) => {
        const options = descriptors[route.key]?.options ?? {};
        const label = options.title ?? route.name;
        const focused = focusedKey === route.key;
        const Icon = icons[route.name] ?? House;

        const onPress = () => {
          if (!focused) navigateToTab(route.key);
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            accessibilityState={{ selected: focused }}
            onPress={onPress}
            style={({ pressed }) => [styles.item, { opacity: pressed ? 0.7 : 1 }]}
          >
            {/* The pill sits behind the icon whether or not it is filled, so
                switching tabs never shifts the bar by a pixel. The filled pill
                matches the selected chip, so the current tab reads at a glance. */}
            <View
              accessible={false}
              importantForAccessibility="no"
              style={[
                styles.iconPill,
                focused ? { backgroundColor: colors.primaryAction } : null,
              ]}
            >
              <Icon
                size={21}
                color={focused ? colors.onPrimary : colors.textMuted}
                strokeWidth={focused ? 2.3 : 1.8}
              />
            </View>
            <Text
              numberOfLines={1}
              // The bar is built for a predictable label size, and five labels
              // share 320 px: scaled to 200% "Collection" needs 101 px in a 64 px
              // item. Like a native tab bar, the title keeps its size and the
              // icon and the accessible name carry the label at large text.
              allowFontScaling={false}
              style={[
                typography.meta,
                styles.label,
                {
                  color: focused ? colors.text : colors.textMuted,
                  fontWeight: focused ? '700' : '500',
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderTopWidth: 1,
    paddingTop: 8,
    minHeight: 58,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 4,
    paddingHorizontal: 2,
  },
  iconPill: {
    minWidth: 44,
    height: 28,
    borderRadius: radius.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.1,
  },
});
