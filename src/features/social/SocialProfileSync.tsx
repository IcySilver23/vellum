import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { useEffect, useRef, useState } from 'react';

import { api } from '@/features/social/convexApi';

/**
 * Creates the signed-in account's profile row the first time it loads. The
 * username lives in the auth component, so the backend copies it over once.
 */
export function SocialProfileSync() {
  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(api.users.current, isAuthenticated ? {} : 'skip');
  const ensureProfile = useMutation(api.users.ensureProfile);
  const requested = useRef(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      requested.current = false;
      return;
    }
    if (profile !== null || requested.current) return;
    requested.current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void ensureProfile({}).catch(() => {
      requested.current = false;
      timer = setTimeout(() => setAttempt((count) => count + 1), 2000);
    });
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [attempt, ensureProfile, isAuthenticated, profile]);

  return null;
}
