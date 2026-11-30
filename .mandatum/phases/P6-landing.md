# P6: Landing site with the scroll-told story

State: done (2026-11-30)
Serves charter end-state line(s): 11 (landing half), 12a and 12b (landing page), 13 (landing screenshots at four or more scroll positions), 3 (landing page: no foreign request); D-009 push (tactile table, warm lamp) carried to the landing page; design.md storyboard
Preconditions (phases or facts that must hold first): P2 plan approved (D-009); P4 renderer (`src/ui/board.ts`) and baked art (`public/art-p4`); owner's mark (D-012); the S-005 outcome final (`DEFAULT_RULES.lampStart`), since beats derive their stations from it (beats.ts is rebuilt if it changes). P4 may still be closing its idle-machine measurements; nothing here depends on them.
Reviewed: refuter, 2026-11-30; nine findings, all fixed in this revision.

## Goal

`/` is a landing page that tells the rules in the storyboard's six beats (docs/design.md,
numbered as there): 1 night, title and tagline; 2 the lamp steps and shadows swing; 3 a
piece moves; 4 a Dusk Stone sinks in Light's shadow; 5 the Spire about to be caught; 6 two
ways to play, with Play, Learn to play, the rules and the source. Scrolling drives the
real renderer; reduced motion jumps between beats in one frame. It meets line 12's budgets
and line 3 in full.

## Tasks

1. Expected beats first: `src/site/beats.ts` holds the six beats as one engine game: a
   start position, and for each beat after the first the move (or lamp step) that leads to
   it, with its copy.
   Acceptance: `tests/beats.test.ts`, committed with beats.ts before the page: (a) each
   beat's state equals `applyMove` of the previous beat's state and the beat's move, with
   the move in `legalMoves` (beat 2, a lamp step with no move, is the station
   `lampAt(prev, 0)`); (b) each beat's station equals `lampAt` of the state it shows; (c)
   beats 1 and 3 have different stations (D-014: beats 2 and 3 share one by the rules), and beat 3's moved piece changes cell (so task
   4's check can fail both ways); (d) beat 4's capture is the one `applyMove` reports and
   beat 5's position has a legal move that takes the Spire; (e) every digit and number
   word in the copy is mapped to an engine constant (`DEFAULT_RULES`, `LEVELS.length`) or
   a journal id, and a control copy with an unmapped number fails.
2. Page and build: `index.html` as the site root, `src/site/landing.ts`, a second input in
   `vite.site.config.ts`; top bar with the owner's main mark and `public/favicon.svg`; copy
   per the storyboard; Play to `play/`, Learn to play to `play/?learn`, the rules to the
   game's rules sheet (a `play/?rules` entry that opens it, added here), and a source link
   that is present only when a repository URL is configured at build time (none before P8;
   the link is absent, not broken).
   Acceptance: `npm run build:site` emits `dist/site/index.html`; a Playwright test opens
   it, follows Play, Learn to play and the rules link (the rules sheet is open), and
   records no request to another origin, no cookies and no localStorage key other than the
   two documented (line 3 in full).
3. Scroll-linked board: a sticky canvas using BoardView; scroll progress between beats
   moves the lamp (continuous station) and the piece.
   Acceptance: Playwright scrolls to each beat's anchor: the view's board equals the
   beat's, its live lamp position modulo 8 equals the beat's station, and
   `shadowAlpha(round(live lamp position) mod 8)` matches `shadowMap` (0 mismatches).
4. Reduced motion (line 11, landing half): with `prefers-reduced-motion: reduce`,
   scrolling from beat 1 to beat 3 changes the board in one frame with no intermediate
   values.
   Acceptance: Playwright samples every frame while scrolling from beat 1 to 3 the lamp
   position (mod 8), the moving piece's screen position, the parallax offset and the
   canvas element's transform: under reduced motion each takes at most two distinct
   values; the same run without reduced motion observes intermediate values of the lamp
   and the piece (the control, so the check can fail).
5. Performance (12a, 12b). Critical path, defined before measuring: every request started
   before the largest contentful paint.
   Acceptance: Lighthouse mobile (default throttling) on the built landing page,
   Performance at least 90, Accessibility at least 95, Best Practices at least 95, report
   saved under runs/; from the Playwright request log with LCP from a PerformanceObserver:
   critical-path transfer at most 300 KB, and no `art-p4` image needed only below the
   first view starts before LCP.
6. Screenshots (line 13): all six beats (more than the four required) at 390x844 and
   1440x900, by script from the built site; two critique passes; journal entry listing
   every defect and what was done.
   Acceptance: docs/screenshots/landing-*.png, twelve files; journal p6-landing-screens
   with an entry per screenshot.

## Exit criteria

- [ ] tests/beats.test.ts passes in `npm test`, including the unmapped-number control
- [ ] Landing e2e passes: links, line 3 in full, beat states, shadows 0 mismatches on the live lamp, reduced-motion check with its failing control
- [ ] Lighthouse mobile on the landing page: 90 / 95 / 95 or better; critical path at most 300 KB; no below-the-fold art before LCP (numbers journaled)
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
