# Duskline

A two-player strategy game about a moving lamp and the shadows it throws. Play a friend
on one device, or the computer at three levels. It runs in the browser, with no
accounts, no tracking and no server.

- Play: https://mohamedbechirkefi.github.io/duskline/play/
- Landing page: https://mohamedbechirkefi.github.io/duskline/

![The game on a phone](docs/screenshots/game-opening-390.png)

## The rules in short

The full rules are in [docs/rules.md](docs/rules.md). The game also has a five-step
tutorial and a rules sheet.

- A 7 by 7 board. Each side has seven pieces: four Stones (height 1, move up to 3),
  two Pillars (height 2, move up to 2) and one Spire (height 3, moves 1).
- A lamp stands on one of eight stations around the board. At the start of each round it
  steps one station clockwise. Then Light moves, then Dusk, under the same lamp.
- A move is a straight line in any of the eight directions onto an empty square, with no
  jumping.
- Every piece casts a shadow away from the lamp, as long as the piece is tall. The shadow
  is deepest next to the piece and one less on each square after. Your shadows add up
  where they overlap.
- After your move, any enemy piece standing in your shadow at least as deep as it is tall
  is captured.
- Capture the enemy Spire to win. A player who cannot move loses. After 120 moves in all,
  the greater total height left wins, and equal totals draw.

## Run, test, build

Node 22 (see `.nvmrc`).

```
npm ci
npm test              # engine, AI, tutorial and rules tests (Vitest)
npm run typecheck
npm run dev:site      # landing page and game, with hot reload
npm run build:site    # static site in dist/site
```

The end-to-end tests drive the built site in an installed Chrome:

```
npm run build:site
node tools/e2e/game.ts                       # keyboard game, touch game, tutorial, landing, storage, no foreign requests
node tools/e2e/game.ts --only smoke,storage --base https://mohamedbechirkefi.github.io/duskline/
```

Every push to `main` is tested, built and deployed to GitHub Pages by
`.github/workflows/pages.yml`.

## How it is made

- `src/engine/`: the rules and the AI. They import nothing from the page, and a test
  checks that.
- `src/ui/`: the game page. The table and pieces are rendered offline with a small path
  tracer (`tools/bake/`) and composited on a 2D canvas, so there is no 3D engine in the
  browser.
- `src/site/`: the landing page, which plays a real game as you scroll.
- The AI runs in a Web Worker at three levels: Candle, Lantern and Beacon.

## What was measured

On the release build. The commands are above and the logs are in `runs/`.

| Check | Result |
| --- | --- |
| Lighthouse mobile, three runs per page | landing Performance 93, 100, 100; game 100 x3; Accessibility and Best Practices 100 on every run |
| Transfer per page | landing 233,245 bytes, game 239,763 bytes |
| Frame time, phone profile (4x CPU throttling), 20 moves | median 8.3 ms, 95th percentile 9.8 ms |
| AI levels, 200 games per pair | Lantern beat Candle 98.25%, Beacon beat Lantern 90.0% |
| Beacon move time, phone profile | 95th percentile 2.46 s |

Two things were measured and fell short:

- **Balance.** Over 400 games of Beacon against itself, the first player (Light) won
  41.2% of decisive games (163 of 396; 95% interval 36.3 to 46.0%). The target was 42%
  to 58%. Draws were 1.0% and the median game was 55 plies, both within their targets.
  Two other lamp starts were tried and favoured Dusk more. The miss is accepted for this
  release.
- **The tutorial on a real newcomer** has not been tested. A scripted run takes about
  70 seconds, but a first-time player may take longer on the three puzzle steps.

## Originality

[docs/originality.md](docs/originality.md) names the five closest existing games and what
Duskline does differently from each.

## Licence

MIT, see [LICENSE](LICENSE). Bundled fonts and their licences are listed in
[THIRD_PARTY.md](THIRD_PARTY.md).
