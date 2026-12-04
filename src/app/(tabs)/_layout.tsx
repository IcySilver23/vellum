import { Tabs } from 'expo-router';

import { TabBar } from '@/components/layout/TabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarAccessibilityLabel: 'Home' }} />
      <Tabs.Screen
        name="explore"
        options={{ title: 'Explore', tabBarAccessibilityLabel: 'Explore' }}
      />
      <Tabs.Screen name="scan" options={{ title: 'Scan', tabBarAccessibilityLabel: 'Scan' }} />
      <Tabs.Screen
        name="collection"
        options={{ title: 'Collection', tabBarAccessibilityLabel: 'Collection' }}
      />
      <Tabs.Screen
        name="social"
        options={{ title: 'Social', tabBarAccessibilityLabel: 'Social preview' }}
      />
    </Tabs>
  );
}
