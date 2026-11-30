# P2: Identity and design plan

State: done (2026-11-30); owner answers on sheet S-004, D-009
Serves charter end-state line(s): Scope "an original name", "a mark and a visual identity"; Quality bar; stop rule "Name"; gate OWNER at P2
Preconditions (phases or facts that must hold first): P0 done (rules), P1 done (pipeline and its limits: albedo plus roughness materials, 2D canvas)

## Goal

The owner can decide the name, the mark and the design plan from one local page and one
decision sheet. The plan says what the game and landing page look like and how they
move, in enough detail that P4 and P6 can build from it without new visual decisions.

## Tasks

1. Name: candidates, a collision search for each (published board or video game, game
   trademark), two finalists.
   Acceptance: journal entry `p2-name-search` lists every candidate, what was found and
   the verdict.
2. Design plan `docs/design.md`: who and what for, palette with measured contrast, two
   typefaces (OFL), materials for the tracer, layout wireframes for phone and desktop,
   motion spec, landing storyboard, one memorable thing, banned list including every
   Hivzz element.
   Acceptance: file exists, passes `mandatum prose`; contrast numbers computed by a script.
3. Mark: SVG made here, legible at 16 px (favicon) and 512 px.
   Acceptance: `docs/design/mark.svg`; a capture at both sizes looked at.
4. Proof of the material plan: the set baked with the proposed materials and composited
   in the P1 spike under the proposed theme.
   Acceptance: captures at 390x844 and 1440x900, critiqued twice, defects listed in the
   journal.
5. Plan page `docs/design/plan.html` (local only) showing name, mark, palette, type,
   proofs; captures at 390 and 1440.
6. Decision sheet to the owner: name, mark, plan; fonts as a RIGHTS item.

## Exit criteria

- [x] The chosen name passes the collision check (journal entries p2-name-search, p2-review-fixes; games and register indexes clear for both finalists; direct register query before P8).
- [x] The owner approves the name, the mark and the design plan (OWNER, recorded in the gate ledger in the owner's words). Approved 2026-11-30 (G-005): Duskline; mark with the halo fixed (done: radial light gradient, captures recaptured); plan with a build-time push now in docs/design.md.
- [x] Fonts have a RIGHTS answer before they are bundled. G-006 yes; THIRD_PARTY.md, public/licenses/, src/ui/fonts.css.

## Prohibitions

- Nothing from Hivzz: no walnut, honey gold, espresso, cream text or ivory colours, bee, leaves, hexagons, no SF Pro Rounded.
- Nothing leaves this machine except search queries made of candidate names and package
  downloads from the npm registry (corrected after review). No artifact publishing, no push.
- Fonts are not bundled into the product until RIGHTS is answered.

## Gates this phase reaches

- OWNER: name, mark, design plan.
- RIGHTS: two OFL typefaces from npm (@fontsource packages).
