# Design plan (approved by the owner, P2)

Status: approved by the owner on 2026-11-30 (sheet S-004, gate G-005, D-009), with the
build-time push in "Owner's push" below, which overrides anything older in this file. The
look-and-feel verdict stays with the owner. Proofs: `docs/design/plan.html` (local page) and `docs/design/captures/`.

## Name

**Duskline** (chosen by the owner): the line where the light ends and the shadow begins, which is
where every capture happens. Repository and path: `duskline`.

Alternate, not taken: **Lampfall**. Clear as a game title and as a mark on every search made, but
"Lamp Fall" is the widely used honorific of Cheikh Ibrahima Fall (1855 to 1930), founder
of the Baye Fall Mouride community in Senegal, and the title of a Cheikh Lô album in his
honour. A game with that name carries a religious figure's epithet.

Search record: journal `2026-11-30-p2-name-search`. Neither name has been checked in a
trademark register directly; web searches of register indexes found nothing for either.

## Owner's push (binding for P4 and P6)

The owner's words (S-004, A3): "push it further at build time: a tactile table surface (a
real wood or felt grain under the board, not a flat blue), deeper soft shadows and specular
highlights on the pieces, a lamp with a real warm glow, and a more playful, characterful
mark, closer to the warmth of my Hivzz project, without copying it."

1. **Table surface.** The board sits on a baked surface with visible grain, lit by the
   same key light, out to the page edges. Two candidates, both proved in P4 by captures
   at 390 and 1440 and put to the owner: (a) limed ash, a grey-blond open-grain wood,
   pale and cool, far from walnut, honey and espresso; (b) charcoal wool felt with a
   visible fibre nap. The tracer gains procedural albedo (grain and fibre noise) for this;
   no image textures from outside.
2. **Pieces.** Deeper, softer contact shadows (more samples, a wider soft falloff) and
   cast shadows with a penumbra; a visible specular highlight from the key light on every
   piece (porcelain a soft sheen, ink glaze a sharp glint).
3. **Lamp.** A warm additive glow drawn at runtime: a bright core, a halo that is light
   rather than tint (as in the mark, never persimmon at low alpha over dark, which reads
   brown), and a warm pool of light on the tiles and pieces nearest the lamp that moves
   with it.
4. **Mark.** The owner chose the playful redraw (hanging lantern, the Spire as a game
   piece, a Stone caught in its shadow) as the main mark, `public/mark.svg`; the crisper
   approved mark (halo fixed, A2) stays as the favicon and for any use at 16 to 32 px,
   `public/favicon.svg` (D-012). The table is limed ash (D-012). Warmth comes from rounder forms, light and motion, never from Hivzz's bee,
   leaves, hexagons or palette.

## Who and what for

A player of short abstract games (Hive, Santorini, Onitama), on a phone across a table
from a friend or alone against the AI. From the landing page they should press Play; from
the game they should remember one picture: a lamp moving around a pale stone board at
night, and the shadows swinging with it.

## One memorable thing

The lamp. In the game it travels the rim of the board each round and every shadow swings
with it. On the landing page the same lamp orbits the board as the reader scrolls, so
scrolling is literally moving the light.

## World and materials

A stone board on a night table, lit by one warm lamp. Baked light is cool and soft; the
only warm light is the lamp's, added at runtime, so warmth always means "the lamp is
here".

| Thing | Material (tracer: albedo, roughness) |
| --- | --- |
| Light side pieces | moon porcelain, neutral white, satin (0.77 0.77 0.76; 0.32) |
| Dusk side pieces | ink glaze, glossy (0.026 0.027 0.062; 0.20) |
| Tiles | honed limestone, two close tones (0.67 0.61 0.52 and 0.585 0.535 0.46; 0.62) |
| Frame | ink lacquer (0.020 0.021 0.042; 0.24) |
| Table | a textured surface with real grain, baked (see "Owner's push") |
| Lamp | persimmon orb with a bone-white core, on the rim at its station |
| Shadows | deep indigo, darkest at the piece, fading along their length |

Final art adds a rim light on the sides of pieces facing the lamp, carved detail on the
Spire and Pillar (a ring, a step), and more samples on contact shadows.

## Palette

