import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { YourPricePanel } from '@/components/catalog/YourPricePanel';
import { cardPriceKey } from '@/domain/cardPriceRecord';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import { ToastProvider } from '@/features/feedback/ToastProvider';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

const PRINTING = 'mlp-moon-2-mlpme02-r-001l1';
const RECORD = {
  ownCents: 1825,
  ownDate: '2026-12-05',
  askCents: 4200,
  askDate: '2026-12-04',
};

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

const storage: KeyValueStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
};

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderPanel() {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <CollectionProvider storage={storage}>
        <ThemeProvider>
          <ToastProvider>
            <YourPricePanel printingId={PRINTING} label="Princess Twilight Sparkle" />
          </ToastProvider>
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>,
  );
}

describe('card price record panel', () => {
  beforeEach(() => {
    mockStored.clear();
  });

  it('removes the record and puts it back from the Undo action', async () => {
    mockStored.set(cardPriceKey(PRINTING), JSON.stringify(RECORD));

    await renderPanel();
    expect(await screen.findByText('$18.25')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('card-price-edit'));
    await fireEvent.press(await screen.findByText('Remove record'));

    expect(screen.getAllByText('Not recorded').length).toBe(2);
    expect(mockStored.has(cardPriceKey(PRINTING))).toBe(false);

    await fireEvent.press(await screen.findByText('Undo'));

    expect(await screen.findByText('$18.25')).toBeTruthy();
    expect(JSON.parse(mockStored.get(cardPriceKey(PRINTING)) ?? '{}')).toEqual(RECORD);
  });
});
