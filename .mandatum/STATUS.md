# Status: Original browser strategy game

The single source of truth for where the work stands. A session that has only this file
and the repository must be able to continue. Last updated: 2026-11-30

## Phases

| Id | Phase | State | Exit criteria met | Doc |
| --- | --- | --- | --- | --- |
| P0 | Rules spike: exact moving-lamp rules, engine, self-play proxies, originality search | blocked(owner answer to S-001: lamp cadence) | engine and tests pass; originality checked; balance passes in round mode, depth-dependent in turn mode | phases/P0-rules-spike.md |
| P1 | 2.5D art pipeline spike: baked lighting, canvas compositor, phone profile | planned | none | |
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

- Q5 (blocking P0), sheet `.mandatum/sheets/S-001-lamp-cadence.md`: does the lamp step
  (a, recommended) once per round, or (b) once per move as literally worded? Data in
  journal `2026-11-30-p0-proxies-iterations-1-2`.

## Handoff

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
