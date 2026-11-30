# Incident log: Original browser strategy game

Entries are added only when the process itself did something worth knowing: a check
caught an error, a check missed one, a gate changed an outcome, or the overhead was not
worth it. Quiet sessions add nothing.

Each entry: date, what happened, how it was noticed, what it cost, and the rule that
changed because of it (or "no change" and why).

## 2026-11-30: gate hook false positive on a STATUS.md write

What happened: a python edit of STATUS.md was blocked as OWNER because the ledger text it
wrote quoted the gate-config file's name. The command never touched that file. A separate
block, correctly, stopped a one-word wording fix to the approved charter.
Noticed: hook message. Cost: two retries' worth of time; the charter fix was dropped, not
retried. Rule: write STATUS.md ledger rows with the Edit tool; never edit the approved
charter, raise an amendment instead.

## 2026-11-30: P1 evidence overwritten by a re-measure (P2 session)

- **What happened:** To confirm that rebaking the committed placeholder set (contact sprites now at 4x samples) kept the shadow check green, I reran `tools/spike/measure.ts` headless. The script wrote to fixed paths, so it replaced `runs/p1-frame-times.json` and `runs/p1-shadows/*.png`, which journal `2026-11-30-p1-art-pipeline-spike` cites, with a headless 60 Hz run (shadows pass, median 16.7 ms, first load 881,533 bytes).
- **Damage:** working copies only. The committed originals in 16d5bdc are intact. A `git restore` was stopped by the DESTRUCTIVE hook and is pending as G-004; the two paths stay modified and are excluded from every commit until the owner answers.
- **Fix:** `tools/spike/measure.ts` now requires `--label`, writes `runs/spike-<label>.json` and refuses to write over an existing result.

## 2026-11-30: wrong reasoning in a recommendation the owner acted on (S-006 A1)

- **What happened:** Sheet S-006 recommended a swap rule as "the standard fix for a first- or second-move edge". It only fixes a first-player edge; the measured edge is the second player's (Light 41.2%). The owner chose it.
- **Noticed:** while working out how the AI should decide the swap, before any code or run.
- **Cost:** one round trip to the owner; no code, no runs.
- **Rule:** before recommending a rule change for balance, write down in one line which side it moves value toward and check that against the measured sign of the edge.
