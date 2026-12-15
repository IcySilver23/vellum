import { DEFAULT_MIN_PASSWORD_LENGTH } from '@convex-dev/auth/methods/username-password';
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from '@convex-dev/auth/methods/username-password/react';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { api } from '@/features/social/convexApi';
import { goBackOrSocial } from '@/features/social/navigation';
import {
  authErrorMessage,
  PASSWORD_MIN,
  USERNAME_MAX,
  USERNAME_MIN,
  validatePassword,
  validateUsername,
} from '@/features/social/validation';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

/** Shared username and password form for the Log in and Create account screens. */
export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const { colors } = useTheme();
  const signInFlow = useSignInWithUsernamePassword(api.auth);
  const signUpFlow = useSignUpWithUsernamePassword(api.auth);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const pending = mode === 'sign-up' ? signUpFlow.pending : signInFlow.pending;
  const isSignUp = mode === 'sign-up';

  const submit = async () => {
    if (pending) return;
    setError(null);
    const name = username.trim();
    if (!name) {
      setError('Enter a username.');
      return;
    }
    if (!password) {
      setError('Enter a password.');
      return;
    }
    if (isSignUp) {
      const problem = validateUsername(username) ?? validatePassword(password);
      if (problem) {
        setError(problem);
        return;
      }
    }
    try {
      const result = isSignUp
        ? await signUpFlow.signUp({ username: name, password })
        : await signInFlow.signIn({ username: name, password });
      if (result.status === 'error') {
        setError(authErrorMessage(result.userError));
        return;
      }
      goBackOrSocial();
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    }
  };

  return (
    <Panel style={styles.panel}>
      <Text style={[typography.meta, { color: colors.textMuted }]}>
        {isSignUp
          ? 'Pick a username and a password. Your collection stays on this device.'
          : 'Use the username and password for your Vellum account.'}
      </Text>

      <View style={styles.field}>
        <Text style={[typography.metaStrong, { color: colors.text }]}>Username</Text>
        <TextInput
          testID="auth-username"
          value={username}
          onChangeText={(text) => {
            setUsername(text);
            setError(null);
          }}
          placeholder="yourname"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          editable={!pending}
          accessibilityLabel="Username"
          returnKeyType="next"
          style={[
            typography.body,
            styles.input,
            { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        />
        {isSignUp ? (
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {USERNAME_MIN} to {USERNAME_MAX} characters: lowercase letters, numbers, dots and
            underscores.
          </Text>
        ) : null}
      </View>

      <View style={styles.field}>
        <Text style={[typography.metaStrong, { color: colors.text }]}>Password</Text>
        <TextInput
          testID="auth-password"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setError(null);
          }}
          placeholder="Password"
          placeholderTextColor={colors.textMuted}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          editable={!pending}
          accessibilityLabel="Password"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
          style={[
            typography.body,
            styles.input,
            { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        />
        {isSignUp ? (
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            At least {Math.max(PASSWORD_MIN, DEFAULT_MIN_PASSWORD_LENGTH)} characters.
          </Text>
        ) : null}
      </View>

      {error ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          testID="auth-error"
          style={[typography.meta, { color: colors.error }]}
        >
          {error}
        </Text>
      ) : null}

      <Button
        label={pending ? 'Please wait…' : isSignUp ? 'Create account' : 'Log in'}
        disabled={pending || username.trim().length === 0 || password.length === 0}
        onPress={() => void submit()}
        testID="auth-submit"
      />
      <Button
        label={isSignUp ? 'Already have an account? Log in' : 'New here? Create an account'}
        variant="ghost"
        onPress={() => router.replace(isSignUp ? '/sign-in' : '/sign-up')}
      />
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.sm,
  },
  field: {
    gap: spacing.xxs,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.panel,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
