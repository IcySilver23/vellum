# Design system and art direction
Shimmer-inspired organization, Dex-like mobile polish, Pokémon TCG Pocket-inspired inspection, Collectr-inspired optional analytics. Original branding and components. Light mode default; dark and system modes. MLP accent lavender/pink; future franchise accents use tokens, not new layouts.

| Token | Light | Dark |
|---|---|---|
| background | #F8F7FC | #121118 |
| surface | #FFFFFF | #1E1C27 |
| surfaceMuted | #EFEDF5 | #292633 |
| primary decorative | #9275D6 | #B6A0F5 |
| primary action | #7050B4 | #B6A0F5 |
| onPrimary | #FFFFFF | #201633 |
| secondary | #ECA9CA | #F1ACCD |
| accent | #9DDDD0 | #9BDCD2 |
| text | #282435 | #F4F0FA |
| muted text | #655E73 | #BDB5CA |
| border | #E2DEEA | #383342 |
| success | #247A53 | #83D6AA |
| error | #B33B50 | #FF9DAA |

Typography: Plus Jakarta Sans headings (24–28 page, 18–20 section, 16 tile), Inter body 14–16, metadata 12–13; use system fallback until fonts are bundled legally. Numbers tabular. Use Lucide outline icons 20–24. Spacing 4/8/12/16/20/24/32. Screen gutters 16, grid gaps 8–12, panels radius 16, buttons 12, card images 6–8. Minimum 44pt iOS/48dp Android interactive targets. Verify WCAG AA contrast; never rely on rarity color alone.

Artwork first: uncropped card scans, preserve intrinsic aspect ratio, consistent bounding boxes, no invented art, no generic rainbow overlays. Product photos on neutral backgrounds. Avoid gradients except subtle verified foil rendering, excessive shadows, glassmorphism, oversized headings, repetitive dashboard boxes and excessive pills. Use whitespace and dividers for hierarchy. Three-column card grid default, two-column large and four-column compact optional; adapt to tablets. Keep card labels two lines max, ID and rarity readable. Missing cards remain visible, not heavily dimmed.

Interaction: press feedback 100ms, transitions 180–250ms, bottom sheets 250ms; reduced motion disables tilt/confetti and nonessential motion. Haptics optional. Quantity updates immediately and persist; undo destructive changes. Preserve scroll position. Full-screen image viewer with pinch, pan, front/back and accessible close. No tilt effect without verified finish mapping. Skeletons reserve layout; empty, loading, offline, error and permission-denied states for every data-driven screen. Safe-area padding and keyboard avoidance. Test 320–430 logical px widths and larger font settings.
