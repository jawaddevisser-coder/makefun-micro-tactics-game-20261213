// Enemy brains. At the start of the player phase every revenant commits to
// a telegraphed intent — target, destination, expected damage — drawn on
// the board. Move the target or kill the revenant and the intent fails;
// stand still and it lands exactly as shown.

import { reachableTiles, unitAt } from './pathfinding.js';
import { previewAttack, effectiveRange, hasStatus } from './combat.js';
import { terrainIdAt, manhattan } from './terrain.js';

export function livingUnits(battle, side) {
  return battle.units.filter((u) => u.hp > 0 && u.side === side);
}

// How much a revenant wants a keeper: frail and healing keepers first,
// a taunting Anchor Knight overrides everything it can reach.
export function targetValue(battle, enemy, hero) {
  let value = 100 - hero.hp * 2;
  if (hero.classId === 'candleNun') value += 22;
  if (hero.classId === 'choirArcher' || hero.classId === 'mistAlchemist') value += 10;
  if (hasStatus(hero, 'marked')) value += 30;
  if (hero.taunting) value += 400;
  value -= manhattan(enemy.x, enemy.y, hero.x, hero.y) * 6;
  return value;
}

// Tile quality for a revenant: high ground and cover good, flood and
// glass bad, standing beside the bell very good if it hunts the bell.
export function scoreEnemyTile(battle, enemy, x, y) {
  const t = terrainIdAt(battle, x, y);
  let score = 0;
  if (t === 'high') score += 18;
  if (t === 'cover') score += 14;
  if (t === 'flood') score -= 10;
  if (t === 'glass') score -= 12;
  if (t === 'bell') score += 6;
  return score;
}

function bestTileToHit(battle, enemy, target) {
  const reachable = reachableTiles(battle, enemy);
  let best = null;
  for (const node of reachable.values()) {
    const dist = manhattan(node.x, node.y, target.x, target.y);
    const range = enemy.range + (terrainIdAt(battle, node.x, node.y) === 'high' ? 1 : 0);
    if (dist < 1 || dist > range) continue;
    const score = scoreEnemyTile(battle, enemy, node.x, node.y) - node.cost;
    if (!best || score > best.score) best = { x: node.x, y: node.y, score };
  }
  return best;
}

function closestReachableTile(battle, enemy, tx, ty) {
  const reachable = reachableTiles(battle, enemy);
  let best = null;
  for (const node of reachable.values()) {
    const score = -manhattan(node.x, node.y, tx, ty) * 10 + scoreEnemyTile(battle, enemy, node.x, node.y);
    if (!best || score > best.score) best = { x: node.x, y: node.y, score };
  }
  return best || { x: enemy.x, y: enemy.y };
}

