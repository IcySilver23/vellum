import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { BrandMark } from '@/components/layout/Headers';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

export default function Index() {
  const { hydrated, state } = useCollection();

  if (!hydrated) return <BootScreen />;

  return <Redirect href={state.onboardingComplete ? '/home' : '/welcome'} />;
}

function BootScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <BrandMark size={40} />
      <Text style={[typography.tile, { color: colors.text }]}>Vellum</Text>
      <ActivityIndicator color={colors.primaryAction} />
      <Text style={[typography.meta, { color: colors.textMuted }]}>
        Opening your local collection
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
});
