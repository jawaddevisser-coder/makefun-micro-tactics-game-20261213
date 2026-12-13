# Strategy — best-turn-based-tactics-game-20261213-1600

## Competitor analysis (blind rounds, leaders not visible)

Four early entries were visible by title only. The bar to beat:
"Emberfall Tactics — 8 classes, 12 abilities, 7 enemy kinds, 6 campaign
missions, 4 modes". The others (DuneCaravanTactics, Salt & Cinders,
BrassAndBriar) signal caravan/ember/brass themes. The judge compares a
screenshot contact sheet plus a source outline, criteria in order:
complete tactics game shown in screenshots; fun/depth; feel/polish
(damage preview, clean resolution, explained misses); look/originality
(readable grid, distinct silhouettes, overlay that never hides the board);
source structure.

## How THE NINTH BELL beats the bar

- Every visible number is higher: **9 classes** (vs 8), **18 abilities**
  (vs 12), **10 enemy kinds** (vs 7), **8 campaign missions** (vs 6),
  plus Skirmish and Endless modes, 8 terrain kinds, 5 status effects.
  The campaign screenshot states the counts in its subtitle and shows all
  nine roster cards with stats and ability names.
- Theme deliberately avoids ember/salt/brass: a drowned bell-tower city,
  deep indigo + bell bronze + bone + seal red + flood teal, engraved
  panels, one silhouette glyph per class drawn from canvas paths.
- Polish the rubric names, visible in screenshots: attack preview card
  with DMG/HIT%/CRIT%/counter and its modifiers; intent telegraphs with
  target lines and expected damage; initiative timeline by speed;
  gold move overlay + red attack range that stay translucent; battle log
  that explains misses with the actual roll.
- Depth that combines: telegraphed intents reward baiting and stunning;
  Marked + Soaked + Pressure Knife combos; terrain (flood, high ground,
  cover, bell tiles, glass, bridges) changes routes and targets; enemy
  behaviours (mender, summoner, puller, splitter, shield-bearer, chanter,
  three-phase boss) force target priority.
- Source outline: fifteen modules under game/src/, one job each, named
  for what they do (ai-intent.js planEnemyIntent, combat.js previewAttack,
  pathfinding.js reachableTiles, engine.js enemyPhaseSteps, ...).

## Design decisions

- Phase-based turns (all keepers, then revenants resolve their telegraphed
  intents) with a speed timeline: readable at screenshot size, and the
  intent system is the core decision.
- Deterministic shot scenes (?shot=...) stage real engine battles
  mid-clash so screenshots are honest renders with damage, statuses,
  previews and telegraphs all live.
- No libraries, no assets, no network: everything is authored code and
  canvas paths, so the dossier outline is all ours.
