# P8: Release

State: gated(PUBLIC: G-012 to G-014; S-009)
Serves charter end-state line(s): 1, 2, 4 (from a clean clone); keeps 3 on the live URLs
Preconditions (phases or facts that must hold first): P0 to P7 done (P7 on d55965e, owner
verdict yes, D-018). Every publishing step is the owner's (G-001: "every step of
publishing stay[s] with me"; S-008: "Every publishing step stops at its gate for me").

## Goal

The repository is ready to go out, and a stranger can check it. It has an MIT LICENSE
with the charter's copyright line, a README with the rules and how to run, test and
build, a complete THIRD_PARTY.md, a Pages workflow, and a live-URL test. A clean clone
passes `npm test` on Node 22. Then, one gate at a time and only on the owner's word: the
public repository is created, `main` is pushed, Pages is switched on, and the live pages
pass the line-3 test and a one-move smoke test.

## Tasks

1. **Live-URL mode for the e2e.** `node tools/e2e/game.ts --base <url>` runs against a
   deployed site instead of the local server: no server, the origin taken from the URL.
   It adds a `smoke` test that loads the landing page and the game and plays one move by
   keyboard against a friend.
   Acceptance: `node tools/e2e/game.ts --only smoke,storage --base http://127.0.0.1:<port>/`
   against `vite preview` prints PASS for smoke and for "line 3 no request to another
   origin". The full local run still prints E2E PASS.
2. **LICENSE** (MIT, "Copyright (c) 2026 Mohamed Bechir Kefi", the owner's words in G-001),
   **README** (what it is, the rules in short with a link to docs/rules.md, how to run,
   test and build on Node 22, the live URLs, what was measured, and the two recorded
   misses: line 8's first-player share, D-017, and line 9 not checked on a person,
   G-007), **THIRD_PARTY.md** checked against what the build actually ships.
   Acceptance: every claim in the README has a row in `.mandatum/CLAIMS.md` with its
   evidence and limit. `mandatum prose README.md` is clean. `ls dist/site/assets` lists
   only the app's own chunks and the two font families.
3. **Pages workflow** `.github/workflows/pages.yml`: on push to `main`, Node 22, `npm ci`,
   `npm test`, `npm run build:site`, upload `dist/site`, deploy with the official Pages
   actions. Relative asset paths (`base: './'`) so the site works under `/<name>/`.
   Acceptance: the YAML parses, and `dist/site/index.html` and `play/index.html` contain no
   root-absolute `src` or `href`.
4. **Clean clone.** `git clone` the repo into the scratchpad, `npm ci`, `npm test` with
   Node 22.21.
   Acceptance: exit 0, with the vitest summary line recorded in journal `p8-release`.
5. **Release check.** `mandatum release-check` plus a read of `git ls-files` and the
   history size.
   Acceptance: RELEASE-CHECK PASS, and the findings (what is tracked, how large) go on
   the owner's sheet.
6. **Sheet S-009 to the owner**: the exact gated actions, in order, each with its command
   and whether it can be undone, and the open choices (repository name, what goes public).
   Acceptance: the sheet exists and every gated action is pending in the ledger.
7. **On the owner's word only**, one action per command: create the repository, push
   `main:main`, switch Pages to GitHub Actions, then read back (`git ls-remote`, the run's
   result, the live URLs).
   Acceptance: `git rev-parse main` equals the remote head; the workflow run succeeds;
   `node tools/e2e/game.ts --only smoke,storage --base https://mohamedbechirkefi.github.io/<name>/`
   prints PASS for smoke and line 3.

## Exit criteria

- [x] Line 1: public repository with LICENSE (exact line), README (rules, run, test, build), THIRD_PARTY.md (checked by reading the remote) (2026-12-01: visibility public; remote LICENSE reads "Copyright (c) 2026 Mohamed Bechir Kefi"; README.md and THIRD_PARTY.md present; remote head a33d70d = local)
- [x] Line 2: landing and /play/ live, built by Actions from `main`; line-3 and smoke tests PASS against the live URLs (2026-12-01: run 46535457950 build and deploy success on a33d70d; landing and play/ return 200; live e2e smoke, storage and line 3 PASS, "E2E PASS", exit 0)
- [x] Line 4: `npm test` passes from a clean clone with Node 22 (clone of d803e06, Node 22.21.0: 62 passed, exit 0)
- [x] Every README claim has a CLAIMS.md row (C-001 to C-011; mandatum trace: 14 numbers traced)

## Prohibitions

- No repository creation, push, visibility change or Pages setting without the owner's
  answer for that exact action. An earlier approval does not carry over.
- No `git push` without both refs named, and never chained or looped. No force push.
- No change to the game, rules or art in this phase. A defect found here is logged, and
  fixing it means another P7 round.
- No history rewrite without the owner (history holds 167 MB of blobs; see S-009).

## Gates this phase reaches

PUBLIC: create the repository; push main; switch Pages on. OWNER: G-011 (charter
amendment A-2). Possibly DESTRUCTIVE if the owner chooses to publish a trimmed history.

## Unknowns

- Whether the repository name is `duskline` (charter: `<name>`, name chosen in P2). Asked on S-009.
- Whether Pages serves `/play/` as a directory index (it does for `play/index.html`); checked by the live test.
- Push size: about 160 MB of history. GitHub accepts it (no file over 100 MB), but the
  clone is heavy. Asked on S-009.

## Written output

README.md, LICENSE, THIRD_PARTY.md, CLAIMS.md rows, journal `p8-release`.
