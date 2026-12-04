# Roadmap and acceptance gates
0: initialize Expo, theme, typography, icons, navigation, fixture repository. Verify builds and both themes.
1: Home, Explore, edition/set, card details, search, quantity controls. Stop for visual review. Deliver screenshots at 390px and narrow width, light/dark, plus run instructions.
2: Collection, wishlist, duplicates, character pages, binders, local persistence and export. Test restart and offline.
3: verified catalog ingestion, admin tooling, permissions, real imagery, release and rarity guides.
4: optional accounts and sync; test access controls, deletion and conflicts.
5: pricing feasibility and recognition experiments; launch only validated features.
6: virtual opening, verified foil effects, social/trading with moderation, additional franchises.

## Phase 1 acceptance checklist
- All primary routes accessible; back navigation preserves state.
- Set progress changes when first copy added or last removed; duplicates do not inflate completion.
- Quantity never negative; survives restart; filters and search work on fixture data.
- No fake prices or verified claims; demo labels visible.
- No cropped card artwork, overflow, tiny tap targets, illegible text or inconsistent typography.
- Both themes use centralized tokens; contrast checked; reduced motion and large text supported.
- Empty/loading/error states reviewed; offline local flow works.
- No unnecessary dependencies, credentials, scraping or paid integrations.
- Run typecheck, lint and tests; report actual results and blockers. Do not mark untested items complete.

## Visual review questions
Does Explore feel like a collector catalog rather than a dashboard? Is card art dominant? Can a user add 20 cards without opening detail pages? Are region and rarity obvious? Is the home feed useful without prices? Are both themes consistent? If not, revise before expanding scope.
