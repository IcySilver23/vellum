import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SeriesScreen from '@/app/series/[id]';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import { MLP_CATALOG_DATASET, publishCatalogDataset } from '@/repositories/catalogStore';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => false) },
  useLocalSearchParams: () => ({ id: 'mlp' }),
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

const storage: KeyValueStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
};

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderSeries() {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <CollectionProvider storage={storage}>
        <ThemeProvider>
          <SeriesScreen />
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>,
  );
}

describe('Series card lines', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    publishCatalogDataset(MLP_CATALOG_DATASET);
  });

  afterEach(async () => {
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it('lists the collectible sets first and the trading card game on its own', async () => {
    await renderSeries();

    expect(screen.getByText('Moon Edition · Series 1')).toBeTruthy();
    expect(screen.queryByText('Booster Pack · Fantasy Wonderland')).toBeNull();
    expect(screen.getByText(/12 sets/)).toBeTruthy();
    expect(screen.getByText('Moon Edition')).toBeTruthy();
    expect(screen.queryByText('Moon Edition CN')).toBeNull();
    expect(screen.getByText('Fun Moments Edition')).toBeTruthy();
    expect(screen.getByText('4 sets · 827 cards')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('series-language-zh'));

    expect(screen.getByText(/42 sets/)).toBeTruthy();
    expect(screen.getByText('Moon Edition CN')).toBeTruthy();
    expect(screen.queryByText('Moon Edition')).toBeNull();

    await fireEvent.press(screen.getByTestId('series-language-en'));
    await fireEvent.press(screen.getByTestId('series-line-tcg'));

    expect(screen.getByText('Booster Pack · Fantasy Wonderland')).toBeTruthy();
    expect(screen.queryByText('Moon Edition · Series 1')).toBeNull();
    expect(screen.getByText(/12 sets/)).toBeTruthy();
    expect(screen.getByText('Booster Pack')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('series-language-zh'));
    expect(screen.getByText(/0 sets/)).toBeTruthy();
    expect(screen.getByText('No sets in this language')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('series-language-all'));
    expect(screen.getByText('Booster Pack')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('series-line-collectible'));

    expect(screen.getByText('Moon Edition · Series 1')).toBeTruthy();
    expect(screen.getByText('Moon Edition CN')).toBeTruthy();
    expect(screen.getByText(/54 sets/)).toBeTruthy();
    expect(screen.queryByText('Booster Pack · Fantasy Wonderland')).toBeNull();
  });
});
