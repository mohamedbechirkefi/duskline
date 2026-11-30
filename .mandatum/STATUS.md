# Status: Original browser strategy game

The single source of truth for where the work stands. A session that has only this file
and the repository must be able to continue. Last updated: 2026-11-30

## Phases

| Id | Phase | State | Exit criteria met | Doc |
| --- | --- | --- | --- | --- |
| P0 | Rules spike: exact moving-lamp rules, engine, self-play proxies, originality search | done (2026-11-30) | all five; gradient met by one extra ply (95.5%) as accepted by the owner (S-003 b, D-007); doubled-node bar recorded as missed (62.75%) | phases/P0-rules-spike.md |
| P1 | 2.5D art pipeline spike: baked lighting, canvas compositor, phone profile | done (2026-11-30) | all five: tracer D-008; bake byte-identical; shadows 0 mismatches at 8 stations; median 8.3 ms, p95 9.8 ms; tests pass | phases/P1-art-pipeline-spike.md |
| P2 | Identity and design plan | done (2026-11-30) | all three: Duskline chosen; mark approved, halo fixed; plan approved with build-time push (D-009); fonts G-006 yes | phases/P2-identity.md |
| P3 | Engine and AI to release quality | blocked(owner: S-006 balance) | 4a-4d, 5, 6 pass; 8: draws and median pass; Light share misses at every start tried: W 41.16% (s323), E 39.10% (s331), SE 38.04% (s332); pooled 39.4% (D-013) | phases/P3-engine-ai.md |
| P4 | Game client | done (2026-11-30) | all four: lines 7, 10, 11 (game) pass (tools/e2e/game.ts); 12c median 8.3 ms, p95 9.9 ms, shadows 0 mismatches (runs/p4-frames-final-headed.json); game screenshots and journal; owner chose mark and table (D-012) | phases/P4-game-client.md |
| P5 | Tutorial and rules reference | gated(OWNER: timed run, S-006 B1) | tasks 1-5 done: tutorial tests pass, scripted 66.6 s; tutorial e2e touch and keyboard pass; rules sheet test passes; screenshots journaled | phases/P5-tutorial.md |
| P6 | Landing site | done (2026-11-30) | all measurable criteria: beats tests 5 pass; landing e2e (beats, live lamp, shadows 0, links, line 3) and line 11 landing pass; Lighthouse mobile 91/100/100, 100/100/100 ×2; 229 KiB total; screenshots and journal p6-landing. Look and feel goes to P7 | phases/P6-landing.md |
| P7 | Quality pass and owner verdict | planned | none | |
| P8 | Release | planned | none | |

States: `planned`, `active`, `gated(<GATE>)`, `blocked(<reason>)`, `done`.
A phase is `done` only when every exit criterion in its doc holds and was checked.

## Gate ledger

