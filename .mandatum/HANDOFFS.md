# Handoffs

Oldest first. STATUS.md holds only the current one.

## H-001 (archived 2026-11-30)

2026-11-30. The charter is revised to the owner's answers and approved (G-001, D-002); the
owner applied the config (G-002). D-003 supersedes D-001: 2.5D canvas, no Three.js. P0:
the rules are in `docs/rules.md`; the engine and AI are in `src/engine/` (`npm test`, 14
tests, Node 22.21 via `.nvmrc`); self-play runs with `node tools/selfplay.ts` (results in
`runs/`). Three tuning iterations are used (D-004). P0 waits on S-001 (lamp cadence).
Next: if the owner answers (a), set `lampStep: 'round'` and `lampStart: 6` as defaults,
update rules.md section 3, then close P0 with `/mandatum:verify`; if (b), the next change
(a swap rule) goes to the owner first. Meanwhile P1 (2.5D art pipeline) is unblocked;
write its phase doc. Blender is not installed, so choosing the baking tool is P1's first
task, and any third-party renderer needs a RIGHTS check. Nothing has left this machine.
Run commands with `export PATH=~/.nvm/versions/node/v22.21.0/bin:$PATH` (the default
node is v15), and pass flags explicitly: zsh does not split variables.
