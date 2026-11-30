# P4: Game client

State: done (2026-11-30)
Serves charter end-state line(s): 3 (game half, tested here, closed in P7), 6 (modes), 7, 10, 11 (game half), 12c, 13 (game screenshots); D-009 push items 1 to 3
Preconditions (phases or facts that must hold first): P1 done (pipeline), P2 done (Duskline, plan approved with push, fonts), P3 done (engine, levels)

## Goal

`/play/` is a complete game of Duskline on phone and desktop: two players on one device or
against Candle, Lantern or Beacon (AI in a Web Worker); a textured table, deeper shadows,
specular pieces and a warm lamp glow, as the owner asked (D-009); keyboard and touch
play; undo; an end screen with share; synthesized sound; the game saved between visits.
Screenshots and their defect journal exist, and the table-surface choice and the mark
variant are ready for the owner.

## Tasks

1. Bake the final set with the push (D-009 items 1 and 2): procedural grain in the
   tracer (limed ash and charcoal felt, both), pieces with stronger specular and softer,
   deeper contact shadows, carved detail on Spire and Pillar. Board image as WebP or JPEG.
   Acceptance: `npm run bake` byte-identical twice; captures of both surfaces at 390 and
   1440 looked at; sizes within line 12b's budget (logged).
2. Client shell (`play/index.html`, `src/ui/`): Fredoka and Martian Mono from
   `src/ui/fonts.css`, palette from docs/design.md, layout per the phone and desktop
   wireframes, top bar with the mark and "duskline".
   Acceptance: build passes; no request leaves the origin (Playwright request log).
3. Board renderer from the P1 compositor, with the lamp glow (D-009 item 3: bright core,
   light-not-tint halo, warm pool on nearby tiles and pieces moving with the lamp), motion
   per the plan's motion table, and the reduced-motion path.
   Acceptance: shadow cells match the engine at 8 stations (0 mismatches); 12c measured on
   the phone profile over the scripted 20-move sequence (median at most 20 ms, p95 at most
   33 ms).
4. Input and rules in the UI: select, legal targets from the engine only (invariant 1),
   move, captures, lamp step; keyboard (arrow keys move a visible focus, Enter selects and
   moves, Esc cancels, U undo) and touch.
   Acceptance: two Playwright tests each finish a full game, one by keyboard alone, one by
   touch alone (line 10); focus visible in every state.
5. Modes and AI worker: new game sheet (two players, or AI at Candle, Lantern, Beacon,
   with the player's side); search in a Web Worker.
   Acceptance: line 7 Playwright test on the phone profile: no main-thread long task over
   100 ms between posting a search and receiving its reply.
6. Undo (both modes; against the AI, undoes back to the player's last move), end screen
   (winner, reason, move count, rematch, share as text through the Web Share API or the
   clipboard), save and restore from localStorage (settings and the current game only).
   Acceptance: Playwright: reload mid-game restores the position; localStorage keys are
   only the two documented ones; no cookies.
7. Sound: synthesized in the page with Web Audio (no files, no RIGHTS): move, capture,
   lamp step, win; off by default until the first user gesture; a mute toggle.
   Acceptance: no audio file requests; mute persists.
8. Line 11 game half: with reduced motion emulated, a moved piece is at its target on the
   next rendered frame (Playwright).
9. Mark variant (D-009 item 4): a more playful, characterful redraw beside the approved
   mark, captures at 16 to 512 px, for the owner.
   Acceptance: `docs/design/mark-variant.svg` and captures; no Hivzz element.
10. Screenshots (line 13, game part): opening, mid-game, end screen and menus at 390x844
    and 1440x900 under `docs/screenshots/`, by script from the built site; two critique
    passes; journal entry listing every defect and what was done.

## Exit criteria

- [ ] Lines 7, 10 and 11 (game half) pass as Playwright tests in `npm test` or a named e2e command
- [ ] 12c holds on the phone profile with the final art and motion
- [ ] Game screenshots and their defect journal entries exist
- [ ] Table surface captures (ash, felt) and the mark variant are ready for the owner's verdict

## Prohibitions

- No image, sound or font from outside the repository except the two approved fonts.
- Nothing from Hivzz (walnut, honey gold, espresso, its cream and ivory text colours,
  bee, leaves, hexagons, SF Pro Rounded, gold buttons). No warm wood in walnut or honey tones.
- The UI never decides legality: moves come from `legalMoves` only.
- No push, no deploy, no publishing (P8, owner).

## Gates this phase reaches

None expected. The table surface and mark variant are look-and-feel choices: they go to the
owner as captures (they keep the verdict), without blocking the build.

## Unknowns

- The grain textures and glow raise draw cost and image size; cheapest test: phone-profile
  frame times right after task 3, before polish.
- Per-worker long tasks: line 7 measures the main thread only, which is what it asks.

## Written output

Journal entries `p4-*`; docs/art-pipeline.md updated with the final materials and numbers.
