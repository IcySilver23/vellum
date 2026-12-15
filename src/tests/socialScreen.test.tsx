import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SocialScreen from '@/app/(tabs)/social';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import { ToastProvider } from '@/features/feedback/ToastProvider';
import type { FeedPost, PublicProfile } from '@/features/social/types';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
}));

jest.mock('convex/react', () => ({
  useConvexAuth: jest.fn(),
  useQuery: jest.fn(),
  useMutation: jest.fn(),
}));

jest.mock('@/features/social/convexApi', () => ({
  api: {
    users: { current: 'users.current' },
    social: {
      feed: 'social.feed',
      toggleLike: 'social.toggleLike',
      deletePost: 'social.deletePost',
    },
  },
}));

jest.mock('lucide-react-native', () => {
  const icon = () => null;
  return new Proxy(
    { __esModule: true },
    {
      get: (target: object, name: string) =>
        name in target ? Reflect.get(target, name) : icon,
    },
  );
});

jest.mock('@/repositories/deviceStorage', () => ({
  deviceStorage: {
    getItem: async () => null,
    setItem: async () => undefined,
    removeItem: async () => undefined,
  },
}));

const authMock = useConvexAuth as jest.Mock;
const queryMock = useQuery as jest.Mock;
const mutationMock = useMutation as jest.Mock;
const routerMock = router as unknown as { push: jest.Mock };

const storage: KeyValueStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
};

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const mira: PublicProfile = {
  userId: 'u1',
  handle: 'mira',
  displayName: 'Mira',
  bio: 'Pinkie Pie fan',
  avatarUrl: null,
  createdAt: 1,
};

const post: FeedPost = {
  _id: 'p1',
  author: mira,
  body: 'Found Moon Edition 3 today!',
  imageUrl: null,
  createdAt: Date.now() - 5000,
  likeCount: 1,
  commentCount: 2,
  likedByMe: false,
  isMine: false,
};

let toggleLike: jest.Mock;
let deletePost: jest.Mock;

function setupQueries(handlers: Record<string, (args: unknown) => unknown>) {
  queryMock.mockImplementation((ref: string, args?: unknown) => {
    const handler = handlers[ref];
    return handler ? handler(args) : undefined;
  });
}

async function renderSocial() {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <CollectionProvider storage={storage}>
        <ThemeProvider>
          <ToastProvider>
            <SocialScreen />
          </ToastProvider>
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>,
  );
}

describe('Social tab', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    toggleLike = jest.fn().mockResolvedValue(null);
    deletePost = jest.fn().mockResolvedValue(null);
    mutationMock.mockImplementation((ref: string) =>
      ref === 'social.toggleLike' ? toggleLike : deletePost,
    );
  });

  afterEach(async () => {
    await act(async () => {});
  });

  it('invites a signed-out visitor to join or log in', async () => {
    authMock.mockReturnValue({ isLoading: false, isAuthenticated: false });
    queryMock.mockReturnValue(undefined);
    await renderSocial();

    expect(screen.getByText('Join the community')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('social-sign-up'));
    expect(routerMock.push).toHaveBeenCalledWith('/sign-up');
    await fireEvent.press(screen.getByTestId('social-sign-in'));
    expect(routerMock.push).toHaveBeenCalledWith('/sign-in');
  });

  it('shows the feed, opens shortcuts and toggles a like', async () => {
    authMock.mockReturnValue({ isLoading: false, isAuthenticated: true });
    setupQueries({
      'users.current': () => mira,
      'social.feed': () => [post],
    });
    await renderSocial();

    expect(screen.getByText('Found Moon Edition 3 today!')).toBeTruthy();
    expect(screen.getByText('@mira · just now')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Like post by Mira'));
    expect(toggleLike).toHaveBeenCalledWith({ postId: 'p1' });

    await fireEvent.press(screen.getByTestId('open-composer'));
    expect(routerMock.push).toHaveBeenCalledWith('/compose');
    await fireEvent.press(screen.getByLabelText('Messages'));
    expect(routerMock.push).toHaveBeenCalledWith('/messages');
    await fireEvent.press(screen.getByLabelText('Find people'));
    expect(routerMock.push).toHaveBeenCalledWith('/people');
    await fireEvent.press(screen.getByLabelText('Your profile'));
    expect(routerMock.push).toHaveBeenCalledWith('/u/mira');
  });

  it('shows empty states for both feed scopes', async () => {
    authMock.mockReturnValue({ isLoading: false, isAuthenticated: true });
    setupQueries({
      'users.current': () => mira,
      'social.feed': () => [],
    });
    await renderSocial();

    expect(screen.getByText('No posts yet')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('feed-scope-following'));
    expect(screen.getByText('Your following feed is empty')).toBeTruthy();
    expect(screen.getByText('Follow collectors to see their posts here.')).toBeTruthy();
  });
});
