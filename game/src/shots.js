// Deterministic screenshot scenes (?shot=cover|campaign|combat|boss&seed=7).
// Each builds a real battle through the engine, then stages damage,
// statuses and selection so the render shows the game mid-decision —
// the same pixels on every load.

import { MISSIONS } from './data-missions.js';
import { createBattle, logLine } from './engine.js';
import { applyStatus } from './combat.js';
import { planAllIntents } from './ai-intent.js';

function stageBattle(missionIndex, seed) {
  const battle = createBattle(MISSIONS[missionIndex], seed, 'campaign');
  battle.round = 3;
  return battle;
}

// Stage units mid-clash so the board reads as a battle, not a deployment.
function place(battle, side, positions) {
  battle.units.filter((u) => u.side === side).forEach((unit, i) => {
    if (positions[i]) { unit.x = positions[i][0]; unit.y = positions[i][1]; }
  });
}

function wound(battle, side, index, hp, statuses = []) {
  const unit = battle.units.filter((u) => u.side === side)[index];
  if (!unit) return null;
  unit.hp = Math.min(unit.maxHp, hp);
  for (const s of statuses) applyStatus(unit, s);
  return unit;
}

export function setupShot(name, seed = 7) {
  if (name === 'campaign') {
    return { screen: 'campaign', hoverMission: 2,
      progress: { stars: { m1: 3, m2: 2 }, unlocked: 4, bestWave: 5 } };
  }
  if (name === 'combat') {
    const battle = stageBattle(5, seed);
    place(battle, 'hero', [[3, 4], [3, 2], [4, 6], [6, 6], [2, 6]]);
    place(battle, 'enemy', [[7, 3], [7, 5], [9, 4], [8, 6], [6, 2], [9, 2], [8, 7]]);
    wound(battle, 'hero', 0, 16, ['shielded']);
    wound(battle, 'hero', 3, 21);
    wound(battle, 'enemy', 0, 11, ['soaked', 'marked']);
    wound(battle, 'enemy', 1, 14, ['soaked']);
    wound(battle, 'enemy', 3, 22, ['anchored']);
    wound(battle, 'enemy', 5, 9, ['stunned']);
    const alchemist = battle.units.filter((u) => u.side === 'hero')[0];
    alchemist.energy = 5;
    logLine(battle, 'Choir Archer hits Choir Husk for 9 CRIT.', 'good');
    logLine(battle, 'Harpoon Wraith misses Diver (rolled 91 vs 64% to hit).');
    logLine(battle, 'Mist Alchemist arms Brine Flask — cross of brine, Soaked to all inside.', 'ability');
    planAllIntents(battle);
    const foe = battle.units.filter((u) => u.side === 'enemy')[0];
    return { screen: 'battle', battle, selectedId: alchemist.id,
      armedAbility: 'brineFlask', aimTile: { x: 7, y: 4 },
      cursor: { x: foe.x, y: foe.y }, previewTargetId: foe.id };
  }
  if (name === 'boss') {
    const battle = stageBattle(7, seed);
    battle.round = 6;
    place(battle, 'hero', [[5, 3], [7, 4], [3, 3], [4, 6], [6, 6]]);
    place(battle, 'enemy', [[8, 3], [9, 2], [9, 5], [8, 6], [7, 7], [10, 4]]);
    const boss = battle.units.find((u) => u.kindId === 'sunkenCantor');
    boss.hp = 41;
    applyStatus(boss, 'marked');
    wound(battle, 'hero', 0, 24, ['shielded']);
    wound(battle, 'hero', 1, 19, ['soaked']);
    wound(battle, 'hero', 3, 13);
    wound(battle, 'enemy', 1, 10, ['anchored']);
    wound(battle, 'enemy', 3, 12);
    const diver = battle.units.filter((u) => u.side === 'hero')[1];
    diver.energy = 4;
    logLine(battle, 'The Sunken Cantor changes the hymn — phase two: it calls the choir!', 'hurt');
    logLine(battle, 'Bellwarden rings Tolling Guard. The line holds.', 'ability');
    planAllIntents(battle);
    return { screen: 'battle', battle, selectedId: diver.id,
      cursor: { x: boss.x, y: boss.y }, previewTargetId: boss.id };
  }
  // cover: hold the bell, mid-decision
  const battle = stageBattle(2, seed);
  place(battle, 'hero', [[3, 3], [3, 5], [2, 4], [6, 5], [2, 2]]);
  place(battle, 'enemy', [[7, 3], [8, 2], [9, 4], [8, 5], [9, 6], [10, 1], [7, 6]]);
  wound(battle, 'hero', 0, 27, ['shielded']);
  wound(battle, 'hero', 1, 31);
  wound(battle, 'hero', 3, 15, ['soaked']);
  wound(battle, 'enemy', 0, 12, ['marked']);
  wound(battle, 'enemy', 2, 14);
  wound(battle, 'enemy', 3, 18, ['anchored']);
  wound(battle, 'enemy', 5, 9);
  battle.bell.hp = 22;
  const warden = battle.units.filter((u) => u.side === 'hero')[3];
  warden.energy = 4;
  logLine(battle, 'Tidecaller uses Riptide! Drowned Thrall pushed into the flood, Soaked.', 'ability');
  logLine(battle, 'Choir Archer hits Gull Sniper for 8. No counter — out of its range.', 'good');
  planAllIntents(battle);
  const foe = battle.units.filter((u) => u.side === 'enemy')[0];
  return { screen: 'battle', battle, selectedId: warden.id,
    cursor: { x: foe.x, y: foe.y }, previewTargetId: foe.id };
}
