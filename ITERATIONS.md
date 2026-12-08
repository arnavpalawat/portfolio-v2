# Mockup iterations

Figma file (earlier iterations): https://www.figma.com/design/2dJvzfDY9FliGmGKwrJA20

## v1 — Editorial ledger cover (Figma, archived)
Paper and navy ink, Syne name, a stock-ticker tape of stats, a ledger card, and a strip of 8 chapter colors.
Feedback: too text-heavy, too much jargon; change the whole style.

## v2 — Scroll-story cover (Figma, archived)
Dark background, serif name, one line of text, a blurred orb cycling through the 8 colors. Recording: mockups/cover-animation.mp4.
Feedback: replace the big name with an animated vector; small name top-left.

## v3 — Animated hex board (Figma, archived)
127 hexagon tiles in 8 color sectors pop in and ripple outward. Recording: mockups/cover-hex-animation.mp4.
Feedback: make the board massive and bleed off screen, more interesting name font, hover that unveils something.

## v4 — Massive bleeding board (Figma)
169-tile board off the right edge, Doto wordmark, frosted nav pill, hover-reveal sector components with experience badges.
The intro motion script hit the Figma Starter plan limit; saved as mockups/pending-cover-motion.js.
Feedback: hover should be purely aesthetic; move from Figma to a Claude artifact.

## v5 — HTML cover (Claude artifact)
Migrated to a single HTML page: same board, purely visual cursor field (lift, spin, glow trail, light), click ripples.
Published as a private Claude artifact.
Feedback: hover is right. Now make scrolling zoom into each color, show that section, zoom out to the next.

## v6 — Scroll camera tour
Six sectors in tour order: Cumulus, Third & Jefferson, HeadOn, HackPrinceton, Trading, Interests. Faster intro (~1.35s).
Caption: Finance, Computer Science + Philosophy, University of Illinois Urbana-Champaign.
Scrolling zooms the camera into one tile per sector until its color fills the screen, shows that chapter, then zooms out
to the next; the tour ends by diving into the cream core, which becomes About + Contact (~10 screens in all).
Progress hexes, deep links, a "Skip the tour" link; reduced motion falls back to stacked sections.
