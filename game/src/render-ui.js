// Interface rendering: initiative timeline, unit card with attack preview,
// ability bar, battle log, campaign map with the nine-keeper roster,
// help overlay and victory/defeat screens.

import { LAYOUT, PALETTE, drawGlyph, drawUnitToken } from './render-board.js';
import { HERO_CLASSES, ABILITIES, STATUS_INFO } from './data-heroes.js';
import { ENEMY_KINDS } from './data-enemies.js';
import { MISSIONS } from './data-missions.js';
import { TERRAIN } from './terrain.js';
import { initiativeOrder } from './engine.js';
import { activeStatuses } from './combat.js';

export function drawPanelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(27,35,66,0.94)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.bronze;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(201,138,61,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  if (title) {
    ctx.fillStyle = PALETTE.bronze;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 14, y + 22);
  }
}

export function drawButton(ctx, buttons, x, y, w, h, label, action, opts = {}) {
  buttons.push({ x, y, w, h, action, disabled: !!opts.disabled });
  ctx.fillStyle = opts.disabled ? 'rgba(60,66,92,0.8)' : opts.active ? '#7a5a24' : '#2a3464';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = opts.disabled ? '#555c7a' : PALETTE.bronze;
  ctx.lineWidth = opts.active ? 3 : 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = opts.disabled ? '#8a91ad' : PALETTE.bone;
  ctx.font = 'bold ' + (opts.fontSize || 15) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 5);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return lines;
    } else line = test;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y + lines * lineHeight); lines += 1; }
  return lines;
}

