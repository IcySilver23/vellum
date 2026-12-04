import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

interface ProgressBarProps {
  percent: number;
  label: string;
  height?: number;
}

export function ProgressBar({ percent, label, height = 7 }: ProgressBarProps) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      style={[styles.track, { backgroundColor: colors.surfaceMuted, height, borderRadius: height }]}
    >
      <View
        style={{
          width: `${clamped}%`,
          height,
          borderRadius: height,
          backgroundColor: colors.primaryDecorative,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
});
