// Board rendering: engraved indigo tiles, terrain you can read, distinct
// class silhouettes, move/attack overlays that never hide the board, and
// red intent telegraphs.

import { TERRAIN, terrainIdAt } from './terrain.js';
import { STATUS_INFO } from './data-heroes.js';
import { activeStatuses } from './combat.js';

export const LAYOUT = {
  width: 1280, height: 720,
  boardX: 24, boardY: 84, tile: 62,
  panelX: 788, panelW: 468,
  topH: 72, bottomY: 652,
};

export const PALETTE = {
  ink: '#0d1120', indigo: '#161d38', panel: '#1b2342', panelEdge: '#c98a3d',
  bone: '#e8dcc0', bronze: '#c98a3d', seal: '#e5484d', flood: '#39c2c9',
  muted: '#9aa5c4', good: '#7fd08a', warn: '#ffd166',
};

export function tileCenter(x, y) {
  return { cx: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2,
           cy: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2 };
}

export function tileAtPixel(px, py) {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tile);
  return { x, y };
}

function tileHash(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function drawBackdrop(ctx) {
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  const grad = ctx.createRadialGradient(400, 340, 80, 400, 340, 760);
  grad.addColorStop(0, '#1a2247');
  grad.addColorStop(1, '#0d1120');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  ctx.strokeStyle = 'rgba(201,138,61,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, LAYOUT.width - 16, LAYOUT.height - 16);
}

function drawTerrainTile(ctx, battle, x, y) {
  const t = LAYOUT.tile;
  const px = LAYOUT.boardX + x * t, py = LAYOUT.boardY + y * t;
  const id = terrainIdAt(battle, x, y);
  const def = TERRAIN[id];
  ctx.fillStyle = def.color;
  ctx.fillRect(px, py, t, t);
  if ((x + y) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fillRect(px, py, t, t); }
  ctx.strokeStyle = 'rgba(13,17,32,0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, t - 1, t - 1);
  const h = tileHash(x, y);
  ctx.save();
  ctx.translate(px, py);
  if (id === 'flood') {
    ctx.strokeStyle = 'rgba(57,194,201,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = 14 + i * 18 + h * 5;
      ctx.beginPath();
      ctx.moveTo(8, wy);
      ctx.quadraticCurveTo(20, wy - 6, 32, wy);
      ctx.quadraticCurveTo(44, wy + 6, 54, wy);
      ctx.stroke();
    }
  } else if (id === 'high') {
    ctx.strokeStyle = 'rgba(232,220,192,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(7, 7, t - 14, t - 14);
    ctx.beginPath();
    ctx.moveTo(18, 42); ctx.lineTo(31, 20); ctx.lineTo(44, 42);
    ctx.stroke();
  } else if (id === 'cover') {
    ctx.fillStyle = 'rgba(154,165,196,0.5)';
    for (let i = 0; i < 5; i++) {
      const rx = 8 + tileHash(x * 7 + i, y) * 42, ry = 34 + tileHash(x, y * 5 + i) * 18;
      ctx.fillRect(rx, ry, 9, 6);
    }
    ctx.strokeStyle = 'rgba(232,220,192,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, 30); ctx.lineTo(52, 30); ctx.stroke();
  } else if (id === 'bell') {
    ctx.strokeStyle = 'rgba(201,138,61,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(31, 31, 24, 0, Math.PI * 2); ctx.stroke();
    drawGlyph(ctx, 'bell', 31, 30, 30, '#c98a3d');
  } else if (id === 'reef') {
    ctx.fillStyle = '#232d4d';
    for (let i = 0; i < 4; i++) {
      const rx = 6 + i * 14 + h * 4;
      ctx.beginPath();
      ctx.moveTo(rx, 56); ctx.lineTo(rx + 6, 18 + tileHash(i, x + y) * 16); ctx.lineTo(rx + 12, 56);
      ctx.closePath(); ctx.fill();
    }
  } else if (id === 'bridge') {
    ctx.strokeStyle = 'rgba(232,220,192,0.4)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(4, i * 15); ctx.lineTo(58, i * 15); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(201,138,61,0.8)';
    ctx.beginPath(); ctx.moveTo(3, 4); ctx.lineTo(3, 58); ctx.moveTo(59, 4); ctx.lineTo(59, 58); ctx.stroke();
  } else if (id === 'glass') {
    ctx.strokeStyle = 'rgba(180,190,255,0.75)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const gx = 8 + tileHash(x + i * 3, y) * 44, gy = 10 + tileHash(x, y + i * 3) * 40;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 7, gy + 10); ctx.lineTo(gx - 4, gy + 12); ctx.closePath(); ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(154,165,196,0.18)';
    ctx.fillRect(6 + h * 40, 8 + h * 40, 4, 4);
  }
  ctx.restore();
}

