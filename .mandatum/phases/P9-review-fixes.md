# P9: Fixes from the two outside reviews

State: gated(PUBLIC): work done and committed locally (6721ec0); the push is G-017
Serves charter end-state line(s): 2 (what CI checks before it deploys), 3 (the stored
data is the game's own), 10 and 9 (the game and tutorial work as built), 11 (motion);
and the released product as a whole. The phase map in the charter ends at P8: adding P9
to it is a charter amendment for the owner (OWNER gate), asked in the handoff.
Preconditions: P8 done; remote main = 62f8616 (owner pushed it, audit M1 resolved).
Sources: `.mandatum/reviews/audit-2026-12-01.md` (audit, findings S1-S4, N1-N6),
`.mandatum/reviews/review-081d517.md` (review, findings 1-6, "could cut").

## Goal

Every "should fix" finding of both reviews has been checked against this code. Those that
hold are fixed, each with a check that failed before the fix and passes after. Those that
do not hold are recorded with the reason. The full checks pass, the fixes are
committed locally and not pushed, and one PUBLIC gate request says exactly what a push
would publish.

## Verification of the "should fix" findings (done before any fix, 2026-12-01, at 62f8616)

| Finding | Holds? | What the code shows |
| --- | --- | --- |
| Audit S1, stored setting into innerHTML | holds | `app.ts:22` spreads `duskline.settings` unchecked; `playerLabel` (`:56`) feeds `innerHTML` at `:68-72`. `:519` checks `level` only when `duskline.game` exists, and copies `saved.mode` unchecked |
| Audit S2, worker has no error path | holds | no `onerror`/`onmessageerror` on `worker` (`:42`); `:175` throws inside `onmessage` and leaves `thinking` true |
| Audit S3, Source link never ships | holds | `landing.ts:15,37` render the link only with `VITE_REPO_URL`; no `.env`, no `env:` in `pages.yml`; confirmed by building (task 0) |
| Audit S4, no client test in CI | holds | `pages.yml` runs Vitest, typecheck, build only; `tools/e2e/game.ts` is manual |
| Review 1, end sheet over `?learn`/`?rules` | holds | `init` (`:518-520`) restores a finished game; `afterMove(true)` calls `showEnd` (`:155`) whose 500 ms timer (`:301`) fires after `startLearn` closed the dialogs, or over `dRules` |
| Review 2, slow work before `navigator.share` | holds in code; Safari's activation limit not testable here | `:315` awaits `toBlob` of the whole stage before `share`; `:319` shares text only and returns without the image; `:321` says "image saved" before the download |
| Review 3, first tutorial step not announced | holds in code; no screen reader here | `showStep` fills `#learn-lines` in the same task that unhides `#learn` (`:368-381`); titles never reach a live region |
| Review 4, share test covers one branch | holds | `p7Review` stubs `canShare`/`share` only; no download or cancel case |
| Review 5, shared image is the whole stage | holds | `toBlob` on the stage canvas, laid out with a 300 px right pad on desktop (`:480`) |
| Review 6, tutorial lamp label lags | holds | `:75` keeps `state.lamp` until the next step; Next (`:451`) does not re-render the chrome |

No finding failed verification. Small and safe extras taken: audit N1 (new game during an
animation), N3 (dead renderer code), review "could cut" (beat 6 wording). Not taken: N2
(no other board size exists), N4 and N5 (move files and rename scripts the records cite),
N6 (not a defect).

## Tasks

0. Before-checks for S3 and S4. Acceptance: `npm run build:site` then
   `grep -c 'github.com/mohamedbechirkefi/duskline' dist/site/assets/*.js` finds 0 before.
1. S1. Validate `mode`, `level`, `human`, `sound` from both keys; build the player strips
   with DOM nodes, not `innerHTML`.
   Acceptance: new e2e case `p9` plants `level: '<img src=x onerror=...>'` in
   `duskline.settings`; FAIL before (the payload runs or an `img` appears in a strip), PASS after.
2. Review 1. Do not open the restored end sheet when the URL asks for `?learn` or `?rules`.
   Acceptance: `p9` seeds a finished game, loads `?learn` and `?rules`; FAIL before (`#end`
   opens), PASS after (only the tutorial, or only `#rules`).
3. S2. Worker `onerror`/`onmessageerror` and an illegal reply clear `thinking`, say so in
   the page and the live region, and let the player switch to a two-player game or retry.
   Acceptance: `p9` aborts the worker script request; FAIL before (`thinking` stays true
   for 5 s), PASS after (`thinking` false, message visible).
4. Review 6. Re-render the lamp label when Next is pressed. Acceptance: `p9` reads
   `#lamp-label` straight after Next; FAIL before (old station), PASS after.
5. Review 3. Announce each step title in `#live`; fill `#learn-lines` a frame after the
   panel is first shown. Acceptance: `p9` reads `#live` after `?learn`; FAIL before (no
   title), PASS after; the tutorial e2e still passes.
6. Reviews 2, 5 and 4. Make the board image when the end sheet opens, cropped to the board;
   Share calls `navigator.share` without waiting; the text-only share also saves the image.
   Acceptance: `p9` slows `toBlob` by 1.5 s; FAIL before (share called after at least 1.5 s), PASS
   after (under 200 ms); image narrower than the stage at 1440 px; new download case
   (`waitForEvent('download')`) and cancel case (AbortError leaves no note and no download).
7. S3. Ship the Source link: `.env` with `VITE_REPO_URL`, read by local and CI builds alike.
   Acceptance: the task 0 grep finds the URL after; the landing e2e passes.
8. S4. Add `node tools/e2e/game.ts --only smoke,storage,p9 --headless` to `pages.yml`
   after the build. Acceptance: that exact command passes locally (exit 0); the
   workflow file is valid YAML. Running it in Actions needs a push (gated).
9. Extras N1, N3 and the beat 6 wording, each with a check (N1 in `p9`; N3 by typecheck
   and e2e; wording by `npm test`).

## Results (2026-12-01; detail in journal p9-review-fixes)

- Tasks 0-9 done. Before the fixes, `node tools/e2e/game.ts --only p9 --headless` failed on
  every claimed finding (S1, review 1 ×2, 3, 6, S2, 2, 5, 4-text, N1); the S3 check failed
  with the link blanked. Afterwards each passes.
- Task 5 changed twice. The first version filled `#learn-lines` a frame later, which raced
  the tutorial e2e's read. The second sent the step-1 lines to `#live` as well, and the
  refuter showed this can be read twice (P7 finding 13). Final version, as planned: `#live`
  reads the title only; step 1's lines go in one frame later, with input held (`busy`)
  until then, so the existing tutorial e2e is unchanged and passes.
- Audit N3 is partly wrong: the "stray" `g.restore()` closes the parallax `save/translate`
  at `board.ts:321` and was kept (comment corrected); the `danger` marks and `void STATIONS`
  were removed.
- Refuter (fresh context, on the diff): no blocking defect, four minor findings, all
  checked and all held, all fixed: (1) the image could include the focus ring (capture is now
  after `showModal`, drawn synchronously by `drawNow`; its check did NOT fail before, since
  in headless Chromium the renderer was still animating when the sheet opened, so it guards only);
  (2) the step-1 double announcement (above); (3) finished game + `?rules` left no dialog
  (now opens the end sheet after the rules; check failed before, passes after);
  (4) saved `seed` unchecked (now must be an integer; comment narrowed).

## Exit criteria

- [x] Each fix's check failed before and passes after, with output recorded in the journal.
- [x] `npm test`, `npm run typecheck`, `npm run build:site` exit 0; `node tools/e2e/game.ts
      --headless` prints `E2E PASS` (all cases, including the new ones).
- [x] Committed locally; `git status` clean; nothing pushed (`git rev-parse origin/main` is
      still 62f8616).
- [x] One PUBLIC gate request names the commits and files a push would publish (G-017).

## Prohibitions

- No push, no Pages run, no change to repository settings (PUBLIC gate).
- No weakening of an existing e2e case or Vitest test to make a fix pass.
- No change to rules, AI, art or the approved look beyond what a finding requires.
- No edit to the charter, config.json or grants.json.

## Gates this phase reaches

- PUBLIC: pushing the P9 commits to `origin/main` (deploys the site). One request.
- OWNER: adding P9 to the charter's phase map.

## Unknowns

- Whether GitHub's Ubuntu runner has Chrome for `channel: 'chrome'`: it is in the
  runner image, but it is untested until a push. If it fails, the build job fails before
  deploy, so the live site stays as it is.
- Safari's share activation window and screen-reader behaviour cannot be measured here;
  the fixes remove the cause the reviews name and are checked in Chromium only.

## Written output

Journal entry `p9-review-fixes` (verification table, before/after output per fix);
this doc; handoff.
