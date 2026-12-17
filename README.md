# Vellum — Kayou collector prototype (Phase 0–2)

A mobile-first collector companion for Kayou cards, built with **React Native + Expo + TypeScript + Expo Router**.
Shimmer was used as the functional reference (edition → wave → set checklist with progress and quantity
stepping), with original branding, layouts and components.

The interface now borrows Shimmer's gallery language: a near-black canvas with hairline panels, serif
display headings over an uppercase eyebrow, pill controls, tier pills with a colour dot and an
owned/total tally, a circular progress ring and an ownership counts bar. Both themes use the same
tokens, so the light theme is the same gallery printed on paper.

This is a **prototype**, not a verified card catalog.

- **Live site**: https://icysilver23.github.io/vellum/
- **Repository**: https://github.com/IcySilver23/vellum

## What is built (Phase 0–2)

- **Onboarding**: `/welcome` → `/preferences` (print language, theme).
- **Four tabs**: Home, Explore, Collection, Social. The bottom bar pairs an icon over an
  11 px label and wraps the active icon in a pill; the bar sits in the layout, so content is
  never hidden behind it. The public site build hides Social and shows three tabs (see
  “Release on GitHub Pages”).
- **Home**: the gallery front page, laid out like Shimmer's home. The wordmark, the catalog badge
  and the settings button sit in a top bar that moves the badge and settings onto their own
  right-aligned row at 320 px so neither clips, with a search field under it that opens
  `/search`. Below them a serif display headline sits under an uppercase eyebrow, with the one
  rainbow rule (built from the tier pastels) and the Collected / Unique / To find counts beneath
  it. **Start with a series** points at the set the daily card comes from — Fun Moments
  Edition · Series 3 today — shows that set's packaging photo once the content is wide enough
  to sit beside the text, and opens its checklist; below 340 px the button names only the set
  (`Open Series 3`) so its label stays on one line, and the note above keeps the whole title.
  With no chase card in the catalog it falls back to the set released furthest ahead.
  Below it the **daily spotlight** turns over in place (a pointer drag or a tap): one random card
  from each edition's chase tier — the rarest tier that edition declares — the same card all day
  and a new draw at midnight, seeded by the local date (`src/hooks/useLocalDay.ts` re-reads it
  when the app returns to the foreground) so nothing is stored. The draw stays on the rows whose
  front and back are both bundled, so the home card can always turn over. Then **Browse by series** lists
  the series the catalog holds with its set count and overall
  progress — My Little Pony today — and a footer points to The Card API for recent eBay sold
  prices on a card page and to the dataset source for release-date precision.
  `src/app/(tabs)/home.tsx` holds the screen.
- **Series**: `/series/[id]` lists one series and the sets of the line it switches to —
  opening on **Collectible Cards** with **Trading Card Game** a tap away — the set list home used
  to carry, grouped under each edition's own heading (the line in the eyebrow, the edition in the
  serif title and its set and card counts on the right), under the series name and that line's
  collected total, with each set's own progress and the catalog badge at the foot. An
  All / English / 中文 filter, starting from the saved print language, keeps Chinese and English
  sets apart. Today the catalog holds one series, My Little Pony, so home's
  series row is the way to its 66 sets; the route reads whichever series it is given, so a
  second franchise needs no new screen. `src/app/series/[id].tsx` holds the page, and
  `src/domain/collection.ts` adds a series' progress from its sets, so the row and the page
  cannot disagree.
- **Catalog browsing**: `/explore` (Sets view plus a virtualized Cards `FlatList` whose header and
  footer scroll with the rows, language filter, 2/3-up density) and `/set/:id` (checklist with
  per-set progress). The set and card views split into **Collectible Cards** and **Trading Card
  Game** the way Shimmer's franchise page does: each line is the one its edition records in the
  dataset's `line` field, never a match on its display subtitle, so the Friendship Eternal sets
  stay under Collectible Cards and the booster, Friendships Begin and Order and Event Promos
  sets under Trading Card Game,
  and the header counts the selected line and language. The Sets view filters sets by language
  (All / English / 中文), starting from the saved print language, so Chinese and English editions
  are not mixed in one list. Both pages group the sets under their edition, the
  way Shimmer's checklist reads ("Fun Moments Edition" and then every Fun Moments set): the
  line is the eyebrow over the edition name, with the edition's set and card counts on the
  right, and its sets run in reverse series order (Series 4 before Series 1, with undated sets
  closing their edition). The series page splits its sets the same way. Characters come from
  both lines, so their gallery keeps no line switch and its header counts the whole catalog.
- **Character gallery**: `/characters` and Explore → Characters show each character's picture and
  name in a virtualized two-column gallery. The gallery resolves card identity titles into individual
  characters first: a multi-character title such as `Applejack&Rarity` resolves to both characters,
  and an identity whose title names no recognized character — a scene, place or story-only title —
  is omitted instead of becoming its own tile. Matches use the longest name first so `Inky Rose`
  does not also claim Rose, and printed aliases fold into one page each (`Mrs. Cup Cake` →
  Mrs. Cake, `Lotus Bloom` → Lotus Blossom, `Coloratura` → Countess Coloratura, `A. K. Yearling`
  → Daring Do). One override list maps titles that are places, gifts or different art, and adds
  the characters shown on checked location and story cards (for example `Pinkie Surprise` shows
  Rainbow Dash, `Star Swirl the Bearded Wing` shows Twilight Sparkle and Spike, `Golden Oak
  Library` shows five of the Mane Six and Spike, and `Carousel Boutique` shows Rarity, Spike, the
  Cutie Mark Crusaders and Sweetie Belle; each story card lists only the named characters its art
  shows). The shipping catalog produces 214 characters. The
  name carries the row because much of the card art shows similar pony portraits, and a card that
  names several characters is the cover for each of them. There is no search, ownership filter,
  sort rail or progress text on this surface; tapping a tile opens that character. Explore keeps three labelled sections — **Sets | Characters | Cards** — with a
  **Full index** link. `src/components/characters/CharacterIndex.tsx` is the shared gallery,
  `src/domain/characterRoster.ts` holds the names and printed aliases, and
  `src/tests/exploreCharacters.test.tsx` checks the section wiring.
- **Character cards**: `/character/[id]` lists the printings whose identity title names that
  character in the same card-grid language as a set page: local name/code search,
  All/Owned/Missing/Wishlist/Duplicates counts, set and language filters, Code/Name/Rarity
  sort, 2-up/3-up density and the existing card tiles. The page opens with the set page's
  own layout: a back crumb, the cover with the eyebrow and the printings, sets and language
  metadata beside it, then the serif title under them on a phone column — beside the cover
  once the column reaches 480 px, so a long name keeps the whole width it needs — the
  collected ring with the holo bulk mark (confirmed before it marks anything, with undo), and
  the wishlist panel. The price estimate and sealed-products panels
  are set-only because the sources publish no per-character price or product. Story cards whose titles name a character
  stay in that character's list, such as `Fluttershy and the Discord Dinner` under both
  Fluttershy and Discord. A title that matches no character name is not shown, unless it is one of
  the checked location or story cards (for example `Wonderbolts` and `The Ticket Master -- Wish
  Granted`). Overrides also drop location, gift and item cards whose title names a character but
  whose art does not show one.
  The catalog still has no separate art-subject index, so this is name-based grouping with a
  curated list of known mismatches, not an inferred background appearance. `src/tests/charactersRoute.test.tsx` covers the picture index and
  `src/tests/characterRoute.test.tsx` covers the card list.
