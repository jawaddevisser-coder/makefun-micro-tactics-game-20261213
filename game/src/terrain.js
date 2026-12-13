// The eight grounds of the drowned city. Terrain is a rule, not a colour:
// every kind changes movement, damage, range or status.

export const TERRAIN = {
  stone:  { id: 'stone',  name: 'Wet stone',    moveCost: 1, color: '#2b3350', edge: '#39426b', blurb: 'Plain footing.' },
  flood:  { id: 'flood',  name: 'Floodwater',   moveCost: 2, color: '#14505e', edge: '#1d7285', blurb: 'Costs 2 to enter. Ending a move here leaves you Soaked.' },
  high:   { id: 'high',   name: 'High ground',  moveCost: 1, color: '#4a4360', edge: '#6a5f8a', blurb: '+1 range and +2 damage when attacking from here.' },
  cover:  { id: 'cover',  name: 'Rubble cover', moveCost: 1, color: '#3a3f35', edge: '#5a6152', blurb: 'Incoming ranged damage is cut by 3.' },
  bell:   { id: 'bell',   name: 'Bell tile',    moveCost: 1, color: '#5c4a26', edge: '#c98a3d', blurb: 'Allies standing here gain +1 energy each round and +10% hit.' },
  reef:   { id: 'reef',   name: 'Reef',         moveCost: 99, color: '#1c2438', edge: '#2e3a5c', blurb: 'Jagged wreckage. Impassable, blocks nothing else.' },
  bridge: { id: 'bridge', name: 'Bridge',       moveCost: 1, color: '#54432e', edge: '#8a6f47', blurb: 'Dry planks over the flood. Narrow, and everyone knows it.' },
  glass:  { id: 'glass',  name: 'Broken glass', moveCost: 1, color: '#3d3a52', edge: '#8f8fc9', blurb: 'Entering costs 3 HP. The arcade roof fell here.' },
};

const CHAR_TO_TERRAIN = {
  '.': 'stone', '~': 'flood', '^': 'high', c: 'cover', B: 'bell',
  '#': 'reef', '=': 'bridge', g: 'glass', H: 'stone', E: 'stone', Z: 'bell',
};

export function parseMissionMap(rows) {
  const height = rows.length;
  const width = rows[0].length;
  const terrain = [];
  const heroSpawns = [];
  const enemySpawns = [];
  let escapeZone = null;
  const bellTiles = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const ch = rows[y][x];
      row.push(CHAR_TO_TERRAIN[ch] || 'stone');
      if (ch === 'H') heroSpawns.push({ x, y });
      if (ch === 'E') enemySpawns.push({ x, y });
      if (ch === 'Z') escapeZone = { x, y };
      if (ch === 'B') bellTiles.push({ x, y });
    }
    terrain.push(row);
  }
  return { width, height, terrain, heroSpawns, enemySpawns, escapeZone, bellTiles };
}

export function terrainAt(battle, x, y) {
  if (x < 0 || y < 0 || x >= battle.width || y >= battle.height) return null;
  return TERRAIN[battle.terrain[y][x]];
}

export function terrainIdAt(battle, x, y) {
  if (x < 0 || y < 0 || x >= battle.width || y >= battle.height) return null;
  return battle.terrain[y][x];
}

export function isPassable(battle, x, y) {
  const t = terrainAt(battle, x, y);
  return !!t && t.moveCost < 99;
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}
