# 2026-11-30-p2-review-fixes

- **Date:** 2026-11-30
- **Commit:** 16d5bdc (uncommitted changes: yes)

# p2-review-fixes

- **Date:** 2026-11-30
- **Phase:** P2
- **Commit:** 16d5bdc plus uncommitted P2 work
- **Question or hypothesis:** Does the P2 proposal survive a fresh-context adversarial review against the charter, the rules and the Hivzz identity?
- **Expected result:** Some defects; the reviewer had not seen my reasoning.

## Setup

Refuter subagent (read-only), given the proposal files, the charter, `docs/rules.md` and the Hivzz branding notes. Verdict: holds with fixes, six findings. Follow-up web searches, exact query strings: `"LAMPFALL" trademark` (extended mode); `"Lampfall" site:trademarks.justia.com OR site:euipo.europa.eu OR site:tmdn.org`; `"Lampfall"`; `"Lamp Fall" Cheikh Ibrahima Fall Baye Fall honorific meaning`; `"Duskline" trademark OR "DUSKLINE"`. Earlier name queries are in journal 2026-11-30-p2-name-search.

## Result

1. Palette echoed Hivzz text colours (Bone #f2ebdd vs #f4e8d4, Limestone #cdbfa8 vs #c9b8a4). Fixed: text is now Moon #e8ebf4; Limestone is a board material only; Light porcelain albedo neutral (0.77 0.77 0.76); Hivzz text and ivory colours added to the banned list; `tools/design/contrast.ts` now also fails if any UI colour is within 24 (largest channel difference) of a Hivzz text or ivory colour. Output: CONTRAST PASS; Moon on Night 14.38, Moon on Ink 11.45, other pairs unchanged.
2. Register half of the name rule unchecked. Searches of register indexes found no LAMPFALL or DUSKLINE mark (nearest: LIGHTFALL, lighting class 11, dead; DUSK, DUSK.COM, DUSKTIDE, DUSKSHAPED, DUSKII in other classes). No direct register query was possible from here.
3. The search found that "Lamp Fall" ("Light Fall") is the honorific of Cheikh Ibrahima Fall (1855 to 1930), founder of the Baye Fall Mouride community, and the title of a Cheikh Lô album in his honour (Wikipedia "Ibrahima Fall"; AllMusic). Recommendation changed to Duskline; Lampfall kept as the alternate with this note.
4. 512 px capture of the mark was missing. Captured (`docs/design/captures/mark-512.png`); it showed a light sliver on the shaded edge, then a spur at the tip; both fixed and recaptured.
5. Storyboard step 4 implied the lamp's step captures. Reworded: the lamp steps, Light moves, and a Dusk Stone in Light's shadow sinks (rules 3 and 5).
6. Motion values: 450 ms lamp spring marked as proposed for P4; 220 ms capture fade is the P1 spike's value (`spike/main.ts`).
7. Font provenance: `@fontsource/fredoka` 5.3.0 and `@fontsource/martian-mono` 5.3.0, both `OFL-1.1` (LICENSE files read), installed with `npm install --ignore-scripts` from the npm registry into the session scratchpad, not the project; three woff2 files copied to `docs/design/.fonts/`, which is git-ignored, for the local preview only. The P2 prohibition said only name queries leave the machine; npm registry downloads are allowed project-wide (P0 prohibition, charter constraints), so the phase doc's wording was too narrow and is corrected.

## What failed or surprised

My own distinctness check looked only for named Hivzz objects (walnut, gold, bee, leaf, hexagon) and missed colour values; the review found it in minutes. A name search limited to games misses cultural meaning.

## Interpretation

The proposal now holds against the charter as far as review can tell. Limits: no direct trademark register query; the cultural check covered only what surfaced in searches; all visual judgement is still mine until the owner looks.

## Follow-ups

- Sheet S-004.
- Before P8: direct USPTO and EUIPO register queries for the chosen name.
