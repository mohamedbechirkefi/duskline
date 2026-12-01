# 2026-12-01-p9-review-fixes

- **Date:** 2026-12-01
- **Commit:** 62f8616 (uncommitted changes: yes)

- **Date:** 2026-12-01
- **Phase:** P9
- **Commit:** base 62f8616; fixes uncommitted at the time of the runs (committed right after)
- **Question or hypothesis:** Do the ten "should fix" findings of the two outside reviews (.mandatum/reviews/) hold in this code, and do the fixes remove them without regressions?
- **Expected result:** each new check in the e2e case `p9` fails on 62f8616 and passes after its fix; the existing 13 e2e cases, 62 Vitest tests, typecheck and build stay green. A surprise would be a check that passes before its fix, or an existing case that fails.

## Setup

Node 22.21.0 (nvm; the default node is v15), headless installed Chrome via playwright-core 1.65.1, macOS.

```
npm run build:site && node tools/e2e/game.ts --only p9 --headless      # each fix
VITE_REPO_URL= npm run build:site && node tools/e2e/game.ts --only p9 --headless   # S3 "before"
npm test; npm run typecheck; npm run build:site; node tools/e2e/game.ts --headless   # end
node tools/e2e/game.ts --only smoke,storage,p9 --headless   # the new CI step
```

## Result

Verification: all ten should-fix findings hold (table in phases/P9-review-fixes.md); none was dropped.

Before (p9 on 62f8616 plus the test-only `posted` counter; saved at scratchpad p9-before.txt):
`S1: stored level became markup (script ran 1, img 2); review 1: ?learn opened [end], expected []; review 1: ?rules opened [end,rules], expected [rules]; review 3: #live is "", no step title; review 6: lamp label still "lamp W · move 1" after Next; S2: worker failure: cleared and announced false, dialogs []; review 2: share called after 1579 ms; review 5: image 1440 px wide, stage 1440 px; review 4 (text): download null, note ""; N1: 2 AI requests, 1 moves after a new game during an animation`
Pins that passed before, as intended: plain /play/ still opens the end sheet; review 4 "none" (clipboard + download) and "cancel" cases.
S3 before: `grep -c github.com/mohamedbechirkefi/duskline dist/site/assets/*.js` = 0 in every bundle; with the link blanked the p9 check prints `S3: Source link null`. After: 1 in the landing bundle (index-*.js), check passes.
Refuter round: finished game + ?rules check failed before its fix (`dialogs [], expected [end]`), passes after.

After (final tree): `npm test` 6 files, 62 tests passed, exit 0; typecheck exit 0; build:site exit 0, dist/site 420K; full e2e 14 cases PASS, `E2E PASS`, exit 0; CI step command `E2E PASS`, exit 0.

## What failed or surprised

- Review 3, first fix (fill lines one frame later) failed the existing keyboard tutorial e2e ("step lamp: card text differs from the script"): the test reads the card as soon as the step index changes. The test was not changed; the final fix holds input (`busy`) for that one frame, which the test already waits on.
- Review 3, second fix (also send step-1 lines to #live) passed tests but the refuter showed it can be read twice; replaced.
- Audit N3's "stray g.restore()" is not stray: it balances the parallax save/translate. Kept.
- Refuter finding 1 (focus ring in the shared image) could not be reproduced here: at capture the renderer had a frame queued (raf 33), so it redrew first. Fixed by construction (draw synchronously before copying); its check guards and did not fail before.
- A Mandatum hook blocked one python edit command as able to change `/` (OWNER). It wrote only project files; the same edits were made with the editor tool, the command was not retried.
- The first refuter run was stopped by the runner's 10-minute background limit before it reported; rerun in the foreground.

## Interpretation

All fixes are checked in Chromium only. Not verified: Safari's share-activation window (review 2) and any screen reader (review 3); the fixes remove the causes the reviews name. The CI step was run locally with the exact command, not on a GitHub runner: it needs Google Chrome there (in the ubuntu-latest image) and depends on fixed waits (1.2 s, 1.5 s, 200 ms), so a slow runner could fail the build job, which blocks deploy but leaves the live site as it is.

## Follow-ups

- PUBLIC gate for the push (G-017). OWNER: P9 is not in the charter's phase map.
- Not taken: audit N2, N4, N5, N6 (reasons in the phase doc). Last-move rings stay in the shared image by choice (they show the deciding move).