| Id | Gate | Item | Status | Owner's words or decision |
| --- | --- | --- | --- | --- |
| G-001 | OWNER | Approve the charter | approved (2026-11-30) on condition of revision; revised and marked approved the same day | "G-001: I approve the charter on condition that you revise it to exactly these answers first. Record my words, revise it, mark it approved, and start building." Answers: "1. Scope: medium, not large. One ruleset, chosen now, no three prototypes. Render the table in premium 2.5D (baked lighting, real depth, physical motion), not real-time 3D, so there is no phone GPU spike. Keep the AI with difficulty levels, the tutorial and the scroll-story landing site, at the same polish bar. 2. Rules: build on the moving lamp (a light travels around the board one step each turn, pieces cast shadows away from it, enemy pieces left in your shadow are captured). Check it is original before you commit to it, and make it deep enough to replay. 3. Commits: keep kefimohamedbechir@gmail.com, the same as my other public repositories. LICENSE copyright: Mohamed Bechir Kefi. 4. No hexagons, so the game is clearly distinct from Hivzz. 5. Tutorial test: I will run the timed tutorial myself. Record that it is the weaker test." Also: "The name, the mark and the design plan, the look-and-feel verdict, and every step of publishing stay with me." |
| G-002 | OWNER | Write .mandatum/config.json: add RIGHTS=ask, freeze .mandatum/REQUEST.md, release branch main, release identity name mohamedbechirkefi (email after Q1) | done by the owner (2026-11-30); config checked and matches | "G-002: I applied the config.json settings myself (RIGHTS=ask, .mandatum/REQUEST.md frozen, release branch main, release identity mohamedbechirkefi with kefimohamedbechir@gmail.com)." |
| G-003 | OWNER | Charter amendment A-1: record S-003 (b) acceptance (by-ply gradient 95.5% in place of doubled-node bar, missed at 62.75%) under Amendments; text in D-007 | done by the owner (2026-11-30); committed with these records | "G-003: done. I wrote amendment A-1 into the charter myself (uncommitted in the working tree; commit it with the next records)." |
| G-004 | DESTRUCTIVE | Restore two P1 evidence paths from commit 52d3213 (runs/p1-frame-times.json and the runs/p1-shadows screenshots): a headless re-measure in this session wrote over them; the committed originals are intact; until answered the working copies stay modified and uncommitted | done by the owner (2026-11-30); `git diff 52d3213` on both paths is empty | "G-004: done. I restored runs/p1-frame-times.json and runs/p1-shadows/ from commit 52d3213 myself." |
| G-005 | OWNER | P2: approve the name (Duskline recommended, Lampfall alternate), the mark (docs/design/mark.svg) and the design plan (docs/design.md); sheet S-004 | approved with conditions (2026-11-30); D-009 | "A1. The name is Duskline. A2. Approve the mark, but fix the lamp's halo so it no longer reads brown over the ink tile. A3. Approve the design plan, and push it further at build time: a tactile table surface (a real wood or felt grain under the board, not a flat blue), deeper soft shadows and specular highlights on the pieces, a lamp with a real warm glow, and a more playful, characterful mark, closer to the warmth of my Hivzz project, without copying it." Also: "The look-and-feel verdict and every step of publishing stay with me." |
| G-006 | RIGHTS | Bundle two OFL-1.1 fonts in the product, self-hosted, Latin subset: Fredoka 500/600 (@fontsource/fredoka 5.3.0) and Martian Mono 400 (@fontsource/martian-mono 5.3.0), each listed in THIRD_PARTY.md with its licence; sheet S-004 | approved (2026-11-30) | "G-006: yes, bundle Fredoka and Martian Mono (SIL OFL 1.1), self-hosted and listed in THIRD_PARTY.md." |
| G-007 | OWNER | P5: the owner's timed tutorial run (charter line 9), sheet S-006 B1 | pending (2026-11-30) | |
| G-008 | DESTRUCTIVE | Stop the local vite preview server this session started on 127.0.0.1:4178 (for Lighthouse); left running until you stop it or allow it | pending (2026-11-30) | |

A gated phase is parked, not the session. Record the owner's answer in their own words.

## Open questions for the owner

Q1 to Q4 were answered on 2026-11-30 (owner's words under G-001): Q1 (b) the Gmail
address, LICENSE "Mohamed Bechir Kefi"; Q2 (b) the moving lamp; Q3 (a) no hexagons;
Q4 (b) the owner runs the tutorial test, weaker.

Q5 / S-001 (lamp cadence) answered 2026-11-30: "My answer to S-001: the lamp steps once
per round (option a), so both players move under the same lamp. Close P0 and go on." (D-005)

- Q6 / S-002 answered 2026-11-30: "My answer to S-002: option a. One last tuning round at
  the 4000 budget, with the change fixed in writing before any run and only aimed at
  shortening games. If it passes on two runs, close P0 and continue into P1. If it does
  not, stop and bring me options b and c again." Done (D-006): Stone range 4 failed.
- Q7 / S-003 answered 2026-11-30: "My answer to S-003: option b. Keep the current rules at
  the 8000-node base and accept the one-extra-ply gradient (95.5%) in place of the
  doubled-node bar, which stays recorded as missed at 62.75%. Close P0 and continue into P1
  and beyond. Bring me the name, the mark and the design plan when they are ready for my
  decision." Done (D-007). The charter Amendments line for this is pending as G-003 (the
  hook stopped the write; the decision itself does not wait on it).

