// Combat maths and resolution. Every number the preview panel shows comes
// from previewAttack, and resolveAttack rolls exactly those numbers, so a
// miss always has a reason the log can name.

import { terrainIdAt, manhattan } from './terrain.js';
import { STATUS_INFO } from './data-heroes.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function effectiveRange(battle, unit) {
  return unit.range + (terrainIdAt(battle, unit.x, unit.y) === 'high' ? 1 : 0);
}

export function hasStatus(unit, status) {
  return (unit.status[status] || 0) > 0;
}

export function applyStatus(unit, status, rounds = 2) {
  unit.status[status] = Math.max(unit.status[status] || 0, rounds);
}

export function cleanseOneStatus(unit) {
  for (const s of ['stunned', 'anchored', 'marked', 'soaked']) {
    if (hasStatus(unit, s)) { unit.status[s] = 0; return s; }
  }
  return null;
}

export function activeStatuses(unit) {
  return Object.keys(STATUS_INFO).filter((s) => hasStatus(unit, s));
}

// The full forecast: damage after armour, cover and high ground; hit and
// crit chances; whether the defender can counter.
export function previewAttack(battle, attacker, defender, power = null) {
  const base = power === null ? attacker.damage : power;
  const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  let damage = base - defender.armor;
  const notes = [];
  if (terrainIdAt(battle, attacker.x, attacker.y) === 'high') { damage += 2; notes.push('high ground +2'); }
  if (terrainIdAt(battle, defender.x, defender.y) === 'cover' && dist > 1) { damage -= 3; notes.push('cover -3'); }
  if (hasStatus(defender, 'marked')) { damage += 2; notes.push('marked +2'); }
  if (hasStatus(defender, 'soaked') && attacker.soakBonus) { damage += attacker.soakBonus; notes.push('soaked +' + attacker.soakBonus); }
  damage = Math.max(1, damage);
  let hit = 88 - Math.max(0, dist - 1) * 4 - defender.armor * 2;
  if (hasStatus(defender, 'marked')) hit += 25;
  if (terrainIdAt(battle, attacker.x, attacker.y) === 'bell') hit += 10;
  if (terrainIdAt(battle, defender.x, defender.y) === 'cover' && dist > 1) hit -= 15;
  hit = Math.max(35, Math.min(100, hit));
  const crit = 10 + (attacker.speed > defender.speed ? 8 : 0);
  const canCounter = defender.hp > damage && dist <= effectiveRange(battle, defender) && !hasStatus(defender, 'stunned');
  return { damage, hit, crit, critDamage: Math.round(damage * 1.6), canCounter,
    counterDamage: canCounter ? Math.max(1, Math.floor((defender.damage - attacker.armor) / 2)) : 0, notes };
}

export function rollAttack(battle, attacker, defender, power = null) {
  const preview = previewAttack(battle, attacker, defender, power);
  const hitRoll = Math.floor(battle.rng() * 100) + 1;
  if (hitRoll > preview.hit) {
    return { hit: false, damage: 0, crit: false, preview, reason: 'rolled ' + hitRoll + ' vs ' + preview.hit + '% to hit' };
  }
  const crit = battle.rng() * 100 < preview.crit;
  let damage = crit ? preview.critDamage : preview.damage;
  let shieldNote = '';
  if (hasStatus(defender, 'shielded')) {
    damage = Math.max(1, Math.ceil(damage / 2));
    defender.status.shielded = 0;
    shieldNote = ' (shield halved it)';
  }
  defender.hp = Math.max(0, defender.hp - damage);
  return { hit: true, damage, crit, preview, reason: shieldNote };
}

export function healUnit(unit, amount) {
  const before = unit.hp;
  unit.hp = Math.min(unit.maxHp, unit.hp + amount);
  return unit.hp - before;
}

export function tickStatuses(unit) {
  for (const s of Object.keys(unit.status)) {
    if (unit.status[s] > 0) unit.status[s] -= 1;
  }
}
