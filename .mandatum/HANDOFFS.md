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

2026-11-30: Charter revised to the owner's answers and approved (G-001, D-002); G-002 confirmed. D-003: 2.5D canvas replaces Three.js. P0: rules draft, engine + AI + 14 tests, self-play harness, 3 tuning iterations (D-004), originality search and draft. P0 blocked on owner sheet S-001 (lamp cadence); P1 unblocked, phase doc not yet written. Committed locally as 7b30ed1; nothing pushed. Check `npx vitest run && npx tsc --noEmit`: exit 0, last line "Duration  1.68s (tests 99%, import 1%)".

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

2026-11-30: Owner answered S-003 (b): P0 done (D-007; charter amendment pending G-003). P1 done: in-project path tracer (D-008), bake byte-identical, compositor spike, shadows 0 mismatches at 8 stations, phone profile median 8.3 ms p95 9.8 ms, Lighthouse spike 100/97/96 (journal p1-art-pipeline-spike). P2 gated on sheet S-004: Duskline recommended (Lampfall alternate, honorific of Cheikh Ibrahima Fall), mark docs/design/mark.svg, plan docs/design.md, local page docs/design/plan.html; fonts RIGHTS G-006; refuter review fixed (journal p2-review-fixes). G-004: P1 evidence runs/p1-frame-times.json and runs/p1-shadows overwritten in working tree by a re-measure (INCIDENTS), left uncommitted; originals in 16d5bdc. measure.ts now needs --label and refuses overwrites. Next: P3 (unblocked) phase doc and work; on S-004 answers, record owner words in ledger, then P4. Node 22: export PATH=~/.nvm/versions/node/v22.21.0/bin:$PATH. Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: exit 0, last line "CONTRAST PASS (and every UI colour at least 24 from Hivzz text colours)".

## H-006 (archived 2026-11-30)

2026-11-30: Paused mid-session while two background jobs run: P3 balance runs/p3-balance-beacon-s323.json (400 Beacon games, D-010 bars) and the final P4 bake into public/art-p4 (ash, p4 pieces; felt board to scratchpad). P2 done (ac519ca). P3: engine correctness committed (b89f642, journal p3-engine-correctness); new search 81% v P0 (s301); levels Candle/Lantern/Beacon (D-010); ladder s321 Lantern 98.25%, s322 Beacon 90%, both pass, not yet journaled; speed (tools/ai/speed.ts) not run, needs idle CPU. P4 uncommitted: tracer grain/light pool/carved pieces (p4 set only; P1 set byte-identity NOT yet re-verified), mark variant, src/ui (board, app, worker, sound), play/index.html, vite.site.config.ts, tools/e2e/game.ts, tools/bake/webp.ts: written and typechecked, NOT built or run. Next: journal ladder+balance, speed run, close P3, commit; then webp, build:site, e2e. Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: exit 0, last line "CONTRAST PASS (and every UI colour at least 24 from Hivzz text colours)".

## H-007 (archived 2026-11-30)

2026-11-30: Owner's S-004 answers recorded; P2 done (ac519ca). P3: lines 4a-4d, 5, 6 pass (ladder 98.25% and 90%; Beacon p95 0.58 s desktop Chrome, 2.46 s phone 4x); line 8 misses the first-player floor (Light 41.16% of decisive, s323) with draws and length passing; P3 blocked on owner sheet S-005 (recommended: measure two lamp-start stations fixed in writing). P4 active: tracer push (ash table shipped, felt rendered), WebP board, game client at /play/, e2e tools/e2e/game.ts passes lines 3, 7, 10, 11 (game half) after a full build (npm run build:site first); mark variant offered. P4 next: 12c on final art (adapt tools/spike/measure.ts to /play/), screenshot script and two critique passes for line 13, phone spacing, shadow-depth legibility. Owner choices waiting for the verdict: table ash or felt, mark approved or variant. Node 22: export PATH=~/.nvm/versions/node/v22.21.0/bin:$PATH. Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: exit 0, last line "CONTRAST PASS (and every UI colour at least 24 from Hivzz text colours)".

2026-11-30 (paused for background work): S-005 owner answer recorded; D-011 fixed candidates E and SE before any run (0ae8fbc); E failed (39.10%, runs/p3-balance-beacon-lampE-s331.json); SE run s332 in progress, output runs/p3-balance-beacon-lampSE-s332.json. D-012: owner's mark swap and ash table done. P4: lamp rim and end sheet fixed, screenshots journaled. P5 tasks 1-5 done (295d697). P6 doc under refuter review. Next: read s332 against D-011 bars, journal, adopt or bring back to owner; fix P6 doc from review; idle-machine 12c and longtasks runs; one decision sheet for the owner (S-005 outcome, P5 timed run). Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: 57 passed last run.

