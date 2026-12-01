# Charter: Original browser strategy game (working title until P2 names it)

Status: approved (2026-11-30)
Date: 2026-11-30
Size: M (owner, 2026-11-30: "medium, not large")

Source: the owner's request, verbatim in `.mandatum/REQUEST.md`. Where this charter and
the request disagree, the request wins until an amendment says otherwise.

The charter says what must be true at the end. It does not say how. Once the owner
approves it (`Status: approved`), it changes only through a dated entry under Amendments.

## Definitions

- **Phone profile**: headed Chromium, viewport 390×844, devicePixelRatio 3 (the
  renderer may cap its own pixel ratio), 4× CPU throttling applied to the page and to each
  worker (or, if per-worker throttling proves impossible, worker timings multiplied by 4).
  It is a proxy for a mid-range phone.
- **Premium 2.5D**: the table and pieces are rendered offline with real lighting (soft
  shadows, bounce light, physically based materials) and baked into images; in the
  browser they are composited on a 2D canvas with real depth (draw order, contact and
  cast shadows, parallax) and physical motion (lift, arc, overshoot, settle). There is no
  real-time 3D scene in the browser.
- **The ruleset**: the moving lamp, chosen by the owner on 2026-11-30. A lamp travels
  around the board one step each turn, pieces cast shadows away from it, and enemy pieces
  left in your shadow are captured. P0 fixes the exact rules.
- **Shipped level budget**: each AI level is a fixed search budget (nodes or iterations)
  plus seeded noise, not a wall-clock limit, so measurements are reproducible.

## End state

Each line can be checked by a stranger.

1. A public repository `github.com/mohamedbechirkefi/<name>` exists, with an MIT
   `LICENSE` whose copyright line is "Copyright (c) 2026 Mohamed Bechir Kefi", a README that states
   the rules and how to run, test and build, and a `THIRD_PARTY.md` listing every bundled
   font, sound and library with its licence.
2. The game is live at `https://mohamedbechirkefi.github.io/<name>/` (landing) and
   `.../play/` (game), built by GitHub Actions from the default branch. The line-3 test
   and a one-move smoke test pass when run against the live URLs after release.
3. Loading either page and playing one move makes zero requests to any origin other than
   the page's own (a Playwright test records every request). No cookies; localStorage
   holds only the game's settings and saved game.
4. `npm test` passes from a clean clone with Node 22, including:
   a. move-count (perft) tests from at least six fixed positions, with counts checked by
      hand for the shallow depths;
   b. a cross-check over at least 2,000 random-play games against a deliberately simple
      second implementation of the move rules written independently of the fast one;
   c. per-move invariants in at least 10,000 random games: apply-then-undo restores the
      position exactly, piece counts are conserved, every game ends within the rules'
      move limit;
   d. AI tests: every AI move at every level is in the legal move list.
5. The engine (`src/engine/`) imports nothing from the DOM, the renderer or the UI. A test
   fails if it does.
6. Modes: two players on one device, and against the AI at no fewer than three named
   levels. Each adjacent pair plays 200 games from randomised openings (colours
   alternated) at the shipped level budgets. The stronger level must score at least 65%,
   counting a draw as half a point, and at least 150 of the 200 games must be decisive.
   The top level's budget answers within 2.0 s on the desktop test machine and within
   5.0 s on the phone profile (95th percentile over the measured positions).
7. The AI runs in a Web Worker. On the phone profile, the main thread records no long
   task over 100 ms between posting a search request and receiving the reply (Long Tasks
   API in a Playwright test).
8. Balance, from 400 top-level self-play games starting after 2 to 4 random plies, with
   the number of distinct games reported: the first player wins between 42% and 58% of
   decisive games, draws are at most 15% of all games, and the median game length is
   between 20 and 80 plies. A balancing rule, such as a swap rule, may be part of the
   rules.
9. An interactive tutorial ships in the game. A scripted run-through, timed at 2 s per
   action plus reading time at 200 words per minute for every line shown, completes in
   120 s or less. It ends with a check the learner must pass, such as finding the winning
   move in a set position. At the P5 gate, the owner completes it in 120 s or less and
   then plays a legal game without help. The owner runs this test personally (owner,
   2026-11-30). It is the weaker test: the owner already knows the rules, so it checks
   pacing and clarity, not cold learnability.
