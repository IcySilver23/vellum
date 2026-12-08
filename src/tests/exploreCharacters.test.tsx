import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ExploreScreen from '@/app/(tabs)/explore';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import {
  DEMO_CATALOG_DATASET,
  MLP_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
}));

const expoRouter = jest.requireMock('expo-router') as {
  router: { push: jest.Mock; replace: jest.Mock };
};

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

const storage: KeyValueStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
};

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderExplore() {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <CollectionProvider storage={storage}>
        <ThemeProvider>
          <ExploreScreen />
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>,
  );
}

describe('Explore Characters section', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    expoRouter.router.push.mockClear();
    publishCatalogDataset(DEMO_CATALOG_DATASET);
  });

  afterEach(async () => {
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
    publishCatalogDataset(MLP_CATALOG_DATASET);
  });

  it('shows a name under every character picture and opens the full index', async () => {
    await renderExplore();

    expect(screen.getByTestId('catalog-search')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('explore-section-characters'));

    expect(screen.queryByTestId('catalog-search')).toBeNull();
    expect(screen.queryByTestId('character-search')).toBeNull();
    expect(screen.queryByTestId('character-card-search')).toBeNull();
    expect(screen.getAllByTestId(/^character-/)).toHaveLength(7);
    expect(screen.getByText('Applejack')).toBeTruthy();
    expect(screen.getByText('Princess Luna')).toBeTruthy();
    expect(screen.getByTestId('characters-full-index')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('characters-full-index'));
    expect(expoRouter.router.push).toHaveBeenCalledWith('/characters');

    await fireEvent.press(screen.getByTestId('explore-section-sets'));
    expect(screen.getByTestId('catalog-search')).toBeTruthy();
    expect(screen.queryAllByTestId(/^character-/)).toHaveLength(0);
  });
});
