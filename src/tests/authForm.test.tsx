import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthForm } from '@/features/social/AuthForm';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
}));

jest.mock('@convex-dev/auth/methods/username-password', () => ({
  DEFAULT_MIN_PASSWORD_LENGTH: 10,
}));

jest.mock('@convex-dev/auth/methods/username-password/react', () => ({
  useSignInWithUsernamePassword: () => ({ signIn: mockSignIn, pending: false }),
  useSignUpWithUsernamePassword: () => ({ signUp: mockSignUp, pending: false }),
}));

jest.mock('@/features/social/convexApi', () => ({
  api: { auth: { signInWithUsernamePassword: 'signIn', signUpWithUsernamePassword: 'signUp' } },
}));

jest.mock('@/repositories/deviceStorage', () => ({
  deviceStorage: {
    getItem: async () => null,
    setItem: async () => undefined,
    removeItem: async () => undefined,
  },
}));

const storage: KeyValueStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
};

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderForm(mode: 'sign-in' | 'sign-up') {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <CollectionProvider storage={storage}>
        <ThemeProvider>
          <AuthForm mode={mode} />
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>,
  );
}

describe('AuthForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the server message when login fails', async () => {
    mockSignIn.mockResolvedValue({
      status: 'error',
      userError: { error: 'INVALID_CREDENTIALS' },
    });
    await renderForm('sign-in');

    await fireEvent.changeText(screen.getByTestId('auth-username'), 'mira');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'wrongpassword');
    await fireEvent.press(screen.getByTestId('auth-submit'));

    expect(mockSignIn).toHaveBeenCalledWith({ username: 'mira', password: 'wrongpassword' });
    expect(screen.getByTestId('auth-error').props.children).toBe(
      'Incorrect username or password.',
    );
    expect(router.back).not.toHaveBeenCalled();
  });

  it('logs in and returns to the previous screen', async () => {
    mockSignIn.mockResolvedValue({ status: 'complete' });
    await renderForm('sign-in');

    await fireEvent.changeText(screen.getByTestId('auth-username'), 'mira');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'longenough1');
    await fireEvent.press(screen.getByTestId('auth-submit'));

    expect(router.back).toHaveBeenCalled();
  });

  it('checks the username before creating an account', async () => {
    await renderForm('sign-up');

    await fireEvent.changeText(screen.getByTestId('auth-username'), 'a b');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'longenough1');
    await fireEvent.press(screen.getByTestId('auth-submit'));

    expect(mockSignUp).not.toHaveBeenCalled();
    expect(screen.getByTestId('auth-error').props.children).toMatch(/lowercase letters, numbers/);
  });

  it('creates an account and returns to the previous screen', async () => {
    mockSignUp.mockResolvedValue({ status: 'complete' });
    await renderForm('sign-up');

    await fireEvent.changeText(screen.getByTestId('auth-username'), 'mira.k');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'longenough1');
    await fireEvent.press(screen.getByTestId('auth-submit'));

    expect(mockSignUp).toHaveBeenCalledWith({ username: 'mira.k', password: 'longenough1' });
    expect(router.back).toHaveBeenCalled();
  });
});