10. A full game can be played with the keyboard alone, and another with touch alone (two
    Playwright tests that each finish a game). Focus is always visible.
11. With `prefers-reduced-motion: reduce` emulated: scrolling the landing page between
    two positions leaves the camera and board transforms unchanged, or changes them in
    one frame with no intermediate values; in the game, a moved piece is at its target on
    the next rendered frame. Both are asserted by Playwright tests.
12. Performance:
    a. Lighthouse mobile (its default throttling) scores at least 90 for Performance,
       95 for Accessibility and 95 for Best Practices on both pages. Baked images not
       needed for the first view load after the largest contentful paint.
    b. Critical-path transfer is at most 300 KB per page; total first-load transfer of
       the game page is at most 1.5 MB.
    c. On the phone profile, the game holds a median frame time of 20 ms or less, and a
       95th percentile of 33 ms or less, over a scripted 20-move sequence with the final
       baked art and motion.
13. Screenshots at 390×844 and 1440×900 are committed under `docs/screenshots/`, taken
    by a script from the built site: the landing page at no fewer than four scroll
    positions, the game (opening, mid-game, end screen), the tutorial and the menus. For
    each screenshot, a journal entry lists the defects seen and what was done about
    each.
14. `docs/originality.md` names the five existing games closest to this one and says,
    for each, what this game does differently. It claims to be the first of nothing.
15. The owner has given a written verdict that the look and feel meets the quality bar
    (OWNER gate at P7).

## Who it is for and why

It is for people who like short abstract strategy games, such as players of Hive,
Santorini and Onitama, and for anyone they send the link to. A newcomer should learn it
in two minutes. They can play a friend on one phone across a table, or play the AI on
their own. The project is also a portfolio piece for the owner, so craft and the public
repository matter as much as the game.

## Scope

In:
- one original ruleset, the moving lamp (no candidate comparison, no further
  prototypes), on a square board (no hexagons), and an original name;
- the rules engine;
- premium 2.5D rendering of the table (see Definitions);
- an AI with at least three levels;
- play with two people on one device, and play against the AI;
- undo;
- an interactive tutorial and an in-game rules reference;
- a landing page that tells a story as the reader scrolls;
- a mark and a visual identity;
- subtle sound with a mute control;
- a share action: a link, and an image of the final board made in the browser;
- saved settings and a resumable game in localStorage;
- deployment to GitHub Pages.

Out (named so that nobody builds it by accident):
- online or networked play;
- accounts, leaderboards and ratings;
- any server or backend;
- analytics or telemetry of any kind, including "privacy-friendly" ones;
- ads;
- app-store or desktop packaging;
- languages other than English;
- a custom domain;
- puzzles or a campaign;
- piece skins, or themes beyond the one identity;
- a game-record viewer beyond undo;
- real-time 3D rendering in the browser;
- hexagonal boards or pieces.

## Quality bar

The reference is the owner's Hivzz tabletop and its website
(a separate private project). The new game must match it in craft, not in
content:

- a warm, tactile material world: pieces that read as having weight, a table surface one
  wants to touch, and real light and shadow;
- motion that lands with physical easing (overshoot, then settle), never linear slides;
- a large rounded display typeface with small monospace annotations;
- one confident accent colour;
- a playful mark;
- a landing page that tells a story as the reader scrolls, with the game board itself
  animating in step with the scroll.

Nothing from Hivzz may be used: no assets, no palette (walnut, honey gold, espresso), no
mascot (the bee), no leaves and no name. The new identity must be distinguishable from
Hivzz at a glance.

## Constraints

- It runs entirely in the browser, as static files on GitHub Pages.
- No paid services, no accounts, no tracking and no third-party runtime requests. Fonts
  and sounds are self-hosted.
- Stack: TypeScript, Vite, Vitest and Playwright, with Node 22 pinned in `.nvmrc`. The
  browser draws on a 2D canvas from baked images. The offline baking tool is chosen in P1;
  it runs at build time only and its output images are committed.
