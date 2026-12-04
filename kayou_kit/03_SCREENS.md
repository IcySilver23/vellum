# Screen inventory and behavior
Each route needs loading/empty/error/offline states where applicable. Prototype routes must be navigable; unavailable features show honest explanatory states, never fake success.

| Route | Layout and behavior |
|---|---|
| /welcome | Brand, short value proposition, continue locally or future sign-in |
| /preferences | Franchise, language, theme; skip allowed |
| /home | Greeting/avatar, collection counts, optional valuation (hide if unknown), continue collecting, release carousel, spotlight, news; quick actions |
| /explore | Search, Sets/Characters/Cards/Products/Rarities tabs, franchise selector, edition tiles |
| /search | Recent queries, code/name aliases, filters, results grouped by type; clear query |
| /edition/:id | Artwork, description, region/language, waves with progress and release metadata |
| /set/:id | Product header, owned/total progress, All/Owned/Missing/Duplicates, rarity/language filters, sort, grid density, bulk selection, quantity stepper |
| /card/:id | Large front/back, ID, rarity, character, printing, owned quantity, wishlist, condition, related variants, source, optional price |
| /inspect/:id | Full-screen zoom/pan, flip if back available, close, reduced-motion support |
| /characters | Searchable character grid, aliases, completion |
| /character/:id | Character header, all printings, owned/missing, filters and follow |
| /rarities | Codes with descriptions and verified examples; scope by edition |
| /products | Sealed product gallery, filter by region and edition |
| /product/:id | Packaging, release, pack configuration, obtainable cards, source, add sealed quantity |
| /releases | Calendar/list, confirmed vs rumored, timezone/date precision, source |
| /news | Curated links, source and date, no copied full articles |
| /collection | Total/unique/duplicates, quick links, recent additions, binders, progress |
| /collection/cards | Owned inventory, quantities, filters, sort, edit, bulk actions |
| /collection/wishlist | Priority, notes, target price optional, remove/mark acquired |
| /collection/duplicates | Extra copies, trade availability toggle, export |
| /collection/sealed | Products, quantity, condition, purchase history |
| /collection/portfolio | Known value, coverage, cost basis, history, currency, confidence; unknown values not zero |
| /collection/purchases | Date, quantity, cost/currency, seller optional, notes, receipt optional |
| /binders | Cover tiles, create/edit/delete, privacy |
| /binder/:id | 4/9/12/16 pockets, page controls, empty slots, swipe, edit, share preview |
| /binder/:id/edit | Select owned cards, drag/reorder with accessible alternative, background, save/cancel |
| /scan | Permission prompt, alignment guide, manual code search fallback; recognition deferred |
| /scan/confirm | Candidate printings, confidence, choose and confirm quantity; never auto-add ambiguous match |
| /social | Preview initially; later opt-in feed, profiles, trades |
| /profile/:id | Public fields only, binders, achievements, report/block |
| /trades | Matches, offers, history, preferences |
| /trade/:id | Both sides, quantities, price confidence, accept/decline/cancel; explicit confirmation |
| /simulator | Select product, odds provenance, free virtual opening, separate inventory |
| /settings | Theme, language, currency, privacy, notifications, export, account deletion when accounts exist |
| /admin (web later) | Import preview, dedupe, edit provenance, review submissions, audit and rollback |

## Critical checklist flow
Tap artwork opens details; +/- changes quantity without navigation. Owned means quantity > 0; duplicates means quantity > 1. Missing filter updates after edits; preserve position and show undo toast. Bulk selection explicitly previews changes and asks confirmation for removal. Progress counts unique verified printings, not quantities. Wishlist is independent of ownership. No card should disappear from catalog because user deletes inventory.

## Binder behavior
Binder slots reference printing/inventory IDs, not copied card records. A card can be displayed in multiple virtual binders; physical location tracking is separate. Warn if ownership changes; preserve slot as missing. Support reorder without drag via move controls. No public sharing by default.