// Top strip: title, round/phase, and the initiative timeline — every unit
// in speed order, keepers bronze, revenants red, acted units dimmed.
export function drawTopBar(ctx, battle, view) {
  ctx.fillStyle = 'rgba(16,22,46,0.96)';
  ctx.fillRect(14, 14, LAYOUT.width - 28, 58);
  ctx.strokeStyle = PALETTE.bronze;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, LAYOUT.width - 28, 58);
  drawGlyph(ctx, 'bell', 44, 43, 42, PALETTE.bronze);
  ctx.fillStyle = PALETTE.bone;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE NINTH BELL', 72, 42);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(battle.mission.name + ' · ' + battle.mission.objectiveText, 72, 62);
  ctx.fillStyle = PALETTE.warn;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'right';
  const phaseText = battle.result ? (battle.result === 'won' ? 'VICTORY' : 'DEFEAT')
    : battle.phase === 'player' ? 'KEEPERS TO MOVE' : 'REVENANTS MOVE';
  ctx.fillText('ROUND ' + battle.round + ' · ' + phaseText, 660, 42);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('turn order by speed →', 660, 60);
  const order = initiativeOrder(battle);
  order.slice(0, 13).forEach((unit, i) => {
    const cx = 692 + i * 44, cy = 43;
    drawUnitToken(ctx, unit, cx, cy - 6, 40, {
      selected: view.selectedId === unit.id,
      dim: unit.side === 'hero' && unit.acted,
      noHp: true,
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPD ' + unit.speed, cx, 68);
  });
}

export function drawUnitCard(ctx, battle, unit, view) {
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  drawPanelBox(ctx, x, 84, w, 196, unit ? (unit.side === 'hero' ? 'KEEPER' : 'REVENANT') : 'INSPECT');
  if (!unit) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'left';
    wrapText(ctx, 'Select a keeper to see its move (gold) and attack range (red). Hover a foe for the damage preview. Red telegraphs are enemy intents — break them by moving, stunning or killing.', x + 16, 128, w - 32, 21, 6);
    return;
  }
  drawUnitToken(ctx, unit, x + 52, 158, 72, { selected: view.selectedId === unit.id });
  ctx.fillStyle = PALETTE.bone;
  ctx.font = 'bold 23px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(unit.name, x + 104, 126);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = PALETTE.muted;
  const role = unit.side === 'hero'
    ? HERO_CLASSES.find((h) => h.id === unit.classId).role
    : ENEMY_KINDS.find((e) => e.id === unit.kindId).behaviour;
  ctx.fillText(role + ' · HP ' + unit.hp + '/' + unit.maxHp, x + 104, 148);
  ctx.fillStyle = PALETTE.bone;
  ctx.font = 'bold 15px Georgia, serif';
  const stats = 'MOVE ' + unit.move + '   RANGE ' + unit.range + '   DMG ' + unit.damage +
    '   ARMOR ' + unit.armor + '   SPEED ' + unit.speed;
  ctx.fillText(stats, x + 104, 172);
  if (unit.side === 'hero') {
    ctx.fillStyle = PALETTE.flood;
    ctx.fillText('ENERGY ' + '●'.repeat(unit.energy) + '○'.repeat(Math.max(0, 5 - unit.energy)) +
      (unit.acted ? '   ·  ACTED' : unit.moved ? '   ·  MOVED' : '   ·  READY'), x + 104, 194);
  }
  const statuses = activeStatuses(unit);
  if (statuses.length) {
    ctx.font = 'bold 13px Georgia, serif';
    statuses.forEach((s, i) => {
      ctx.fillStyle = STATUS_INFO[s].color;
      ctx.fillText(STATUS_INFO[s].label.toUpperCase() + ' ' + unit.status[s], x + 104 + i * 118, 216);
    });
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13.5px Georgia, serif';
  const blurb = unit.side === 'hero'
    ? HERO_CLASSES.find((h) => h.id === unit.classId).blurb
    : ENEMY_KINDS.find((e) => e.id === unit.kindId).blurb;
  wrapText(ctx, blurb, x + 16, 244, w - 32, 18, 2);
  const intent = battle.intents.get(unit.id);
  if (unit.side === 'enemy' && intent) {
    ctx.fillStyle = '#ff9a9e';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText('INTENT: ' + (intent.detail || intent.label), x + 16, 272);
  }
}

// Attack forecast: the exact numbers the roll will use.
export function drawPreviewCard(ctx, preview, attacker, defender) {
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  drawPanelBox(ctx, x, 288, w, 104, 'ATTACK PREVIEW');
  ctx.fillStyle = PALETTE.bone;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(attacker.name + '  →  ' + defender.name, x + 16, 330);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = PALETTE.warn;
  ctx.fillText('DMG ' + preview.damage + '    HIT ' + preview.hit + '%    CRIT ' + preview.crit + '% (' + preview.critDamage + ')', x + 16, 356);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = preview.canCounter ? '#ff9a9e' : PALETTE.good;
  ctx.fillText(preview.canCounter ? 'Counterattack: ' + preview.counterDamage + ' damage back' : 'No counterattack',
    x + 16, 380);
  if (preview.notes.length) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(preview.notes.join(' · '), x + 250, 380);
  }
}

export function drawTerrainCard(ctx, terrainId) {
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  const def = TERRAIN[terrainId];
  drawPanelBox(ctx, x, 288, w, 104, 'TERRAIN');
  ctx.fillStyle = PALETTE.bone;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(def.name + (def.moveCost < 99 ? '  ·  move cost ' + def.moveCost : '  ·  impassable'), x + 16, 332);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14.5px Georgia, serif';
  wrapText(ctx, def.blurb, x + 16, 358, w - 32, 19, 2);
}

export function drawBattleLog(ctx, battle) {
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  drawPanelBox(ctx, x, 400, w, 242, 'BATTLE LOG');
  ctx.font = '13.5px Georgia, serif';
  ctx.textAlign = 'left';
  const lines = battle.log.slice(-11);
  lines.forEach((entry, i) => {
    ctx.fillStyle = entry.kind === 'good' ? PALETTE.good
      : entry.kind === 'hurt' ? '#ff9a9e'
      : entry.kind === 'ability' ? PALETTE.warn : '#c6cdea';
    const text = entry.text.length > 62 ? entry.text.slice(0, 61) + '…' : entry.text;
    ctx.fillText(text, x + 16, 446 + i * 18);
  });
}

