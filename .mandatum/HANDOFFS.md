# Handoffs

Oldest first. STATUS.md holds only the current one.

## H-001 (archived 2026-11-30)

2026-11-30. The charter is revised to the owner's answers and approved (G-001, D-002); the
owner applied the config (G-002). D-003 supersedes D-001: 2.5D canvas, no Three.js. P0:
the rules are in `docs/rules.md`; the engine and AI are in `src/engine/` (`npm test`, 14
tests, Node 22.21 via `.nvmrc`); self-play runs with `node tools/selfplay.ts` (results in
`runs/`). Three tuning iterations are used (D-004). P0 waits on S-001 (lamp cadence).
Next: if the owner answers (a), set `lampStep: 'round'` and `lampStart: 6` as defaults,
update rules.md section 3, then close P0 with `/mandatum:verify`; if (b), the next change
(a swap rule) goes to the owner first. Meanwhile P1 (2.5D art pipeline) is unblocked;
write its phase doc. Blender is not installed, so choosing the baking tool is P1's first
task, and any third-party renderer needs a RIGHTS check. Nothing has left this machine.
Run commands with `export PATH=~/.nvm/versions/node/v22.21.0/bin:$PATH` (the default
node is v15), and pass flags explicitly: zsh does not split variables.

## H-002 (archived 2026-11-30)

2026-11-30: Charter revised to the owner's answers and approved (G-001, D-002); G-002 confirmed. D-003: 2.5D canvas replaces Three.js. P0: rules draft, engine + AI + 14 tests, self-play harness, 3 tuning iterations (D-004), originality search and draft. P0 blocked on owner sheet S-001 (lamp cadence); P1 unblocked, phase doc not yet written. Committed locally as f0e39fe; nothing pushed. Check `npx vitest run && npx tsc --noEmit`: exit 0, last line "Duration  1.68s (tests 99%, import 1%)".

Next: if the owner answers S-001 (a), set `lampStep: 'round'` and `lampStart: 6` as
defaults, update rules.md section 3, then close P0 with `/mandatum:verify`. If (b), the
next change (a swap rule) goes to the owner first. Meanwhile write the P1 phase doc; P1's
first task is choosing the baking tool (Blender is not installed; any third-party
renderer needs a RIGHTS check). Use Node 22 with
`export PATH=~/.nvm/versions/node/v22.21.0/bin:$PATH` (the default is v15), and pass
self-play flags literally, since zsh does not split variables.

## H-003 (archived 2026-11-30)

2026-11-30: 2026-11-30: Owner answered S-001 (a); recorded in ledger and D-005. Engine defaults now lampStep 'round', lampStart 6 (W); rules.md sections 1, 3, 8 updated; 3 cadence tests added (17 total). Final proxies (journal 2026-11-30-p0-final-round-mode-proxies, 11 runs under runs/p0-final-round-w-*): balance passes at 8000 (47.2%, 3.5% draws, median 66) but doubled-budget gradient 62.75% at 8000; 4000 base fails median length (86-88); 2000 fails draws/length. Charter stop rule 'Rules, measured' applies (3 iterations used): P0 NOT closed, sheet S-002 to owner. P1 phase doc written, not started (held by stop rule). Next: on S-002 (a), fix base 4000, one iteration on game length (e.g. plyLimit 100 or Stone range 4), two seeds bal+grad, then verify and close P0; on (b), record acceptance and close P0; then P1 task 1 (in-project path tracer Spire render). Node 22 PATH as before. Check `npx vitest run && npx tsc --noEmit`: exit 0, last line "Duration  1.73s (tests 99%, import 1%)".

## H-004 (archived 2026-11-30)

2026-11-30: Owner answered S-002 (a). D-006 fixed the one change before any run (Stone range 3 to 4, base 4000, four runs s91-s94, each must pass). Result FAIL: medians 86/88 (bar 80), gradient 64.5%/66.0%. Engine default unchanged (range 3). Journal 2026-11-30-p0-final-iteration-stone-range4; runs/p0-final-range4-*. Per owner, stopped: sheet S-003 puts b (adopt at 8000, accept by-ply gradient; recommended) and c (drop) back. P0 blocked, P1 not started. Next: on S-003 b, record acceptance in the charter proxy line via owner, close P0, start P1 task 1; on c, reopen seed choice. Node 22: export PATH=~/.nvm/versions/node/v22.21.0/bin:$PATH. Check `npx vitest run && npx tsc --noEmit`: exit 0, last line "Duration  1.71s (tests 99%, import 1%)".

## H-005 (archived 2026-11-30)

2026-11-30: Owner answered S-003 (b): P0 done (D-007; charter amendment pending G-003). P1 done: in-project path tracer (D-008), bake byte-identical, compositor spike, shadows 0 mismatches at 8 stations, phone profile median 8.3 ms p95 9.8 ms, Lighthouse spike 100/97/96 (journal p1-art-pipeline-spike). P2 gated on sheet S-004: Duskline recommended (Lampfall alternate, honorific of Cheikh Ibrahima Fall), mark docs/design/mark.svg, plan docs/design.md, local page docs/design/plan.html; fonts RIGHTS G-006; refuter review fixed (journal p2-review-fixes). G-004: P1 evidence runs/p1-frame-times.json and runs/p1-shadows overwritten in working tree by a re-measure (INCIDENTS), left uncommitted; originals in 52d3213. measure.ts now needs --label and refuses overwrites. Next: P3 (unblocked) phase doc and work; on S-004 answers, record owner words in ledger, then P4. Node 22: export PATH=~/.nvm/versions/node/v22.21.0/bin:$PATH. Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: exit 0, last line "CONTRAST PASS (and every UI colour at least 24 from Hivzz text colours)".

## H-006 (archived 2026-11-30)

2026-11-30: Paused mid-session while two background jobs run: P3 balance runs/p3-balance-beacon-s323.json (400 Beacon games, D-010 bars) and the final P4 bake into public/art-p4 (ash, p4 pieces; felt board to scratchpad). P2 done (c4dee25). P3: engine correctness committed (c6338ad, journal p3-engine-correctness); new search 81% v P0 (s301); levels Candle/Lantern/Beacon (D-010); ladder s321 Lantern 98.25%, s322 Beacon 90%, both pass, not yet journaled; speed (tools/ai/speed.ts) not run, needs idle CPU. P4 uncommitted: tracer grain/light pool/carved pieces (p4 set only; P1 set byte-identity NOT yet re-verified), mark variant, src/ui (board, app, worker, sound), play/index.html, vite.site.config.ts, tools/e2e/game.ts, tools/bake/webp.ts: written and typechecked, NOT built or run. Next: journal ladder+balance, speed run, close P3, commit; then webp, build:site, e2e. Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: exit 0, last line "CONTRAST PASS (and every UI colour at least 24 from Hivzz text colours)".
