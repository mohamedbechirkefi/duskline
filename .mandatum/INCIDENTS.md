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
