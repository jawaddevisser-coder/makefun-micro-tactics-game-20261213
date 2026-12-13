# THE NINTH BELL

[![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jawaddevisser-coder/makefun-micro-tactics-game-20261213/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jawaddevisser-coder/makefun-micro-tactics-game-20261213/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

Bounty: https://make.fun/c/best-turn-based-tactics-game-20261213-1600

Turn-based tactics in a drowned city. Nine bell-keepers hold the streets
against the revenants of the flood, and every enemy commits to a
telegraphed intent you can read, bait and break.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server. No build step, no network:
the whole game is plain files under `game/`.

Hand in the entry the way the grader runs it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## What is in the game

- **9 keeper classes**, each with its own silhouette glyph, stats and two
  abilities: Bellwarden, Tidecaller, Harpooner, Candle Nun, Ropemaster,
  Diver, Choir Archer, Anchor Knight, Mist Alchemist.
- **18 active abilities** with energy costs and cooldowns — line, cross,
  ring, cone and single-target shapes, pushes, pulls, a dash, a taunt,
  heals and wards.
- **10 revenant kinds** with distinct behaviours: charger, shield-bearer,
  sniper, summoner, enemy mender, splitter (bursts into mites), mite,
  puller, chanter, and the three-phase boss, The Sunken Cantor.
- **8 campaign missions** on a map of the drowned street — rout, protect
  the bell, survive N rounds, reach the shrine, silence the boss — with
  stars and unlocks saved in localStorage, plus **Skirmish** (seeded map)
  and **Endless Tolling** (rising waves): 3 modes.
- **8 terrain kinds that change the plan**: floodwater (cost 2, soaks),
  high ground (+1 range, +2 damage), rubble cover (−3 ranged damage),
  bell tiles (energy + accuracy), reef (impassable), bridges, broken
  glass (3 HP to cross), wet stone.
- **5 status effects**: Soaked, Stunned, Shielded, Marked, Anchored —
  combos are the game (mark, soak, then pressure-knife).
- **Readable tactics**: gold move highlight with terrain costs and a
  dashed path preview, red attack range, initiative timeline by speed,
  red intent telegraphs (target, destination, expected damage) computed
  before your phase, and an attack preview with exact DMG / HIT% /
  CRIT% / counter before you commit. Misses log the roll that caused them.
- **Controls**: mouse and touch, plus full keyboard — arrows/WASD cursor,
  Enter select/confirm, Tab next keeper, 1–2 abilities, Space end turn,
  U undo move, Esc cancel, H help, M mute. Synthesised WebAudio bell,
  splash and strike sounds, starting only after your first interaction.

## Layout

`game/src/` is split one job per file: `data-heroes.js`, `data-enemies.js`,
`data-missions.js`, `terrain.js`, `pathfinding.js`, `combat.js`,
`ai-intent.js`, `engine.js`, `render-board.js`, `render-ui.js`,
`audio.js`, `input.js`, `save.js`, `shots.js`, `main.js`.
Screenshots are deterministic scenes of the game's own code
(`?shot=cover|campaign|combat|boss&seed=7`).
