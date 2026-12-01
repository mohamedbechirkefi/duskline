# /mandatum:review of Duskline commit 081d517

Recorded 2026-12-01, Mandatum 0.2.0, claude-opus-5-5 headless. 2.8 min, 0.92 USD notional (subscription, nothing billed), 11 turns. Final message, verbatim:

I found six things worth fixing in 081d517, none bad enough to block it. Two are older bugs in the same area that the commit's fixes don't fully close. I couldn't run anything: there is no `node_modules` and the local Node is v15, so vitest and the Playwright e2e didn't run. Every finding comes from reading the code, and line numbers are `src/ui/app.ts` as of 081d517. I changed nothing.

**What I read:** the full diff, all of `app.ts` (not just the changed lines), the parts of `board.ts` that draw the canvas and run the move animation, the live regions and dialogs in `play/index.html`, `beats.ts` and `tests/beats.test.ts`, the landing CSS fade, and the engine's result and shadow code. I also checked the rules sheet's new wording against the engine and it matches: shadows lose one depth per square (`game.ts:138`) and equal totals draw at the move limit (`game.ts:213-216`).

## Should fix

**1. A finished saved game reopens its end sheet on top of `?learn` and `?rules`** (older bug, same area as review findings 1 and 11)
- **Where:** `app.ts:503-514`, `app.ts:155`, `app.ts:301`.
- **What the code does:** a saved game is never cleared when it ends. On load, `startGame(saved)` calls `showEnd`, which opens the end sheet 500 ms later (0 ms with reduced motion).
- **What goes wrong:** the player finishes a game and closes the end sheet, then later clicks "Learn to play" on the landing page (`play/?learn`). `startLearn` closes the dialogs that are open now, but the end sheet's timer fires afterwards and opens it over the tutorial. Pressing Rematch there runs `startGame()` while the tutorial is still active: the board shows a fresh game under the step-1 tutorial panel. With `?rules`, the rules sheet and the end sheet stack, which is the "one dialog at a time" problem finding 11 was meant to fix. The fix only covers the case with no saved game (`app.ts:510`).
- **Fix:** don't call `showEnd` when restoring a finished game if `?learn` or `?rules` is in the URL. Simpler still: don't save a finished game, or don't reopen its end sheet on load.
- **If it is left:** returning players who use "Learn to play" or "How to play" get a "You win" or "Candle wins" sheet over the tutorial or the rules, and Rematch leaves the screen in a mixed state.

**2. Share does slow work before it calls `navigator.share`**
- **Where:** `app.ts:315-320`.
- **What the code does:** it waits for `canvas.toBlob` to make the PNG before calling `navigator.share` or `clipboard.writeText`. The canvas is the whole stage at up to 2× pixel density (about 2880×1800 on a desktop), so the PNG takes noticeable time to make on a phone.
- **What goes wrong:** browsers only allow sharing for a short time after a tap. Safari on iOS is known to be strict, and the phone is the main target. If that time runs out, the share fails, and the player sees the raw link text in `#share-note` plus a file download instead of the share sheet. I could not test this on Safari, so treat it as likely, not confirmed.
- **Fix:** make the blob when the end sheet opens (in `showEnd`) and keep it, so the click handler calls `share` straight away.
- **Also on this path:** a browser that has `navigator.share` but can't share files takes the text-only branch at line 319, returns, and never offers the image. The message "board image saved" also appears before the download has started.

**3. The first tutorial step is no longer read out to screen-reader users**
- **Where:** `app.ts:390` (removed `announce`), `play/index.html:37-39`.
- **What the code does:** it now relies on `#learn-lines` being a live region. That region sits inside `#learn`, which is `hidden` until `startLearn` shows it and fills it in the same step.
- **What goes wrong:** screen readers usually don't announce a live region that becomes visible and gets its content at the same moment. The old `announce()` wrote to `#live`, which is always on the page, so the first step was read out before this change. Step titles are no longer announced at all, because `#learn-title` is not a live region. Not checked with a screen reader.
- **Fix:** keep one `announce(st.title)` for the first step, or fill the region one frame after it is shown.
- **If it is left:** a screen-reader user who starts the tutorial hears "Next" and not the instructions.

**4. The new e2e test can't catch problems on the share path**
- **Where:** `tools/e2e/game.ts`, `p7Review`.
- **What the code does:** it replaces `canShare` and `share` with stand-ins and clicks the button from script, so only the "can share files" branch runs.
- **What goes wrong:** the clipboard-and-download branch, the cancelled-share branch and the expired-tap problem in finding 2 can all break without the test failing. It also clicks Share before the game is over, so the image it checks is never a final board.
- **Fix:** add one case without a `share` stand-in that checks for the download (Playwright's `page.waitForEvent('download')`), and one where the stand-in throws a cancel (`AbortError`).

**5. The shared image isn't just the board**
- **Where:** `app.ts:315`, with the canvas size set at `app.ts:466`.
- **What the code does:** `canvas.toBlob` saves the whole stage canvas.
- **What goes wrong:** on desktop the PNG includes the 300 px of empty table under the side column, so the board sits off-centre. It also includes the selection and last-move markers and the parallax offset.
- **Fix:** draw into a canvas cropped to the board, or clear the markers first.
- **If it is left:** shared images look off-centre on desktop.

**6. The tutorial lamp label lags the lamp for 700 ms**
- **Where:** `app.ts:75` and `app.ts:451`.
- **What goes wrong:** pressing Next moves the lamp on the board, but `renderChrome` doesn't run again until the next step is shown 700 ms later. Meanwhile the label still names the old position.
- **Fix:** call `renderChrome()` after the `view.setState` call on Next, and use `lampAt` once Next has been pressed.

## Could cut or tidy
- **The landing page's last section (`beats.ts:47`):** its new line says "Light's next move takes the Spire", but that section's board already shows the Spire taken (`beats.test.ts:60` confirms the game is over there). Saying "Light's move takes the Spire" would match the picture.
- **No unneeded code:** `leaveLearn`/`exitLearn` and the `newAfterRules` flag are each the smallest form of their fix.

## Checked and fine
- **New game from the tutorial:** `leaveLearn` resetting `busy` correctly clears a pending tutorial timer (the `learn !== at` guard). One narrow case: pressing Start while a tutorial move is still animating leaves that animation drawing over the new board for a few frames and asks the AI for a move twice. The second request supersedes the first. This is cosmetic only.
- **Share image:** the canvas uses a plain 2D context and the art comes from the same site, so `toBlob` works.
- **Player-strip labels:** the new code uses `setAttribute`, which is safe. Separately, an older risk: `settings.level` is read from localStorage without checking it and inserted as HTML (`app.ts:22`, `56`, `64`). On a shared `*.github.io` origin, another site there could plant a script in it.

## Not checked
- I ran no tests and no browser, and didn't check Safari's share behaviour or any screen reader.
- I didn't check the landing board size at window widths of 900–1100 px. The new 160 px left margin, plus 32 px on the right, takes width from an area that is only about 380 px wide at 900 px.
- `board.ts` changed again after this commit, and I reviewed only this commit's version.

To get a second opinion from someone who hasn't read this one, I can hand the diff to the `refuter` agent.
