import { ConvexAuthProvider, type TokenStorage } from '@convex-dev/auth/react';
import { ConvexReactClient } from 'convex/react';
import * as SecureStore from 'expo-secure-store';
import { Redirect, Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DesktopSidebar } from '@/components/layout/DesktopSidebar';
import { JumpPalette } from '@/components/search/JumpPalette';
import { ToastProvider } from '@/features/feedback/ToastProvider';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import { isSocialPath, socialEnabled } from '@/features/release/siteMode';
import { api } from '@/features/social/convexApi';
import { SocialProfileSync } from '@/features/social/SocialProfileSync';
import { useDesktopLayout } from '@/hooks/useDesktopLayout';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

const socialIsOn = socialEnabled();
const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL ?? 'http://127.0.0.1:3211';
const convex = socialIsOn
  ? new ConvexReactClient(convexUrl, { unsavedChangesWarning: false })
  : null;

// Tokens live in the device keychain on iOS and Android; the web keeps them in
// localStorage, which is the provider's default.
const nativeTokenStorage: TokenStorage | undefined =
  Platform.OS === 'ios' || Platform.OS === 'android'
    ? {
        getItem: (key) => SecureStore.getItemAsync(key),
        setItem: (key, value) => SecureStore.setItemAsync(key, value),
        removeItem: (key) => SecureStore.deleteItemAsync(key),
      }
    : undefined;

const authApi = {
  refreshSession: api.auth.refreshSession,
  signOut: api.auth.signOut,
  isAuthenticated: api.auth.isAuthenticated,
};

export default function RootLayout() {
  const app = (
    <SafeAreaProvider>
      <CollectionProvider>
        <ThemeProvider>
          <ToastProvider>
            <AppStack />
            {/* Web only: ⌘K jump palette, mounted once so it works on every screen. */}
            <JumpPalette />
            {socialIsOn ? <SocialProfileSync /> : null}
          </ToastProvider>
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>
  );

  if (!socialIsOn || !convex) return app;
  return (
    <ConvexAuthProvider client={convex} api={authApi} storage={nativeTokenStorage}>
      {app}
    </ConvexAuthProvider>
  );
}

function AppStack() {
  const { colors, isDark } = useTheme();
  const pathname = usePathname();
  const desktop = useDesktopLayout();

  // The public site build has no Social backend. Send a direct Social link
  // back to the app home instead of mounting a screen with no Convex provider.
  if (!socialIsOn && isSocialPath(pathname)) return <Redirect href="/" />;

  const clean = pathname.replace(/\/+$/, '') || '/';
  const hideSidebar =
    ['/welcome', '/preferences', '/sign-in', '/sign-up'].includes(clean) ||
    clean.startsWith('/inspect/');

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={styles.shell}>
        {desktop && !hideSidebar ? <DesktopSidebar pathname={clean} /> : null}
        <View style={styles.stage}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            {/* Only the screens needing custom behaviour are declared; the rest are file-based. */}
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
            <Stack.Screen
              name="inspect/[id]"
              options={{ presentation: 'fullScreenModal', animation: 'fade' }}
            />
          </Stack>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  shell: {
    flex: 1,
    flexDirection: 'row',
  },
  stage: {
    flex: 1,
    minWidth: 0,
  },
});
