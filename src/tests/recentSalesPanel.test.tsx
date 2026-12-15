import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RecentSalesPanel } from '@/components/catalog/RecentSalesPanel';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import { salesStorageKey } from '@/features/prices/storedSales';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

const PRINTING = 'mlp-moon-4-mlpme04-sc-001l5';
const CODE = 'MLPME04-SC-001L5';
const LABEL = `Princess Twilight Sparkle, ${CODE}`;

const mockStored = new Map<string, string>();
const originalFetch = global.fetch;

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

const SALE = {
  soldAt: '2026-12-10T12:00:00Z',
  priceCents: 1850,
  title: `Kayou My Little Pony Moon 4 ${CODE}`,
  url: 'https://www.ebay.com/itm/1001',
  bestOffer: false,
};

const STORED = {
  fetchedAt: '2026-12-15T10:00:00.000Z',
  windowDays: 30,
  items: [SALE],
};

function mockAnswer(ok: boolean, status: number, body: unknown) {
  const fetchMock = jest.fn(async (_input: string, _init?: RequestInit) => ({
    ok,
    status,
    json: async () => body,
  }));
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

async function renderPanel() {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <CollectionProvider storage={storage}>
        <ThemeProvider>
          <RecentSalesPanel printingId={PRINTING} label={LABEL} />
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>,
  );
}

describe('recent sales panel', () => {
  beforeEach(() => {
    mockStored.clear();
    jest.restoreAllMocks();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('asks nothing until the collector looks up sales, then shows the last sale', async () => {
    const fetchMock = mockAnswer(true, 200, {
      status: 'ok',
      fetchedAt: '2026-12-15T10:00:00.000Z',
      windowDays: 30,
      items: [SALE],
    });

    await renderPanel();

    expect(await screen.findByText(/Each look-up asks The Card API for up to 50 sales rows/)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('sold-check'));

    expect(await screen.findByText('10 December 2026 · $18.50')).toBeTruthy();
    expect(screen.getByText(SALE.title)).toBeTruthy();
    expect(screen.getByText(/read through The Card API on 15 December 2026/)).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `/api/sold?printing=${PRINTING}&refresh=1`,
    );
    expect(JSON.parse(mockStored.get(salesStorageKey(PRINTING)) ?? '{}')).toEqual(STORED);
  });

  it('shows the stored copy without asking again, and opens a sale from its row', async () => {
    const fetchMock = mockAnswer(true, 200, { status: 'ok' });
    const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    mockStored.set(salesStorageKey(PRINTING), JSON.stringify(STORED));

    await renderPanel();

    expect(await screen.findByText('10 December 2026 · $18.50')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('sold-row-0'));
    expect(openUrl).toHaveBeenCalledWith(SALE.url);
  });

  it('says so when a check finds no matching sale, and stores that answer', async () => {
    mockAnswer(true, 200, {
      status: 'ok',
      fetchedAt: '2026-12-15T10:00:00.000Z',
      windowDays: 30,
      items: [],
    });

    await renderPanel();
    await fireEvent.press(screen.getByTestId('sold-check'));

    expect(await screen.findByText('No sold listings found')).toBeTruthy();
    expect(
      screen.getByText(/no confirmed eBay sale whose title carried this card's code in the last 30 days/),
    ).toBeTruthy();
    expect(JSON.parse(mockStored.get(salesStorageKey(PRINTING)) ?? '{}')).toMatchObject({
      items: [],
    });
  });

  it('says the server has no key and keeps the stored copy on screen', async () => {
    mockAnswer(false, 503, { status: 'no-key' });
    mockStored.set(salesStorageKey(PRINTING), JSON.stringify(STORED));

    await renderPanel();
    expect(await screen.findByText('10 December 2026 · $18.50')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('sold-check'));

    expect(await screen.findByText('Sold prices are not set up')).toBeTruthy();
    expect(screen.getByText(/Add CARD_API_KEY/)).toBeTruthy();
    expect(screen.getByText('10 December 2026 · $18.50')).toBeTruthy();
  });

  it('names a used-up allowance instead of showing a guess', async () => {
    mockAnswer(false, 429, { status: 'rate-limited' });

    await renderPanel();
    await fireEvent.press(screen.getByTestId('sold-check'));

    expect(await screen.findByText('Sold price check limit reached')).toBeTruthy();
    expect(screen.getByText(/allows 2,000 sales rows a day/)).toBeTruthy();
  });
});
