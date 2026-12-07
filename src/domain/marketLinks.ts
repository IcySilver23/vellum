/**
 * The market check a card page offers beside its own value. Most bundled sets
 * have no published card guide at all (Moon Series 2 lists its cards but prices
 * none), so every printing also gets a route to current sales: eBay's
 * sold-listing search for its code.
 *
 * The query is the code alone. It is the identifier every printing has and the
 * one sellers type, while a name can be worded differently in a listing and
 * would narrow the search away from the card. The sold filter keeps the results
 * to completed sales, and the app only opens the page: nothing from it is read,
 * stored or shown as a value of its own.
 */
export function ebaySoldSearchUrl(code: string): string {
  return `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(code)}&LH_Sold=1&LH_Complete=1`;
}

/**
 * What the card is listed at now: eBay's open listings for the same code, with
 * no sold filter. An open listing is the seller's asking price, not a sale, and
 * the app only opens the page: none of its figures is read or stored.
 */
export function ebayListingsUrl(code: string): string {
  return `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(code)}`;
}