2026-11-30 (closeout): S-005 answered and run: E 39.10%, SE 38.04%, both fail; lamp start stays W (D-013); S-006 to the owner (swap rule recommended, or accept the miss; plus the P5 timed run, G-007). P4 done (12c median 8.3 ms, p95 9.9 ms; line 7 pass). P5 tasks 1-5 done, gated on the owner's timed run. P6 done (journal p6-landing). G-008: the local vite preview on port 4178 is still running (stopping it by name was refused as DESTRUCTIVE). Next: P7 phase doc (Lighthouse on /play/, refuter review of the site, owner's look-and-feel verdict, line 14 check); move LEVELS out of ai.ts for the landing bundle. Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts && node tools/e2e/game.ts`.

## H-008 (archived 2026-11-30)

2026-11-30: S-005 run: E and SE fail, lamp start stays W (D-013), S-006 to owner; P4 done; P5 gated on owner's timed run; P6 done; G-008 preview server left running Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: exit 0, last line "CONTRAST PASS (and every UI colour at least 24 from Hivzz text colours)".

## H-009 (archived 2026-11-30)

2026-11-30: S-006 answered and recorded (G-007, G-008 closed; preview PID 24058 stopped); swap rule not built: it cannot fix a second-player edge (D-015, incident), S-007 to the owner; P5 done with line 9's person run NOT verified (owner); P7 active: round 1 passes on 6e70496, CSS fixes since, so round 2 owed after the site refuter review; G-009 (drop unused art from the build) pending; docs/screenshots hold uncommitted round-1 retakes, to be replaced by round 2 Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: exit 0, last line "CONTRAST PASS (and every UI colour at least 24 from Hivzz text colours)".

## H-010 (archived 2026-11-30)

2026-11-30: P7 gated on the owner's line-15 verdict (S-008, G-010) after round 2 on 081d517: Lighthouse 100/100/100 x6, 234/240 kB, frames 8.3/9.8 ms, full e2e incl. new p7 test PASS, 46 screenshots retaken and journaled, site refuter 15 findings (12 fixed, 1 open minor, G-009, S-008). P3 still waits on S-007. Nothing unblocked: P8 needs P7. Previews on 4179/4180 ran under harness time limits (4179 stopped; 4180 stops itself) Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts && node tools/quality/landing-graph.ts`: exit 0, last line "LANDING-GRAPH PASS: no search module in the landing graph".

## H-011 (archived 2026-12-01)

2026-11-30: P3 closed (S-007 a, D-017; charter A-2 is G-011). P7 closed: owner verdict yes, both visual points fixed and G-009 applied (D-018); round 3 on d55965e all bars pass (Lighthouse runs 7-9, 233,245/239,763 B, frames 8.3/9.8 ms, e2e PASS, 46 screenshots). P8 prepared: LICENSE, README (claims C-001 to C-011), Pages workflow, e2e --base live mode plus smoke test (full e2e PASS), clean clone npm test PASS. release-check FAILS on owner e-mail x6 and charter line 145 home path, owner's choice. P8 gated on S-009: A1 name, A2 what goes public, G-011 to G-014. Nothing pushed, no remote. Preview servers on 4181 and 4182 stop themselves (timeout). Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts && node tools/quality/landing-graph.ts`: exit 0, last line "LANDING-GRAPH PASS: no search module in the landing graph".

## H-012 (archived 2026-12-01)

2026-12-01: P8: S-009 answers recorded (D-019), cited commit IDs remapped to the scrubbed history (3db929d). Release check PASS. G-012 repo created public; G-013 Pages workflow on; G-014 push (use 2 after an HTTP 408 on use 1) put main at 3db929d on origin, matching local. First Pages run failed at npm ci: lockfile written by npm 11 is rejected by npm 10.9.4. Fix (npm 10 regenerated lockfile, +2 optional entries) verified in a clean clone at scratchpad/ci-3db929d, diff at scratchpad/lockfix.diff; applying was blocked by the FREEZE hook. Waiting on G-015 (apply) and G-016 (push, last S-003 use). Uncommitted: records and grants.json use counts. Check `npm test`: exit 0, last line "Duration  13.27s (tests 99%)".

## H-013 (archived 2026-12-01)

2026-12-01: P8 closed; every phase done. G-015: owner-applied lockfile verified identical to lockfix.diff, npm 10.9.4 ci 0, 62 tests, typecheck, build:site 0, committed a33d70d. G-016: pushed 3db929d..a33d70d (S-003 last use, now 0); remote head = local; Pages run 46535457950 success; live smoke, storage, line 3 PASS at https://mohamedbechirkefi.github.io/duskline/ (journal p8-live). This records commit is local only: pushing it needs a new owner answer. Open after release: tutorial two-minute bar untested on a person (G-007); desktop keys hint wraps at U undo; workflow actions on Node 20 (deprecation notice). Use Node 22.21.0 from nvm; default node is v15. Check `npm test`: exit 0, last line "Duration  13.02s (tests 99%)".
