// Battle state and rules: deployment, hero actions, the enemy phase that
// executes telegraphed intents, objectives, waves and mission stars.

import { parseMissionMap, terrainIdAt, manhattan } from './terrain.js';
import { heroClassById, abilityById } from './data-heroes.js';
import { enemyKindById } from './data-enemies.js';
import { reachableTiles, unitAt, abilityAreaTiles, dominantDirection } from './pathfinding.js';
import { makeRng, rollAttack, healUnit, applyStatus, hasStatus, cleanseOneStatus, tickStatuses, effectiveRange } from './combat.js';
import { planAllIntents, livingUnits, bossPhase } from './ai-intent.js';

let nextUnitId = 1;

export function makeHeroUnit(classId, x, y) {
  const c = heroClassById(classId);
  return { id: nextUnitId++, side: 'hero', classId, name: c.name, glyph: c.glyph, color: c.color,
    x, y, hp: c.hp, maxHp: c.hp, move: c.move, range: c.range, damage: c.damage, armor: c.armor,
    speed: c.speed, abilities: c.abilities.slice(), cooldowns: {}, energy: 2, status: {},
    moved: false, acted: false, taunting: false, soakBonus: classId === 'diver' ? 3 : 0 };
}

export function makeEnemyUnit(kindId, x, y, waveScale = 0) {
  const k = enemyKindById(kindId);
  const bonus = waveScale * 2;
  return { id: nextUnitId++, side: 'enemy', kindId, name: k.name, glyph: k.glyph, color: k.color,
    behaviour: k.behaviour, x, y, hp: k.hp + bonus, maxHp: k.hp + bonus, move: k.move, range: k.range,
    damage: k.damage + Math.floor(waveScale / 2), armor: k.armor, speed: k.speed,
    abilities: [], cooldowns: {}, energy: 0, status: {}, moved: false, acted: false, taunting: false, soakBonus: 0 };
}

export function createBattle(mission, seed = 7, mode = 'campaign') {
  nextUnitId = 1;
  const parsed = parseMissionMap(mission.map);
  const battle = { mission, mode, seed, rng: makeRng(seed * 2654435761),
    width: parsed.width, height: parsed.height, terrain: parsed.terrain,
    escapeZone: parsed.escapeZone, units: [], round: 1, phase: 'player', wave: 1,
    log: [], intents: new Map(), heroesDown: 0, result: null, stars: 0,
    bell: null, enemySpawns: parsed.enemySpawns };
  mission.squad.forEach((classId, i) => {
    const s = parsed.heroSpawns[i % parsed.heroSpawns.length];
    battle.units.push(makeHeroUnit(classId, s.x, s.y));
  });
  mission.enemies.forEach((kindId, i) => {
    const s = parsed.enemySpawns[i % parsed.enemySpawns.length];
    battle.units.push(makeEnemyUnit(kindId, s.x, s.y));
  });
  if (parsed.bellTiles.length && (mission.bellHp || mission.objective === 'protect' || mission.objective === 'endless')) {
    const b = parsed.bellTiles[0];
    battle.bell = { x: b.x, y: b.y, hp: mission.bellHp || 30, maxHp: mission.bellHp || 30 };
  }
  logLine(battle, mission.name + ' — ' + mission.objectiveText + '.');
  logLine(battle, 'Red telegraphs show every revenant intent. Move, stun or kill to break them.');
  planAllIntents(battle);
  return battle;
}

export function logLine(battle, text, kind = 'info') {
  battle.log.push({ text, kind, round: battle.round });
  if (battle.log.length > 60) battle.log.shift();
}

export function heroCanAct(unit) {
  return unit.side === 'hero' && unit.hp > 0 && !unit.acted && !hasStatus(unit, 'stunned');
}