// One revenant's committed plan for the coming enemy phase.
export function planEnemyIntent(battle, enemy) {
  if (hasStatus(enemy, 'stunned')) {
    return { enemyId: enemy.id, kind: 'stunned', label: 'STUNNED', fromX: enemy.x, fromY: enemy.y };
  }
  const heroes = livingUnits(battle, 'hero');
  if (!heroes.length) return { enemyId: enemy.id, kind: 'wait', label: 'WAITS', fromX: enemy.x, fromY: enemy.y };

  if (enemy.behaviour === 'mender') {
    const wounded = livingUnits(battle, 'enemy').filter((u) => u !== enemy && u.hp < u.maxHp)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded) {
      const tile = bestTileToHit(battle, enemy, wounded) || closestReachableTile(battle, enemy, wounded.x, wounded.y);
      return { enemyId: enemy.id, kind: 'heal', label: 'MENDS', detail: 'MEND ' + wounded.name, targetId: wounded.id,
        destX: tile.x, destY: tile.y, fromX: enemy.x, fromY: enemy.y, amount: 10 };
    }
  }
  if (enemy.behaviour === 'summoner' && battle.round % 2 === 0) {
    return { enemyId: enemy.id, kind: 'summon', label: 'SUMMONS THRALL', destX: enemy.x, destY: enemy.y, fromX: enemy.x, fromY: enemy.y };
  }
  if (enemy.behaviour === 'shieldbearer') {
    const unshielded = livingUnits(battle, 'enemy').filter((u) => u !== enemy && !hasStatus(u, 'shielded'))
      .sort((a, b) => manhattan(enemy.x, enemy.y, a.x, a.y) - manhattan(enemy.x, enemy.y, b.x, b.y))[0];
    if (unshielded && manhattan(enemy.x, enemy.y, unshielded.x, unshielded.y) <= 3) {
      return { enemyId: enemy.id, kind: 'shield', label: 'SHIELDS', detail: 'SHIELDS ' + unshielded.name, targetId: unshielded.id,
        destX: enemy.x, destY: enemy.y, fromX: enemy.x, fromY: enemy.y };
    }
  }
  if (enemy.behaviour === 'boss') {
    const phase = bossPhase(enemy);
    if (phase === 2 && battle.round % 2 === 1) {
      return { enemyId: enemy.id, kind: 'summon', label: 'CALLS THE CHOIR', destX: enemy.x, destY: enemy.y, fromX: enemy.x, fromY: enemy.y };
    }
    if (phase === 3) {
      return { enemyId: enemy.id, kind: 'peal', label: 'FINAL PEAL', detail: 'FINAL PEAL — RING AROUND IT', destX: enemy.x, destY: enemy.y,
        fromX: enemy.x, fromY: enemy.y, amount: 10 };
    }
  }

  // Bell-hunters: on protect missions some revenants go for the bell.
  const bellObjective = battle.mission.objective === 'protect' || battle.mission.objective === 'survive';
  if (bellObjective && battle.bell && battle.bell.hp > 0 && enemy.behaviour === 'charger' && enemy.id % 2 === 0) {
    const tile = closestReachableTile(battle, enemy, battle.bell.x, battle.bell.y);
    const adjacent = manhattan(tile.x, tile.y, battle.bell.x, battle.bell.y) <= 1;
    return { enemyId: enemy.id, kind: adjacent ? 'bell' : 'advance', label: adjacent ? 'STRIKES BELL' : 'HUNTS BELL',
      targetId: 'bell', destX: tile.x, destY: tile.y, fromX: enemy.x, fromY: enemy.y,
      amount: Math.max(1, enemy.damage - 2) };
  }

  const ranked = heroes.slice().sort((a, b) => targetValue(battle, enemy, b) - targetValue(battle, enemy, a));
  for (const hero of ranked) {
    const tile = bestTileToHit(battle, enemy, hero);
    if (tile) {
      const ghost = { ...enemy, x: tile.x, y: tile.y };
      const preview = previewAttack(battle, ghost, hero);
      const verb = enemy.behaviour === 'puller' ? 'HOOKS' : enemy.behaviour === 'chanter' ? 'MARKS' : 'HITS';
      return { enemyId: enemy.id, kind: 'attack', label: verb + ' ~' + preview.damage,
        detail: verb + ' ' + hero.name + ' ~' + preview.damage,
        targetId: hero.id, destX: tile.x, destY: tile.y, fromX: enemy.x, fromY: enemy.y, amount: preview.damage };
    }
  }
  const prey = ranked[0];
  const tile = closestReachableTile(battle, enemy, prey.x, prey.y);
  return { enemyId: enemy.id, kind: 'advance', label: 'ADVANCES', detail: 'ADVANCES ON ' + prey.name, targetId: prey.id,
    destX: tile.x, destY: tile.y, fromX: enemy.x, fromY: enemy.y };
}

export function bossPhase(enemy) {
  const frac = enemy.hp / enemy.maxHp;
  return frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
}

export function planAllIntents(battle) {
  battle.intents = new Map();
  for (const enemy of livingUnits(battle, 'enemy')) {
    battle.intents.set(enemy.id, planEnemyIntent(battle, enemy));
  }
  return battle.intents;
}

export function intentFor(battle, enemyId) {
  return battle.intents ? battle.intents.get(enemyId) : null;
}

export { unitAt, effectiveRange };