// Bottom strip: the selected keeper's two abilities with energy/cooldown,
// plus undo, end turn, help, mute and retreat.
export function drawAbilityBar(ctx, battle, view, buttons) {
  const y = LAYOUT.bottomY;
  ctx.fillStyle = 'rgba(16,22,46,0.96)';
  ctx.fillRect(14, y, LAYOUT.width - 28, 56);
  ctx.strokeStyle = PALETTE.bronze;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, y, LAYOUT.width - 28, 56);
  const unit = battle.units.find((u) => u.id === view.selectedId && u.side === 'hero' && u.hp > 0);
  if (unit) {
    unit.abilities.forEach((abilityId, i) => {
      const ability = ABILITIES[abilityId];
      const bx = 24 + i * 330, bw = 318;
      const cd = unit.cooldowns[abilityId] || 0;
      const ready = cd <= 0 && unit.energy >= ability.energy && !unit.acted;
      buttons.push({ x: bx, y: y + 6, w: bw, h: 44, action: 'ability:' + abilityId, disabled: !ready });
      ctx.fillStyle = view.armedAbility === abilityId ? '#7a5a24' : ready ? '#2a3464' : 'rgba(60,66,92,0.8)';
      ctx.fillRect(bx, y + 6, bw, 44);
      ctx.strokeStyle = view.armedAbility === abilityId ? PALETTE.warn : PALETTE.bronze;
      ctx.lineWidth = view.armedAbility === abilityId ? 3 : 1.5;
      ctx.strokeRect(bx, y + 6, bw, 44);
      drawGlyph(ctx, ability.glyph, bx + 26, y + 28, 34, ready ? PALETTE.warn : '#8a91ad');
      ctx.fillStyle = ready ? PALETTE.bone : '#8a91ad';
      ctx.font = 'bold 16px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText((i + 1) + '  ' + ability.name, bx + 50, y + 26);
      ctx.font = '12.5px Georgia, serif';
      ctx.fillStyle = PALETTE.muted;
      const meta = cd > 0 ? 'cooldown ' + cd + ' round(s)' : 'energy ' + ability.energy + ' · range ' + ability.range + ' · ' + ability.shape;
      ctx.fillText(meta, bx + 50, y + 44);
    });
  } else {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Select a keeper — gold tiles are its move, red its attack range. Keys: Tab next keeper · 1-2 abilities · Space end turn · U undo · H help', 24, y + 34);
  }
  drawButton(ctx, buttons, 700, y + 6, 104, 44, 'UNDO (U)', 'undo', { disabled: !view.canUndo, fontSize: 14 });
  drawButton(ctx, buttons, 812, y + 6, 150, 44, 'END TURN', 'endTurn', { disabled: battle.phase !== 'player' || !!battle.result, fontSize: 16 });
  drawButton(ctx, buttons, 970, y + 6, 84, 44, view.muted ? 'UNMUTE' : 'MUTE', 'mute', { fontSize: 13 });
  drawButton(ctx, buttons, 1062, y + 6, 84, 44, 'HELP (H)', 'help', { fontSize: 13 });
  drawButton(ctx, buttons, 1154, y + 6, 102, 44, 'RETREAT', 'retreat', { fontSize: 13 });
}

