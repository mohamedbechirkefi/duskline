# Status: Original browser strategy game

The single source of truth for where the work stands. A session that has only this file
and the repository must be able to continue. Last updated: 2026-11-30

## Phases

| Id | Phase | State | Exit criteria met | Doc |
| --- | --- | --- | --- | --- |
| P0 | Rules spike: exact moving-lamp rules, engine, self-play proxies, originality search | blocked(owner answer to S-003: last tuning round failed; adopt or drop) | rules.md matches engine (round, W); tests pass; originality checked; balance passes at 8000 and depth 3; doubled-budget gradient fails at 8000 (62.75%); no base passes all; S-002 (a) round with Stone range 4 failed (medians 86/88, gradient 64.5/66.0) | phases/P0-rules-spike.md |
| P1 | 2.5D art pipeline spike: baked lighting, canvas compositor, phone profile | planned (held by P0 stop rule) | none | phases/P1-art-pipeline-spike.md |
| P2 | Identity and design plan | planned | none | |
| P3 | Engine and AI to release quality | planned | none | |
| P4 | Game client | planned | none | |
| P5 | Tutorial and rules reference | planned | none | |
| P6 | Landing site | planned | none | |
| P7 | Quality pass and owner verdict | planned | none | |
| P8 | Release | planned | none | |

States: `planned`, `active`, `gated(<GATE>)`, `blocked(<reason>)`, `done`.
A phase is `done` only when every exit criterion in its doc holds and was checked.

## Gate ledger

| Id | Gate | Item | Status | Owner's words or decision |
| --- | --- | --- | --- | --- |
| G-001 | OWNER | Approve the charter | approved (2026-11-30) on condition of revision; revised and marked approved the same day | "G-001: I approve the charter on condition that you revise it to exactly these answers first. Record my words, revise it, mark it approved, and start building." Answers: "1. Scope: medium, not large. One ruleset, chosen now, no three prototypes. Render the table in premium 2.5D (baked lighting, real depth, physical motion), not real-time 3D, so there is no phone GPU spike. Keep the AI with difficulty levels, the tutorial and the scroll-story landing site, at the same polish bar. 2. Rules: build on the moving lamp (a light travels around the board one step each turn, pieces cast shadows away from it, enemy pieces left in your shadow are captured). Check it is original before you commit to it, and make it deep enough to replay. 3. Commits: keep kefimohamedbechir@gmail.com, the same as my other public repositories. LICENSE copyright: Mohamed Bechir Kefi. 4. No hexagons, so the game is clearly distinct from Hivzz. 5. Tutorial test: I will run the timed tutorial myself. Record that it is the weaker test." Also: "The name, the mark and the design plan, the look-and-feel verdict, and every step of publishing stay with me." |
| G-002 | OWNER | Write .mandatum/config.json: add RIGHTS=ask, freeze .mandatum/REQUEST.md, release branch main, release identity name mohamedbechirkefi (email after Q1) | done by the owner (2026-11-30); config checked and matches | "G-002: I applied the config.json settings myself (RIGHTS=ask, .mandatum/REQUEST.md frozen, release branch main, release identity mohamedbechirkefi with kefimohamedbechir@gmail.com)." |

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
- Q7 (blocking P0 and, under the stop rule, everything after it), sheet
  `.mandatum/sheets/S-003-rules-adopt-or-drop.md`: (b, recommended) adopt the current
  rules at base 8000 and accept the by-ply gradient; (c) drop the moving lamp. Data in
  journal `2026-11-30-p0-final-iteration-stone-range4`.

## Handoff

2026-11-30: Owner answered S-002 (a). D-006 fixed the one change before any run (Stone range 3 to 4, base 4000, four runs s91-s94, each must pass). Result FAIL: medians 86/88 (bar 80), gradient 64.5%/66.0%. Engine default unchanged (range 3). Journal 2026-11-30-p0-final-iteration-stone-range4; runs/p0-final-range4-*. Per owner, stopped: sheet S-003 puts b (adopt at 8000, accept by-ply gradient; recommended) and c (drop) back. P0 blocked, P1 not started. Next: on S-003 b, record acceptance in the charter proxy line via owner, close P0, start P1 task 1; on c, reopen seed choice. Node 22: export PATH=~/.nvm/versions/node/v22.21.0/bin:$PATH. Check `npx vitest run && npx tsc --noEmit`: exit 0, last line "Duration  1.71s (tests 99%, import 1%)".

