import { useConvexAuth } from 'convex/react';
import { router } from 'expo-router';
import { LogIn, UserPlus } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

/** Shows a sign-in prompt until Convex Auth confirms a session. */
export function AuthGate({
  children,
  message = 'Sign in to use this part of Social.',
}: {
  children: ReactNode;
  message?: string;
}) {
  const { colors } = useTheme();
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) {
    return (
      <Panel tone="muted">
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.meta, { color: colors.textMuted }]}
        >
          Checking your session…
        </Text>
      </Panel>
    );
  }

  if (!isAuthenticated) {
    return (
      <Panel style={styles.panel}>
        <Text style={[typography.section, { color: colors.text }]}>Sign in to continue</Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>{message}</Text>
        <Button label="Log in" icon={LogIn} onPress={() => router.push('/sign-in')} />
        <Button
          label="Create account"
          icon={UserPlus}
          variant="secondary"
          onPress={() => router.push('/sign-up')}
        />
      </Panel>
    );
  }

  return <View style={styles.signedIn}>{children}</View>;
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.sm,
  },
  signedIn: {
    gap: spacing.md,
  },
});
