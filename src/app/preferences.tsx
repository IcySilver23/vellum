import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography, type ThemePreference } from '@/theme/tokens';
import type { Language } from '@/domain/types';

const themeOptions: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export default function PreferencesScreen() {
  const { colors } = useTheme();
  const { preferences, updatePreferences, completeOnboarding } = useCollection();
  const [language, setLanguage] = useState<Language>(preferences.language);
  const [theme, setTheme] = useState<ThemePreference>(preferences.theme);

  const finish = () => {
    updatePreferences({ language, theme });
    completeOnboarding();
    router.replace('/home');
  };

  return (
    <Screen padBottom narrow>
      <DetailHeader
        title="Set up"
        subtitle="Shown once · change any time in Settings"
        onBack={() => router.replace('/welcome')}
      />

      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[typography.page, { color: colors.text }]}>
          Make it yours
        </Text>
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Both choices are stored on this device and only affect this app.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[typography.section, { color: colors.text }]}>Print language</Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          English and Chinese printings are catalogued separately. This preselects the language
          filter on Explore.
        </Text>
        <View style={styles.chipRow}>
          <Chip label="English" selected={language === 'en'} onPress={() => setLanguage('en')} />
          <Chip label="中文" selected={language === 'zh'} onPress={() => setLanguage('zh')} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[typography.section, { color: colors.text }]}>Appearance</Text>
        <View style={styles.chipRow}>
          {themeOptions.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={theme === option.value}
              onPress={() => {
                setTheme(option.value);
                // Preview the theme immediately; language waits for Continue.
                updatePreferences({ theme: option.value });
              }}
            />
          ))}
        </View>
      </View>

      <Button label="Start collecting" onPress={finish} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    gap: spacing.xxs,
    marginBottom: spacing.xl,
  },
  section: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
