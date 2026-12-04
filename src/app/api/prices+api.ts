/**
 * The app's only price request. PriceCharting blocks a cross-origin browser read,
 * and a native build has no server of its own, so this route reads the console
 * page for the set and returns its card rows as JSON. It answers `no-guide` for a
 * set with no checked console and `unreachable` when the page could not be read,
 * so the app never turns a failed read into a price.
 */

import { readPriceGuide } from '@/features/prices/readPriceGuide';
import { pricechartingGuideFor } from '@/repositories/pricechartingStore';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const setId = url.searchParams.get('set') ?? '';
  const guide = pricechartingGuideFor(setId);
  if (!guide) {
    return Response.json({ status: 'no-guide' }, { status: 404 });
  }

  try {
    const result = await readPriceGuide(guide.slug, {
      force: url.searchParams.get('refresh') === '1',
    });
    return Response.json(
      {
        status: 'ok',
        entries: result.entries,
        fetchedAt: result.fetchedAt,
        sourceUrl: result.sourceUrl,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'PriceCharting could not be reached.';
    return Response.json({ status: 'unreachable', message }, { status: 502 });
  }
}
