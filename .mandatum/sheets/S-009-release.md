# Decision sheet S-009: release (P8)

Date: 2026-11-30

For the owner. Each item can be answered with a letter. Nothing has been published.
There is no remote, no repository on GitHub and no push.

## What was done since S-008

- Your S-008 answers are in (D-018). The phone game now sits on the table: the wood runs
  above and below the board, and the player strips sit against it. Empty night between
  the header and the controls went from 254 to 101 px in `game-opening-390` and from 365
  to 133 px in `game-midgame-390`. Both headers use the crisp mark. The site build leaves
  out `art/` and `art-p2/` (G-009): 420 KB instead of 2.6 MB.
- Measured once more on that build (b015f26), as you asked: Lighthouse 100/100/100 on
  five runs and 93/100/100 on the first landing run, so every run meets the bars. Landing
  233,245 B, game 239,763 B. Frames 8.3 / 9.8 ms. Full e2e PASS. All 46 screenshots
  retaken (`docs/screenshots/`). Look at `game-opening-390.png` and
  `tutorial-3-capture-390.png` for the change. P7 is closed on your verdict.
- One minor defect is open: on desktop the keys hint breaks between "U" and "undo". It
  was there before. Fixing it means another measuring round, so I left it.
- P3 is closed with line 8 recorded as missed (D-017).
- Ready for release: MIT `LICENSE` with your line, `README.md` (rules, run, test, build,
  what was measured, and both misses stated), `THIRD_PARTY.md` checked against the build,
  `.github/workflows/pages.yml` (test, build, deploy on every push to main), and a live
  mode for the e2e. A clean clone passes `npm test` on Node 22.21 (62 tests, exit 0).
  The e2e passes when the site is served under `/duskline/`, the path Pages will use.

## Part A: Choices before anything goes out

### A1. Repository name

- **a. (recommended) `duskline`**: `github.com/mohamedbechirkefi/duskline`, live at
  `https://mohamedbechirkefi.github.io/duskline/`. The README already uses it.
- b. Another name: tell me. I change the README and the live-test URL.

### A2. What the public repository contains

The push would publish all 35 commits and 372 files: source, tests and tools; `runs/`
(20 MB of measurement logs); `docs/` (92 MB, mostly screenshots and design captures);
and `.mandatum/` (charter, decisions, journals, sheets, and your request word for word).
The history holds 167 MB of files in all.

`mandatum release-check` FAILS on 7 lines, all in `.mandatum/`:
- your commit e-mail in 6 places (`CHARTER.md` 173 and 208, `DECISIONS.md` 19, `STATUS.md`
  27 and 28, `config.json` 58). Every commit already carries that address, as you chose.
- a home-directory path in `CHARTER.md` line 145: the folder of your Hive project. It is
  in every commit since the charter, so editing the line now hides it only from the latest
  files, not from the history.

- **a. (recommended) Publish everything as it is.** The records show how the game was
  made and what was measured. Before the push you make two owner edits yourself (OWNER
  gate): add your address to `release.allow_emails` in `.mandatum/config.json`, and
  either keep or shorten charter line 145. Then I run the check again, and it must PASS.
  The path stays in older commits either way.
- b. **Publish a fresh history**: one commit with today's files, and the full history kept
  on a local branch only. This removes the path from what is published, and the clone
  shrinks to the current files (about 115 MB). It changes what `main` is, so it is
  DESTRUCTIVE as well as PUBLIC, and the commit hashes cited in the records would not exist
  on GitHub.
- c. **Leave `.mandatum/` and `runs/` out** of the public repository, using a fresh history
  as in b. The README's measured numbers would then point to files that are not public.

## Part B: Gates reached

Each one runs alone, in this order, only after your answer to that line. Your answers in
Part A come first.

| Id | Gate | Exactly what would be done | Reversible? | Answer |
| --- | --- | --- | --- | --- |
| G-012 | PUBLIC | `gh repo create mohamedbechirkefi/duskline --public --description "A strategy game of a moving lamp and the shadows it throws." --source . --remote origin` (no push) | You can delete it or make it private, but it is public from that moment | |
| G-013 | PUBLIC | `gh api -X POST repos/mohamedbechirkefi/duskline/pages -f build_type=workflow` (Pages built by GitHub Actions), before the push so the first run deploys | yes (switch Pages off) | |
| G-014 | PUBLIC | `git push origin main:main`: commits up to the head at that time, after a passing release check | No. Anyone may have cloned it. | |
| G-011 | OWNER | Charter amendment A-2: line 8's first-player share recorded as missed (text in D-017). You write it, as with A-1 | yes | |

After G-014 I only read: `git ls-remote origin refs/heads/main` against `git rev-parse main`,
the workflow run's result, and
`node tools/e2e/game.ts --only smoke,storage --base https://mohamedbechirkefi.github.io/duskline/`
for line 2 (the line-3 test and the one-move smoke test on the live URLs).

## Part C: Defaults taken

| Choice | Default taken | How to reverse it |
| --- | --- | --- |
| Header mark | The crisp mark at 32 and 36 px on both pages. The playful mark (`public/mark.svg`) is no longer shown on any page | Use it in a large spot (for example the landing title) |
| Phone table | Wood mirrored from the bake's plain edge bands, darkened away from the board; no new image | `extend` in `src/ui/board.ts` `drawTable` |
| Pages workflow | Runs `npm test` and `typecheck` before it builds, so a failing test blocks the deploy | Remove those steps |
| README screenshot | `docs/screenshots/game-opening-390.png` | Any other file in `docs/screenshots/` |

## Part D: For information

- Line 9 on a person is still NOT verified (G-007). The README says so.
- If you answer "go" to all of Part B together, I will still run the three actions as
  three separate commands and stop if one fails.
