# Decision sheet S-004: Original browser strategy game

Date: 2026-11-30

For the owner. Each item can be answered with a letter. Nothing in Part A or Part B
happens until it is answered. The recommended option is marked and comes first.

Look first: open `docs/design/plan.html` in a browser (local file; it needs the
git-ignored preview fonts in `docs/design/.fonts/`, present on this machine), or the
captures `docs/design/captures/plan-1440.png` and `plan-390.png`. The full plan is
`docs/design.md`.

## Part A: Blocking

### A1. The name

- What it unblocks: the repository name, the wordmark, every page title (P4 to P8).
- **a. (recommended) Duskline.** "The line where the light ends and the shadow begins",
  which is where every capture happens. No game, store title or trademark found. It sits
  among many "Dusk" titles (DUSK, Duskfade, Duskers), so it is clear but not unique in
  flavour.
- b. Lampfall. Clear as a game and mark on every search, and it says the game's idea most
  directly. But "Lamp Fall" is the honorific of Cheikh Ibrahima Fall, founder of the Baye
  Fall Mouride community in Senegal (and a Cheikh Lô album title). A game with this name
  carries a religious figure's epithet.
- c. Neither: I search a new round of coined names.
- Hard to undo once public (P8). Neither name was checked in a trademark register directly;
  that check is scheduled before the PUBLIC gate.
- If unanswered: P4 starts under the working title only after you answer; P3 continues.

### A2. The mark

`docs/design/mark.svg`: a persimmon lamp, a moon-white spire, its shadow falling away
from the light, on an ink tile. Captures at 16 to 512 px (`mark-512.png`, `plan-390-marks.png`).

- **a. (recommended)** Approve as is.
- b. Approve with the lamp's halo removed or changed: persimmon at 25% over ink reads
  slightly brown, and I am not sure it is right.
- c. Reject, with what is wrong; I redraw.

### A3. The design plan

`docs/design.md`: night table, honed limestone board, moon porcelain and ink-glaze
pieces, one persimmon accent that only ever means the lamp or an action; Fredoka with
Martian Mono annotations; spring motion with reduced-motion fallbacks; a six-beat landing
story where scrolling moves the lamp.

- **a. (recommended)** Approve. P4 and P6 build from it.
- b. Approve with changes you list.
- c. Reject, with the objection; it goes into the phase doc so the next attempt answers it.

## Part B: Gates reached

| Id | Gate | Exactly what would be done | Reversible? | Answer |
| --- | --- | --- | --- | --- |
| G-005 | OWNER | Record your A1 to A3 answers as the approved name, mark and plan | yes, until P8 | A1 to A3 |
| G-006 | RIGHTS | Bundle Fredoka 500/600 and Martian Mono 400 (both SIL OFL 1.1, from npm `@fontsource/*` 5.3.0, self-hosted, Latin subset), each in `THIRD_PARTY.md` | yes, until P8 | a. yes / b. no, propose others |
| G-003 | OWNER | Charter amendment A-1: record your S-003 (b) answer under Amendments (text in D-007) | yes | a. yes / b. no, the decision log is enough |
| G-004 | DESTRUCTIVE | Restore `runs/p1-frame-times.json` and `runs/p1-shadows/` from commit 52d3213. A re-measure this session wrote over the P1 evidence. Originals are intact in git; the working copies are excluded from commits until then | yes | a. yes / b. no |

## Part C: Defaults taken

| Choice | Default taken | How to reverse it |
| --- | --- | --- |
| Baking tool | In-project path tracer, no Blender (D-008) | Ask for Blender as RIGHTS |
| Contact shadow samples | 4x the colour samples | `spp * 4` in `tools/bake/bake.ts` |
| Hivzz colour distance | Every UI colour at least 24 (largest channel, 0 to 255) from Hivzz text and ivory | Threshold in `tools/design/contrast.ts` |

## Part D: For information

- P0 closed on your S-003 answer (D-007). The charter Amendments line is pending (G-003)
  because the charter is write-protected; the decision itself is recorded.
- P1 done: the 2.5D pipeline meets line 12c on the phone profile with wide margin (median
  8.3 ms, p95 9.8 ms), shadows match the engine at all 8 stations, and the art set bakes
  byte-identically. The spike page scored Lighthouse 100 / 97 / 96.
- A fresh-context review of this proposal found six defects, including a palette too close
  to Hivzz's text colours. All six are fixed (journal 2026-11-30-p2-review-fixes).
- P3 (engine and AI to release quality) depends only on P0 and is next, while you decide.
