import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { dayKey } from '@/domain/dates';

const readDay = () => dayKey(new Date());

/**
 * The local calendar day, re-read whenever the app returns to the foreground,
 * so a screen left open overnight turns over instead of holding yesterday. On
 * web React Native Web maps AppState onto page visibility, so a tab coming
 * back also counts.
 */
export function useLocalDay(): string {
  const [day, setDay] = useState(readDay);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setDay(readDay());
    });
    return () => subscription.remove();
  }, []);

  return day;
}