// Move along the Dijkstra path; glass and flood bite on entry.
export function moveUnit(battle, unit, destX, destY) {
  const reachable = reachableTiles(battle, unit);
  const node = reachable.get(destX + ',' + destY);
  if (!node) return { ok: false, reason: 'out of reach' };
  const before = { x: unit.x, y: unit.y, hp: unit.hp, status: { ...unit.status } };
  unit.x = destX; unit.y = destY; unit.moved = true;
  const t = terrainIdAt(battle, destX, destY);
  if (t === 'glass') { unit.hp = Math.max(1, unit.hp - 3); logLine(battle, unit.name + ' crosses broken glass (-3 HP).', 'hurt'); }
  if (t === 'flood') { applyStatus(unit, 'soaked'); logLine(battle, unit.name + ' wades into the flood — Soaked.', 'hurt'); }
  if (battle.escapeZone && destX === battle.escapeZone.x && destY === battle.escapeZone.y && unit.side === 'hero') {
    battle.result = 'won';
  }
  return { ok: true, undo: before };
}

export function undoMove(battle, unit, undo) {
  unit.x = undo.x; unit.y = undo.y; unit.hp = undo.hp; unit.status = undo.status; unit.moved = false;
  if (battle.result === 'won' && battle.mission.objective === 'reach') battle.result = null;
  logLine(battle, unit.name + ' steps back. Undo spent.');
}

function onUnitDeath(battle, unit, killerName) {
  logLine(battle, unit.name + ' falls' + (killerName ? ' to ' + killerName : '') + '.', unit.side === 'hero' ? 'hurt' : 'good');
  if (unit.side === 'hero') battle.heroesDown += 1;
  if (unit.kindId === 'mireHusk') {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = unit.x + dx, ny = unit.y + dy;
      if (nx >= 0 && ny >= 0 && nx < battle.width && ny < battle.height && !unitAt(battle, nx, ny)
          && terrainIdAt(battle, nx, ny) !== 'reef' && battle.units.filter((u) => u.kindId === 'mireMite' && u.hp > 0).length < 2) {
        battle.units.push(makeEnemyUnit('mireMite', nx, ny));
        logLine(battle, 'A Mire Mite crawls out of the husk!', 'hurt');
      }
    }
  }
  if (unit.kindId === 'sunkenCantor') logLine(battle, 'The hymn stops. The water forgets the words.', 'good');
}

export function basicAttack(battle, attacker, defender) {
  const result = rollAttack(battle, attacker, defender);
  if (!result.hit) {
    logLine(battle, attacker.name + ' misses ' + defender.name + ' (' + result.reason + ').');
  } else {
    logLine(battle, attacker.name + ' hits ' + defender.name + ' for ' + result.damage + (result.crit ? ' CRIT' : '') + result.reason + '.',
      defender.side === 'hero' ? 'hurt' : 'good');
    attacker.energy = Math.min(5, (attacker.energy || 0) + 1);
  }
  if (defender.hp <= 0) onUnitDeath(battle, defender, attacker.name);
  else if (result.hit && result.preview.canCounter) {
    const counter = Math.max(1, result.preview.counterDamage);
    attacker.hp = Math.max(0, attacker.hp - counter);
    logLine(battle, defender.name + ' counters for ' + counter + '.', attacker.side === 'hero' ? 'hurt' : 'good');
    if (attacker.hp <= 0) onUnitDeath(battle, attacker, defender.name);
  }
  attacker.acted = true;
  checkBattleEnd(battle);
  return result;
}

function pushUnit(battle, unit, dx, dy, tiles) {
  for (let i = 0; i < tiles; i++) {
    const nx = unit.x + dx, ny = unit.y + dy;
    if (nx < 0 || ny < 0 || nx >= battle.width || ny >= battle.height) break;
    if (terrainIdAt(battle, nx, ny) === 'reef' || unitAt(battle, nx, ny)) {
      unit.hp = Math.max(0, unit.hp - 3);
      logLine(battle, unit.name + ' slams into wreckage (-3 HP).', unit.side === 'hero' ? 'hurt' : 'good');
      break;
    }
    unit.x = nx; unit.y = ny;
  }
  if (unit.hp <= 0) onUnitDeath(battle, unit, 'the flood');
}