// One silhouette per class and kind, drawn from paths — no emoji, no
// letter-in-a-circle. s is the glyph's bounding size.
export function drawGlyph(ctx, glyph, cx, cy, s, color) {
  const u = s / 40;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(u, u);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const path = (points, close = false, fill = false) => {
    ctx.beginPath();
    points.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    if (close) ctx.closePath();
    if (fill) ctx.fill(); else ctx.stroke();
  };
  switch (glyph) {
    case 'bell': case 'cantor':
      path([[-11, 10], [-8, -6], [-3, -13], [3, -13], [8, -6], [11, 10]], true, glyph === 'cantor');
      path([[-14, 13], [14, 13]]);
      ctx.beginPath(); ctx.arc(0, 17, 3.4, 0, Math.PI * 2); ctx.fill();
      if (glyph === 'cantor') { ctx.fillStyle = '#0d1120'; ctx.beginPath(); ctx.arc(-4, -2, 2.2, 0, Math.PI * 2); ctx.arc(4, -2, 2.2, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'wave':
      for (const oy of [-8, 2, 12]) {
        ctx.beginPath(); ctx.moveTo(-15, oy);
        ctx.quadraticCurveTo(-7, oy - 9, 0, oy);
        ctx.quadraticCurveTo(7, oy + 9, 15, oy); ctx.stroke();
      }
      break;
    case 'harpoon':
      path([[-14, 14], [10, -10]]);
      path([[10, -10], [2, -11], [11, -2]], false);
      path([[-14, 14], [-6, 13], [-13, 6]]);
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.quadraticCurveTo(11, -4, 8, 6);
      ctx.quadraticCurveTo(6, 15, 0, 15);
      ctx.quadraticCurveTo(-6, 15, -8, 6);
      ctx.quadraticCurveTo(-11, -4, 0, -17);
      ctx.fill();
      ctx.fillStyle = '#0d1120';
      ctx.beginPath(); ctx.arc(0, 7, 3.4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'coil':
      for (const r of [14, 9, 4.5]) { ctx.beginPath(); ctx.arc(0, 2, r, 0, Math.PI * 2); ctx.stroke(); }
      path([[10, -10], [16, -17]]);
      break;
    case 'helmet':
      ctx.beginPath(); ctx.arc(0, 0, 14, Math.PI, 0); ctx.stroke();
      path([[-14, 0], [-14, 12], [14, 12], [14, 0]]);
      ctx.beginPath(); ctx.arc(0, 3, 6, 0, Math.PI * 2); ctx.stroke();
      path([[14, -8], [19, -14]]);
      break;
    case 'bow':
      ctx.beginPath(); ctx.arc(-4, 0, 16, -1.15, 1.15); ctx.stroke();
      path([[6, -15], [6, 15]]);
      path([[-8, 0], [14, 0]]);
      path([[14, 0], [7, -4], [7, 4]], true, true);
      break;
    case 'anchor':
      ctx.beginPath(); ctx.arc(0, -12, 4.5, 0, Math.PI * 2); ctx.stroke();
      path([[0, -7], [0, 14]]);
      path([[-9, -2], [9, -2]]);
      ctx.beginPath(); ctx.arc(0, 2, 13, 0.25, Math.PI - 0.25); ctx.stroke();
      path([[-13, 6], [-15, -2], [-7, 2]], false);
      path([[13, 6], [15, -2], [7, 2]], false);
      break;
    case 'flask':
      path([[-4, -16], [4, -16], [4, -7], [11, 8], [8, 15], [-8, 15], [-11, 8], [-4, -7]], true);
      ctx.beginPath(); ctx.arc(-3, 7, 2.4, 0, Math.PI * 2); ctx.arc(4, 10, 1.8, 0, Math.PI * 2); ctx.fill();
      break;
    case 'claw':
      for (const ox of [-10, 0, 10]) {
        ctx.beginPath(); ctx.moveTo(ox, -14);
        ctx.quadraticCurveTo(ox + 6, 2, ox - 2, 15); ctx.stroke();
      }
      break;
    case 'shield':
      path([[0, -16], [12, -11], [12, 3], [0, 16], [-12, 3], [-12, -11]], true);
      path([[0, -16], [0, 16]]);
      break;
    case 'eye':
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
      path([[-8, -13], [-5, -8]]); path([[0, -15], [0, -9]]); path([[8, -13], [5, -8]]);
      break;
    case 'hat':
      path([[0, -18], [9, 4], [-9, 4]], true, true);
      path([[-16, 8], [16, 8]]);
      ctx.beginPath(); ctx.arc(0, 14, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'cross':
      path([[0, -15], [0, 15]]); path([[-11, -5], [11, -5]]);
      break;
    case 'husk':
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 15, 0, 0, Math.PI * 2); ctx.stroke();
      path([[0, -15], [-4, -4], [3, 4], [-2, 15]]);
      break;
    case 'mite':
      ctx.beginPath(); ctx.ellipse(0, 2, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        path([[side * 7, -4 + i * 6], [side * 16, -8 + i * 8]]);
      }
      break;
    case 'hook':
      ctx.beginPath(); ctx.arc(2, 2, 12, -0.6, Math.PI * 1.25); ctx.stroke();
      path([[10, -9], [16, -16]]);
      path([[-10, 8], [-15, 14]]);
      break;
    case 'note':
      ctx.beginPath(); ctx.ellipse(-5, 11, 6, 4.5, -0.4, 0, Math.PI * 2); ctx.fill();
      path([[0, 10], [0, -14]]);
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(12, -10, 9, 0); ctx.stroke();
      break;
    case 'peal':
      for (const r of [6, 12, 18]) { ctx.beginPath(); ctx.arc(0, 0, r, -0.9, 0.9); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(-6, 0, 3.4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'gate':
      path([[-13, 15], [-13, -12], [13, -12], [13, 15]]);
      path([[-13, -2], [13, -2]]); path([[0, -12], [0, 15]]);
      break;
    case 'net':
      for (let i = -1; i <= 1; i++) { path([[i * 10, -15], [i * 10, 15]]); path([[-15, i * 10], [15, i * 10]]); }
      break;
    case 'knife':
      path([[-12, 14], [8, -12], [13, -15], [11, -4], [-4, 12]], true, true);
      break;
    case 'fin':
      ctx.beginPath(); ctx.moveTo(-15, 12);
      ctx.quadraticCurveTo(-2, -16, 15, -10);
      ctx.quadraticCurveTo(4, 2, 10, 12); ctx.closePath(); ctx.fill();
      break;
    case 'seal':
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
      drawGlyph(ctx, 'flame', 0, 0, 18, color);
      break;
    case 'chain':
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.ellipse(-12 + i * 8, i % 2 ? 4 : -4, 6, 4, 0.6, 0, Math.PI * 2); ctx.stroke();
      }
      break;
    case 'fog':
      for (const [ox, oy, r] of [[-8, 4, 8], [2, -3, 10], [10, 5, 7]]) {
        ctx.beginPath(); ctx.arc(ox, oy, r, Math.PI * 0.9, Math.PI * 1.95); ctx.stroke();
      }
      path([[-15, 12], [15, 12]]);
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawUnitToken(ctx, unit, cx, cy, size, opts = {}) {
  const boss = unit.kindId === 'sunkenCantor';
  const r = size * (boss ? 0.46 : 0.4);
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.45;
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.72, r * 0.85, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'hero' ? '#232c52' : '#3a2030';
  ctx.fill();
  ctx.lineWidth = opts.selected ? 4 : 3;
  ctx.strokeStyle = opts.selected ? PALETTE.warn : unit.side === 'hero' ? PALETTE.bronze : PALETTE.seal;
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(232,220,192,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawGlyph(ctx, unit.glyph, cx, cy - 2, r * 1.5, unit.color);
  if (opts.noHp) { ctx.restore(); return; }
  // HP bar
  const bw = size * 0.84, bx = cx - bw / 2, by = cy + r + 3;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? PALETTE.good : frac > 0.25 ? PALETTE.warn : PALETTE.seal;
  ctx.fillRect(bx, by, bw * frac, 6);
  ctx.fillStyle = PALETTE.bone;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(unit.hp), cx, by + 6);
  // status pips
  const statuses = activeStatuses(unit);
  statuses.forEach((s, i) => {
    const sx = cx - r + i * 15, sy = cy - r - 4;
    ctx.fillStyle = STATUS_INFO[s].color;
    ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d1120';
    ctx.font = 'bold 9px Georgia, serif';
    ctx.fillText(STATUS_INFO[s].short[0], sx, sy + 3);
  });
  ctx.restore();
}

export function drawBoard(ctx, battle, view) {
  const t = LAYOUT.tile;
  ctx.save();
  ctx.fillStyle = '#10162e';
  ctx.fillRect(LAYOUT.boardX - 6, LAYOUT.boardY - 6, battle.width * t + 12, battle.height * t + 12);
  ctx.strokeStyle = PALETTE.bronze;
  ctx.lineWidth = 2;
  ctx.strokeRect(LAYOUT.boardX - 6, LAYOUT.boardY - 6, battle.width * t + 12, battle.height * t + 12);
  for (let y = 0; y < battle.height; y++) {
    for (let x = 0; x < battle.width; x++) drawTerrainTile(ctx, battle, x, y);
  }
  // escape zone
  if (battle.escapeZone) {
    const { cx, cy } = tileCenter(battle.escapeZone.x, battle.escapeZone.y);
    ctx.strokeStyle = PALETTE.good;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - t / 2 + 4, cy - t / 2 + 4, t - 8, t - 8);
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHRINE', cx, cy + t / 2 - 6);
  }
  // move highlight
  if (view.moveTiles) {
    for (const node of view.moveTiles.values()) {
      const px = LAYOUT.boardX + node.x * t, py = LAYOUT.boardY + node.y * t;
      ctx.fillStyle = 'rgba(255,209,102,0.30)';
      ctx.fillRect(px + 2, py + 2, t - 4, t - 4);
      ctx.strokeStyle = 'rgba(255,209,102,0.85)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2, py + 2, t - 4, t - 4);
    }
  }
  // attack / ability area highlight
  if (view.attackTiles) {
    for (const tile of view.attackTiles) {
      const px = LAYOUT.boardX + tile.x * t, py = LAYOUT.boardY + tile.y * t;
      ctx.fillStyle = 'rgba(229,72,77,0.26)';
      ctx.fillRect(px + 2, py + 2, t - 4, t - 4);
      ctx.strokeStyle = 'rgba(229,72,77,0.8)';
      ctx.strokeRect(px + 2, py + 2, t - 4, t - 4);
    }
  }
  if (view.abilityTiles) {
    for (const tile of view.abilityTiles) {
      const px = LAYOUT.boardX + tile.x * t, py = LAYOUT.boardY + tile.y * t;
      ctx.fillStyle = 'rgba(255,209,102,0.34)';
      ctx.fillRect(px + 1, py + 1, t - 2, t - 2);
      ctx.strokeStyle = PALETTE.warn;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 1, py + 1, t - 2, t - 2);
    }
  }
  // path preview
  if (view.path && view.path.length > 1) {
    ctx.strokeStyle = PALETTE.bone;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    view.path.forEach((p, i) => {
      const { cx, cy } = tileCenter(p.x, p.y);
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // intent telegraphs
  if (view.showIntents && battle.phase === 'player') {
    for (const intent of battle.intents.values()) {
      const enemy = battle.units.find((u) => u.id === intent.enemyId && u.hp > 0);
      if (!enemy) continue;
      const from = tileCenter(enemy.x, enemy.y);
      let target = null;
      if (intent.targetId === 'bell' && battle.bell) target = tileCenter(battle.bell.x, battle.bell.y);
      else if (intent.targetId) {
        const tu = battle.units.find((u) => u.id === intent.targetId && u.hp > 0);
        if (tu) target = tileCenter(tu.x, tu.y);
      }
      if (target && intent.kind !== 'advance') {
        ctx.strokeStyle = intent.kind === 'heal' || intent.kind === 'shield' ? 'rgba(127,208,138,0.85)' : 'rgba(229,72,77,0.9)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(from.cx, from.cy); ctx.lineTo(target.cx, target.cy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(target.cx, target.cy, 27, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(229,72,77,0.55)';
        ctx.stroke();
      }
      if (intent.destX !== undefined && (intent.destX !== enemy.x || intent.destY !== enemy.y)) {
        const dest = tileCenter(intent.destX, intent.destY);
        ctx.strokeStyle = 'rgba(229,72,77,0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(dest.cx - 16, dest.cy - 16, 32, 32);
      }
      // intent label chip
      ctx.font = 'bold 10px Georgia, serif';
      const label = intent.label;
      const w = ctx.measureText(label).width + 10;
      const lx = Math.max(LAYOUT.boardX, Math.min(from.cx - w / 2, LAYOUT.boardX + battle.width * t - w));
      const ly = from.cy - t / 2 - 15;
      ctx.fillStyle = intent.kind === 'stunned' ? 'rgba(255,209,102,0.92)' : 'rgba(90,16,24,0.92)';
      ctx.fillRect(lx, ly, w, 14);
      ctx.fillStyle = intent.kind === 'stunned' ? '#0d1120' : '#ffd9d9';
      ctx.textAlign = 'center';
      ctx.fillText(label, lx + w / 2, ly + 11);
    }
  }
  // bell structure HP
  if (battle.bell && battle.bell.hp > 0) {
    const { cx, cy } = tileCenter(battle.bell.x, battle.bell.y);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(cx - 30, cy + 18, 60, 13);
    ctx.fillStyle = PALETTE.bronze;
    ctx.fillRect(cx - 29, cy + 19, 58 * (battle.bell.hp / battle.bell.maxHp), 11);
    ctx.fillStyle = PALETTE.bone;
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BELL ' + battle.bell.hp, cx, cy + 28);
  }
  // units
  for (const unit of battle.units) {
    if (unit.hp <= 0) continue;
    const { cx, cy } = tileCenter(unit.x, unit.y);
    drawUnitToken(ctx, unit, cx, cy - 4, t, {
      selected: view.selectedId === unit.id,
      dim: unit.side === 'hero' && unit.acted && battle.phase === 'player',
    });
  }
  // cursor
  if (view.cursor) {
    const px = LAYOUT.boardX + view.cursor.x * t, py = LAYOUT.boardY + view.cursor.y * t;
    ctx.strokeStyle = PALETTE.bone;
    ctx.lineWidth = 2.5;
    const c = 13;
    for (const [ox, oy, dx, dy] of [[0, 0, 1, 1], [t, 0, -1, 1], [0, t, 1, -1], [t, t, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox + dx * c, py + oy);
      ctx.lineTo(px + ox, py + oy);
      ctx.lineTo(px + ox, py + oy + dy * c);
      ctx.stroke();
    }
  }
  ctx.restore();
}
