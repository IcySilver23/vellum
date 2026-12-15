import { router } from 'expo-router';

/** Returns to the previous screen, or to the Social tab when there is none. */
export function goBackOrSocial(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/social');
}
