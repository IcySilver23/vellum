import { GET } from '@/app/api/sold+api';
import { SOLD_PAGE_SIZE, SOLD_WINDOW_DAYS } from '@/domain/soldListings';
import { clearSoldCache } from '@/features/prices/readSoldListings';

const PRINTING = 'mlp-moon-4-mlpme04-sc-001l5';
const CODE = 'MLPME04-SC-001L5';
const TWO_PART_PRINTING = 'mlp-moon-1-mlpme01lsr-001l3';
const TWO_PART_CODE = 'MLPME01LSR-001L3';

const originalFetch = global.fetch;
const originalKey = process.env.CARD_API_KEY;

function sale(overrides: Record<string, unknown> = {}) {
  return {
    id: 'ebay-1001',
    platform: 'eBay',
    listing_type: 'fixed_price',
    title: `Kayou My Little Pony Moon 4 ${CODE}`,
    sale_date: '2026-12-10',
    sold_at: '2026-12-10T12:00:00Z',
    price: 18.5,
    currency: 'USD',
    price_confirmed: true,
    listing_url: 'https://www.ebay.com/itm/1001',
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function mockFetch(status: number, body: unknown) {
  const fetchMock = jest.fn(async (_input: string, _init?: RequestInit) => jsonResponse(body, status));
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

function call(query: string): Promise<Response> {
  return GET(new Request(`http://localhost:8081/api/sold?${query}`));
}

describe('sold listings route', () => {
  beforeEach(() => {
    clearSoldCache();
    process.env.CARD_API_KEY = 'test-key';
  });

  afterAll(() => {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.CARD_API_KEY;
    else process.env.CARD_API_KEY = originalKey;
  });

  it('answers no-printing for an id the catalog does not hold', async () => {
    const fetchMock = mockFetch(200, { data: [] });

    const response = await call('printing=not-a-printing');

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ status: 'no-printing' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers no-key when the server has no Card API key', async () => {
    delete process.env.CARD_API_KEY;
    const fetchMock = mockFetch(200, { data: [] });

    const response = await call(`printing=${PRINTING}`);

    expect(response.status).toBe(503);
    expect((await response.json()).status).toBe('no-key');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks The Card API for eBay sales of the printing code and returns only matching rows', async () => {
    const fetchMock = mockFetch(200, {
      data: [
        sale(),
        sale({
          id: 'ebay-1002',
          sold_at: '2026-12-12T08:00:00Z',
          sale_date: '2026-12-12',
          price: 22,
          title: 'Kayou Moon 4 SC-001 L5',
        }),
        sale({ id: 'ebay-1003', title: 'Kayou Moon 4 SC-001L1', price: 3 }),
        sale({ id: 'ebay-1004', title: 'Unconfirmed', price_confirmed: false }),
      ],
    });

    const response = await call(`printing=${PRINTING}`);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.windowDays).toBe(SOLD_WINDOW_DAYS);
    expect(typeof body.fetchedAt).toBe('string');
    expect(body.items).toHaveLength(2);
    expect(body.items[0]).toMatchObject({ priceCents: 2200, soldAt: '2026-12-12T08:00:00Z' });
    expect(body.items[1]).toMatchObject({ priceCents: 1850, soldAt: '2026-12-10T12:00:00Z' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const sent = new URL(url);
    expect(sent.origin + sent.pathname).toBe(
      'https://www.thecardapi.com/api/v1/market/sales',
    );
    expect(sent.searchParams.get('q')).toBe(CODE);
    expect(sent.searchParams.get('platform')).toBe('ebay');
    expect(sent.searchParams.get('sort')).toBe('date_desc');
    expect(sent.searchParams.get('limit')).toBe(String(SOLD_PAGE_SIZE));
    const dateFrom = sent.searchParams.get('date_from') ?? '';
    expect(dateFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const ageDays = Math.round((Date.now() - Date.parse(`${dateFrom}T00:00:00Z`)) / 86_400_000);
    expect(ageDays).toBeGreaterThanOrEqual(SOLD_WINDOW_DAYS - 1);
    expect(ageDays).toBeLessThanOrEqual(SOLD_WINDOW_DAYS + 1);
    const headers = init.headers as Record<string, string>;
    expect(headers['x-market-api-key']).toBe('test-key');
    expect(headers['User-Agent']).toContain('Vellum');
  });

  it('answers ok with an empty list when no returned sale matches the code', async () => {
    mockFetch(200, {
      data: [sale({ title: 'Kayou Moon 4 SC-001L1', price: 3 })],
    });

    const response = await call(`printing=${PRINTING}`);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.items).toEqual([]);
  });

  it('falls back to the shorter code form when the full code returns no matching rows', async () => {
    const fetchMock = jest.fn(async (_input: string, _init?: RequestInit) => jsonResponse({ data: [] }));
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: [] }))
      .mockResolvedValueOnce(
        jsonResponse({
          data: [
            sale({
              title: 'Kayou Princess Twilight Sparkle SC-001L5 Moon 4',
              price: 21,
            }),
          ],
        }),
      );
    global.fetch = fetchMock as unknown as typeof fetch;

    const response = await call(`printing=${PRINTING}`);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({
      priceCents: 2100,
      title: 'Kayou Princess Twilight Sparkle SC-001L5 Moon 4',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new URL(String(fetchMock.mock.calls[0]?.[0])).searchParams.get('q')).toBe(CODE);
    expect(new URL(String(fetchMock.mock.calls[1]?.[0])).searchParams.get('q')).toBe('SC-001L5');

    // The combined result is cached like a full-code hit.
    await call(`printing=${PRINTING}`);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not repeat the search when the code has no shorter form', async () => {
    const fetchMock = mockFetch(200, { data: [] });

    const response = await call(`printing=${TWO_PART_PRINTING}`);

    expect(response.status).toBe(200);
    expect((await response.json()).items).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(new URL(url).searchParams.get('q')).toBe(TWO_PART_CODE);
  });

  it('serves a second check from the process cache until a forced check', async () => {
    const fetchMock = mockFetch(200, { data: [sale()] });

    await call(`printing=${PRINTING}`);
    await call(`printing=${PRINTING}`);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await call(`printing=${PRINTING}&refresh=1`);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('reports a used-up allowance as rate-limited', async () => {
    mockFetch(429, { error: 'too many requests' });

    const response = await call(`printing=${PRINTING}`);

    expect(response.status).toBe(429);
    expect((await response.json()).status).toBe('rate-limited');
  });

  it('reports a refused key as unauthorized', async () => {
    mockFetch(401, { error: 'bad key' });

    const response = await call(`printing=${PRINTING}`);

    expect(response.status).toBe(502);
    expect((await response.json()).status).toBe('unauthorized');
  });

  it('reports an upstream error as unreachable', async () => {
    mockFetch(503, { error: 'down' });

    const response = await call(`printing=${PRINTING}`);

    expect(response.status).toBe(502);
    expect((await response.json()).status).toBe('unreachable');
  });

  it('reports an answer with no sales list as invalid', async () => {
    mockFetch(200, { status: 'ok' });

    const response = await call(`printing=${PRINTING}`);

    expect(response.status).toBe(502);
    expect((await response.json()).status).toBe('invalid');
  });
});