// Resolve an ability aimed at a tile. Returns the affected units so the UI
// can flash them. Cooldown and energy are spent here, once.
export function useAbility(battle, unit, abilityId, tx, ty) {
  const ability = abilityById(abilityId);
  const affected = [];
  unit.energy -= ability.energy;
  unit.cooldowns[abilityId] = ability.cooldown;
  unit.acted = true;
  const aimX = ability.target === 'self' ? unit.x : tx;
  const aimY = ability.target === 'self' ? unit.y : ty;
  if (ability.dash) {
    const target = unitAt(battle, tx, ty);
    if (target) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = target.x + dx, ny = target.y + dy;
        if (nx >= 0 && ny >= 0 && nx < battle.width && ny < battle.height && !unitAt(battle, nx, ny)
            && terrainIdAt(battle, nx, ny) !== 'reef') { unit.x = nx; unit.y = ny; break; }
      }
    }
  }
  const area = abilityAreaTiles(battle, ability.shape, unit.x, unit.y, aimX, aimY);
  const dir = dominantDirection(unit.x, unit.y, aimX, aimY);
  logLine(battle, unit.name + ' uses ' + ability.name + '!', 'ability');
  for (const tile of area) {
    const target = unitAt(battle, tile.x, tile.y);
    if (!target) continue;
    const friendly = target.side === unit.side;
    if (ability.power < 0 || ability.status === 'shielded') {
      if (!friendly) continue;
      if (ability.power < 0) {
        const healed = healUnit(target, -ability.power);
        if (healed) logLine(battle, target.name + ' recovers ' + healed + ' HP.', 'good');
        const cleansed = cleanseOneStatus(target);
        if (cleansed) logLine(battle, target.name + ' is cleansed of ' + cleansed + '.', 'good');
      }
      if (ability.status) { applyStatus(target, ability.status); logLine(battle, target.name + ' gains ' + ability.status + '.', 'good'); }
      affected.push(target);
    } else {
      if (friendly && target !== unit) continue;
      if (target === unit && ability.shape !== 'ring') continue;
      let power = ability.power;
      if (ability.bonusVsSoaked && hasStatus(target, 'soaked')) power += ability.bonusVsSoaked;
      const result = rollAttack(battle, unit, target, power);
      if (result.hit) {
        logLine(battle, ability.name + ' hits ' + target.name + ' for ' + result.damage + (result.crit ? ' CRIT' : '') + '.',
          target.side === 'hero' ? 'hurt' : 'good');
        if (ability.status && target.hp > 0) applyStatus(target, ability.status);
        if (ability.push && target.hp > 0) pushUnit(battle, target, dir.dx, dir.dy, ability.push);
        if (ability.pull && target.hp > 0) pushUnit(battle, target, -dir.dx, -dir.dy, ability.pull);
      } else {
        logLine(battle, ability.name + ' misses ' + target.name + ' (' + result.reason + ').');
      }
      if (target.hp <= 0) onUnitDeath(battle, target, unit.name);
      affected.push(target);
    }
  }
  if (ability.taunt) { unit.taunting = true; logLine(battle, unit.name + ' drops the anchor — all eyes on the knight.', 'ability'); }
  checkBattleEnd(battle);
  return affected;
}

export function abilityReady(unit, abilityId) {
  const ability = abilityById(abilityId);
  return (unit.cooldowns[abilityId] || 0) <= 0 && unit.energy >= ability.energy;
}

// The enemy phase, as a list of steps the UI plays back one by one. Each
// step executes the intent telegraphed at the start of the player phase;
// if the target moved out of reach, the revenant replans on the spot.
export function enemyPhaseSteps(battle) {
  const enemies = livingUnits(battle, 'enemy').slice().sort((a, b) => b.speed - a.speed);
  return enemies.map((enemy) => () => executeEnemyIntent(battle, enemy));
}