- Every asset is drawn, modelled or synthesised in the project, or carries a licence that
  allows redistribution in an MIT repository (OFL fonts, CC0 sounds). Each one is recorded
  in `THIRD_PARTY.md`.
- Commit and release identity: name `mohamedbechirkefi`, email
  `kefimohamedbechir@gmail.com`, the same as the owner's other public repositories
  (owner, 2026-11-30). LICENSE holder: Mohamed Bechir Kefi. No other personal email goes
  into public history.
- Measurement budgets: the ladder and balance runs use the shipped level budgets, run in
  Node across all cores, and are expected to take at most 3 hours each on this machine.
  If a run is expected to take longer, the budget is revisited before it starts, not
  after.
- No deadline was given.

## Gates

FREEZE, SPEND, PUBLIC, RIGHTS, CONTACT and DESTRUCTIVE belong to the owner in every
project. The gates specific to this one:

- **OWNER, at P2:** the name, the mark and the design plan. A name is hard to change
  once it is public.
- **OWNER, at P5:** the timed tutorial run (line 9), run by the owner.
- **OWNER, at P7:** the verdict on look and feel (line 15).
- **PUBLIC, at P8:** every step of publishing stays with the owner: creating the GitHub
  repository, making it public, the first push, and enabling Pages. Each is asked for
  separately and none is asked for before P8. Until then everything stays on this
  machine.
- **SPEND:** any paid service, domain or asset purchase. None is expected.
- **RIGHTS:** any asset not made in the project.

## Invariants

1. The engine is the only authority on legality. The UI never shows a move as legal that
   the engine did not produce, and never applies a move the engine did not accept.
2. No runtime request leaves the page's own origin.
3. Nothing from Hivzz is used.
4. Every statement about how the game looks rests on a screenshot taken in the same
   session. Every number on the landing page or in the README traces to a measurement in
   the journal.
5. Nothing is pushed, published or made public without passing the PUBLIC gate.
6. Commits carry the identity `mohamedbechirkefi <kefimohamedbechir@gmail.com>`.

## Stop rules

- **Rules, measured.** P0 measures the moving-lamp ruleset with a proxy:
  - self-play at a fixed shallow budget (for example, alpha-beta at depth k, or the
    equivalent number of MCTS iterations) over 200 randomised games, which must meet the
    line-8 bounds;
  - a skill gradient, defined as the doubled budget scoring at least 65% (draws count as
    half) against the base budget over 200 games;
  - no matching existing game.

  P0 may tune the details (board size, army, heights, movement, win condition, move
  limit, a balancing rule) but not the seed. If after three tuning iterations the ruleset
  does not pass all three, work stops and the numbers go to the owner with three options:
  adopt the best variant with a balancing rule, keep tuning on a fixed budget, or drop
  the project.
- **Rendering.** If P1 cannot meet lines 12a to 12c with the baked art after one
  optimisation round, work stops and the numbers go to the owner.
- **Originality.** If a search finds a published game that matches the ruleset in both
  its core mechanic and its win condition, the owner is told before anything more is
  built on it; the ruleset is changed, not renamed.
- **Name.** If the chosen name is in use by a published board or video game, or is a
  registered mark in games, it is not used.
- **Money.** Any step that would cost money stops at the SPEND gate.

## Phase map

The riskiest unknown comes first: whether the moving lamp can be learned in two minutes
and still be deep enough to replay. The 2.5D art pipeline comes second. Nothing visual is
built until both pass.

