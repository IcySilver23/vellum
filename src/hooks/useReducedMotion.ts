import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Respects the OS "reduce motion" setting so tilt, confetti and nonessential
 * motion can be skipped. Native-only API, typed as always false on web.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduced(enabled);
      })
      .catch(() => {
        // Older platforms may not answer; assume motion is allowed.
      });

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled: boolean) => setReduced(enabled),
    );

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
