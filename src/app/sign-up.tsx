import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { AuthForm } from '@/features/social/AuthForm';

export default function SignUpScreen() {
  return (
    <Screen padBottom>
      <DetailHeader title="Create account" subtitle="Join Social on Vellum" />
      <AuthForm mode="sign-up" />
    </Screen>
  );
}
