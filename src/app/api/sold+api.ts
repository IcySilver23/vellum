/**
 * Sold listings for one printing, read through The Card API's free tier. The
 * API key lives in the server environment (CARD_API_KEY) and never ships in the
 * bundle. The route answers `no-printing` for an id the catalog does not hold,
 * `no-key` when the key is not set, and a named failure for a refused or
 * unanswered read, so the panel says which happened instead of showing a guess.
 */

import { readSoldListings, SoldReadError } from '@/features/prices/readSoldListings';
import { findPrinting } from '@/repositories/catalogRepository';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const printingId = url.searchParams.get('printing') ?? '';
  const printing = printingId ? findPrinting(printingId) : undefined;
  if (!printing) {
    return Response.json({ status: 'no-printing' }, { status: 404 });
  }

  const apiKey = process.env.CARD_API_KEY?.trim();
  if (!apiKey) {
    return Response.json(
      {
        status: 'no-key',
        message: 'Sold prices are not set up: add CARD_API_KEY to the server environment.',
      },
      { status: 503 },
    );
  }

  try {
    const result = await readSoldListings(printing.code, {
      apiKey,
      force: url.searchParams.get('refresh') === '1',
    });
    return Response.json(
      {
        status: 'ok',
        items: result.items,
        fetchedAt: result.fetchedAt,
        windowDays: result.windowDays,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    if (error instanceof SoldReadError) {
      const status = error.problem === 'rate-limited' ? 429 : 502;
      return Response.json({ status: error.problem, message: error.message }, { status });
    }
    const message = error instanceof Error ? error.message : 'The Card API could not be read.';
    return Response.json({ status: 'unreachable', message }, { status: 502 });
  }
}