| Name | Hex | Role |
| --- | --- | --- |
| Night | `#141a33` | page and table ground |
| Ink | `#232b52` | panels, sheets, menus |
| Moon | `#e8ebf4` | text |
| Mist | `#a3abcb` | secondary text and monospace annotations |
| Persimmon | `#ff6b3d` | the one accent: the lamp, the primary action, focus rings, the capture flash |

Limestone is a board material only, never a UI colour. Contrast (computed by
`tools/design/contrast.ts`, WCAG 2): Moon on Night 14.38, Moon on Ink 11.45, Mist on
Night 7.54, Mist on Ink 6.01, Night on Persimmon 6.06. All pass 4.5. The same script
checks that every UI colour differs by at least 24 (largest channel difference, 0 to 255)
from each Hivzz text and ivory colour.

## Type

- Display: **Fredoka** (OFL 1.1), weights 500 and 600, lowercase wordmark, large sizes
  only: 64, 44, 30, 22 px on desktop; 44, 32, 24, 20 px on phone.
- Annotations: **Martian Mono** (OFL 1.1), weight 400, 12 to 13 px, letter-spaced 0.04 em,
  in Mist: move counts, the lamp's station, AI level, keyboard hints.
- Body text (tutorial, rules) is Fredoka 500 at 17 px phone and 18 px desktop.
- Both self-hosted, Latin subset only. Both need the owner's RIGHTS answer before they are
  bundled (they come from npm packages `@fontsource/fredoka` and `@fontsource/martian-mono`).

## Layout

Phone (390 x 844), reading order top to bottom:

```
[ mark  duskline            menu ]   top bar, 56 px
[ Dusk: name, pieces left, mono  ]   opponent strip
[                                ]
[        board, full width       ]   lamp orbits the rim
[                                ]
[ Light: name, pieces left, mono ]   player strip
[ undo        lamp: NE      hint ]   44 px targets
```

Desktop (1440 x 900): the board centred and as large as the height allows (about 760 px
wide); a narrow column at the right with the players, move list count, undo and the
rules link; the top bar as on phone.

## Motion

| What moves | When | Why | Reduced motion |
| --- | --- | --- | --- |
| A moved piece lifts, arcs, overshoots and settles (spring, stiffness 170, damping 17) | on every move | weight: a piece is an object, not a token | jumps in one frame |
| The lamp slides along the rim to its next station, its shadows swinging with it (spring, about 450 ms, proposed, to be tuned in P4) | start of each round | the rule is the motion: watching shadows sweep teaches capture | jumps |
| A captured piece sinks and fades (220 ms, the P1 spike's value) with a persimmon flash on its cell | on capture | marks cause and effect | fades in one frame |
| Legal targets breathe once, then rest | when a piece is picked | shows reach without noise | static rings |
| Parallax: taller things move more (up to 8 px) | pointer or tilt | depth | none |

Animated properties are transform and opacity on the page, and the canvas only redraws
during motion.

## Landing page storyboard (scroll-told)

1. Night. The board sits in the dark; only the lamp's orb glows on the rim. Title
   "duskline" and one line: "The lamp moves. Your shadow takes." Play button.
2. Scrolling moves the lamp one station; shadows swing. Copy: the lamp moves every round.
3. A piece moves; copy: tall pieces cast long shadows and move slowly.
4. The lamp steps, Light moves, and a Dusk Stone standing in Light's shadow sinks with
   the persimmon flash. Copy: anything of theirs left in your shadow is gone.
5. The Spire: capture it to win. The board shows a Spire about to be caught.
6. Two ways to play (a friend on one phone, the AI at three levels). Play button, rules
   link, source link.

Every number on the page traces to the journal (charter invariant 4).

## Banned list

- Anything from Hivzz: walnut, honey gold, espresso, its cream text colours (`#f4e8d4`,
  `#c9b8a4`) and ivory (`#e8ddc7`), the bee, leaves, hexagons, SF Pro Rounded, gold play
  buttons.
- Purple-to-blue gradient heroes, glass panels, three identical feature cards with icons,
  emoji as icons, a centred headline over a blob, the same rounded shadow card for every
  block.
- A second accent colour. Persimmon is the only saturated colour on any screen.
- Linear slides, bouncing logos, confetti.
