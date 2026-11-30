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
