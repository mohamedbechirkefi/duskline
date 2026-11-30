# P6: Landing site with the scroll-told story

State: planned
Serves charter end-state line(s): 11 (landing half), 12a and 12b (landing page), 13 (landing screenshots at four or more scroll positions), 3 (landing page: no foreign request); D-009 push (tactile table, warm lamp) carried to the landing page; design.md storyboard
Preconditions (phases or facts that must hold first): P2 plan approved (D-009), P4 renderer (`src/ui/board.ts`, BoardView) and baked art (`public/art-p4`), owner's mark (D-012).

## Goal

`/` is a landing page that tells the rules in six scroll beats on the real renderer: the
lamp moves, shadows swing, a piece moves, a Stone sinks in Light's shadow, the Spire is
caught, two ways to play. Scrolling drives the board; reduced motion jumps between beats
in one frame. It loads within line 12's budgets and sends nothing off its own origin.

## Tasks

1. Expected beats first: `src/site/beats.ts` holds the six beats (copy, board position,
   lamp station, which piece moves, what is captured), positions built and checked by the
   engine.
   Acceptance: `tests/beats.test.ts` committed with beats.ts before the page: each beat's
   position is legal under the engine (pieces of each side at most the army, both Spires
   present except after beat 5's capture), beat 4's capture is what `applyMove` produces
   under its station, and beat 5's position has a move that takes the Spire; every number in
   the copy is checked against `DEFAULT_RULES` (same approach as tests/rules-sheet.test.ts).
2. Page and build: `index.html` at the root of the site, `src/site/landing.ts`, added to
   `vite.site.config.ts` as a second input; top bar with the owner's main mark (D-012) and
   the favicon from `public/favicon.svg`; copy per the storyboard; Play links to `play/`,
   and "Learn to play" to `play/?learn`.
   Acceptance: `npm run build:site` emits `dist/site/index.html`; a Playwright test opens
   it, follows Play and Learn to play, and records no request to another origin (line 3).
3. Scroll-linked board: a sticky canvas using BoardView; scroll progress between beats
   moves the lamp (continuous station) and the piece; the board state at each beat equals
   the beat's engine position.
   Acceptance: Playwright scrolls to each beat's anchor and compares the view's state to
   `beats.ts` (board and station); shadow alpha at cell centres matches `shadowMap` at
   each beat (0 mismatches, same method as tools/e2e/frames.ts).
4. Reduced motion (line 11, landing half): with `prefers-reduced-motion: reduce`,
   scrolling between two positions leaves the board's transform and lamp station
   unchanged, or changes them in one frame with no intermediate values.
   Acceptance: Playwright samples the view every frame while scrolling between beats 2
   and 3 with reduced motion: the set of distinct lamp positions observed is exactly the
   two beats' stations; the same run without reduced motion observes intermediate values
   (so the check can fail).
5. Performance (12a, 12b): baked images that the first view does not need load after
   the largest contentful paint; fonts preloaded.
   Acceptance: Lighthouse mobile on the built landing page: Performance at least 90,
   Accessibility at least 95, Best Practices at least 95, report saved under runs/;
   critical-path transfer at most 300 KB measured from the Playwright request log.
6. Screenshots (line 13): the landing page at no fewer than four scroll positions (all six
   beats) at 390x844 and 1440x900, by script from the built site; two critique passes;
   journal entry listing every defect and what was done.
   Acceptance: docs/screenshots/landing-*.png; journal p6-landing-screens.

## Exit criteria

- [ ] tests/beats.test.ts passes in `npm test`
- [ ] Landing e2e passes: links, no foreign request, beat states, shadows 0 mismatches, reduced-motion check (with its failing control)
- [ ] Lighthouse mobile on the landing page: 90 / 95 / 95 or better; critical path at most 300 KB (numbers journaled)
- [ ] Landing screenshots at both widths and their defect journal entry exist
- [ ] Look and feel: shown to the owner with P7's verdict (line 15), not decided here

## Prohibitions

- Nothing from the banned list in docs/design.md (Hivzz elements, purple-blue gradient hero, glass panels, three identical feature cards with icons, emoji as icons, a second accent colour).
- No claim on the page without a source in the journal (invariant 4); no "first", "only" or "best".
- No analytics, embeds, external fonts or CDN scripts.
- No push, no deploy (P8, owner).

## Gates this phase reaches

None expected. If the page needs any asset from outside the repository, that is RIGHTS and goes to the owner first.

## Unknowns

- Whether a second BoardView on the landing page fits 12a's Performance 90 on Lighthouse's mobile throttling: measure task 5 right after task 3 with placeholder copy, before polish.
- Whether scroll-linked redraws hold frame time on the phone profile: sample with tools/e2e/frames.ts's method during task 3.

## Written output

Journal entries p6-landing-perf and p6-landing-screens; README section on the site's pages (drafted for P8).