| Id | Phase | Depends on | Exit in one line |
| --- | --- | --- | --- |
| P0 | Rules spike: exact moving-lamp rules, minimal engine, self-play proxies, originality search | none | The ruleset passes the measured stop-rule proxies and the originality check |
| P1 | 2.5D art pipeline spike: offline baked lighting for table and pieces, canvas compositor with depth and physical motion | P0 (piece shapes) | Lines 12a to 12c pass on the spike page on the phone profile |
| P2 | Identity and design plan: name, mark, palette, type, materials, motion spec, landing storyboard | P0, P1 | The name passes the collision check, and the owner approves the name, mark and design plan |
| P3 | Engine and AI to release quality | P0 | Lines 4, 5, 6 and 8 pass, with the run logs in the journal |
| P4 | Game client: board, modes, input, undo, end screen, share, sound, save | P1, P2, P3 | Lines 7, 10 and 11 (game half) pass, and the screenshot journal entries for the game exist |
| P5 | Interactive tutorial and rules reference | P4 | Line 9 passes: the scripted timing and the person's timed run |
| P6 | Landing site with the scroll-told story and the scroll-linked board | P2, P4 | Line 11 (landing half) passes, and the screenshot journal entries for the landing page exist |
| P7 | Quality pass: performance, accessibility, refuter review, owner verdict | P4, P5, P6 | Lines 3, 12, 13 and 14 pass, and the owner gives the line-15 verdict |
| P8 | Release: repository, licence, Pages, read-back | P7 | Lines 1 and 2 hold when read back from the network |
| P9 | Fixes from the two outside reviews (audit 2026-12-01, review of 081d517) | P8 | Each should-fix finding verified against the code; each confirmed one fixed with a check that fails before and passes after; full suite green |

P3 can start as soon as P0 closes, in parallel with P1 and P2.

## Assumptions taken without asking

| Assumption | Default taken | Cost if wrong |
| --- | --- | --- |
| Phone testing | Chromium phone profile for all automated checks; no real-phone gate, since the owner removed the phone GPU spike | A real phone may perform worse than the profile |
| Depth of the ruleset | Judged by the measured proxies (skill gradient, balance, decisive games, game length); the owner chose the seed and is not asked to play prototypes | The numbers can pass while the game is dull; the owner's P7 verdict is the backstop |
| Sound | Subtle, synthesised in the browser or CC0, muted by a single control, off until the first interaction | Removing it later is cheap |
| Share | A link to the site and a PNG of the final board made in the browser. No server, and no position encoded in the URL. | Adding position links later is about a day |
| Offline | No service worker and no install prompt | Adding a PWA layer later is cheap |
| Language | English only. Strings are kept in one module. | Translation later stays possible |
| Hosting path | `mohamedbechirkefi.github.io/<name>/`, no custom domain | A domain later costs money (SPEND gate) |
| AI method | Chosen per ruleset in P0 (alpha-beta or MCTS). Levels differ by search budget plus seeded noise. | None for the owner; it is recorded as a decision |
| Repository name | The game's name, in lowercase | Renaming a public repository breaks links |

## Amendments

**A-1 (2026-11-30, accepted by the owner on sheet S-003, answer b; see D-007).** P0's
stop-rule proxy for the skill gradient is met by one extra ply of search (depth 3 against
depth 2: 95.5%) in place of the doubled-node bar, which stays recorded as missed (16000
against 8000 nodes: 62.75%). Final rules at the 8000-node base as in D-007. The line-6
ladder bar for the AI levels in P3 is unchanged.

**A-2 (2026-11-30, accepted by the owner on sheet S-007, answer a; see D-017).** Line 8's
first-player share is recorded as missed: Light wins 41.2% of decisive top-level games at
the shipped start W, below the 42% floor (39.4% pooled over starts W, E and SE, interval
about 36.7 to 42.2). Draws and median length pass. Rules unchanged; a later rules update
may revisit it.

**A-3 (2026-12-01, approved by the owner, G-018).** Phase P9 is added to the phase map
after P8, for the fixes from the two outside reviews kept in `.mandatum/reviews/`
(`phases/P9-review-fixes.md`).

Revised before approval on 2026-11-30 to the owner's answers, at the owner's condition:
size M; one ruleset (the moving lamp) chosen now, no three prototypes; premium 2.5D
rendering, not real-time 3D, so no phone GPU spike; AI levels, tutorial and scroll-story
landing kept at the same polish bar; identity and LICENSE as above; no hexagons; the
owner runs the tutorial test (weaker, recorded); the name, the mark, the design plan,
the look-and-feel verdict and every step of publishing stay with the owner.
