# CHECK — THE NINTH BELL (13 Dec 2026)

## Logic tests (node, engine modules imported directly)

- All 15 game/src/*.js files pass `node --check`.
- All 8 campaign missions construct: 12x9 grids, 5 heroes, 5–8 enemies,
  one telegraphed intent per enemy (labels verified, e.g. HUNTS BELL,
  HITS ~4, SHIELDS, MENDS).
- Full-battle simulation (heroes idle, enemy phases resolve): mission 1
  lost at round 10, boss mission lost at round 7, endless still running
  at round 15 — enemy AI advances, attacks, summons and ends battles.
- reachableTiles from a hero start: 19 tiles (terrain costs applied).
  Ability shapes: cross 5, cone 9, ring 9, line 5 tiles.
  previewAttack returns damage/hit/crit/counter/notes.
  useAbility spends energy, sets cooldown, marks acted.
- Skirmish generator with a constant rng terminates (guard added after
  the first test hung on squad picking).

## Screenshots (headless Chromium, real renders of ?shot= scenes)

Taken with the Playwright Chromium build on this VM
(~/.cache/ms-playwright/chromium-1255) against `node serve.ts`,
window 1280x720, converted PNG -> JPEG quality 82. Each was visually
inspected; overlays, intent labels, panel overlaps and staging were
fixed and re-shot.

- screenshots/1-cover.jpg — 1280x720, 170138 bytes
- screenshots/2-campaign.jpg — 1280x720, 160173 bytes
- screenshots/3-combat.jpg — 1280x720, 164852 bytes
- screenshots/4-boss.jpg — 1280x720, 169051 bytes

All under the 256 KiB cap, long side 1280, short side 720.

## Grader-style test

Entry copied to a read-only tree, `main.ts` run as user `nobody` with
cwd=/ and MAKEFUN_OUTPUT_DIR set, twice into fresh folders:

- Both runs succeed; `diff -r` of the two outputs: byte-identical.
- Every output file mode 0644, every game/screenshots folder 0755.
- dossier.json written, 1005400 bytes (cap 1.5 MiB).
- game/ in output: 18 entries, 115359 bytes (caps 993 / 48 MiB).
- First run exposed an EPERM chmod on the output root when it is owned
  by someone else; main.ts no longer chmods the output root itself.

## Freshness anchor

.makefun/freshness.json is the kit's canonical form
({"scheme":"drand-quicknet","chain":...,"round":...,"signature":...,
"wallet":...} + line feed), 382 bytes, drand round 6724901 (after the
16:00 UTC opening), committed alone as the root commit.
