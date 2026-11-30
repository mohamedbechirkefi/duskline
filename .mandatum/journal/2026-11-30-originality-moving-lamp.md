# 2026-11-30-originality-moving-lamp

- **Date:** 2026-11-30
- **Commit:** none (uncommitted changes: yes)

# originality-moving-lamp

- **Date:** 2026-11-30
- **Phase:** P0
- **Commit:** none (no commits yet)
- **Question or hypothesis:** Is the owner's seed (a light travels around the board one step per turn, pieces cast shadows away from it, enemy pieces left in your shadow are captured) already a published game?
- **Expected result:** Photosynthesis (rotating sun, shadows, no capture) would be the nearest. A surprise would be a game matching both the shadow-capture mechanic and the win condition.

## Setup

Three web searches (2026-11-30): "abstract strategy board game light source moves around board pieces cast shadows capture opponent pieces in shadow"; "boardgamegeek shadow capture sun rotates around board abstract two-player game shadows"; "board game lamp moves each turn shadow pieces capture". Pages read by a fetch subagent: dev.to SOLSTICE write-up, github.com/EliottBDR/solstice README, bisbilge.itch.io/shadow-chess and its MAUJAM'25 jam page, chiangmai.itch.io/alongshadowcom and alongshadow.com, jpneto.github.io/chess_variants/lightshadow.htm.

## Result

The bare seed is not new. Closest relatives found:

1. SOLSTICE (Eliott, June 2026 game jam, C terminal game). 9x9; sun moves along the border each turn (precomputed path, +-1 random drift); each placed stone casts a shadow directly away from the sun, length = Chebyshev distance to the sun; shadows capture cells (territory), stones are never removed; 18 placements, most cells wins. Shares: border-travelling light, shadows away from it, shadow "captures". Differs: placement not movement, territory not piece capture, random drift, no height.
2. Long Shadow (Chiangmai, itch.io / alongshadow.com). Sun shines from a compass direction and rotates 90 degrees clockwise after every move; the frontmost piece on a ray is lit, pieces behind it are shadowed; pieces in light can be captured by an adjacent enemy stepping onto them; pieces in shadow are safe; win by getting two pieces onto the enemy home row while in shadow. Polarity is the inverse of the seed (shadow protects).
3. Shadow Chess (Bisbilge, MAUJAM'25, Godot). "Classic chess meets light & shadows! Rotate the light, cast shadows". Rules not reachable on any page. Residual unknown.
4. Photosynthesis (Blue Orange, 2017). Sun moves round a hex board one step per round; trees cast shadows by height; shadowed trees earn no light. Economic, no capture.
5. Khet / laser chess family: a light beam destroys pieces. Beam, not shadow.
6. Light & Shadow chess variant (jpneto): luminosity values on squares limit movement. Not geometric.

None matches both the core mechanic (shadows that remove enemy pieces) and the win condition of the proposed ruleset (see the rules decision). The charter's originality stop rule therefore does not drop it.

## What failed or surprised

The space is more crowded than expected: two 2025-2026 indie games (SOLSTICE, Long Shadow) use a moving light with shadows, and Shadow Chess may use shadow capture with chess pieces. Shadow Chess rules could not be read.

## Interpretation

The originality must live in the specific rules, not in the seed: piece capture (not territory), shadows whose height falls off with distance so tall pieces stand out of short shadows, speed traded against height, and the win condition. docs/originality.md must name SOLSTICE, Long Shadow, Photosynthesis, Khet and Shadow Chess, and claim to be the first of nothing. Limit: three searches and a handful of pages; jam and itch.io games are poorly indexed.

## Follow-ups

- Rules decision records the differentiators.
- Repeat a search at P2 (name check) and before P8.
- Tell the owner the seed itself is shared with SOLSTICE and Long Shadow.
