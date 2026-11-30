# Status: Original browser strategy game

The single source of truth for where the work stands. A session that has only this file
and the repository must be able to continue. Last updated: 2026-11-30

## Phases

| Id | Phase | State | Exit criteria met | Doc |
| --- | --- | --- | --- | --- |
| P0 | Rules spike: exact moving-lamp rules, engine, self-play proxies, originality search | blocked(owner answer to S-002: charter stop rule, gradient proxy) | rules.md matches engine (round, W); tests pass; originality checked; balance passes at 8000 and depth 3; doubled-budget gradient fails at 8000 (62.75%); no base passes all | phases/P0-rules-spike.md |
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

- Q6 (blocking P0 and, under the stop rule, everything after it), sheet
  `.mandatum/sheets/S-002-rules-stop-rule.md`: (a, recommended) one last tuning
  iteration at a fixed 4000-node base aimed at game length; (b) adopt as is at 8000 and
  accept the by-ply gradient; (c) drop. Data in journal
  `2026-11-30-p0-final-round-mode-proxies`.

## Handoff

2026-11-30: 2026-11-30: Owner answered S-001 (a); recorded in ledger and D-005. Engine defaults now lampStep 'round', lampStart 6 (W); rules.md sections 1, 3, 8 updated; 3 cadence tests added (17 total). Final proxies (journal 2026-11-30-p0-final-round-mode-proxies, 11 runs under runs/p0-final-round-w-*): balance passes at 8000 (47.2%, 3.5% draws, median 66) but doubled-budget gradient 62.75% at 8000; 4000 base fails median length (86-88); 2000 fails draws/length. Charter stop rule 'Rules, measured' applies (3 iterations used): P0 NOT closed, sheet S-002 to owner. P1 phase doc written, not started (held by stop rule). Next: on S-002 (a), fix base 4000, one iteration on game length (e.g. plyLimit 100 or Stone range 4), two seeds bal+grad, then verify and close P0; on (b), record acceptance and close P0; then P1 task 1 (in-project path tracer Spire render). Node 22 PATH as before. Check `npx vitest run && npx tsc --noEmit`: exit 0, last line "Duration  1.73s (tests 99%, import 1%)".