- Q8 / S-004 answered 2026-11-30 (owner's words under G-003 to G-006): name Duskline; mark
  approved with the halo fixed; plan approved with a build-time push (D-009); fonts yes;
  A-1 written by the owner; P1 evidence restored by the owner.
- Q9 / S-005 answered 2026-11-30: "S-005 A1: option a. Change only where the lamp starts.
  Fix the two candidate stations in writing before any run, run 400 Beacon games for each,
  and adopt one only if it passes every bar. If neither passes, come back to me." Also:
  "Mark: use the playful variant (hanging lantern, the Spire as a game piece, a Stone caught
  in its shadow) as the main mark, and keep the crisper approved mark for the favicon at 16
  to 32 px. Table: limed ash wood." And: "The look-and-feel verdict and every step of
  publishing stay with me." Candidates E and SE fixed in D-011 (committed 287d698 before
  the runs); mark and table in D-012.

- Q10 / S-006 (blocking P3 line 8 and P5's exit): A1 swap rule (recommended) or accept the
  miss; B1 the owner's timed tutorial run. Sheet `.mandatum/sheets/S-006-balance-after-lamp-start.md`.

## Handoff

2026-11-30: Owner's S-004 answers recorded; P2 done (c4dee25). P3: lines 4a-4d, 5, 6 pass (ladder 98.25% and 90%; Beacon p95 0.58 s desktop Chrome, 2.46 s phone 4x); line 8 misses the first-player floor (Light 41.16% of decisive, s323) with draws and length passing; P3 blocked on owner sheet S-005 (recommended: measure two lamp-start stations fixed in writing). P4 active: tracer push (ash table shipped, felt rendered), WebP board, game client at /play/, e2e tools/e2e/game.ts passes lines 3, 7, 10, 11 (game half) after a full build (npm run build:site first); mark variant offered. P4 next: 12c on final art (adapt tools/spike/measure.ts to /play/), screenshot script and two critique passes for line 13, phone spacing, shadow-depth legibility. Owner choices waiting for the verdict: table ash or felt, mark approved or variant. Node 22: export PATH=~/.nvm/versions/node/v22.21.0/bin:$PATH. Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: exit 0, last line "CONTRAST PASS (and every UI colour at least 24 from Hivzz text colours)".

2026-11-30 (paused for background work): S-005 owner answer recorded; D-011 fixed candidates E and SE before any run (287d698); E failed (39.10%, runs/p3-balance-beacon-lampE-s331.json); SE run s332 in progress, output runs/p3-balance-beacon-lampSE-s332.json. D-012: owner's mark swap and ash table done. P4: lamp rim and end sheet fixed, screenshots journaled. P5 tasks 1-5 done (6a0b2d7). P6 doc under refuter review. Next: read s332 against D-011 bars, journal, adopt or bring back to owner; fix P6 doc from review; idle-machine 12c and longtasks runs; one decision sheet for the owner (S-005 outcome, P5 timed run). Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts`: 57 passed last run.

2026-11-30 (closeout): S-005 answered and run: E 39.10%, SE 38.04%, both fail; lamp start stays W (D-013); S-006 to the owner (swap rule recommended, or accept the miss; plus the P5 timed run, G-007). P4 done (12c median 8.3 ms, p95 9.9 ms; line 7 pass). P5 tasks 1-5 done, gated on the owner's timed run. P6 done (journal p6-landing). G-008: the local vite preview on port 4178 is still running (stopping it by name was refused as DESTRUCTIVE). Next: P7 phase doc (Lighthouse on /play/, refuter review of the site, owner's look-and-feel verdict, line 14 check); move LEVELS out of ai.ts for the landing bundle. Check `npx vitest run && npx tsc --noEmit && node tools/design/contrast.ts && node tools/e2e/game.ts`.
