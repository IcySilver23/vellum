import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { JumpPalette } from '@/components/search/JumpPalette';
import { ToastProvider } from '@/features/feedback/ToastProvider';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <CollectionProvider>
        <ThemeProvider>
          <ToastProvider>
            <AppStack />
            {/* Web only: ⌘K jump palette, mounted once so it works on every screen. */}
            <JumpPalette />
          </ToastProvider>
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>
  );
}

function AppStack() {
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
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
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
