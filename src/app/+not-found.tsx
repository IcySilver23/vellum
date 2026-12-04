import { router } from 'expo-router';
import { Compass } from 'lucide-react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';

export default function NotFoundScreen() {
  return (
    <Screen padBottom>
      <DetailHeader title="Not found" onBack={() => router.replace('/home')} />
      <EmptyState
        icon={Compass}
        title="This page does not exist"
        message="This app only links to the routes it ships with. Head back to the collection."
        actionLabel="Go to Home"
        onAction={() => router.replace('/home')}
      />
    </Screen>
  );
}
