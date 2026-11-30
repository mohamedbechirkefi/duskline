# Decisions: Original browser strategy game

Append-only. An entry is never edited after the session that wrote it; a later decision
supersedes it by id. Add entries with `mandatum decision "<title>"` so two sessions never
take the same id.

## D-001: Stack: TypeScript, Vite, Three.js, Vitest, Playwright (provisional until the P1 measurement) (2026-11-30)

- **Context:** The bar is a real 3D tabletop (Hivzz). The site must be static, fast on a phone, and have a tested engine separate from the UI, with the AI in a worker.
- **Decision:** Status: pending until P1. TypeScript throughout. A pure-TS engine in `src/engine/`. Three.js for the table, loaded after the largest contentful paint. Vite for multi-page static builds (landing and `/play/`). Vitest for the engine, Playwright for screenshots and browser assertions.
- **Why (alternatives rejected):** Babylon.js was rejected because it is heavier on first load, for no feature this project needs. A 2.5D approach (baked renders on a 2D canvas, or SVG) is lighter and safer on phones, but motion and lighting are less tactile. It is kept as the measured fallback named in the stop rules. A game framework (Phaser and the like) was rejected because it adds no value to a board game and would fight a custom 3D renderer.
- **Consequences:** P1 must show that the Three.js scene, with its final lighting, meets lines 12a to 12d. If it does not, this decision is superseded.
- **Gate and authority:** none (my choice, reversible until P4)
- **Links:** CHARTER.md, Constraints; stop rule "Rendering" 

## D-002: Approve the charter, revised to the owner's answers (2026-11-30)

