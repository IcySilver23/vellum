import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PricesScreen from '@/app/prices';
import { cardPriceKey } from '@/domain/cardPriceRecord';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import { ToastProvider } from '@/features/feedback/ToastProvider';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

const PRINTING = 'mlp-moon-2-mlpme02-r-001l1';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), replace: jest.fn() },
    // The list reloads on focus; the mock runs it once on mount.
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});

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

const mockStored = new Map<string, string>();

jest.mock('@/repositories/deviceStorage', () => ({
  deviceStorage: {
    getItem: async (key: string) => mockStored.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      mockStored.set(key, value);
    },
    removeItem: async (key: string) => {
      mockStored.delete(key);
    },
    getAllKeys: async () => [...mockStored.keys()],
  },
}));

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const storage: KeyValueStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
};

async function renderPrices() {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <CollectionProvider storage={storage}>
        <ThemeProvider>
          <ToastProvider>
            <PricesScreen />
          </ToastProvider>
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>,
  );
}

describe('My prices route', () => {
  beforeEach(() => {
    mockStored.clear();
  });

  it('says nothing is recorded when the device holds no records', async () => {
    await renderPrices();

    expect(await screen.findByText('No prices recorded')).toBeTruthy();
  });

  it('lists a recorded price with its day and set, apart from any estimate', async () => {
    mockStored.set(
      cardPriceKey(PRINTING),
      JSON.stringify({
        ownCents: 1825,
        ownDate: '2026-12-05',
        askCents: 4200,
        askDate: '2026-12-04',
      }),
    );

    await renderPrices();

    expect(await screen.findByText('Princess Twilight Sparkle')).toBeTruthy();
    expect(screen.getByText('MLPME02-R-001L1')).toBeTruthy();
    expect(screen.getByText('$18.25')).toBeTruthy();
    expect(screen.getByText('$42.00')).toBeTruthy();
    expect(screen.getByText('5 December 2026')).toBeTruthy();
    expect(screen.getByText('4 December 2026')).toBeTruthy();
    expect(
      screen.getByText(
        '1 printing with a note. These are amounts you noted yourself: they are not market values, and they are kept out of every estimate and collection count.',
      ),
    ).toBeTruthy();
    // No figure is presented as a total.
    expect(screen.queryByText(/\$60\.25/)).toBeNull();
  });

  it('removes a record and drops it from the list', async () => {
    mockStored.set(
      cardPriceKey(PRINTING),
      JSON.stringify({ ownCents: 1825, ownDate: '2026-12-05', askCents: null, askDate: null }),
    );

    await renderPrices();

    await fireEvent.press(await screen.findByTestId(`price-remove-${PRINTING}`));

    expect(screen.getByText('No prices recorded')).toBeTruthy();
    expect(mockStored.has(cardPriceKey(PRINTING))).toBe(false);
  });

  it('keeps a note whose printing left the catalog visible and removable', async () => {
    const retired = 'retired-printing';
    mockStored.set(
      cardPriceKey(retired),
      JSON.stringify({ ownCents: 500, ownDate: '2026-10-01', askCents: null, askDate: null }),
    );

    await renderPrices();

    expect(await screen.findByText(retired)).toBeTruthy();
    expect(screen.getByText('Not in the active catalog')).toBeTruthy();
    expect(screen.getByText('$5.00')).toBeTruthy();
    // There is no card page for it, so there is nothing to edit.
    expect(screen.queryByTestId(`price-edit-${retired}`)).toBeNull();

    await fireEvent.press(screen.getByTestId(`price-remove-${retired}`));

    expect(screen.getByText('No prices recorded')).toBeTruthy();
    expect(mockStored.has(cardPriceKey(retired))).toBe(false);
  });

  it('restores a removed note from the Undo action', async () => {
    mockStored.set(
      cardPriceKey(PRINTING),
      JSON.stringify({
        ownCents: 1825,
        ownDate: '2026-12-05',
        askCents: 4200,
        askDate: '2026-12-04',
      }),
    );

    await renderPrices();

    await fireEvent.press(await screen.findByTestId(`price-remove-${PRINTING}`));
    expect(screen.getByText('No prices recorded')).toBeTruthy();

    await fireEvent.press(await screen.findByText('Undo'));

    expect(await screen.findByText('$42.00')).toBeTruthy();
    expect(JSON.parse(mockStored.get(cardPriceKey(PRINTING)) ?? '{}')).toEqual({
      ownCents: 1825,
      ownDate: '2026-12-05',
      askCents: 4200,
      askDate: '2026-12-04',
    });
  });

  it('opens the card page to edit a record', async () => {
    const { router } = jest.requireMock('expo-router') as { router: { push: jest.Mock } };
    mockStored.set(
      cardPriceKey(PRINTING),
      JSON.stringify({ ownCents: 1825, ownDate: '2026-12-05', askCents: null, askDate: null }),
    );

    await renderPrices();

    await fireEvent.press(await screen.findByTestId(`price-edit-${PRINTING}`));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/card/[id]',
      params: { id: PRINTING },
    });
  });
});
