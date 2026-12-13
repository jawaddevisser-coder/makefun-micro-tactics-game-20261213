// Movement and area shapes: Dijkstra over terrain costs for the move
// highlight, and the four ability shapes (single, cross, line, ring, cone)
// the telegraphs draw before anything is confirmed.

import { terrainAt, isPassable, manhattan } from './terrain.js';

export function unitAt(battle, x, y) {
  return battle.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Every tile the unit can reach this activation, with the cost and the
// parent chain so the board can draw the exact path. Occupied tiles block;
// allies may be passed through but not stopped on.
export function reachableTiles(battle, unit) {
  const key = (x, y) => x + ',' + y;
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, parent: null };
  best.set(key(unit.x, unit.y), start);
  const frontier = [start];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > best.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!isPassable(battle, nx, ny)) continue;
      const occupant = unitAt(battle, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terrainAt(battle, nx, ny).moveCost;
      if (cost > unit.move) continue;
      const k = key(nx, ny);
      if (!best.has(k) || cost < best.get(k).cost) {
        const node = { x: nx, y: ny, cost, parent: cur };
        best.set(k, node);
        frontier.push(node);
      }
    }
  }
  const tiles = new Map();
  for (const [k, node] of best) {
    const occupant = unitAt(battle, node.x, node.y);
    if (occupant && occupant !== unit) continue;
    tiles.set(k, node);
  }
  return tiles;
}

export function pathTo(reachable, x, y) {
  let node = reachable.get(x + ',' + y);
  if (!node) return null;
  const path = [];
  while (node) { path.unshift({ x: node.x, y: node.y }); node = node.parent; }
  return path;
}

// Tiles a unit could attack from where it stands (range ring, Manhattan).
export function attackTilesFrom(battle, unit, rangeBonus = 0) {
  const range = unit.range + rangeBonus;
  const tiles = [];
  for (let y = 0; y < battle.height; y++) {
    for (let x = 0; x < battle.width; x++) {
      const d = manhattan(unit.x, unit.y, x, y);
      if (d >= 1 && d <= range) tiles.push({ x, y });
    }
  }
  return tiles;
}

// The area an ability covers when aimed at (tx, ty) from (ux, uy).
export function abilityAreaTiles(battle, shape, ux, uy, tx, ty) {
  const inside = (x, y) => x >= 0 && y >= 0 && x < battle.width && y < battle.height;
  const tiles = [];
  const add = (x, y) => { if (inside(x, y)) tiles.push({ x, y }); };
  if (shape === 'single' || shape === 'self') {
    add(tx, ty);
  } else if (shape === 'cross') {
    add(tx, ty); add(tx + 1, ty); add(tx - 1, ty); add(tx, ty + 1); add(tx, ty - 1);
  } else if (shape === 'ring') {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) add(tx + dx, ty + dy);
  } else if (shape === 'line') {
    const dx = Math.sign(tx - ux), dy = Math.sign(ty - uy);
    if (dx === 0 && dy === 0) { add(tx, ty); return tiles; }
    let x = ux + dx, y = uy + dy;
    while (inside(x, y) && manhattan(ux, uy, x, y) <= Math.max(Math.abs(tx - ux), Math.abs(ty - uy)) + 2) {
      add(x, y);
      if (x === tx && y === ty) break;
      x += dx; y += dy;
    }
  } else if (shape === 'cone') {
    const dx = Math.sign(tx - ux), dy = Math.sign(ty - uy);
    for (let step = 1; step <= 3; step++) {
      const cx = ux + dx * step, cy = uy + dy * step;
      for (let spread = -(step - 1); spread <= step - 1; spread++) {
        if (dx !== 0) add(cx, cy + spread); else add(cx + spread, cy);
      }
    }
  }
  return tiles;
}

// Direction from one tile to another, snapped to the dominant axis.
export function dominantDirection(ux, uy, tx, ty) {
  if (Math.abs(tx - ux) >= Math.abs(ty - uy)) return { dx: Math.sign(tx - ux) || 1, dy: 0 };
  return { dx: 0, dy: Math.sign(ty - uy) || 1 };
}