// Campaign screen: eight mission nodes over the drowned street, the
// nine-keeper roster, and the two extra modes.
export function drawCampaign(ctx, progress, buttons, view) {
  ctx.fillStyle = PALETTE.bone;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'left';
  drawGlyph(ctx, 'bell', 56, 58, 58, PALETTE.bronze);
  ctx.fillText('THE NINTH BELL', 96, 66);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Turn-based tactics in a drowned city · 9 keeper classes · 18 abilities · 10 revenant kinds · 8 missions + Skirmish + Endless', 96, 92);
  drawPanelBox(ctx, 24, 112, 760, 330, 'CAMPAIGN — THE DROWNED STREET');
  // winding street
  ctx.strokeStyle = 'rgba(57,194,201,0.5)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  MISSIONS.forEach((m, i) => {
    const p = missionNodePos(i);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  MISSIONS.forEach((mission, i) => {
    const p = missionNodePos(i);
    const locked = i + 1 > progress.unlocked;
    const stars = progress.stars[mission.id] || 0;
    buttons.push({ x: p.x - 34, y: p.y - 34, w: 68, h: 68, action: 'mission:' + i, disabled: locked });
    ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
    ctx.fillStyle = locked ? '#2a2f47' : stars ? '#5c4a26' : '#2a3464';
    ctx.fill();
    ctx.strokeStyle = view.hoverMission === i ? PALETTE.warn : PALETTE.bronze;
    ctx.lineWidth = view.hoverMission === i ? 4 : 2.5;
    ctx.stroke();
    drawGlyph(ctx, i === 7 ? 'cantor' : i % 3 === 0 ? 'bell' : i % 3 === 1 ? 'wave' : 'anchor',
      p.x, p.y - 4, 38, locked ? '#6a7194' : PALETTE.bone);
    ctx.fillStyle = locked ? '#6a7194' : PALETTE.bone;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), p.x, p.y + 24);
    ctx.font = 'bold 12.5px Georgia, serif';
    const label = mission.name.length > 20 ? mission.name.slice(0, 19) + '…' : mission.name;
    ctx.fillText(label, p.x, p.y + 48);
    if (stars) {
      ctx.fillStyle = PALETTE.warn;
      ctx.font = '15px Georgia, serif';
      ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), p.x, p.y - 40);
    }
    if (locked) {
      ctx.fillStyle = '#6a7194';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.fillText('LOCKED', p.x, p.y - 40);
    }
  });
  const hover = MISSIONS[view.hoverMission ?? 0];
  ctx.fillStyle = PALETTE.bone;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText((view.hoverMission ?? 0) + 1 + '. ' + hover.name + ' — ' + hover.objectiveText, 44, 404);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px Georgia, serif';
  wrapText(ctx, hover.briefing, 44, 426, 720, 18, 1);
  drawButton(ctx, buttons, 24, 456, 368, 52, 'SKIRMISH — SEEDED MAP', 'skirmish', { fontSize: 17 });
  drawButton(ctx, buttons, 408, 456, 376, 52, 'ENDLESS TOLLING — WAVES' + (progress.bestWave ? ' (best ' + progress.bestWave + ')' : ''), 'endless', { fontSize: 17 });
  drawPanelBox(ctx, 24, 522, 760, 186, 'HOW TO PLAY');
  ctx.fillStyle = '#c6cdea';
  ctx.font = '14.5px Georgia, serif';
  const lines = [
    'Click a keeper: gold = move (terrain costs apply), red = attack range. Hover a foe for exact DMG / HIT% / CRIT% / counter.',
    'Red dashed lines are enemy intents for next phase. Move the target, stun or kill the revenant, and the intent breaks.',
    'Abilities cost energy (gain 1/round, +1 on bell tiles) and cool down. Soaked + Marked + Anchored combos win fights.',
    'Keyboard: arrows/WASD cursor · Enter select/confirm · Tab next keeper · 1-2 abilities · Space end turn · U undo · Esc cancel.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 44, 566 + i * 26));
  // roster
  drawPanelBox(ctx, 800, 112, 456, 596, 'THE NINE KEEPERS');
  HERO_CLASSES.forEach((hero, i) => {
    const ry = 166 + i * 60;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(812, ry - 26, 432, 56);
    drawUnitToken(ctx, { side: 'hero', glyph: hero.glyph, color: hero.color, hp: hero.hp, maxHp: hero.hp, status: {}, kindId: '' },
      842, ry - 2, 46, {});
    ctx.fillStyle = PALETTE.bone;
    ctx.font = 'bold 16.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(hero.name, 876, ry - 6);
    ctx.font = '12.5px Georgia, serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(hero.role + ' · ' + hero.abilities.map((a) => ABILITIES[a].name).join(' + '), 876, ry + 12);
    ctx.fillStyle = PALETTE.warn;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('HP' + hero.hp + ' MV' + hero.move + ' RG' + hero.range + ' DMG' + hero.damage + ' ARM' + hero.armor, 1236, ry - 6);
  });
}