- **Checklist interactions**: quantity steppers on tiles and card pages, immediate save, undo toast on
  removal, owned/missing/wishlist/duplicates in the counts bar, rarity in the tier pills, language and
  finish in a bottom sheet, sort by code/name/rarity/price, 2-up/3-up grid. The set page is laid out as a
  gallery: the set artwork sits beside the header on a wide column and above the title below 480 px, the
  set's own description follows the metadata, and
  the grid is grouped by tier with a progress bar and an “Own all N” action per tier. The header
  carries the master-set action (“I have the master set”, or “I have all N printings” when the
  dataset's card list is short of the stated count) and a wishlist panel that wishes for every missing
  card in one tap. Every bulk action asks for confirmation — the set-wide prompt opens under the
  summary, and a tier's prompt opens inside that tier's block so a tap far down a 290-row set never
  answers out of view — gives each bundled printing one copy,
  keeps the counts and conditions already recorded, and leaves card types the dataset has no printing
  for unowned; its toast offers Undo, which takes back only the copies that mark added, so a mistaken
  master-set tap is one tap to reverse instead of one per card. A tile with a bundled back also turns over in place: a web pointer drag or a
  tap flips it, while its name and code still open the card page.
- **Card detail**: `/card/:id` with the bundled large front artwork, print metadata, per-printing
  condition
  (NM/LP/MP/HP), wishlist toggle independent of ownership, a market row above the collection
  panel and the printings — so it shows without scrolling where it was measured: the printing's
  own PriceCharting value when the set's guide prices its row, otherwise
  “Not available”, “Not priced”, “Listed, not priced” or “Prices unavailable”, each saying why
  rather than showing a guess — “Listed, not priced” is the case where PriceCharting publishes a
  page for the set but
  prices none of its cards, as with Moon Edition Series 2 — and a row that belongs only to a
  starred parallel prices that printing and not the plain one. Below it, a **Your record** panel
  holds the price you recorded and the asking price you saw, each with the day you noted it,
  stored on the device under the printing's own key: they are your notes, shown apart from
  PriceCharting's value and never called a market value, and they change no ownership count. Removing
  the record offers an **Undo** in the toast that writes it back, so a mistap costs nothing. Two
  links open eBay's sold listings and open listings for the card's code without copying a figure.
  Related printings are a dropdown that starts closed: a common card has nearly
  200 of them, and drawing them all would push everything below about twenty screens down, so the
  rows appear only when the header is opened.
- **Artwork viewer**: `/inspect/:id` full-screen front or back artwork; each photo is drawn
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
  (“↑↓ move · ↵ open · esc close”) beside a count of the whole indexed catalog — 66 sets ·
  7444 cards — so the count is the dataset's, not the result list's. Nothing is fetched. Mounted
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
  lists every set under the release month its source publishes, with the month and set counts and
  a row per set. **Upcoming** opens the list with the announced sets whose recorded month has
  not passed — Fun Moments Edition · Series 4 today — each with its release month; a set moves
  down into its month once that month passes, and a recorded day places a set inside the current
  month, read from the shared local day. The month is the finest date the dataset carries, so no
  exact day is shown; the one set whose reference publishes no month (Promo Cards) closes the
  list under its own heading instead of being filed into a guessed month.
  `src/domain/releases.ts` splits and groups them and `src/tests/releases.test.ts` checks both.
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
  printings on one screen and none on the other. The set page's sort control always offers a
  Price order: it leads with the most expensive card, a card the guide leaves unpriced follows
  the priced ones in code order, and a set with no guide has no values to read, so the order
  is the code's. The owned-cards list offers the same order from the guides the card page has
  already stored, since nothing is fetched on that screen. Every card page also opens eBay's
  sold listings for that card's code, so a printing with no published value still has a route
  to current sales; the figure above the link stays PriceCharting's where it has one, while
  the **Recent sales** panel below reads single sold rows through The Card API when asked (see
  below).
  The page is read by the app's own `/api/prices`
  route (`src/app/api/prices+api.ts`) in local development and native builds; the device keeps the
  last read for a day, so the panel still says what it last knew when the site is down, and a set
  or card page is read from the site once a day and again only when “Check again” is tapped. The
  route keeps one page per set
  in memory for the life of its server process — the dev server re-evaluates the route per
  request, so no cache survived there when it was checked, and the device copy is what keeps
  reads down. The GitHub Pages build reads the static snapshots in `public/price-guides/`
  instead and hides “Check again”, because its values change only when the snapshot is refreshed
  (`npm run refresh:price-guides`). Five of the 66 sets have a checked console page: Moon Edition
  Series 1, 2, 3 and 4, and Rainbow Edition Series 1. PriceCharting lists no value for any row on
  Moon Edition Series 2 or Rainbow Edition Series 1, so their panels say PriceCharting prices none
  of the missing printings and their card pages say “Listed, not priced”. Only Moon Edition Series
  1, 3 and 4 show estimates. The other 61 sets show no panel, because PriceCharting publishes no
  page for them; their card pages say “Not available” with that reason.
  `src/tests/pricecharting.test.ts` checks the page parser, the row matcher,
  the estimate and the bundled console mapping.
- **Recent sales**: the card page's **Recent sales** panel looks up eBay sold listings for
  the printing's code through The Card API, a sold-price API with a free tier, and shows the
  last sale as “Last sold 10 December 2026 · $18.50” above up to five rows. Each row gives the
  price the buyer paid for the item before shipping, the sale day and the listing title, and
  opens that sale on eBay. Nothing is requested when a card opens: the collector taps **Look
  up recent   sales** (then **Check again**), because the free tier allows 2,000 sales rows a
  day and reads the last 30 days, so the allowance is spent only on the cards they ask
  about. A look-up asks for the full printed code first and, when that returns no matching
  row, asks once more for the shorter tier-and-number form (`SC-001L5` for
  `MLPME04-SC-001L5`), because some sellers leave the set prefix off. The answer is kept per
  printing on the device, including an empty answer (“No sold
  listings found”); a failed check keeps the stored copy and names what happened — no
  `CARD_API_KEY` on the server, a refused key, a used-up daily allowance, or no answer —
  instead of showing a guess. A row is a single eBay sale with a confirmed price in US
  dollars, matched by the printed code in its title, never an average, a valuation or part of
  an estimate. The key stays on the server in `/api/sold` (`src/app/api/sold+api.ts`);
  `src/domain/soldListings.ts` matches titles and parses rows,
  `src/features/prices/readSoldListings.ts` reads The Card API,
  `src/features/prices/storedSales.ts` and `src/features/prices/useSoldPrices.ts` keep the
  device copy and the button's state, and `src/components/catalog/RecentSalesPanel.tsx` is the
  panel. `src/tests/soldListings.test.ts`, `src/tests/soldRoute.test.ts` and
  `src/tests/recentSalesPanel.test.tsx` cover it. The GitHub Pages build hides this panel: a
  static host cannot keep `CARD_API_KEY` secret, so the card page keeps its eBay links only.
- **Rarity guide**: `/rarities` (opened from the Explore header beside Releases, and from the
  tier sheet on a set or card page) is laid out like Shimmer's guide: a serif title, an intro
  that says the code is part of each card number (`Princess Twilight Sparkle
  RBE02-XR-001L5` is an Extreme Rare, `XR`), then a section per card line — Collectible
  Cards then Trading Card Game — with how many tiers and sets that line holds, ordered the
  way Shimmer's rarity guide lists them, rarest at the top, rather than in the catalog's
  order; the tiers its guide does not list follow in the catalog's order. Each tier gets a
  row: its code and name, its pull chance and the set Shimmer measured it in (`About 1 in
  130 packs for any XR, in Rainbow Edition · Series 2`), three bundled fronts from the set
  it was printed in last (named as the edition and the set), and its cards and sets. Moon's
  `SR` is Secret Rare while Booster Pack's `SR` is Silver Rare, so the two carry a row of
  their own, and a tier whose written name repeats inside one edition names its sibling
  (Moon's `SR` and `SC`). A tier Shimmer writes differently carries its name as an alias
  (`Also called Parallel Normal in Rainbow Edition · Series 2`), and a set where KAYOU
  publishes no name for the tier says so (`Not named in Moon Edition · Series 4`). Shimmer
  lists no figure for some tiers, so their rows say nothing about odds, and a tier no bundled
  printing carries still gets a row with zero counts. The tier sheet that opens from a set
  page or a card page shows the same figure, named with the set Shimmer measured it in
  (`About 1 in 130 packs for any XR, in Rainbow Edition · Series 2`), and names the source,
  read date and no-reuse terms beside it; a tier its guide lists without a figure, or does
  not list, says so there instead. Its order and figures are transcribed from the
  collector site's own pack-opening data, not a KAYOU rate:
  `src/datasets/rarity-guide.v1.json` records the source, read date and no-reuse licence
  note, and the screen repeats them. What you own stays on the tier sheet and the set page,
  where it belongs to one set instead of every row of the guide.
  `src/domain/rarityGuide.ts` sorts the rows, `src/domain/rarityPulls.ts` loads and
  formats the figures for the guide and the tier sheet, and
  `src/tests/rarityGuide.test.ts` and `src/tests/rarityPulls.test.ts` check the order, the
  counts, the last printed set and the strip.
- **Collection**: `/collection` overview plus `/collection/cards`, `/collection/wishlist`,
  `/collection/duplicates`. An owned row shows the PriceCharting value its set's stored
  guide prices, with the day it was checked and the same not-a-quote caveat as the card
  page. It reads those copies only for the sets that hold an owned row, so opening the
  list matches one guide's rows rather than every set's printings, and it never fetches a
  page: a set the card page never opened, or a printing its guide leaves unpriced, shows
  no value.
- **My prices**: `/prices`, reached from the Collection tab, lists every price you recorded on a
  card with its printing, set, amount and day, and offers Edit (the card page's own record panel)
  and Remove. A removal shows an **Undo** action in the toast that writes the same record back, so
  a mistap costs nothing. It reads the per-printing keys only, so no figure here is added to a set estimate, a
  collection count or a PriceCharting value, and the list deliberately shows no total: amounts
  noted on different days are not a collection value. A record whose printing left the catalog is
  still listed by its printing id with Remove (there is no card page left to edit on), so it can be
  deleted rather than becoming unreachable.
- **Binders**: named, local groups of owned cards, created from the Collection tab and managed on
  `/binder/:id` (add owned printings, remove one, delete with confirmation). Membership is separate
  from ownership: adding or removing a card never changes how many copies you own.
- **Social (accounts and posts)**: the Social tab is a small social network for collectors, not a
  trade list. Signed out, `/social` shows a short intro with Create account and Log in buttons.
  Signed in, it shows a feed of text and photo posts from collectors you do not block, an
  Everyone / Following switch, and shortcuts to the composer, people search and messages. Each
  post has a Like toggle, a comment count that opens `/post/[id]`, and Delete for its author;
  the post page holds the comment thread, comment deletion (by the comment author or the post
  owner) and Report. The composer (`/compose`) takes up to 500 characters, one photo up to 8 MB,
  or both. A profile (`/u/[handle]`, `/profile/edit`) shows the avatar, display name, bio (up to
  160 characters), post and follow counts, Follow or Following, Message, Block and Report.
  `/people` searches handles and display names; `/messages` lists private chats and
  `/messages/[id]` sends messages up to 1,000 characters. Accounts use username and password
  through Convex Auth: usernames are 3 to 20 lowercase letters, numbers, dots or underscores,
  and passwords are at least 10 characters. Backend code lives in `convex/` (`schema.ts`,
  `users.ts`, `social.ts`, `auth.ts`, `lib.ts`); screens are in `src/app/(tabs)/social.tsx`,
  `src/app/sign-in.tsx`, `src/app/sign-up.tsx`, `src/app/compose.tsx`, `src/app/post/[id].tsx`,
  `src/app/u/[handle].tsx`, `src/app/profile/edit.tsx`, `src/app/people.tsx` and
  `src/app/messages/`; shared code is in `src/features/social/` and `src/components/social/`.
  Tests are `src/tests/socialTime.test.ts`, `src/tests/socialValidation.test.ts`,
  `src/tests/socialScreen.test.tsx`, `src/tests/authForm.test.tsx` and
  `src/tests/socialBackend.test.ts` (Convex backend rules).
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

- The shipping catalog is `src/datasets/kayou-mlp.v1.json`: 19 editions, 66 sets and 7,444 card
  rows in English and Chinese. Its eight English editions (Moon, Fun Moments, Rainbow, Star, Promo
  Cards, TCG Promo Cards, Booster Pack and Friendships Begin) hold 24 sets and 2,940 rows. Six of them (Moon, Fun
  Moments, Rainbow, Star, Booster Pack and Friendships Begin) cover 22
  sets and 2,909 rows whose set names, release months, card counts and rarity-tier names are
  official, while their printed codes, card names and rarity codes come from a community checklist
  and are **unverified against physical cards** — which is why the catalog badge reads “Unverified
  community data” rather than “Sourced data”. The four Booster Pack months, Fun Moments
  Edition 2, the seven Friendships Begin sets and three Friendship Eternal sets take their
  release months from distributor and retailer listings rather than KAYOU's page, recorded
  with the other sources and limits in `source.licenseNotes`, and only the months are kept;
  two disagreements are recorded there rather than resolved by a guess — Fun Moments
  Edition 4 stays December 2026 although ACD Distribution lists 20 November 2026, and
  Moon Edition 2 stays February 2026 because Hasbro's 2 February 2026 U.S. launch release
  agrees with it although ACD lists its Moon Edition 001 box for 17 April 2026. The seventh and eighth, Promo
  Cards and TCG Promo Cards, hold 31 box and
  event promos stamped `MLPE-PR`, `SDCC` and `PR01` to `※TK-01`, transcribed from Shimmer's
  two promo checklists: their sets are
  marked `synthetic`, carry no release month, print run or price, and their rows record
  `shimmer-promo` and `shimmer-tcg-promo` as their source. Their 31 fronts come from those
  checklists, matched to the rows by printed code, rather than from the community database the
  other sets use, and so do the 19 Order and Event Promos backs; the 12 Promo Cards rows take a stand-in back from
  Shimmer's Chinese promo checklist. That difference is visible in the app, not just in the dataset:
  the promo set page carries a “collector's reference, not the community checklist” note under its
  description, and each promo card page swaps the “Unverified printing” tag for “Collector's
  reference” and states what that row does and does not carry. The demo dataset (`kayou-demo`, 7 cards, 2 sets) stays bundled
  and is listed in Settings under “Also bundled”. No artwork, price, pull rate or exact release day
  is invented.
- **The Chinese sets are transcribed, not official.** Eleven Chinese editions (Moon, Fun Moments,
  Rainbow, Star, Funfair Party, Good Fortune, Twilight Edition, Promo Cards, Book of Magic, Wishing
  Star and Soul Beat) add 42 sets and 4,504 rows read from Shimmer's public Chinese My Little Pony
  checklist on 2026-12-04: each set's stated card count, printed code, card name and tier name come
  from that page, and so do each card's front photo, each card's stand-in back and each set's box render. No release month,
  price or pull rate is bundled for them, so their sets close the release calendar
  under “No release month published”, and their card and set pages say where the rows came from
  instead of borrowing the community database's wording. The checklist grants no reuse licence, so these rows are
  unverified community data as well, and `source.licenseNotes` records that with the date.
- **Card artwork ships with the app for every row.** Every one of the 7,444 printings has its
  front image and a back, and each of the 66 sets has a box render:
  7,444 + 66 + 884 files at 240 px wide (about 200 MB), re-encoded from the MLP Merch Kayou
  database's 400 px photos, Shimmer's 520 px photos, or for the 31 promo fronts from
  Shimmer's two promo checklists, at thumbnail size for personal non-commercial use only. Each printing is matched to its own card by
  printed number and checked against the card name on the source page, fronts and backs alike; the
  promo fronts are matched by the printed code in the Shimmer file name and the name in its list.
  The 2,774 backs the database publishes stay as they were. The other 4,670 come from Shimmer:
  4,342 are backs Shimmer lists for the card — 4,266 Chinese rows carry Shimmer's own stand-in
  backs (every one flagged `backStandIn`), 15 Rainbow Edition Series 2 `R` rows match by Shimmer's
  recorded former code (`MLPME02-R-016` to `-030` are `MLPME03-R-001` to `-015`), 19 Order and
  Event Promos rows carry Shimmer's own back, and 42 other English rows fill the gaps (Moon 1
  Secret Rare, Fun Moments 1 and Rainbow 1 `R` rows, and single rows in Moon 3, Moon 4, Star 1
  and Nightmare Night). The remaining 328 printings show no back in either source — the 12 Promo
  Cards rows, 38 Rainbow Edition Series 1 `TR`/`TGR`/`MTR` rows, 40 Rainbow Edition Series 2
  `ST`/`TR`/`TGR` rows and 238 Chinese rows (Rainbow 1–5, Star 3, Good Fortune 2 and one Moon 1
  `SGR` card) — so each shares a stand-in back taken from another card in the same set, or
  Shimmer's Chinese promo back for the 12 promo rows. The 4,594 stand-in printing ids are listed
  in `standInBacks` in `public/artwork/manifest.json`, and the card and viewer captions label
  those backs as stand-ins instead of passing them off as the printing's own.
- Character gallery and card list (web, Chromium, 390 px and 320 px, light and dark, 2× text): the
  gallery's rows are now measured rather than placed by a computed pitch, because at 2× the real
  rows measured 344.5 px against the 304.6 px pitch, which put the last rows outside the list's
  scroll range. With that estimate gone, the 2× audit found no clipped name, no clipped header box
  and no horizontal overflow at either width. On the card list the header stacks below 480 px —
  the cover with the eyebrow and metadata beside it, then the title at the full content width —
  because a 38 px display word such as "Princess" broke inside itself in the old 258 px column at
  2×; a language item wraps inside the column instead of running 19 px past it; a tile's code line
  reserves two lines and breaks before 中文 rather than inside it; and the status row wraps so
  "Missing" is not ellipsised. Not checked: native, a screen reader, real pointer or key input, and
  the virtualised list scrolled to its end, because this browser pauses timers and would not render
  past its first window.
- Set page, Explore's Cards view, Collection and two more character pages (web, Chromium, 390 px and
  320 px, light and dark, 2× text): the set page header now stacks below 480 px the way the character
  page's does, because "Wonderland" broke inside itself in the old 204 px column; its ownership tabs
  take their own width and wrap, so "Duplicates" is no longer cut to "Dup…"; a search field's input
  no longer sets the page's width from its placeholder; Collection's stat rows wrap and each stat
  shrinks, so "Unique printings" stays inside the panel; the character header's stacked children
  stretch to the column, because a one-word title such as "Fluttershy" sized itself to 337 px and ran
  49 px off a 320 px screen; Explore's Cards view goes two-up below 340 px of content like the set
  page; and a tile's code line allows a third line, so a 3-up code keeps its tail at 2×. The density
  rules also read the column in units of the system text scale, so a large text setting goes two-up
  on a device; the web build reports a scale of 1, so the 2× screenshots still show three-up at
  390 px, where a name can break inside a word. Not checked: native, a screen reader, and real
  pointer or key input — the browser stopped delivering clicks partway through, so the Cards view
  was opened by changing its default tab and then reverted.
  One printing (FME02-SSR-006L3) whose MLP Merch photo link is dead uses KAYOU's official render
  instead. A back is bundled once and shared the way
  the source shows it, so a rarity-tier back or a reprinted card covers every printing that carries
  it (884 distinct photos: the 826 database backs and 58 from Shimmer). Both promo sets' thumbnails
  are one of their own fronts (MLPE-PR-002 and PR01); the 19 TCG promo rows carry Shimmer's own back
  and the 12 Promo Cards rows share a stand-in. On web
  the photos sit in the root `public` directory and are served from `/artwork/…`, so no web bundle
  carries a photo module; native builds bundle them through `require` in `src/domain/artwork.ts`.

- **No invented prices.** Where PriceCharting lists no value, the market row and the “Finish this
  set” estimate stay empty with the reason, never a guess; where no shop lists a sealed box, its
  row says so instead of pricing it; in local development and native builds nothing is fetched to
  the device beyond the app's own price routes (`/api/prices` and `/api/sold`), and the eBay sold
  rows the recent-sales panel shows are single sales from The Card API, never rolled into an
  average or a collection value (see Pricing). The GitHub Pages build reads static PriceCharting
  snapshots and hides the sold-price panel, so it fetches no live price data. A shop's price is that
  shop's asking price for its own product, not a sold average and not a quote.
- **The collection stays on the device.** Cards, binders, prices, notes, settings and recent
  searches have no account and no sync; they persist in the local store only. Social accounts
  and content (profiles, posts, likes, comments, follows, messages, blocks and reports) live in
  the Convex deployment, not in the local store.
- **Social runs on a local prototype backend, and the public site build turns it off.** The
  static site has no cloud Convex deployment, so it hides the Social tab and redirects its
  routes to the app home. Local development and native builds keep Social on, with the default
  setup an anonymous Convex
  deployment on `127.0.0.1:3211`, reachable only from this computer; phones in Expo Go cannot
  reach it until the project is linked to a Convex account and a cloud deployment. Accounts have
  no password reset, email verification, username change or account deletion, and profiles
  cannot be removed. The feed shows the newest 30 posts from people you do not block, with no
  pagination, notifications or search for posts. Blocking hides posts and conversations both
  ways and removes follows between the two accounts; unblocking does not restore them. Reports
  are stored, but no moderator reviews them in this build. Each uploaded photo can be used once,
  by the account that uploaded it, and must be an image under 8 MB. Photo upload uses a browser
  file input on web and the system photo library on native; only the web path was exercised (see
  Verification).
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
npm run build:pages    # static GitHub Pages export in dist/
npm run refresh:price-guides  # refresh the PriceCharting snapshots
```

Requires Node 20+ and npm. Expo Go can run this project because only Expo Go-bundled native modules are
used (`@react-native-async-storage/async-storage`, `react-native-svg`, `react-native-screens`,
`react-native-safe-area-context`, `expo-image-picker`, `expo-secure-store`).

Social needs the Convex backend. Start it in a second terminal before using the Social tab:

```bash
npx convex dev
```

The first run creates an anonymous local deployment on this computer, writes the three Convex
variables to `.env.local` next to `CARD_API_KEY` (`CONVEX_DEPLOYMENT`, `EXPO_PUBLIC_CONVEX_URL`,
`EXPO_PUBLIC_CONVEX_SITE_URL`), and watches `convex/` for changes. Keep it running while you use
Social: the local backend stops when the command exits, and `npx convex dev --once` deploys once
and then stops it. The local backend listens on `127.0.0.1:3211` (HTTP actions on
`127.0.0.1:3212`) and is reachable only from this computer. To use Social on a phone or a second
computer, link a Convex project: run `npx convex login`, then `npx convex dev` to create or select
a cloud deployment, and set the same three variables where the app is built. `.env.local` is
untracked; `.convex/` holds local backend state and is ignored by git.

For the card page's **Recent sales** panel, put a free key from The Card API in `.env.local` at
the project root:

```
CARD_API_KEY=your_key_here
```

Expo loads `.env.local` into the dev server's environment; the key stays on the server and is
read by `/api/sold`. Without it the panel says sold prices are not set up and the rest of the
app runs as before. A release build needs the same variable set on the deployed server.

`app.json` keeps `web.output` at `server` because the local price routes need a server bundle: `npm run web`
serves the app, `/api/prices` and `/api/sold` from the same dev server, and a development build reads
the routes from the host that served the bundle. `app.config.js` switches `web.output` to `single`
only when `EXPO_PUBLIC_SITE_BUILD=1`, which `npm run build:pages` sets. A native release build would
still need the `expo-router` plugin's `origin` set to a deployed server; without it, the native app
asks the site it was installed from, which does not exist yet.

### Release on GitHub Pages

The live site is https://icysilver23.github.io/vellum/ and the source is
https://github.com/IcySilver23/vellum. `.github/workflows/pages.yml` builds the site and deploys it
to GitHub Pages on each push to `main` (and from **Actions → Deploy GitHub Pages → Run workflow**).
In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub
Actions**. The site URL is `https://<owner>.github.io/<repo>/`; the workflow passes the repository
name as `EXPO_PUBLIC_BASE_PATH=/<repo>`, so assets, router links and artwork load under that path. A
local `npm run build:pages` defaults the base path to `/vellum`; set `EXPO_PUBLIC_BASE_PATH=/<repo>`
for a different repository name.

The build makes a static Expo web export in `dist/`, sets `EXPO_PUBLIC_SOCIAL_ENABLED=false` and
adds `404.html` and `.nojekyll` for GitHub Pages. The public site shows three tabs, mounts no Convex
client and sends a direct Social link back to the app home. Local development and native builds keep
Social, the server routes and the live PriceCharting read.

GitHub Pages cannot run server code. PriceCharting values therefore come from
`public/price-guides/<setId>.json`, the five console snapshots written by
`npm run refresh:price-guides` (read 2026-12-15); each JSON file carries the date it was read and
the set and card pages show that date. Only Moon Edition Series 1, 3 and 4 have priced rows;
Moon Edition Series 2 and Rainbow Edition Series 1 list every row with no value. PriceCharting
publishes no console page for the other 61 sets, so no snapshot exists for them. Run the command
and commit the files to refresh the values.
The **Check again** button is hidden on the static site. The **Recent sales** panel is hidden there
too, because the Card API key must stay on a server; the card page's eBay links still work. The
export includes the 200 MB artwork directory; the build artifact is about 196 MB and about 8,400
files.

The publisher confirmed permission to publish the bundled card artwork and card data publicly on
2026-12-15. The dataset source notes still record the original source terms.

## Project layout

```
convex/                  Convex schema, auth and Social functions (feed, posts, comments,
                         likes, follows, messages, blocks, reports)
  schema.ts  auth.ts  auth.config.ts  users.ts  social.ts  lib.ts
src/app/                 expo-router routes (tabs, details, onboarding)
  (tabs)/home|explore|collection|social
  set/[id]  card/[id]  inspect/[id]  binder/[id]
  collection/cards|wishlist|duplicates
  sign-in.tsx  sign-up.tsx  compose.tsx  post/[id].tsx  u/[handle].tsx
  profile/edit.tsx  people.tsx  messages/index.tsx  messages/[id].tsx
  releases.tsx  search.tsx  preferences.tsx  settings.tsx  welcome.tsx
  api/prices+api.ts      the dev route a PriceCharting read goes through
  api/sold+api.ts        the dev route a sold-listing read goes through
src/components/
  catalog/               CardTile, SetTile, CollectionRow, QuantityStepper, PriceEstimate, placeholders
  layout/                Screen, headers, tab bar
  social/                Avatar, InlineConfirm, PostCard
  ui/                    Button, Chip, Field, FilterSheet, FilterGroup, SortControl, Panel
src/datasets/           versioned catalog datasets, loaded at runtime
src/domain/              types, labels, dataset import and validation, collection logic,
                         binder rules, search matching, countLabel, character roster
src/repositories/        catalog store (active dataset, publish/rollback), catalog
                         repository, persistence + migrations, device storage
src/features/            collection provider, removal-with-undo, toast provider, CSV export,
                         price guide hook, the server-side console-page read and Social
                         auth form, gate, profile sync, validation and image upload
src/theme/               light/dark tokens, typography, theme provider
src/tests/               jest tests for logic, search and migrations
public/price-guides/     PriceCharting snapshots for the static GitHub Pages build
.github/workflows/pages.yml  GitHub Pages build and deploy workflow
scripts/build-pages.mjs  static export, 404 fallback and .nojekyll for GitHub Pages
scripts/refresh-price-guides.mjs  refreshes public/price-guides/ from PriceCharting
app.config.js            switches web.output to single and baseUrl for the site build only
```

## Simplification pass

A fresh-eyes review removed the parts that only restated other screens and consolidated what was
copied three times:

- **Deleted `/edition/[id]`.** It re-listed the same two sets that Explore already shows, with one wave
  heading and a metadata panel. Explore now is the edition view; home lost its duplicate edition
  promo as well.
- **Home** lost three parts that only restated other screens: the **Shortcuts** section (the tab
  bar, the Collection row and the search field again, under one heading), the **“Browse all”**
  ghost link (a second way into the same Explore list the section's own link already opens),
  and the provenance the hero eyebrow repeated from the catalog badge — the eyebrow now reads
  “My Little Pony” alone, and the top bar's badge still carries the source.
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

On web windows at least 1024 px wide, the app switches to a desktop layout
(`src/hooks/useDesktopLayout.ts`): a fixed sidebar replaces the bottom tab bar, content grows to
1200 px, Home puts the hero beside the daily spotlight, Explore, search and character lists show
four columns, set and collection lists show two columns, the set checklist shows four card
columns, and card pages place artwork beside the card details. Mobile browsers, tablets and
native builds keep the phone and tablet layout. The public GitHub Pages site uses the same
desktop layout.

## Catalog data

Feature screens no longer import constant arrays. `src/repositories/catalogStore.ts` imports the
bundled datasets at runtime — `src/datasets/kayou-mlp.v1.json` by default, English and Chinese
sets together, and `src/datasets/kayou-demo.v1.json` as the demo — through
`src/domain/catalogDataset.ts`, which follows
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
   by printing id in `public/artwork` instead.
5. **Index and publish** — the validated rows become one catalog with lookup maps
   (`printingById`, `printingsBySetId`, …), a rarity order and a precomputed search index so filters
   and name/code matching do not re-resolve identities per query. Publishing swaps the active
   catalog; an invalid dataset leaves the last good one in place.

`src/tests/catalogDataset.test.ts` covers each rule and the publish/rollback path.

`src/datasets/kayou-mlp.v1.json` is the shipped dataset: the 6 My Little Pony editions (Moon, Fun
Moments, Rainbow, Star, Booster Pack and Friendships Begin), their 22 sets and all 2,909 card rows.
A seventh and an eighth English edition, Promo Cards and TCG Promo Cards, add 31 box and event
promos from Shimmer's two promo checklists (marked `synthetic`, with no release month, a region
taken from this app's English line and their fronts bundled at thumbnail size), and
`source.licenseNotes` says where those rows came from. Eleven Chinese
editions add 42 sets and 4,504 rows transcribed from Shimmer's public Chinese checklist, with no
release month, and each of those sets' rows match the count it states. `src/domain/provenance.ts`
turns that row source into the copy the screens show: `printingSourceNote` and `setSourceNote` are
null for community checklist rows and name the reference otherwise, so the promo pages cannot be read
as community-sourced rows. The Chinese rows carry their own source id, so their card and set pages
name Shimmer's checklist instead of the community database. Every set row also carries a
`description` for the set page: the two promo lines' are their own sources' text, and the other 22 restate
only what this dataset holds — the release month, the row count and the tier spread — rather than
adding release or product claims that no source states. They also avoid ranking a set against its
siblings or against the order sets shipped in — a comparison like that stops being true as soon as
another set ships, so `catalogMlpDataset.test.ts` fails if one creeps back in. The same words are
watched everywhere else the app talks to the collector: `copyGuard.test.ts` scans the user-facing
strings in `src/app`, `src/components`, `src/domain` and `src/features`, plus this README, and fails
with the offending `file:line`. A line that quotes the rule instead of making a claim carries a
`copy-guard-allow` marker.
Set names, release months, card counts and rarity-tier names come from each line's own KAYOU
product page on `kayouofficial.com` — except the months listings on other pages gave, checked
2026-12-04: the four Booster Pack street dates (Fantasy Wonderland 18 April 2026, Discord!!!
7 August 2026, Nightmare Night 25 September 2026, Hearth's Warming Eve 30 October 2026), the
three Friendship Eternal retail launches (Moon Edition 2 February 2026, Moon Edition 3 June
2026, Fun Moments Edition 3 September 2026), Fun Moments Edition 2's March 2026, and the seven
Friendships Begin sets' April 2026 distributor dates — with Fun Moments Edition 4 left at December
2026 although ACD Distribution lists 20 November 2026 and Moon Edition 2 left at February 2026
although ACD lists its Moon Edition 001 box for 17 April 2026 — so Moon's `SR` reads Secret Rare, Fun
Moments' `CR` Creative Rare, and Rainbow/Star's bare codes have their published names, while
Rainbow's `BASE` keeps its bare code because KAYOU publishes no name for it; printed codes, card
names and rarity codes come from the community-maintained MLP Merch Kayou database
(`data.mlpmerch.com`), accessed 2026-12-02. Every
source and its limits are recorded in `source.licenseNotes`; the community rows are **unverified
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

`src/datasets/pricecharting-sets.v1.json` names the PriceCharting console page for the five sets
that have one, with the console id, the page name and how many card names agreed when it was
checked (119 of 130 shared rows for Moon Series 1, 147 of 150 for Moon Series 2, 146 of 149 for
Moon Series 3, 148 of 150 for Moon Series 4 and 143 of 146 printings for Rainbow Edition Series 1;
the rest differ in spelling or in which parallel a row describes). It carries no price at all: the
console page is read at runtime, its values are current card values rather than historic sales,
and a row is matched to a printing by tier, number, variant and parallel with the set prefix
dropped, because PriceCharting leaves the prefix off some consoles and keeps it on others. Moon
Series 2 and Rainbow Edition Series 1 are mapped although their pages price none of their rows, so
the app can say the page exists and has no value. The same gate as the other datasets applies —
the envelope needs its source, access date and licence note, and a row for a set the catalog does
not hold is dropped with an issue. A set with no row here has no guide, so it shows no estimate
rather than an empty one. PriceCharting publishes no console page for the other 61 sets.

`src/tests/catalogMlpDataset.test.ts` checks the shipped sets (66 sets, 7,444 stated cards,
edition links, month precision, each sourced month, every description naming its own month, the
promo line and the Chinese sets staying undated, per-edition rarity tiers, the Chinese rows' source
notes) and that it can be loaded and rolled back; `src/tests/catalogDefault.test.ts` pins the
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
narrow pass). The Explore header shots below were taken before the 15 Dec 2026 change that moved
Releases, Rarities and Jump into their own left-aligned row under the subtitle and replaced the
Sets/Characters/Cards chips with a segmented control.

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
| `npm test` (`jest --ci`) | 44 suites, 313 tests passing |

Jest maps every bundled `.jpg` to `src/tests/support/imageAsset.ts`, because a test run needs
the screens to draw rather than 7,444 thumbnails decoded through its transform cache;
`artwork.test.ts` still reads the registry's source text and the files on disk, so the bundled
set is checked where it ships.

Exercised by hand in the Expo web build (Chromium, 390 px and 320 px). The checks below ran while the
demo dataset was the default; the shipped catalog was then re-checked for Explore (66 sets, 7,444
cards), a populated set grid and card page, Settings and the CSV export explanation. The character
gallery and card list were added after this browser pass, so their browser, large-text and native
checks are not claimed; only their component and integration tests were run.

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
  dark. Every icon keeps its 44×28 pill whether or not it is filled, so switching tabs does not
  change the bar's height. Since 15 Dec 2026 the active pill is filled with `primaryAction` and
  its icon uses `onPrimary`, so the current tab reads at a glance.
- 15 Dec 2026 UI pass (Expo web, Chromium): Home, Explore (Sets, Characters and Cards views) and
  the tab bar (filled active pill) were viewed at 390 px in light and at 320 px in dark; Home and
  Explore were also viewed at 320 px with 2× text emulation. At 390 px the reference chips sit on
  one row and the three segments share one row (measured in the page). With 2× text at 320 px,
  Home and Explore had no horizontal overflow; the third Explore segment wrapped to its own row
  and the Home top badge wrapped its words onto a second line. The Collection and Settings copy
  edits were not re-viewed. No real pointer or key input, native run or screen reader check was
  repeated.
- Social (15 Dec 2026, Expo web, Chromium, 320 px, light and dark, local Convex backend):
  signed-out `/social` showed the intro with Create account and Log in; `/sign-up` created `mira`
  and landed on `/social` with the empty feed. `/compose` accepted 44 characters and a synthetic
  PNG supplied through a patched hidden file input (the tab was hidden, so the real file chooser
  did not open), then Post saved it and returned to `/social` with the photo in the card. Like
  flipped to Liked and the count went 1; the post page added a comment and showed it.
  `/profile/edit` changed the display name to “Mira Luna”, added a bio and uploaded an avatar, and
  `/u/mira` showed the new name, bio and picture. A second account `rowan` liked the post (count
  2), followed `mira` (follower count 1, button Following) and sent a direct message; `/people`
  filtered on `zzz` (no match) and `mi` (Mira shown). After signing out and back in as `mira`,
  `/messages` listed rowan's chat and the thread showed both messages; `/u/rowan` showed
  “Follows you”. Blocking rowan showed the blocked note and an Unblock button in place of the
  profile actions, and unblocking removed the follow in both directions. Report saved a “Spam”
  report and showed the no-moderator note. Dark theme and 2× text emulation on `/social` at 320 px
  showed no horizontal overflow. One synthetic picker run hit a `removeChild` development overlay
  because the hidden tab fired a cancel event after the injected change; a reload cleared it, and
  the next run worked after the cancel listener was skipped in the test patch. Not checked:
  native builds, the real system photo picker, real keyboard or pointer input (fields were set
  through DOM events), a screen reader, a cloud Convex deployment, password reset or email
  verification (not built) and more than two accounts.
- Social review pass (15 Dec 2026, Expo web, Chromium, 320 px, local Convex backend): a photo
  upload and post worked, then the post was deleted; `/post/not-an-id` and `/messages/not-an-id`
  showed their not-found screens without a server error; blocking rowan hid the chat from
  `/messages` and the chat link showed the hidden-by-block message, while unblocking restored the
  chat list and thread. Not checked here: server rejection of an unowned or non-image upload from
  the browser, and the native photo picker.
- Convex backend tests (Jest, `convex-test`, Node environment): 9 tests cover signed-out writes,
  post and comment ownership, profile and report validation, blocking both ways (follows, likes,
  comments, feeds and chats), empty and non-participant chats, and upload ownership, reuse, type
  and size rejection. The auth lookup is mocked to the test user id; the real auth component is
  not exercised.
- Jump palette, real keys (web, Chromium, before the simplification): Ctrl+K opened it over
  `/search` while that screen's own field had focus, and Meta+K opened it from a set page; Esc
  closed it on the set page. Typing `moon` listed the four Moon Edition sets and eight matching
  cards; ↓ moved the highlight and scrolled the list; ↵ opened Moon Edition Series 4 at
  `/set/mlp-moon-4` and the palette closed on navigation. `zzzz` showed the no-match line while
  the footer still read “66 sets · 7444 cards indexed”. Measured 560 px wide and centred at
  1280 px, and 358 of 390 px at the narrow width with no horizontal scroll. The real key presses
  are what caught the listener bug: react-native-web stops keydown propagation in its TextInput, so
  a bubble-phase handler never fired, and a synthetic `dispatchEvent` had hidden the problem. The
  listeners now run in the capture phase.
- Jump palette after the simplification (web, Chromium): the `esc` badge is gone from the field and
  the footer carries the keys instead. At 320 px the dialog measured 288 wide at a 16 px margin
  with no page overflow, and its footer took two lines — “↑↓ move · ↵ open · esc close” over
  “66 sets · 7444 cards indexed”; at 1281 px the dialog measured 560, centred. The set rows read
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
  “↑↓ move · ↵ open · esc close” over or beside “66 sets · 7444 cards indexed”, and the set rows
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
- Chinese sets (web, Chromium, 4 Dec 2026, Expo web build with the shipped dataset): Explore
  listed all eleven Chinese editions under Collectible Cards — Moon Edition CN 14 sets · 1,887
  cards, then Fun Moments CN 9 · 1,166, Rainbow CN 5 · 608, Star CN 3 · 331, Funfair Party CN 2
  · 186, Good Fortune CN 2 · 123, Twilight Edition CN 3 · 3 and the four Special releases —
  and the header read 54 sets · 6462 printings for that line. A Chinese set page showed Vol.13
  with its Chinese wave name, 158 cards, the description that states its row count and ten tiers,
  the note naming Shimmer's checklist, and the grid grouped from Rare to Parallel Zenith Card;
  the Chinese card page showed its bundled front artwork and the Secret Rare tier, its note
  naming Shimmer's checklist and “Not available” for the market value. Home's daily
  spotlight drew an English chased card with its bundled photo, and the footer counted 66 sets ·
  7444. Not checked: native builds, a screen reader, quantity stepping on a Chinese row, or a
  touch device; the browser's own tab was used, and the layout was read from the rendered text
  and image sources rather than from a screenshot.
- Chinese artwork, re-checked after it was bundled: on `/card/`
  `mlp-cn-moon-edition-vol-13-cn-hy13-dzr-001` the front photo decoded at 240×331 in
  place of the placeholder, with its credit line under the title; `/set/`
  `mlp-cn-moon-edition-vol-13` drew the 240 px box render beside 158 card fronts, and
  Explore's Chinese groups drew their box renders. The new `/set/mlp-tcg-promos` drew its box
  render and all 19 fronts, the Trading Card Game tab counted 12 sets · 982 printings, and no
  image on those pages failed to decode.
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

- Recent sales (new panel, 15 Dec 2026): the parser, the route and the panel are covered by
  `npm test` with mocked The Card API answers (matching by code, the shorter-code fallback
  when the full code matches nothing, confirmed eBay sales in US
  dollars only, sorting and the five-row cap, the 30-day window and 50-row page, the
  in-process cache and forced re-check, `no-key`, `unauthorized`, `rate-limited`,
  `unreachable` and `invalid`, stored copies, the last-sale line, opening a sale, and a failed
  check keeping the stored copy). On the running web dev server,
  `/api/sold?printing=mlp-moon-4-mlpme04-sc-001l5` answered 503 `no-key` with no key set, an
  unknown printing answered 404 `no-printing`, and the card page answered 200. With a
  placeholder `CARD_API_KEY` in `.env.local` the route reached The Card API and mapped its
  refusal to 502 `unauthorized`, which shows the dev server reads the key from `.env.local`.
  With a real key, the route answered 200 for `mlp-moon-3-mlpme03-sgr-008l5` with one sale
  (“13 December 2026 · $10.00”, title and eBay link kept), and a raw query for
  `MLPME03-SGR-008L5` returned the same row while `MLPME04-SC-001L5` returned none; a broader
  query listed 318 Kayou My Little Pony eBay sales in the 30-day window. The panel was opened
  on that card at 390 px light and 320 px dark: at 390 px the panel measured 358 wide at x 16
  with one 324×75 sale row, at 320 px 288 wide with one 254×75 row, no clipped text, no
  horizontal scroll, and the row carries `role="link"`; at 320 px with every text node doubled
  the panel measured 288 wide by 774 tall with the button on its own row and no overflow. The
  browser reported its tab hidden, so the button and the row link were exercised with
  dispatched clicks, not real pointer input; the card page was not opened at 390 px dark or
  320 px light, and not on a phone.

Not checked, and therefore not claimed:

- No iOS or Android device, simulator or Expo Go session was run; only the web target was exercised.
  Native safe-area insets, gestures and the system appearance switch are unverified on device.
- The `/characters` gallery and the set-style character card list were opened in the web build
  at 390 px and 320 px in both themes and at 2× text (13 Dec 2026); the character-screens entry
  above records what they showed. Native, a screen reader and real pointer or key input remain
  unverified, and a card name still clamps to two lines, so a long name truncates at 2× on a
  3-up tile even though the card page carries it in full.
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
- The rarity guide was watched after its Shimmer layout at 390 px and at 320 px, in dark:
  the serif title wrapped to two lines, the intro kept the `RBE02-XR-001L5` example, the note
  and both line sections held (“116 tiers across 54 sets”, “27 tiers across 12 sets”), the
  collectible line came to the top in Shimmer's order with its rows showing a pull chance
  (“About 1 in 130 packs for any XR, in Rainbow Edition · Series 2”) or none where Shimmer
  lists no figure, each tier row showed its code and name, three staggered fronts, its cards
  and sets and the edition · set name it was printed in last (“Moon Edition · Series 4”,
  “Promo Cards · Order and Event Promos”), and all 413 card images on the page decoded; at
  320 px the page measured 320 wide with no horizontal scroll. The pinch of Shimmer's figure
  into a wrapping value and of the aliases and unnamed notes onto their own lines was read in
  the browser; the guide still has no controls of its own. The tier sheet's “See every tier
  code” link was followed once to confirm the route opens.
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
   promo set's twelve rows come from a collector's reference and the TCG promo set's nineteen from
   Shimmer's TCG promo checklist, which are weaker still. The 4,504
   Chinese rows are transcribed from Shimmer's checklist with no reuse licence; verification and
   permission for the card-level compilation remain open.
2. **Artwork rights** — front and back artwork is bundled at thumbnail size from the MLP Merch
   Kayou database and Shimmer's checklists for personal non-commercial use only;
   commercial use and full-size scans would need permission from KAYOU / Hasbro.
3. **Pricing** — partial. PriceCharting publishes current card values and a console page for five
   of the 66 sets (Moon Edition Series 1, 2, 3 and 4, and Rainbow Edition Series 1), so those five
   sets check a page on their set pages; three of them price cards (Moon Edition Series 1, 3 and
   4), and Moon Edition Series 2 lists 150 rows and Rainbow Edition Series 1 lists 147 rows, with
   no value on any of them, so those two show no estimate and their card pages say “Listed, not
   priced”. PriceCharting publishes
   current values only, not historic sales, and it prices no printing for every set, so an estimate
   covers only the cards it prices and is not a quote. eBay's own sold-data API (Marketplace
   Insights) is a limited release that eBay refuses to small developers, and its licence needs
   written permission before an average selling price is derived, so the app builds no average;
   the other 61 sets have no PriceCharting page, so their card pages say “Not available” and the
   set page shows no panel. Instead, each card page links to eBay's sold and open listings by code,
   and its **Recent sales** panel shows single eBay sold rows through The Card API when the
   collector asks. The Card API is an independent service, not eBay; its free tier covers the last
   30 days, allows 2,000 sales rows a day (each look-up reads up to 50 rows) and is for personal
   and prototype use, so showing prices in a public product would need a paid plan. Each row is
   matched by printed code and kept on the device with its day, the price paid before shipping and
   the listing title, and none is averaged into a card value, a set estimate or a collection
   total. The parser, route and panel are covered by tests with mocked answers; a real lookup
   with a key was also run on 15 December 2026: the code MLPME03-SGR-008L5 returned one eBay
   sale (13 December 2026, $10.00), while MLPME04-SC-001L5 returned none in the last 30 days,
   and The Card API listed 318 Kayou My Little Pony eBay sales in that window. A price
   the collector records on a card is their own note, kept on the device and shown apart from
   PriceCharting's: it is not a market value, not a sold price and not counted in any estimate.
   `/prices` lists those notes together with edit and remove, and shows no total for them.
   Sealed prices are the asking prices of the shops that list each box (13 at KAYOU's own store,
   one at Best Buy); eight products have no listing yet, so their rows show no price, and no shop
   price is treated as sold history.
4. **Fonts** — Plus Jakarta Sans and Inter need licensed binaries before they ship.
5. **Recognition** — camera OCR/image matching needs platform permission flows and an evaluation set.
6. **Social** — accounts, profiles, a feed, text and photo posts, likes, comments, follows,
   people search, messages, blocking and reporting run on a local Convex deployment. Still open:
   a cloud Convex deployment for real devices, moderator review of reports, password reset and
   email verification, account deletion, notifications and post pagination; trading, offers or
   collection sync are not built.
7. **Not a database** — the catalog is indexed in memory, but the AsyncStorage collection document
   is fine for one device and a few thousand printings; a real collection app needs an indexed store
   and background-safe writes.
8. **Catalog source** — set metadata is official, but the card rows come from one community
   checklist. A second, independent card-level source is needed before anyone calls the card list
   verified.
9. **Unverified device behaviour** — see the limits in Verification; a native pass is required before
   anyone treats this as a shippable build.
