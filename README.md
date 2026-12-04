# Vellum — Kayou collector prototype (Phase 0–1)

A mobile-first collector companion for Kayou cards, built with **React Native + Expo + TypeScript + Expo Router**.
Shimmer was used as the functional reference (edition → wave → set checklist with progress and quantity
stepping), with original branding, layouts and components.

The interface now borrows Shimmer's gallery language: a near-black canvas with hairline panels, serif
display headings over an uppercase eyebrow, pill controls, tier pills with a colour dot and an
owned/total tally, a circular progress ring and an ownership counts bar. Both themes use the same
tokens, so the light theme is the same gallery printed on paper.

This is a **prototype**, not a verified card catalog.

## What is built (Phase 0 + Phase 1)

- **Onboarding**: `/welcome` → `/preferences` (print language, theme).
- **Five tabs**: Home, Explore, Scan, Collection, Social. The bottom bar pairs an icon over an
  11 px label and wraps the active icon in a pill; the bar sits in the layout, so content is
  never hidden behind it.
- **Catalog browsing**: `/explore` (Sets view plus a virtualized Cards `FlatList` whose header and
  footer scroll with the rows, language filter, 2/3-up density) and `/set/:id` (checklist with
  per-set progress).
- **Checklist interactions**: quantity steppers on tiles and card pages, immediate save, undo toast on
  removal, owned/missing/wishlist/duplicates in the counts bar, rarity in the tier pills, language and
  finish in a bottom sheet, sort by code/name/rarity, 2-up/3-up grid. The set page is laid out as a
  gallery: the set artwork sits beside the header, the set's own description follows the metadata, and
  the grid is grouped by tier with a progress bar and an “Own all N” action per tier. The header
  carries the master-set action (“I have the master set”, or “I have all N printings” when the
  dataset's card list is short of the stated count) and a wishlist panel that wishes for every missing
  card in one tap. Every bulk action asks for confirmation — the set-wide prompt opens under the
  summary, and a tier's prompt opens inside that tier's block so a tap far down a 290-row set never
  answers out of view — gives each bundled printing one copy,
  keeps the counts and conditions already recorded, and leaves card types the dataset has no printing
  for unowned; its toast offers Undo, which takes back only the copies that mark added, so a mistaken
  master-set tap is one tap to reverse instead of one per card. A tile with a bundled printed back also turns over in place: a web pointer drag or a
  tap flips it, while its name and code still open the card page.
- **Card detail**: `/card/:id` with the bundled large front artwork, print metadata, per-printing
  condition
  (NM/LP/MP/HP), wishlist toggle independent of ownership, a market row above the collection
  panel and the printings — so it shows without scrolling where it was measured: the printing's
  own PriceCharting value when the set's guide prices its row, otherwise
  “Not available”, “Not priced” or “Prices unavailable”, each saying why rather than showing a
  guess — a row that belongs only to a starred parallel prices that printing and not the plain
  one. Below it, related printings are a dropdown that starts closed: a common card has nearly
  200 of them, and drawing them all would push everything below about twenty screens down, so the
  rows appear only when the header is opened.
- **Artwork viewer**: `/inspect/:id` full-screen front or printed back artwork; each photo is drawn
  whole, so a landscape back is never cropped. A printing with a back tilts and lifts under the
  pointer (web/desktop), and dragging or tapping the card turns it over — as does the Front/Back
  control, which is the keyboard and screen-reader path.
- **Search**: `/search` with loose code matching (`DEMO 003` = `demo-003`), name/alias matching,
  persisted recent searches, ownership and language filters. On a narrow web window the same
  “Jump ⌘K” chip sits in its own right-aligned row under the title, so large text never squeezes
  the title.
- **Jump palette (web)**: ⌘K (or Ctrl+K) opens a centred palette over any screen — including while
  the caret sits in another field — and the same shortcut, Esc or the backdrop closes it and clears
  the query. It runs the same `searchCatalog` against the same active catalog as `/search`, showing
  up to eight matching sets and eight matching cards with one line of detail each (a set: edition,
  release month, card count; a card: code, set, tier), leaving out a fact the catalog does not hold
  rather than printing filler for it, ↑/↓ to move, ↵ to open, and a footer that carries the keys
  (“↑↓ move · ↵ open · esc close”) beside a count of the whole indexed catalog — 23 sets ·
  2921 cards — so the count is the dataset's, not the result list's. Nothing is fetched. Mounted
  once in the root layout and skipped on native.
- **Jump launcher (web)**: the shortcut is invisible until you know it, so a small “Jump ⌘K” pill
  opens the same palette with a pointer. It sits 16 px from the window's right edge and 11 px above
  the bottom bar, and it is drawn only where the centred content leaves a margin at least 150 px
  wide (an 860 px window and wider), so it never covers a row or its progress ring. Below that it
  is not drawn, and while the palette is open both entry points are out of the way.
- **Jump entry on a narrow window (web)**: the Explore and Search headers each carry a “Jump ⌘K”
  chip wherever the floating pill has no margin (below 860 px), so the palette has one visible way
  in at every width. On Explore it ends the Releases/Rarities group — at 390 px the three chips
  share one row, at 320 px the chip wraps to its own row under the pair; on Search it is its own
  right-aligned row under the title. `src/features/jump/jumpPalette.ts` holds the shared open
  request and the margin rule, so a chip and the pill cannot both appear,
  `src/components/search/JumpChip.tsx` is the chip both headers render, and
  `src/components/ui/Keycap.tsx` is the key both draw.
- **Release calendar**: `/releases` (opened from the Explore header beside the rarity guide)
  lists every set under the
  release month its source publishes, in release order, with the month and set counts and a row per
  set. The month is the finest date the dataset carries, so no exact day is shown; the two sets
  whose source publishes no month (Discord!!! and Promo Cards) close the list under their own
  heading instead of being filed into a guessed month. `src/domain/releases.ts` groups them and
  `src/tests/releases.test.ts` checks the grouping.
- **Sealed products**: the set page lists the box its KAYOU product page publishes — product
  name, the page's own packaging photo, model, region, named version where the page states one,
  the packing spec in the source's own words, and the named shop's own price with its stock
  state and check date — with a heart for the sealed wishlist and a stepper for the boxes on
  hand. Every row has its photo; a row no shop lists says “No published price” rather than
  showing a guess, and eight of the 22 rows are in that state today. Sealed inventory is
  separate from card inventory: a box count never changes a card count, and the Promo Cards set
  publishes no product page, so it shows no sealed panel at all.
  `src/tests/sealed.test.ts` checks the rows, the photo and listing gate and the sealed
  helpers. The panel's source line is composed from the dataset's access date, so the checked
  date is stated once, in the file the rows were read from.
- **Finish this set**: a set whose console page PriceCharting publishes shows what its missing
  cards would cost at PriceCharting's current values — "~$1,420.81 · 132 of 162 missing
  printings priced" — with the source, the day it was read and one button to check again. Only
  the missing cards the guide prices are summed: a card it leaves unpriced is left out rather
  than counted as free, a failed read says "Prices unavailable" instead of showing the last
  number as if it were today's, and no price is bundled, so the number is always the page's own
  and always carries its date. The card page shows the same guide's value for the printing it
  belongs to, matched against the whole set both pages share, so a row is never counted for two
  printings on one screen and none on the other. The page is read by the app's own `/api/prices`
  route (`src/app/api/prices+api.ts`); the device keeps the last read for a day, so the panel
  still says what it last knew when the site is down, and a set or card page is read from the
  site once a day and again only when “Check again” is tapped. The route keeps one page per set
  in memory for the life of its server process — the dev server re-evaluates the route per
  request, so no cache survived there when it was checked, and the device copy is what keeps
  reads down. Three of the 23 sets have a checked console page and the others show no panel,
  because PriceCharting publishes no guide for them; their card pages say “Not available” with
  that reason. `src/tests/pricecharting.test.ts` checks the page parser, the row matcher,
  the estimate and the bundled console mapping.
- **Rarity guide**: `/rarities` (opened from the Explore header beside Releases, and from the
  tier sheet on a set or card page) lists every tier code in the active catalog under the
  edition it is read in — Moon's `SR` is Secret Rare
  while Booster Pack's `SR` is Silver Rare — with each tier's printings and sets and the
  sibling code that shares its written name (Moon's `SR` and `SC`). A tier no bundled printing
  carries still gets a row with zero counts. What you own stays on the tier sheet and the set
  page, where it belongs to one set instead of every row of the guide.
  No pull rate is bundled, so none is shown. `src/domain/rarityGuide.ts` groups them and
  `src/tests/rarityGuide.test.ts` checks the counts.
- **Collection**: `/collection` overview plus `/collection/cards`, `/collection/wishlist`,
  `/collection/duplicates`. An owned row shows the PriceCharting value its set's stored
  guide prices, with the day it was checked and the same not-a-quote caveat as the card
  page. It reads those copies only for the sets that hold an owned row, so opening the
  list matches one guide's rows rather than every set's printings, and it never fetches a
  page: a set the card page never opened, or a printing its guide leaves unpriced, shows
  no value.
- **Binders**: named, local groups of owned cards, created from the Collection tab and managed on
  `/binder/:id` (add owned printings, remove one, delete with confirmation). Membership is separate
  from ownership: adding or removing a card never changes how many copies you own.
- **Settings**: light/dark/system theme, print language, clear the local collection (or restore the
  demo collection when the demo dataset is loaded) with explicit confirmation, clear recent searches —
  plus a **Catalog dataset** panel showing the loaded dataset’s name, provenance, revision, accepted
  and dropped row counts, any validation issues, and the other bundled dataset. A **Sealed products
  dataset** panel shows the sealed dataset’s revision, source and read date, its accepted and
  dropped product counts and any validation issue, so a refused sealed import is visible instead
  of only logged. Both panels draw their issues from one component
  (`src/components/catalog/DatasetIssues.tsx`), so a dropped set and a dropped box read the same
  way, and eight rows are listed before the rest are counted. The severity word follows what the
  import did, not which panel it came from: `Dropped` when the row was rejected as an error (the
  card import drops a bad set, and a refused dataset has no catalog at all), `Check` when the row
  was dropped with a warning and the import kept going (any sealed row after the envelope passes).
- **Collection export**: Settings → Export collection as CSV writes one row per owned printing (code,
  name, set, language, finish, rarity, condition, quantity, last update). iOS and Android get the
  system share sheet from the cache directory; web downloads the file. There is no import yet.
- **Local persistence** across restarts with a versioned store and version-1 → version-2 → version-3
  migrations. Sealed products were added in version 4, which also migrates a version-3 document.

### Honest limits in this build

- The shipping catalog is `src/datasets/kayou-mlp.v1.json`: 7 editions, 23 sets and 2,921 card
  rows. Six editions (Moon, Fun Moments, Rainbow, Star, Booster Pack and Friendships Begin) cover 22
  sets and 2,909 rows whose set names, release months, card counts and rarity-tier names are
  official, while their printed codes, card names and rarity codes come from a community checklist
  and are **unverified against physical cards** — which is why the catalog badge reads “Unverified
  community data” rather than “Sourced data”. The seventh, Promo Cards, holds the twelve box and
  event promos stamped `MLPE-PR` and `SDCC`, transcribed from a collector's reference: its set is
  marked `synthetic`, carries no release month, print run or price, and its rows record
  `user-reference` as their source. Its twelve fronts come from Shimmer's promo checklist, matched
  to the rows by printed code, rather than from the community database the other sets use. That difference is visible in the app, not just in the dataset:
  the promo set page carries a “collector's reference, not the community checklist” note under its
  description, and each promo card page swaps the “Unverified printing” tag for “Collector's
  reference” and states what that row does and does not carry. The demo dataset (`kayou-demo`, 7 cards, 2 sets) stays bundled
  and is listed in Settings under “Also bundled”. No artwork, price, pull rate or exact release day
  is invented.
- **The Chinese sets are not bundled yet.** `src/datasets/kayou-mlp-cn.v1.json` is a third bundled
  dataset whose records are empty. It validates and appears in Settings under “Also bundled” as
  `kayou-mlp-cn · synthetic · 0 sets · 0 card rows · validated, not loaded`, so the screens show no
  Chinese row, release month or card back until KAYOU and Shimmer answer the permission request.
- **Card artwork is bundled.** Every printing in the shipping catalog has its front image —
  2,921 — each of the 23 sets has a thumbnail and 2,774 printings have their printed back:
  2,921 + 23 + 826 files at 240 px wide (about 96 MB), re-encoded from the MLP Merch Kayou
  database's 400 px photos, or for the twelve promo fronts from Shimmer's promo checklist, at
  thumbnail size for personal non-commercial use only. Each printing is matched to its own card by
  printed number and checked against the card name on the source page, fronts and backs alike; the
  promo fronts are matched by the printed code in the Shimmer file name and the name in its list.
  One printing (FME02-SSR-006L3) whose MLP Merch photo link is dead uses KAYOU's official render
  instead. A back is bundled once and shared the way
  the source shows it, so a rarity-tier back or a reprinted card covers every printing that carries
  it (826 distinct photos). The other 135 printings have no back bundled: 132 have no back photo
  on the source page and three show the neighbouring card's back. The promo set's thumbnail is one
  of its own fronts (MLPE-PR-002), and none of its twelve printings has a printed back — Shimmer's
  checklist publishes fronts only — so a promo card shows its front alone.
- **No invented prices.** Where PriceCharting lists no value, the market row and the “Finish this
  set” estimate stay empty with the reason, never a guess; where no shop lists a sealed box, its
  row says so instead of pricing it; nothing is fetched to the device beyond the app's own price
  route, and eBay's sold data is not used (see Pricing). A shop's price is that shop's asking
  price for its own product, not a sold average and not a quote.
- **No accounts, no backend, no sync.** Everything is stored on the device.
- **Scan is a manual-lookup shell.** No camera permission, OCR or recognition; nothing is auto-added.
- **Social is a preview** with no feed, profiles or trades.
- **Export is one-way.** The CSV is for spreadsheets and backup by eye; there is no import or restore
  step, and the native share sheet has not been run on a device.

## Run it

```bash
npm install
npm run typecheck     # tsc --noEmit
npm run lint          # expo lint
npm test              # jest (see src/tests)
npm run web            # Expo web on http://localhost:8081
npm start              # Expo dev server (Expo Go / dev build)
```

Requires Node 20+ and npm. Expo Go can run this project because only Expo Go-bundled native modules are
used (`@react-native-async-storage/async-storage`, `react-native-svg`, `react-native-screens`,
`react-native-safe-area-context`).

`app.json` sets `web.output` to `server` because the price route needs a server bundle: `npm run web`
serves the app and `/api/prices` from the same dev server, and a development build reads the route
from the host that served the bundle. A release build would need the `expo-router` plugin's `origin`
set to a deployed server; without it, the native app asks the site it was installed from, which does
not exist yet.

## Project layout

```
src/app/                 expo-router routes (tabs, details, onboarding)
  (tabs)/home|explore|scan|collection|social
  set/[id]  card/[id]  inspect/[id]  binder/[id]
  collection/cards|wishlist|duplicates
  releases.tsx  search.tsx  preferences.tsx  settings.tsx  welcome.tsx
  api/prices+api.ts      the one route a price read goes through
src/components/
  catalog/               CardTile, SetTile, CollectionRow, QuantityStepper, PriceEstimate, placeholders
  layout/                Screen, headers, tab bar
  ui/                    Button, Chip, Field, FilterSheet, FilterGroup, SortControl, Panel
src/datasets/           versioned catalog datasets, loaded at runtime
src/domain/              types, labels, dataset import and validation, collection logic,
                         binder rules, search matching, countLabel
src/repositories/        catalog store (active dataset, publish/rollback), catalog
                         repository, persistence + migrations, device storage
src/features/            collection provider, removal-with-undo, toast provider, CSV export,
                         price guide hook and the server-side console-page read
src/theme/               light/dark tokens, typography, theme provider
src/tests/               jest tests for logic, search and migrations
```

## Simplification pass

A fresh-eyes review removed the parts that only restated other screens and consolidated what was
copied three times:

- **Deleted `/edition/[id]`.** It re-listed the same two sets that Explore already shows, with one wave
  heading and a metadata panel. Explore now is the edition view; home lost its duplicate edition
  promo as well.
- **Card page** dropped the collapsible “Card information” panel (ten rows repeating the header, tags
  and set line). The set name and wave now sit once under the title.
- **Artwork viewer** dropped zoom, reset, a disabled flip button and nested scroll views — all on
  a card with no photo to inspect. Its flip came back as a real Back toggle, with a card
  that leans with the pointer and turns over on a drag or tap.
- **Onboarding** lost the franchise picker (the fixture has exactly one franchise) and a demo panel
  that repeated Settings.
- **One collection row**, one removal-with-undo hook, one sort control, one filter-group wrapper and
  one `countLabel` replaced the per-screen copies in owned cards, wishlist, duplicates, the set
  checklist and card detail.
- **Unused API surface removed**: `PanelTitle`, `Divider`, `Chip.count`, `CardTile.showWishlist`,
  `SetTile.layout`, `QuantityStepper.size`, `SearchField.editable`, `IconButton.variant`,
  `Screen.contentStyle/testID`, the provider’s unused `adjustQuantity`, and dead fixture lookups.
- Screens went from 18 to 17 and the source from 7,694 to 6,758 lines; the shared code that replaced
  duplication is smaller than the copies it replaced.

## Design tokens

Light and dark palettes come from `kayou_kit/02_DESIGN.md` (`src/theme/tokens.ts`): background,
surface, primary decorative/action, secondary, accent, text, muted text, border, success and error.
Rarity and ownership are never communicated by colour alone — codes, labels and text are always present.
Interactive targets are 44pt minimum, and typography uses the system fallback stack until Plus Jakarta
Sans / Inter can be bundled with a verified licence.

## Catalog data

Feature screens no longer import constant arrays. `src/repositories/catalogStore.ts` imports the
bundled datasets at runtime — `src/datasets/kayou-mlp.v1.json` by default,
`src/datasets/kayou-demo.v1.json` as the demo and `src/datasets/kayou-mlp-cn.v1.json` as the empty
Chinese placeholder — through `src/domain/catalogDataset.ts`, which follows
the import steps in `kayou_kit/04_DATA.md`:

1. **Permission/source gate** — every dataset carries `source.id`, `source.licenseNotes` and a
   `provenance` of `demo`, `synthetic` or `published`. A dataset without recorded permission is
   refused as a whole (rollback), never published.
2. **Staging** — rows need a non-empty unique `id`. Duplicate ids drop the later row with an issue;
   unknown fields are reported so schema drift is reviewed.
3. **References** — set → edition → franchise, printing → identity/set/rarity and identity →
   character links are checked. A row with an unknown reference is dropped and reported, not guessed.
4. **Missing or ambiguous fields** — a release date without a matching `datePrecision` is stored as
   `null`/`none` with an issue; a printed code reused inside one set is a warning, because printed
   codes are not globally unique. Dataset rows still reject image URLs; bundled front art is keyed
   by printing id in `assets/artwork` instead.
5. **Index and publish** — the validated rows become one catalog with lookup maps
   (`printingById`, `printingsBySetId`, …), a rarity order and a precomputed search index so filters
   and name/code matching do not re-resolve identities per query. Publishing swaps the active
   catalog; an invalid dataset leaves the last good one in place.

`src/tests/catalogDataset.test.ts` covers each rule and the publish/rollback path.

`src/datasets/kayou-mlp.v1.json` is the shipped dataset: the 6 My Little Pony editions (Moon, Fun
Moments, Rainbow, Star, Booster Pack and Friendships Begin), their 22 sets and all 2,909 card rows.
A seventh edition, Promo Cards, adds the twelve box and event promos from a collector's reference
(stamped `synthetic`, with no release month, a region taken from this app's English line and no
artwork), and `source.licenseNotes` says where those rows came from. `src/domain/provenance.ts`
turns that row source into the copy the screens show: `printingSourceNote` and `setSourceNote` are
null for community checklist rows and name the reference otherwise, so the promo pages cannot be read
as community-sourced rows. Every set row also carries a
`description` for the set page: the promo line's is the reference's own text, and the other 22 restate
only what this dataset holds — the release month, the row count and the tier spread — rather than
adding release or product claims that no source states. They also avoid ranking a set against its
siblings or against the order sets shipped in — a comparison like that stops being true as soon as
another set ships, so `catalogMlpDataset.test.ts` fails if one creeps back in. The same words are
watched everywhere else the app talks to the collector: `copyGuard.test.ts` scans the user-facing
strings in `src/app`, `src/components`, `src/domain` and `src/features`, plus this README, and fails
with the offending `file:line`. A line that quotes the rule instead of making a claim carries a
`copy-guard-allow` marker.
Set names, release months, card counts and rarity-tier names come from each line's own KAYOU
product page on `kayouofficial.com` — so Moon's `SR` reads Secret Rare, Fun Moments' `CR` Creative
Rare, and Rainbow/Star's bare codes have their published names, while Rainbow's `BASE` keeps its bare
code because KAYOU publishes no name for it; printed codes, card names and rarity codes come from the
community-maintained MLP Merch Kayou database (`data.mlpmerch.com`), accessed 2026-12-02. Both
sources and their limits are recorded in `source.licenseNotes`; the community rows are **unverified
against physical cards**, carry no images, prices or pull rates, and no reuse licence was granted for
that compilation. Each set's rows match its official card count exactly (186, 189, 290, 162, 127,
136, 148, 287, 146, 170, 105, 191, 191, 190, 197, 21 six times and 68). KAYOU's Gel Pen, Acrylic
Stand and Metal Enamel Magnetic Badge Series 1 lines are stationery and merchandise rather than cards,
so they are deliberately absent; the list is what this dataset covers, not a claim about everything
the manufacturer offers. This
dataset loads by default; Settings lists the demo dataset under “Also bundled”. Catalog badges label
a sourced dataset “Unverified community data” instead of “Sourced data”, and the missing-card-list
caveat on Explore and Welcome depends on whether card rows exist, not on provenance.

`src/datasets/kayou-sealed.v1.json` bundles the boxes, not the cards: one product per
set that publishes a KAYOU product page, with the published product name, model, region,
version and packing spec copied in the page's own words. It follows the same gate as the card
catalog — the envelope names KAYOU's series pages, its access date and its licence note, and an
unenveloped or unknown-set row is refused or dropped with an issue, never guessed. It carries
no price, pack odds, card list or packaging photo, and the Promo Cards set has no product page
so it has no row. A packing spec is often worded differently from set to set (packs vs mini
boxes vs medium boxes), so the app shows the string as published instead of re-wrapping it into
one number. `src/tests/sealed.test.ts` checks the 22 rows, that each shipped set has exactly one
and the Promo set none, the model numbers, the refused-dataset path and the sealed inventory
helpers.

`src/datasets/pricecharting-sets.v1.json` names the PriceCharting console page for the three sets
that have one, with the console id, the page name and how many card names agreed when it was
checked (119 of 130 rows for Series 1, 146 of 149 for Series 3, 148 of 150 for Series 4; the rest
differ in spelling or in which parallel a row describes). It carries no price at all: the console
page is read at runtime, its values are current card values rather than historic sales, and a row
is matched to a printing by tier, number, variant and parallel with the set prefix dropped,
because PriceCharting leaves the prefix off some consoles and keeps it on others. The same gate
as the other datasets applies — the envelope needs its source, access date and licence note, and
a row for a set the catalog does not hold is dropped with an issue. A set with no row here has no
guide, so it shows no estimate rather than an empty one.

`src/tests/catalogMlpDataset.test.ts` checks the shipped sets (23 sets, 2,921 stated cards,
edition links, month precision, the Discord!!! line's unstated date staying null, per-edition rarity
tiers) and that it can be loaded and rolled back; `src/tests/catalogDefault.test.ts` pins the
shipped default. Tests that assert demo rows select the demo dataset explicitly.

`src/tests/catalogScale.test.ts` runs a clearly labelled **synthetic** catalog of 2,520 printings
(3 editions × 12 sets × 70 printings, generated by `src/tests/support/syntheticCatalog.ts`) through
the same pipeline: list, search, ownership filters, sorting, storage gating and import/search time
budgets. It is scale-test data only and must never be shipped as Kayou data.

## Persistence choice

Phase 0 calls for a local database. This build stores one versioned JSON document in AsyncStorage
(`vellum.collection`, schema version 4, with working v1 → v2 → v3 → v4 migrations) behind repository
interfaces, instead of SQLite. That keeps the same behaviour in Expo Go, a dev build and the web
build used for the screenshots, without a native rebuild. Swapping in `expo-sqlite` later only means
implementing the same `KeyValueStorage`-shaped repository; the domain functions are already pure.

## Screenshots

All captured from the Expo web build, cropped to the app viewport (390 × 676, and 320 × 676 for the
narrow pass).

| File | Screen |
| --- | --- |
| `welcome-light.png` | Onboarding |
| `preferences-light.png` | Language and appearance step |
| `home-light.png` / `home-dark.png` | Home, light and dark |
| `explore-light.png` | Explore — sets and progress |
| `explore-390-dark.png` | Explore header with the Releases, Rarities and Jump ⌘K chips at 390 px, all three on the title's line (re-shot 3 Dec 2026) |
| `explore-390-light.png` | The same three-chip header at 390 px in light |
| `explore-320-dark.png` / `explore-320-light.png` | The same header at 320 px, now with the Jump ⌘K chip on its own right-aligned row under the pair (re-shot 3 Dec 2026) |
| `explore-320-large-text.png` | Explore at 320 px with every text node scaled to 200%, the Jump chip included: the chip takes its own row and the tag note wraps under its tag (the tab labels look scaled here because the browser scales CSS directly; re-shot 3 Dec 2026) |
| `settings-sealed-dark.png` | Settings sealed-dataset panel at 390 px |
| `settings-sealed-320-dark.png` / `settings-sealed-320-light.png` | The same panel at 320 px, dark and light |
| `set-light.png` / `set-dark.png` | Set checklist with filters, sort, density and steppers |
| `sealed-dark.png` / `sealed-light.png` | Set page sealed-products panel at 390 px, dark and light |
| `sealed-320-dark.png` / `sealed-320-light.png` | The same panel at 320 px |
| `rarities-dark.png` / `rarities-light.png` | Rarity guide at 390 px, dark and light |
| `rarities-320-dark.png` / `rarities-320-light.png` | The same guide at 320 px |
| `jump-palette-1280-dark.png` | The ⌘K jump palette over `/search` with the query `moon` in a 1280×900 dark window, so the desktop width is the whole picture (re-captured 3 Dec 2026, without the field's old `esc` badge) |
| `jump-palette-390-light.png` | The same palette on the 390×844 light app column, cropped out of a 1280 px window, with long details ellipsised (re-captured at the same time) |
| `card-light.png` / `card-dark.png` | Card detail with bundled front artwork and collection state |
| `inspect-dark.png` | Full-screen artwork viewer |
| `collection-light.png` | Collection overview |
| `home-320.png` / `set-320.png` | 320 px wide, dark |

## Verification

Run on this machine:

| Check | Result |
| --- | --- |
| `npm run typecheck` (`tsc --noEmit`) | exit 0, strict mode |
| `npm run lint` (`expo lint`) | exit 0, no errors or warnings |
| `npm test` (`jest --ci`) | 20 suites, 161 tests passing |

Exercised by hand in the Expo web build (Chromium, 390 px and 320 px). The checks below ran while the
demo dataset was the default; the shipped catalog was then re-checked for Explore (23 sets, 2,921
cards), a populated set grid and card page, Settings and the CSV export explanation.

- First run: `/welcome` → `/preferences` (language, theme preview) → Home.
- Light/dark switching, including a browser reload with the theme retained.
- Quantity stepping on tiles, card pages, owned rows and duplicate rows; the shared undo toast;
  progress moving 3/7 → 4/7 and back.
- All/Owned/Missing/Duplicates filters, the three filter groups, sort cycling Code → Name → Rarity,
  2-up/3-up density.
- Search for `demo 003`, a character alias and a set name; recent searches saved and cleared.
- Wishlist add/acquire, condition change, duplicates copy, artwork viewer, reset confirmation.
- Reload persistence: counts, wishlist and preferences all restored from storage.
- Reset keeps onboarding complete and the chosen theme (it only reseeds inventory).
- 320 px layout: 2-up default grid, 2×2 quick actions, wrapped filter rows, sealed panel
  with “Version A” kept on one line, and the franchise tag row with its note on its own line.
- Bottom bar: the active tab's icon pill was checked at 320 px in both themes and at 390 px in
  dark. Every icon keeps its 44×28 pill whether or not it is tinted, so switching tabs does not
  change the bar's height; only the active pill carries `surfaceMuted`.
- Jump palette, real keys (web, Chromium, before the simplification): Ctrl+K opened it over
  `/search` while that screen's own field had focus, and Meta+K opened it from a set page; Esc
  closed it on the set page. Typing `moon` listed the four Moon Edition sets and eight matching
  cards; ↓ moved the highlight and scrolled the list; ↵ opened Moon Edition Series 4 at
  `/set/mlp-moon-4` and the palette closed on navigation. `zzzz` showed the no-match line while
  the footer still read “23 sets · 2921 cards indexed”. Measured 560 px wide and centred at
  1280 px, and 358 of 390 px at the narrow width with no horizontal scroll. The real key presses
  are what caught the listener bug: react-native-web stops keydown propagation in its TextInput, so
  a bubble-phase handler never fired, and a synthetic `dispatchEvent` had hidden the problem. The
  listeners now run in the capture phase.
- Jump palette after the simplification (web, Chromium): the `esc` badge is gone from the field and
  the footer carries the keys instead. At 320 px the dialog measured 288 wide at a 16 px margin
  with no page overflow, and its footer took two lines — “↑↓ move · ↵ open · esc close” over
  “23 sets · 2921 cards indexed”; at 1281 px the dialog measured 560, centred. The set rows read
  edition · release month · card count (“Moon Edition · September 2025 · 186 cards”) and a card row
  read code · set · tier (“BP03-C32 · Nightmare Night · C — Common”), with no “language” and no
  fallback line for a fact the catalog omits. Ctrl+K opened it from closed with an empty field, Esc
  closed it and cleared the typed `moon`, and the next Ctrl+K opened empty again. The `moon` result
  mounted 10 of its 12 rows — the rest was FlatList windowing — and launcher clicks and key presses
  were dispatched rather than typed: the browser reported the tab as hidden
  (`document.visibilityState: hidden`) and delivered neither real clicks nor real keys.
- Screenshot re-capture (web, Chromium, 3 Dec 2026): both palette images above were shot again so
  they show the field without the `esc` badge and the footer that carries it. The desktop one is a
  1280×900 dark window over `/search` with `moon` typed and the first row highlighted; the narrow
  one is the 390×844 light column cropped out of a 1280 px window by a throwaway script (the
  browser panel's stage was 1280 px wide, and the capture keeps the emulation gutter to its right).
  The theme was switched through the stored `preferences.theme` on the page, not by a pointer, and
  the query was typed with a dispatched input event for the same reason as above. What the images
  show was checked in the DOM as well: the field row has no `esc` text, the footer reads
  “↑↓ move · ↵ open · esc close” over or beside “23 sets · 2921 cards indexed”, and the set rows
  stop at the card count, with no language column.
  Not checked: a real device or native build (the palette does not exist there), a screen reader, a
  browser other than Chromium, and real pointer or key input after the change.
- Jump launcher (web, Chromium): at 1281 px the “Jump ⌘K” pill measured 115×36, 16 px from the right
  edge and 11 px above the bottom bar, so it clears the bar's labels, with 230 px between the centred
  560 px column's right edge (921) and the pill (1150). What sat under it was the page margin, not a
  row; on `/set/mlp-moon-4` the column ends at 904 of 1281 and the pill's left edge is 1149. At
  860 px, the thinnest window it fits in, its left edge is 729 and the content ends at 710. At 855 px
  (a 147.5 px margin) and at 390 px and 320 px it is not drawn, and it disappears while the palette
  is open. A dispatched click on it opened the palette, empty and focused.
- Jump entry on a narrow window (web, Chromium): at 390 px the header group measured 312 wide and the
  three chips — Releases 94, Rarities 88, Jump ⌘K 114 — shared one row ending at 374 of 390, with no
  page overflow. At 320 px the group measured 288 wide over two rows, Releases and Rarities on the
  first and Jump ⌘K (114 wide, x 190) on the second, still no overflow, and the floating pill was
  absent. At 1280 px the chip was absent and the pill was there, so exactly one entry point shows.
  A dispatched click on the chip opened the palette at 320 px: 288 wide at a 16 px margin, the field
  focused and empty, and the footer on two lines. Not checked: a real pointer click on the chip, for
  the same reason as the palette — the browser reported its tab hidden.
- Explore header with the Releases, Rarities and Jump ⌘K chips (web): at 390 px the group measured
  312 wide and the three chips — Releases 94, Rarities 88, Jump ⌘K 114 — shared the title's line and
  ended flush with the content edge (right edge 374 of 390); at 320 px the group measured 288 wide
  over two rows, Releases and Rarities on the first (right edge 304 of 320) and Jump ⌘K on its own
  right-aligned row at x 190, with no overlap and no horizontal scroll and the floating pill absent
  at both widths. Releases and Rarities were followed once and opened their screens, and the Jump
  chip opened the palette. The 320 px light header was looked at, not measured. All four header
  screenshots were re-shot with the chip: 390 px dark and light, and the 320 px pair, plus the
  320 px large-text one. The 390 px shots were captured once the browser window was wide enough
  to hold a 390 px layout; while it was 320 px wide, a 390 px layout came back cut at 320, which
  is why the first attempt was replaced rather than kept.
- Search header with the Jump ⌘K chip (web): the chip has its own right-aligned row under the
  title, so the title keeps its width at any text size. At 320 px the title measured 176 wide (72
  to 248) and the chip 114 wide from 190 to 304, flush with the content edge, with no horizontal
  scroll; a dispatched click on the chip opened the palette at 320 px: 288 wide at a 16 px margin,
  field focused and empty, footer on two lines. The chip is present at 320 px and absent at
  1280 px, where the floating pill (x 1149) is drawn instead. The large-text pass found the reason
  for the row: in the inline slot the 320 px title clipped to a 57 px box at 2× text (a 90 px
  scroll width), and   the row fixed that — at 2× the title still measured 176 wide, unclipped, with
  the chip on its own row at 163 wide, 141 to 304. At 390 px the chip's row runs 260 to 374
  under a title 246 wide (72 to 318), with no page overflow; that 390 px measurement replaces the
  earlier inline one (chip 260 to 374 beside a title ending at 248), which the row change made stale.
- Large text on that header at 320 px, emulated in the web build by scaling every text node's
  font size and line height, not by changing an OS setting. The 2.0× run was repeated with the
  Jump chip in the group: the title measured 203 wide (16 to 219) and the group 288 wide by 84 tall
  over two rows — Releases 142 wide (24 to 166), Rarities 130 (174 to 304) and Jump ⌘K 163 on its
  own row (141 to 304) — with nothing clipped and no page horizontal scroll. That run is what the
  320 px large-text screenshot now shows. At 2.0× before the chip joined, the title was 60 px
  (203 wide) and the links still shared one line ending at 304. The other factors predate the chip
  and were not re-run: at 1.6× the title measured 48 px (162 wide) with the links on one line
  under it ending at 304 of 320; at 2.4× and 3.1× the links stacked one per line, still flush at
  304, and the 3.1× title (93 px) broke onto a second line instead of clipping. No run clipped a
  text box or gave the page horizontal scroll. Before the actions block was capped at its row,
  1.6× pushed the second link to 332 of 320.
- Contrast measured on the rendered tokens: every text pair passes WCAG AA (lowest 5.79:1 light
  muted text, 9.5:1 dark muted text). Card borders are 1.24:1 against the background and are
  treated as non-text separators — state is always carried by text too.
- The “Finish this set” panel was watched on `/set/mlp-moon-3` at 390 px and 320 px in dark: at
  390 px the panel is 358 wide ending at 374, and at 320 px it is 288 wide with “Check again” 44
  tall and right-aligned at 287; no text box is clipped and the page has no horizontal scroll at
  either width. Each estimate was recomputed from the rows the route returned and matched the
  panel: $461.89 with 73 of 186 missing printings priced on Moon Edition Series 1, $522.89 with
  30 of 290 on Series 3 and $1,420.81 with 132 of 162 on Series 4. Moon Edition Series 2 has no
  console row and shows no panel, and `/api/prices?set=nope` answered `no-guide` with a 404. A
  dispatched click on “Check again” kept the value and left no spinner behind.
- The card page then showed the same guide on its market-value row: $54.99 on `/card/`
  `mlp-moon-4-mlpme04-sc-001l5`, $124.60 on the starred-parallel printing
  `mlp-moon-4-mlpme04-dz-zr-001l5` (whose plain partner has no row), “Not priced” on
  `mlp-moon-4-mlpme04-r-014l1`, and “Not available” on a Moon Edition Series 2 card, each
  with its reason and checked date. The panel was measured at 288 wide at 320 px and 358 wide at
  390 px with no clipped text and no horizontal scroll.
- The market row sits above both the collection panel and the related-printings dropdown, so
  it shows without scrolling on the card with the most printings (`/card/`
  `mlp-moon-3-mlpme03-r-005l1`, 198): 585–721 at 320 px and 645–764 at 390 px, with the
  dropdown's header following at 948 and 991 px. A priced card (`/card/`
  `mlp-moon-4-mlpme04-sc-001l5`, $54.99, 81 printings) shows its taller 153 px row fully at
  both widths too (644–797 at 320 px, 645–798 at 390 px), 288 and 358 wide with no clipped
  text and no horizontal scroll.
- The tallest layout measured — a 75-character card name (`/card/`
  `mlp-fun-moments-4-fme04-n-002l1`, one related printing) — keeps the row on screen too:
  687–823 at 320 px and 713–832 at 390 px, 21 and 12 px clear of the fold, with no clipped
  text and no horizontal scroll.
- The related-printings dropdown on that 198-printing card says “198 printings · same card in
  another language or finish, tracked separately” and draws no row while closed; a dispatched
  click expands it to 198 rows with the market row's top unchanged at 645 px (the rows go below
  it), and a second click collapses it again. `aria-expanded` followed the state on web and
  `accessibilityState` carries it for native.

Not checked, and therefore not claimed:

- No iOS or Android device, simulator or Expo Go session was run; only the web target was exercised.
  Native safe-area insets, gestures and the system appearance switch are unverified on device.
- No screen-reader pass (VoiceOver/TalkBack); accessibility labels and roles are in the code and the
  web accessibility tree was inspected, but that is not a screen-reader test.
- Reduced motion was verified by reading the code path, not by toggling the OS setting.
- The sealed-products panel was watched at 390 px in dark and light and at 320 px in both
  themes: the published product name and packing spec wrap instead of clipping, the heart and
  stepper stay inside the row, and the page has no horizontal scroll at 320 px. The stepper and
  heart were not tapped, so a saved sealed count was not exercised in the browser.
- The sealed photo and price were watched on `/set/mlp-moon-1` and
  `/set/mlp-friendships-begin-twilight-sparkle` at 320 and 390 px: the packaging photo decodes
  at 360×360 (and 360×568 for the starter deck) and draws 72×54 in the row. The price is now
  its own line above the shop line: “$76.99” at 15 px / 600 in the full text ink (not the muted
  meta ink), with “KAYOU Official Store · out of stock, checked 3 December 2026” in muted
  meta below it; the unpriced box reads “No published price” at the same weight and ink, with
  “No shop lists this box, so none is shown rather than a guess.” below. The price line measured
  214×21 at 390 px and 144×21 at 320 px with no clipped text, no page-wide image was
  mislabelled (the artwork reads “, packaging photo”), and the page has no horizontal scroll at
  either width. The unpriced row was measured at 320 px only, and the new price line was not
  re-measured in the light theme.
- The 14 priced rows were read from their source pages on 3 December 2026 (13 in KAYOU's own
  store plus Best Buy for Moon Edition Series 3): each is the shop's own asking price with its
  own stock state, and the other eight products have no shop listing yet, so they carry no
  price. The photos are KAYOU's own packaging images from the 22 series pages, bundled at 360 px
  (1.2 MB total) and credited to the page.
- The owned-cards list showed the stored value on `/collection/cards` at 320 and 390 px: the
  owned printing `MLPME04-SC-001L5` (Moon Edition Series 4) read “PriceCharting $54.99 ·
  checked 3 December 2026”, with the caveat above the list saying it is not sold history and not
  a quote and that nothing is fetched there. A second owned printing the guide lists but leaves
  unpriced (`MLPME03-R-001L1`, Moon Edition Series 3 — its card page says “Not priced: the
  guide lists no value for this printing”) showed no value line at all, while the priced row kept
  its line; the page held one “PriceCharting $” line for the two rows. Both rows were measured
  with no clipped text and the page with no horizontal scroll at either width. Opening the list
  made no `/api/prices` request (the network log held only the page, its bundle and the bundled
  card artwork), so it read the guide the card page had stored. No value was shown for a set with
  no stored guide.
- The same price line was measured in the light theme (row background `#ffffff`, text
  `#6a6378`): 5.72:1 contrast, and the caveat above it 5.24:1 against `#f6f4f9`, both WCAG AA =
  for body text, with the line’s 184×34 box unchanged and no page horizontal scroll. The theme was
  switched through the app’s own stored preference (`vellum.collection` → `preferences.theme`) and
  put back to dark afterwards.
- The price route's and the price row's failure branch was not seen: “Prices unavailable” needs
  the site or the dev server to fail, and neither was stopped. The stored guide was not read
  after restarting the app,
  the route was called from the web page only (not from a development build on a phone), and its
  six-hour in-memory cache did not survive the dev server, which re-evaluated the route on every
  request (two reads two seconds apart carried different `fetchedAt` stamps). A release build
  would need a deployed server for `/api/prices`, because `app.json` names no `origin` yet.
- The rarity guide was watched at 390 px in dark and light and at 320 px in both themes: the
  edition headings, tier rows and counts wrap instead of clipping, and the page has no
  horizontal scroll at 320 px. Its one link (the tier sheet's “See every tier code”) was
  followed once to confirm the route opens; no count on the guide was changed, because the
  guide has no controls of its own.
- Large text on the rest of Explore at 320 px, in the same 2× emulation: the “My Little Pony”
  tag row wraps its note onto its own line — before, the note was squeezed into a 102 px column
  whose right edge ran 11 px past the content edge, and now it ends at 304 of 320 — with no
  horizontal scroll. The tab labels are opted out of font scaling (`allowFontScaling={false}` in
  `TabBar`), like a native tab bar whose titles keep their size, so they keep their full names
  instead of truncating; the browser scales CSS text directly and bypasses that prop, which is
  why the 200% screenshot still shows them clipped. That part is code-level for the device; the
  labels were measured to fit their 64 px items at their design size at 320 px.
- Native text scaling was not exercised on a device; the large-text pass scaled text in the web
  build, which is close to `fontScale` but not the same renderer.
- The Settings sealed-dataset panel was opened at 390 px in dark and at 320 px in dark and
  light: it names `kayou-sealed`, its revision, source and read date, 22 products accepted with
  0 dropped, and no validation issues. At 320 px the panel measures 288 wide with no clipped box
  and no horizontal scroll. To see the shared issue list’s dropped-row state, one sealed row’s
  set id was temporarily pointed at a set the catalog does not hold: the panel then read 21
  accepted / 1 dropped with `Check · setId · sealed-mlp-moon-2` wrapping inside the panel at
  320 px. The dataset was restored and the tests re-run afterwards. The refused-dataset branch
  (a sealed dataset refused outright, so no set page shows a sealed panel) was still not seen.

## Known blockers before expanding

1. **Card-level verification** — all 22 sourced English sets have card rows, but they come from a
   community checklist with no reuse licence and have not been checked against physical cards; the
   promo set's twelve rows come from a collector's reference, which is weaker still. Chinese printings
   are not imported at all; verification and permission for the card-level compilation remain open.
2. **Artwork rights** — front and back artwork is bundled at thumbnail size from the MLP Merch
   Kayou database for personal non-commercial use only; commercial use and full-size scans would
   need permission from KAYOU / Hasbro.
3. **Pricing** — partial. PriceCharting publishes current card values and a console page for three
   of the 23 sets (Moon Edition Series 1, 3 and 4), so those three sets show a completion
   estimate on their set pages and each printing's own value on its card page. It publishes current
   values only, not historic sales, and it prices no printing for every set, so an estimate covers
   only the cards it prices and is not a quote. eBay's sold data (Marketplace Insights) is a limited release that eBay refuses to small
   developers and its licence needs written permission before an average selling price is derived,
   and no other source was found; the other 20 sets have no guide, so their pages show nothing.
   Sealed prices are the asking prices of the shops that list each box (13 at KAYOU's own store,
   one at Best Buy); eight products have no listing yet, so their rows show no price, and no shop
   price is treated as sold history.
4. **Fonts** — Plus Jakarta Sans and Inter need licensed binaries before they ship.
5. **Recognition** — camera OCR/image matching needs platform permission flows and an evaluation set.
6. **Social/trading** — requires accounts, moderation, legal review and a backend (Phase 4+).
7. **Not a database** — the catalog is indexed in memory, but the AsyncStorage collection document
   is fine for one device and a few thousand printings; a real collection app needs an indexed store
   and background-safe writes.
8. **Catalog source** — set metadata is official, but the card rows come from one community
   checklist. A second, independent card-level source is needed before anyone calls the card list
   verified.
9. **Unverified device behaviour** — see the limits in Verification; a native pass is required before
   anyone treats this as a shippable build.