export function missionNodePos(i) {
  const xs = [105, 200, 295, 390, 485, 575, 655, 725];
  const ys = [330, 232, 330, 232, 330, 232, 330, 222];
  return { x: xs[i], y: ys[i] };
}

export function drawHelpOverlay(ctx, buttons) {
  ctx.fillStyle = 'rgba(9,12,24,0.88)';
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  drawPanelBox(ctx, 240, 90, 800, 540, 'HOW THE BELL IS DEFENDED');
  ctx.fillStyle = '#c6cdea';
  ctx.font = '15.5px Georgia, serif';
  ctx.textAlign = 'left';
  const lines = [
    'YOUR PHASE — every keeper may move once and act once, in any order.',
    'Teal tiles: reachable move (flood costs 2 and soaks you, glass costs 3 HP).',
    'Red tiles: attack range from where the keeper stands. High ground: +1 range, +2 damage.',
    'Cover cuts ranged damage by 3. Bell tiles grant energy and accuracy. Reef is impassable.',
    '',
    'INTENTS — each revenant commits to a plan shown in red: target, destination, damage.',
    'Break the telegraph: move the target away, stun the revenant, or kill it first.',
    'The Anchor Knight\'s Drop Anchor taunts every revenant that can reach him.',
    '',
    'STATUS — Soaked: pressure strikes and combos hurt more. Marked: +25% hit, +2 damage taken.',
    'Anchored: cannot move. Stunned: loses its activation. Shielded: next hit halved.',
    '',
    'KEYS — arrows/WASD cursor · Enter select · Tab next keeper · 1-2 abilities',
    'Space end turn · U undo move · Esc cancel · H help · M mute. Mouse and touch work too.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 280, 150 + i * 27));
  drawButton(ctx, buttons, 540, 556, 200, 48, 'CLOSE (H)', 'help', { fontSize: 16 });
}

export function drawEndOverlay(ctx, battle, buttons) {
  ctx.fillStyle = 'rgba(9,12,24,0.82)';
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  const won = battle.result === 'won';
  drawPanelBox(ctx, 340, 190, 600, 330, won ? 'THE BELL RINGS CLEAR' : 'THE WATER TAKES THE STREET');
  drawGlyph(ctx, 'bell', 640, 290, 90, won ? PALETTE.bronze : '#6a7194');
  ctx.fillStyle = PALETTE.bone;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'VICTORY' : 'DEFEAT', 640, 378);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = PALETTE.muted;
  const detail = battle.mode === 'endless'
    ? 'You held for ' + battle.wave + ' wave(s) over ' + battle.round + ' rounds.'
    : battle.mission.name + ' · ' + battle.round + ' rounds · ' + battle.heroesDown + ' keeper(s) down';
  ctx.fillText(detail, 640, 408);
  if (won && battle.mode === 'campaign') {
    ctx.fillStyle = PALETTE.warn;
    ctx.font = '30px Georgia, serif';
    ctx.fillText('★'.repeat(battle.stars) + '☆'.repeat(3 - battle.stars), 640, 446);
  }
  drawButton(ctx, buttons, 420, 466, 200, 48, 'PLAY AGAIN', 'again', { fontSize: 16 });
  drawButton(ctx, buttons, 660, 466, 200, 48, 'CAMPAIGN MAP', 'campaign', { fontSize: 16 });
}
