import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { AuthForm } from '@/features/social/AuthForm';

export default function SignInScreen() {
  return (
    <Screen padBottom>
      <DetailHeader title="Log in" subtitle="Welcome back to Social" />
      <AuthForm mode="sign-in" />
    </Screen>
  );
}