- **Context:** The owner approved the charter (G-001) on condition that it first be revised to their answers to Q1 to Q4 and their scope notes.
- **Decision:** Charter revised (size M; the moving lamp as the one ruleset; premium 2.5D, no real-time 3D, no phone GPU spike and no owner's-phone gate; identity kefimohamedbechir@gmail.com and LICENSE holder Mohamed Bechir Kefi; no hexagons; owner runs the tutorial test, recorded as weaker; P0 owner rules gate and P1 owner phone gate removed) and marked `Status: approved (2026-11-30)`.
- **Why (alternatives rejected):** The owner's explicit instruction. Keeping an owner's-phone frame-rate check was rejected because the owner removed the phone GPU spike and listed what stays with them, and that check was not on the list.
- **Consequences:** P0 is now a one-ruleset spike. Line 12d is gone; 12c is tightened (median 20 ms, p95 33 ms) because a 2D canvas should do better than the 3D target. The charter's line-11 wording still says "camera" (a hook stopped a post-approval wording fix; it reads as the 2.5D view and needs no change).
- **Gate and authority:** OWNER, G-001, owner's words in STATUS.md.
- **Links:** CHARTER.md; STATUS.md G-001.

## D-003: Supersede D-001: premium 2.5D on a 2D canvas, no Three.js (2026-11-30)

- **Context:** D-001 chose Three.js for a real-time 3D table. The owner chose premium 2.5D (baked lighting, real depth, physical motion) instead.
- **Decision:** No Three.js and no WebGL scene in the browser. Pieces and table are rendered offline with real lighting and baked into images; the client composites them on a 2D canvas with depth sorting, cast and contact shadows and spring motion. The offline baking tool is chosen in P1 (candidates: Blender Cycles if installed, or a path tracer run in headless Chromium at build time), subject to RIGHTS for any third-party code or assets.
- **Why (alternatives rejected):** Real-time 3D: rejected by the owner. SVG-only: cannot carry baked lighting at the bar. A WebGL sprite renderer: possible later if canvas 2D misses line 12c, not before measuring.
- **Consequences:** Supersedes D-001. The lamp's shadows must be drawn at runtime (they move every turn), so piece art is baked unlit-shadow plus a runtime shadow layer; P1 proves this looks right.
- **Gate and authority:** none (owner chose 2.5D; the tooling is my choice).
- **Links:** D-001; CHARTER.md Definitions, Constraints.

## D-004: Rules tunables after P0 iterations 0 to 2; lamp cadence put to the owner (2026-11-30)

- **Context:** P0 iteration 0 found a first-player edge (about 59 to 60% pooled). Iteration 1 found the parity lock (8 stations, one step per move: each player always moves under the same parity of station) and that balance in that mode depends on search depth. Iteration 2 measured one step per round, balanced at two depths.
- **Decision:** Shadows combine by sum. Army, board, ranges and the 120-ply height tiebreak unchanged. Engine default: one step per move, start SW (the literal seed, balanced at 8000 nodes) until the owner answers S-001; the engine keeps both cadences (`lampStep`). Recommendation to the owner: one step per round, start W.
- **Why (alternatives rejected):** Max vs sum: no measurable difference in balance or gradient; sum lets small pieces combine against the Spire, which gives more attacking plans. Deciding the cadence myself was rejected: it reinterprets the owner's seed wording ("one step each turn"), and P0 may tune details, not the seed. A swap rule was not tried: round mode needs none so far.
- **Consequences:** P0 cannot close until S-001 is answered. Three tuning iterations are used; if the owner picks per-move, the next change (a swap rule) goes to the owner with the numbers, per the charter stop rule. P1 is unblocked (piece shapes are the same in both modes).
- **Gate and authority:** owner (seed interpretation), sheet S-001.
- **Links:** journal 2026-11-30-p0-proxies-iteration-0, 2026-11-30-p0-proxies-iterations-1-2; docs/rules.md section 8; .mandatum/sheets/S-001-lamp-cadence.md.

## D-005: Lamp cadence: one step per round, start W (owner answer to S-001) (2026-11-30)

- **Context:** D-004 left the cadence to the owner. Owner's words: "My answer to S-001: the lamp steps once per round (option a), so both players move under the same lamp. Close P0 and go on."
- **Decision:** Engine defaults `lampStep: 'round'`, `lampStart: 6` (W). The per-move mode stays in the engine as an option, not the default. Supersedes D-004's engine default; D-004's other tunables (sum, 7x7, army, 120-ply height tiebreak) stand.
- **Why (alternatives rejected):** Per-move (b) locks each side to one parity of station and fell below the 42% floor at depth 3; the owner chose (a).
- **Consequences:** docs/rules.md sections 1, 3 and 8 updated; "turn" in the seed reads as a round. P0 can close once the doubled-budget gradient is measured in round mode (only depth 3 vs 2 had been measured there).
- **Gate and authority:** owner, sheet S-001, answer (a).
- **Links:** .mandatum/sheets/S-001-lamp-cadence.md; D-004; tests/engine.test.ts "lamp cadence"; docs/rules.md.

## D-006: P0 final iteration (S-002 a): Stone range 3 to 4 at fixed 4000-node base, fixed before any run (2026-11-30)

- **Context:** Owner answered S-002 with (a): "One last tuning round at the 4000 budget, with the change fixed in writing before any run and only aimed at shortening games. If it passes on two runs, close P0 and continue into P1. If it does not, stop and bring me options b and c again." At 4000 nodes the median is 88 / 86 plies; 54 / 38 games of 200 reach the 120-ply limit; quartiles 68-88-120 and 63-86-109 (runs s78, s79).
- **Decision:** The single change is Stone range 3 -> 4 (`range: [0, 4, 2, 1]`). Nothing else changes (sum, 7x7, army, Pillar 2, Spire 1, round cadence, start W, 120-ply height tiebreak, noise 0.3). Base fixed at 4000 nodes. Runs, all with this change and new seeds: balance 4000 v 4000 seeds 91 and 92; gradient 8000 v 4000 seeds 93 and 94; 200 games each. Pass means every one of the four runs meets its bars: balance runs Light 42-58% of decisive, draws at most 15%, median 20-80 plies; gradient runs 8000 scores at least 65%. Any miss in any run is a fail: no reruns, no second change, P0 stays open and S-002 b and c go back to the owner.
- **Why (alternatives rejected):** A lower move limit (100) was rejected: the median sits at 86-88, below 100, so truncating longer games would barely move it, and a limit at or near 80 would meet the bar by definition rather than by shorter play. Stone range 4 attacks the cause (slow, passive approach with short pieces) and is a detail tunable, not the seed. Requiring each run to pass, not pooled, is the stricter reading of "passes on two runs".
- **Consequences:** On pass: rules.md sections 2 and 8 and the engine default change to range 4 for Stone, P0 closes, P1 starts. On fail: engine default stays range 3, P0 stays blocked, options b and c to the owner.
- **Gate and authority:** owner, sheet S-002, answer (a).
- **Links:** .mandatum/sheets/S-002-rules-stop-rule.md; D-004; D-005; journal 2026-11-30-p0-final-round-mode-proxies.
- **Outcome (recorded after the runs):** FAIL. Medians 86 and 88 (bar 80); gradient 64.5% and 66.0% (s93 under 65). Engine default stays range 3. Journal 2026-11-30-p0-final-iteration-stone-range4; options b and c to the owner on sheet S-003.

## D-007: Adopt the moving-lamp rules at base 8000 nodes; by-ply gradient accepted in place of doubled-node bar (owner answer to S-003) (2026-11-30)

- **Context:** The last tuning round (D-006) failed. Owner's words: "My answer to S-003: option b. Keep the current rules at the 8000-node base and accept the one-extra-ply gradient (95.5%) in place of the doubled-node bar, which stays recorded as missed at 62.75%. Close P0 and continue into P1 and beyond. Bring me the name, the mark and the design plan when they are ready for my decision."
- **Decision:** Final P0 rules are the engine defaults at commit 731ea78: 7x7, 4 Stone / 2 Pillar / 1 Spire, range 4 - height (Stone 3), shadows combine by sum, lamp steps once per round starting W, 120-ply limit with height tiebreak. Base proxy budget 8000 nodes. The skill-gradient proxy is met by one extra ply (depth 3 vs depth 2: 95.5%). The doubled-node bar stays recorded as missed (16000 vs 8000: 62.75% pooled, s72/s73).
- **Why (alternatives rejected):** (c) drop the lamp: rejected by the owner. More tuning: the owner closed it after D-006.
- **Consequences:** P0 done. P1 and P3 start. The charter's line-6 ladder bar (adjacent levels at least 65%) is untouched by this decision: P3 must still meet it, and levels can differ by depth, which is where the gradient was measured. Charter amendment A-1 records the acceptance on the stop-rule proxy line.
- **Gate and authority:** owner, sheet S-003, answer (b).
- **Links:** .mandatum/sheets/S-003-rules-adopt-or-drop.md; D-004 to D-006; journal 2026-11-30-p0-final-round-mode-proxies, 2026-11-30-p0-proxies-iterations-1-2.

## D-008: P1 baking tool: in-project SDF path tracer (candidate a), not Blender (2026-11-30)

- **Context:** P1 task 1. Candidates: (a) a path tracer written here in TypeScript; (b) Blender Cycles (not installed, a download outside npm, GPL program, needs a RIGHTS answer).
- **Decision:** (a). `tools/bake/tracer.ts`: SDF ray marching over rounded cylinders, cones and boxes; one soft disc key light, a sky term, one diffuse bounce, GGX specular, a per-sample clamp; per-pixel seeded RNG so output does not depend on worker count. Test render `runs/p1-test-spire.png`: 512x512, 256 samples per pixel, 9.98 s on 10 workers, 91,529 bytes. Contact shadows are baked as ambient occlusion only; the lamp's cast shadow is drawn at runtime.
- **Why (alternatives rejected):** (b) costs a RIGHTS gate and a large outside download for shapes this simple; (a) renders a soft-lit, bounce-lit piece in seconds with no third-party code. Its limits: no textures, no subsurface, no caustics; materials are albedo plus roughness. If P2's material plan needs more, the tracer is extended or (b) goes to the owner as RIGHTS.
- **Consequences:** No RIGHTS request for Blender (never asked, not needed). `npm run bake` regenerates the set.
- **Gate and authority:** none.
- **Links:** runs/p1-test-spire.png; tools/bake/; phases/P1-art-pipeline-spike.md task 1.

## D-009: Identity: Duskline, mark with halo fixed, design plan approved with a build-time push (owner answer to S-004) (2026-11-30)

- **Context:** Sheet S-004. Owner's words: "A1. The name is Duskline. A2. Approve the mark, but fix the lamp's halo so it no longer reads brown over the ink tile. A3. Approve the design plan, and push it further at build time: a tactile table surface (a real wood or felt grain under the board, not a flat blue), deeper soft shadows and specular highlights on the pieces, a lamp with a real warm glow, and a more playful, characterful mark, closer to the warmth of my Hivzz project, without copying it." Fonts G-006 yes.
- **Decision:** The name is Duskline (repository and path `duskline`). The mark stays as approved with the halo redrawn (A2, done in P2). The A3 push is carried into the plan as binding build requirements for P4 and P6: (1) a textured table surface under the board, baked with procedural grain, replacing "Table: night, not rendered"; (2) deeper soft contact and cast shadows and visible specular highlights on pieces; (3) the lamp drawn with a warm additive glow that lights the board near it; (4) a more characterful redraw of the mark, offered beside the approved one for the owner's look-and-feel verdict, since the mark is the owner's decision and A2 already approved one.
- **Why (alternatives rejected):** Replacing the approved mark outright with a new drawing would decide for the owner something they kept. Wood: walnut, espresso and honey tones are banned (Hivzz), so a wood surface must be a different species and tone; this choice is proved by captures in P4 and put to the owner with the verdict, not settled here.
- **Consequences:** P2 closes once the halo fix and fonts are done. P4 and P6 build to the amended plan; the table surface and the mark variant come to the owner with the look-and-feel verdict (P7, or earlier as captures).
- **Gate and authority:** owner, OWNER gate G-005 and RIGHTS gate G-006, sheet S-004.
- **Links:** .mandatum/sheets/S-004-name-mark-plan.md; docs/design.md; docs/design/mark.svg.

## D-010: AI levels Candle, Lantern, Beacon and the formal P3 runs, fixed before running (2026-11-30)

- **Context:** P3 search (transposition table, killer and history ordering, null-window root with exact noise band) scores 81% against the frozen P0 search at 8000 nodes (runs/p3-noregress-p3v-p0-8000-s301.json, 200 games). Pilots of 40 games: 24k v 600k nodes, 600k scores 92.5% (s311); depth-2 noise-1.0 v 24k, 24k scores 100% (s312). Speed at about 1M nodes/s in Node on this Mac.
- **Decision:** Levels in `LEVELS`: Candle {nodes 8000, maxDepth 2, noise 1.0}; Lantern {nodes 24000, noise 0.3}; Beacon {nodes 600000, noise 0.3}. Formal runs, seeds fixed now: ladder Candle v Lantern 200 games seed 321; ladder Lantern v Beacon 200 games seed 322; balance Beacon v Beacon 400 games seed 323. Bars (charter 6 and 8): stronger level at least 65% with draws as half and at least 150 decisive; balance Light 42-58% of decisive, draws at most 15%, median 20-80 plies. Speed: Beacon time per move over at least 200 positions from the balance run, p95 at most 2.0 s desktop and 5.0 s on the phone profile. A miss is reported as a miss; any change of level values is a new decision before a new run.
- **Why (alternatives rejected):** Names follow the light theme (a level is how much light you play with). Beacon's 600k nodes leaves room under the phone bar (about 0.6 s desktop, x4 throttled about 2.4 s) rather than spending it all. A fourth, weaker level was not added: the charter asks for three, and Candle already loses every pilot game to Lantern; whether Candle is gentle enough for a first game is a play-feel question for P5 and the owner.
- **Consequences:** Ladder and balance logs go to runs/p3-*.json; journal p3-ladder-balance.
- **Gate and authority:** none.
- **Links:** phases/P3-engine-ai.md tasks 4 to 7; runs/p3-pilot-*.json.

## D-011: Balance tunable: two lamp-start candidates fixed before any run (owner answer to S-005 A1) (2026-11-30)

- **Context:** Sheet S-005: Beacon v Beacon s323 gave Light 41.16% of decisive games against the 42% floor (lamp start W, so Light's first round is played under NW, shadows pointing SE, toward Light's own side). Owner's words: "S-005 A1: option a. Change only where the lamp starts. Fix the two candidate stations in writing before any run, run 400 Beacon games for each, and adopt one only if it passes every bar. If neither passes, come back to me."
- **Decision:** The only change is `lampStart`. Candidates, fixed now: **C1 = start E (index 2)**, so Light's first round is under SE (shadows NW) and rounds 1 to 3 run SE, S, SW, all casting toward Dusk; **C2 = start SE (index 3)**, first round under S (shadows N), rounds 1 to 3 S, SW, W. Rule used to pick them, also fixed now: Light's first move must be under a station whose shadows fall toward Dusk's side (SE, S or SW), ranked by how many of the first three rounds cast toward Dusk (E: 3, SE: 2, S: 1). Runs: `node tools/selfplay.ts --games 400 --level-a Beacon --level-b Beacon --lamp 2 --seed 331 --out runs/p3-balance-beacon-lampE-s331.json` and the same with `--lamp 3 --seed 332 --out runs/p3-balance-beacon-lampSE-s332.json`; every other setting as s323. Bars as D-010 line 8: Light 42 to 58% of decisive, draws at most 15%, median 20 to 80 plies. A candidate is adopted only if it passes all three; if both pass, the one with Light's share closer to 50% is adopted (tiebreak fixed now). If neither passes, `lampStart` stays W and the numbers go back to the owner. Both runs are reported whatever the outcome; no third station and no rerun.
- **Why (alternatives rejected):** Start S (first round SW) also casts toward Dusk first but has only one such round of the first three; starts with Light's first shadows pointing south were excluded by the sheet's wording. Swap rule (b) and accepting the miss (c) were declined by the owner.
- **Consequences:** On adoption: `DEFAULT_RULES.lampStart`, rules.md sections 1 and 8, tests and the UI lamp start change together, and P3 line 8 is re-checked. Two tries raise the chance of a lucky pass; this is stated in the journal.
- **Gate and authority:** owner, sheet S-005 answer A1 (a).
- **Links:** .mandatum/sheets/S-005-balance-at-top-level.md; runs/p3-balance-beacon-s323.json; D-010.

## D-012: Mark: playful variant as main mark, approved mark for favicon 16-32 px; table limed ash (owner answers) (2026-11-30)

- **Context:** Part C of S-005 listed the shipped defaults (approved mark in product, limed ash table) with the variant and the felt offered. Owner's words: "Mark: use the playful variant (hanging lantern, the Spire as a game piece, a Stone caught in its shadow) as the main mark, and keep the crisper approved mark for the favicon at 16 to 32 px. Table: limed ash wood."
- **Decision:** `docs/design/mark-variant.svg` becomes the main mark (header, landing, social image) as `public/mark.svg`; the approved mark with the fixed halo is kept as `public/favicon.svg` and used for every `rel="icon"` and any rendering at 16 to 32 px. The table is limed ash; the felt option is dropped from the build.
- **Why (alternatives rejected):** Owner's choice. These are choices of assets, not the look-and-feel verdict, which stays with the owner at P7.
- **Consequences:** play/index.html header switches to the main mark; favicon link points at favicon.svg; docs/design.md records both roles.
- **Gate and authority:** owner (choices kept under G-005).
- **Links:** docs/design/mark.svg; docs/design/mark-variant.svg; docs/design/captures/mark-variant-compare.png.

## D-013: S-005 lamp-start candidates both fail; lampStart stays W; back to the owner (S-006) (2026-11-30)

- **Context:** D-011 fixed candidates E and SE before any run. Results (journal p3-lamp-start-candidates): E 39.10% (s331), SE 38.04% (s332), against the 42% floor; draws and median length pass in both.
- **Decision:** Neither is adopted. `DEFAULT_RULES.lampStart` stays W (6). P3 line 8 stays open. The numbers go to the owner on sheet S-006, as the owner instructed ("If neither passes, come back to me").
- **Why (alternatives rejected):** A third station or a rerun was ruled out in D-011 before the runs; both would be tuning on seen results.
- **Consequences:** P3 blocked on S-006. P6 can start: its beats take the lamp start from `DEFAULT_RULES`, which is unchanged, and a swap rule would not change any landing beat's position.
- **Gate and authority:** owner, S-005 A1 (a).
- **Links:** runs/p3-balance-beacon-lampE-s331.json; runs/p3-balance-beacon-lampSE-s332.json; .mandatum/sheets/S-006-balance-after-lamp-start.md.

## D-014: Revise P6: reduced-motion check spans beats 1 to 3 (2026-11-30)

- **Context:** P6 task 1 (written after the refuter review) required beats 2 and 3 to have different stations. By the rules they cannot: beat 2 is the lamp's step, beat 3 is Light's move under that same station (lampStep 'round', S-001).
- **Decision:** The reduced-motion check (task 4) scrolls from beat 1 to beat 3, across the lamp's step and the piece's move; tests/beats.test.ts (c) asserts beats 1 and 3 differ in station and beat 3's piece changes cell. Decided before any page or reduced-motion test exists.
- **Why (alternatives rejected):** Inventing a lamp step between beats 2 and 3 would show a sequence the engine never plays (invariant 1).
- **Consequences:** None beyond the test's scroll range.
- **Gate and authority:** none.
- **Links:** .mandatum/phases/P6-landing.md tasks 1 and 4; src/site/beats.ts.

## D-015: S-006 A1 (swap rule) not executed: it cannot raise the first player's share; back to the owner (S-007) (2026-11-30)

- **Context:** The owner chose S-006 A1 (a), the swap rule, on my recommendation, which said it was "the standard fix for a first- or second-move edge". That was wrong. The measured edge belongs to the second player: Light (first player) wins 41.2% of decisive Beacon games at W, 39.4% pooled over three starts. Under a swap rule Dusk swaps only when Light's opening is better for Light than Dusk's side is for Dusk. If Dusk is ahead, a rational Dusk never swaps and Light stays at 41%; if Dusk swaps, it gives up the better side. Either way the first player's share can only stay the same or fall. The swap rule caps a first-player edge; it cannot correct a second-player edge.
- **Decision:** The swap rule is not built and the 400-game run is not made. P3 stays blocked on line 8 only. The question goes back to the owner on sheet S-007 with the error stated and corrected options.
- **Why (alternatives rejected):** Running it as answered was rejected: the expected result is a fail, about two hours spent to show it. A pass is possible only if Beacon misjudged the swap and handed itself the weaker side, which would count as a pass but would say nothing about balance between good players. The owner asked to be told on a fail; telling them before the run costs them nothing and saves the run. If the owner still wants the run, S-007 (c) does it with the swap rate and colour share reported.
- **Consequences:** No change to the rules, engine, tutorial or landing. Incident logged (wrong reasoning in a recommendation the owner acted on).
- **Gate and authority:** owner, S-006 A1, answer withheld from execution pending S-007.
- **Links:** .mandatum/sheets/S-006-balance-after-lamp-start.md; .mandatum/sheets/S-007-balance-swap-rule-cannot-help.md; D-013.

## D-016: Share restores the charter's image of the final board (P4 had narrowed it to text) (2026-11-30)

- **Context:** Charter Scope line 123 and the Share row of the assumptions table ask for "a link, and an image of the final board made in the browser". P4 task text (P4-game-client.md:43) built share as text only, with no amendment. The P7 refuter found it (finding 2).
- **Decision:** Share makes a PNG from the board canvas in the browser and hands it over with the link through the Web Share API (`files`) where the browser allows it. Otherwise it copies the link and downloads `duskline.png`. Closing the share sheet (AbortError) does nothing more. No server, and no position in the URL.
- **Why (alternatives rejected):** Asking the owner to amend the charter down to text only was rejected: the charter is clear, and the image costs about 20 lines with no new dependency or request.
- **Consequences:** e2e test p7 checks that one image/png over 10 kB and the link are handed over. P4's text-only narrowing is superseded.
- **Gate and authority:** none (it restores charter scope).
- **Links:** src/ui/app.ts share handler; tools/e2e/game.ts p7Review; journal p7-quality round 2.

## D-017: S-007 A1 (a): balance miss accepted and recorded; P3 closes with line 8 missed (2026-11-30)

- **Context:** Charter line 8 asks the first player to win 42% to 58% of decisive top-level games. Light wins 41.16% at the shipped start W (runs/p3-balance-beacon-s323.json), 39.10% at E (s331), 38.04% at SE (s332); pooled 39.4%, interval about 36.7 to 42.2. Draws and median length pass. A swap rule cannot help a second-player edge (D-015).
- **Decision:** Owner, S-007: "S-007 A1: option a. Accept the miss and record it: the first player wins 41.2% at the shipped start W, below the 42% floor (pooled 39.4%). Close P3." P3 is done with line 8's first-player share recorded as missed. Rules unchanged (start W).
- **Why (alternatives rejected):** (b) a pie rule over the start needs a start that favours Light; three tried all favour Dusk, five runs of up to 3 h each for a likely negative. (c) the swap rule: expected fail.
- **Consequences:** The README and release notes state the miss with its numbers. A charter Amendments line for it is an OWNER write (G-011), as A-1 was. Reversible later by a rules update.
- **Gate and authority:** owner, S-007 A1 (a).
- **Links:** .mandatum/sheets/S-007-balance-swap-rule-cannot-help.md; D-013; D-015.

## D-018: S-008: line-15 verdict yes; both visual points fixed (phone spacing, crisp header mark); G-009 approved (2026-11-30)

- **Context:** S-008 put the line-15 verdict, two open visual points and G-009 (unused P1/P2 art in the build) to the owner.
- **Decision:** Owner: "S-008 A1: yes, the look and feel meets the bar. Ship it." "S-008 A2: I did not choose to keep the two visual points, so fix them: reduce the empty space above and below the board on the phone, and use a header mark that stays readable at 32 px (the crisper mark at small sizes is fine)." "G-009: yes, leave the unused art out of the build, then redo the measurements and screenshots once." So: the site build leaves out art/ and art-p2/; the phone game layout loses most of the empty band above and below the board; the 32 px header uses the crisper mark (the playful mark stays where it is shown large). Then one round of P7 tasks 3 to 5 on the new build.
- **Why (alternatives rejected):** Owner's choice. The "Ship it" is read as the line-15 verdict for the build with these fixes; it does not cover any publishing step, each of which stays at its own gate.
- **Consequences:** P7 closes after the re-measure passes. P8 starts; every push, repository creation, Pages setting and visibility change stops at PUBLIC for the owner.
- **Gate and authority:** owner, S-008 A1, A2; G-009 (DESTRUCTIVE, build output only).
- **Links:** .mandatum/sheets/S-008-look-and-feel-verdict.md; .mandatum/phases/P7-quality-pass.md.

## D-019: S-009: repository duskline; full history published after the owner's path scrub; record commit IDs remapped (2026-11-30)

- **Context:** S-009 asked for the repository name (A1), what goes public (A2) and the three PUBLIC gates G-012 to G-014. The release check failed on the owner's e-mail in the records and on a home-directory path in charter line 145, present in every commit.
- **Decision:** Owner: "A1: the repository is mohamedbechirkefi/duskline." "A2: publish the full history with the records, with the local folder path removed. I did that myself: I rewrote every commit to replace the path in .mandatum/CHARTER.md with "(a separate private project)", so the commit IDs changed. The old-to-new map is .mandatum/sheets/scrub-commit-map.md. Update the commit IDs the records cite (journal, decisions, status, sheets, README) to the new ones before publishing. The branch backup-before-scrub keeps the original history locally; never push it." "G-011: done." "G-012, G-013, G-014: approved" with one-time standing grants S-001 to S-003. So: every 7-character old ID in tracked files (records, phase docs, the build-commit header of five runs/p7-*-log*.txt files and one source comment in tools/ai/ai-p0.ts) is replaced by its new ID from the map; then release check, then the three commands in order, each alone.
- **Why (alternatives rejected):** Owner's choice; it combines S-009 A2 (a) with the path removed from history, which neither (a) nor (b) did.
- **Consequences:** Checked before the remap: the map's 38 pairs match `git log` of backup-before-scrub and main line for line with identical subjects; `git diff backup-before-scrub main` touches only the charter line; no commit on main contains the path. Commit messages are not rewritten again, so subjects such as "P7 round 3 on b015f26" still name old IDs; the records are the place to resolve them, through the map (published with the records). backup-before-scrub is never pushed; only `main:main` is.
- **Gate and authority:** owner, S-009 A1, A2; G-011 (OWNER); G-012 to G-014 (PUBLIC, grants S-001 to S-003).
- **Links:** .mandatum/sheets/S-009-release.md; .mandatum/sheets/scrub-commit-map.md; .mandatum/phases/P8-release.md.