function executeEnemyIntent(battle, enemy) {
  if (enemy.hp <= 0 || battle.result) return;
  if (hasStatus(enemy, 'stunned')) {
    logLine(battle, enemy.name + ' is stunned and loses its turn.', 'good');
    return;
  }
  const intent = battle.intents.get(enemy.id);
  const heroes = livingUnits(battle, 'hero');
  if (!heroes.length) return;

  const moveToward = (tx, ty) => {
    const reachable = reachableTiles(battle, enemy);
    let best = null;
    for (const node of reachable.values()) {
      const score = -manhattan(node.x, node.y, tx, ty) * 10 - node.cost;
      if (!best || score > best.score) best = { x: node.x, y: node.y, score };
    }
    if (best) { enemy.x = best.x; enemy.y = best.y; }
    if (terrainIdAt(battle, enemy.x, enemy.y) === 'flood') applyStatus(enemy, 'soaked');
  };

  if (intent && intent.kind === 'heal') {
    const target = battle.units.find((u) => u.id === intent.targetId && u.hp > 0);
    if (target) {
      moveToward(target.x, target.y);
      const healed = healUnit(target, intent.amount || 10);
      logLine(battle, enemy.name + ' mends ' + target.name + ' for ' + healed + ' HP.', 'hurt');
      return;
    }
  }
  if (intent && intent.kind === 'summon') {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) {
      const nx = enemy.x + dx, ny = enemy.y + dy;
      if (nx >= 0 && ny >= 0 && nx < battle.width && ny < battle.height && !unitAt(battle, nx, ny)
          && terrainIdAt(battle, nx, ny) !== 'reef') {
        battle.units.push(makeEnemyUnit(enemy.kindId === 'sunkenCantor' ? 'choirHusk' : 'thrall', nx, ny, battle.wave - 1));
        logLine(battle, enemy.name + ' calls a revenant out of the flood!', 'hurt');
        return;
      }
    }
    logLine(battle, enemy.name + ' calls, but the flood has no room to answer.');
    return;
  }
  if (intent && intent.kind === 'shield') {
    const target = battle.units.find((u) => u.id === intent.targetId && u.hp > 0);
    if (target) { applyStatus(target, 'shielded'); logLine(battle, enemy.name + ' wards ' + target.name + '.', 'hurt'); return; }
  }
  if (intent && intent.kind === 'peal') {
    logLine(battle, 'The Sunken Cantor rings the final peal!', 'hurt');
    for (const hero of heroes) {
      if (manhattan(enemy.x, enemy.y, hero.x, hero.y) <= 1) {
        hero.hp = Math.max(0, hero.hp - (intent.amount || 10));
        logLine(battle, 'The peal slams ' + hero.name + ' for ' + (intent.amount || 10) + '.', 'hurt');
        if (hero.hp <= 0) onUnitDeath(battle, hero, enemy.name);
      }
    }
    checkBattleEnd(battle);
    return;
  }
  if (intent && (intent.kind === 'bell' || intent.kind === 'advance') && intent.targetId === 'bell' && battle.bell) {
    moveToward(battle.bell.x, battle.bell.y);
    if (manhattan(enemy.x, enemy.y, battle.bell.x, battle.bell.y) <= 1) {
      const dmg = Math.max(1, enemy.damage - 2);
      battle.bell.hp = Math.max(0, battle.bell.hp - dmg);
      logLine(battle, enemy.name + ' strikes the bell for ' + dmg + ' (bell ' + battle.bell.hp + ' HP).', 'hurt');
    }
    checkBattleEnd(battle);
    return;
  }

  // Attack: the telegraphed target first, else the frailest in reach.
  let target = intent && intent.targetId ? battle.units.find((u) => u.id === intent.targetId && u.hp > 0) : null;
  if (target && manhattan(enemy.x, enemy.y, target.x, target.y) > effectiveRange(battle, enemy) + enemy.move) {
    logLine(battle, enemy.name + ' loses ' + target.name + ' — the telegraph is broken.', 'good');
    target = null;
  }
  if (!target) target = heroes.slice().sort((a, b) => a.hp - b.hp)[0];
  if (manhattan(enemy.x, enemy.y, target.x, target.y) > effectiveRange(battle, enemy)) {
    moveToward(target.x, target.y);
  }
  if (manhattan(enemy.x, enemy.y, target.x, target.y) <= effectiveRange(battle, enemy)) {
    const wasActed = enemy.acted;
    basicAttack(battle, enemy, target);
    enemy.acted = wasActed;
    if (target.hp > 0 && enemy.behaviour === 'puller') {
      const dir = dominantDirection(enemy.x, enemy.y, target.x, target.y);
      pushUnit(battle, target, -dir.dx, -dir.dy, 2);
      logLine(battle, enemy.name + ' hauls ' + target.name + ' toward the pack!', 'hurt');
    }
    if (target.hp > 0 && enemy.behaviour === 'chanter') {
      applyStatus(target, 'marked');
      logLine(battle, target.name + ' is Marked by the drowned hymn.', 'hurt');
    }
  } else {
    logLine(battle, enemy.name + ' advances on ' + target.name + '.');
  }
  checkBattleEnd(battle);
}

