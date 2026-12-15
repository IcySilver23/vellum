import { Image, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

interface AvatarProfile {
  displayName: string;
  handle: string;
  avatarUrl: string | null;
}

/** Round profile photo, or the first letter when there is no photo. */
export function Avatar({ profile, size = 40 }: { profile: AvatarProfile; size?: number }) {
  const { colors } = useTheme();
  const label = `${profile.displayName} profile photo`;
  if (profile.avatarUrl) {
    return (
      <Image
        source={{ uri: profile.avatarUrl }}
        accessibilityRole="image"
        accessibilityLabel={label}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.surfaceMuted,
        }}
      />
    );
  }
  const initial = (profile.displayName.trim() || profile.handle.trim() || '?')
    .charAt(0)
    .toUpperCase();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.surfaceMuted,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={[styles.initial, { color: colors.text, fontSize: size * 0.4 }]}>
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontWeight: '700',
  },
});