export function startPlayerRound(battle) {
  battle.round += 1;
  battle.phase = 'player';
  for (const unit of battle.units) {
    if (unit.hp <= 0) continue;
    unit.moved = false; unit.acted = false; unit.taunting = false;
    tickStatuses(unit);
    for (const id of Object.keys(unit.cooldowns)) {
      if (unit.cooldowns[id] > 0) unit.cooldowns[id] -= 1;
    }
    if (unit.side === 'hero') {
      unit.energy = Math.min(5, unit.energy + 1 + (terrainIdAt(battle, unit.x, unit.y) === 'bell' ? 1 : 0));
    }
  }
  if (battle.mission.objective === 'endless' && livingUnits(battle, 'enemy').length === 0) {
    spawnEndlessWave(battle);
  }
  planAllIntents(battle);
  logLine(battle, 'Round ' + battle.round + ' — your move, keepers.');
  checkBattleEnd(battle);
}

function spawnEndlessWave(battle) {
  battle.wave += 1;
  const pool = ['thrall', 'mireHusk', 'gullSniper', 'choirHusk', 'harpoonWraith', 'revenant', 'tideHag', 'brineMender'];
  const count = Math.min(9, 4 + battle.wave);
  for (let i = 0; i < count; i++) {
    const s = battle.enemySpawns[i % battle.enemySpawns.length];
    if (!unitAt(battle, s.x, s.y)) {
      battle.units.push(makeEnemyUnit(pool[Math.floor(battle.rng() * pool.length)], s.x, s.y, battle.wave - 1));
    }
  }
  logLine(battle, 'Wave ' + battle.wave + ' rises from the flood!', 'hurt');
}

export function checkBattleEnd(battle) {
  if (battle.result) return battle.result;
  const heroes = livingUnits(battle, 'hero');
  const enemies = livingUnits(battle, 'enemy');
  const objective = battle.mission.objective;
  if (!heroes.length) battle.result = 'lost';
  else if (battle.bell && battle.bell.hp <= 0 && objective !== 'endless') battle.result = 'lost';
  else if (objective === 'boss' && !enemies.some((u) => u.kindId === 'sunkenCantor')) battle.result = 'won';
  else if ((objective === 'rout' || objective === 'protect') && !enemies.length) battle.result = 'won';
  else if (objective === 'survive' && battle.round > (battle.mission.surviveRounds || 6)) battle.result = 'won';
  if (battle.result === 'won') {
    battle.stars = 1 + (battle.heroesDown === 0 ? 1 : 0) + (battle.round <= 6 ? 1 : 0);
    logLine(battle, 'The bell rings clear. Mission complete — ' + battle.stars + ' star(s).', 'good');
  }
  if (battle.result === 'lost') logLine(battle, 'The water takes the street. The bell falls silent.', 'hurt');
  return battle.result;
}

export function initiativeOrder(battle) {
  return battle.units.filter((u) => u.hp > 0).slice().sort((a, b) => b.speed - a.speed || a.id - b.id);
}

export { bossPhase };
