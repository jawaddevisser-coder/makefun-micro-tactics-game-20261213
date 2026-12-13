// Eight campaign missions of the drowned bell-tower, plus the generators
// for Skirmish and Endless. Map legend: . stone  ~ flood  ^ high ground
// c cover  B bell tile  # reef (impassable)  = bridge  g broken glass
// H hero deployment  E enemy deployment  Z escape zone

export const MISSIONS = [
  { id: 'm1', name: 'First Water', objective: 'rout', objectiveText: 'Rout the revenants',
    briefing: 'The flood came up through the market drains. Ring them back down.',
    squad: ['bellwarden', 'harpooner', 'candleNun', 'diver', 'choirArcher'],
    enemies: ['thrall', 'thrall', 'mireMite', 'thrall', 'gullSniper'],
    map: [
      '............',
      '.H..~~....E.',
      '.H..~~..c.E.',
      '..c.~~......',
      '.H..==..##..',
      '.H..~~..##E.',
      '..c.~~......',
      '.H..~~..c.E.',
      '....~~...E..',
    ] },
  { id: 'm2', name: 'The Sunken Arcade', objective: 'rout', objectiveText: 'Rout the revenants',
    briefing: 'Arches, cover, and a hag who keeps calling more of them out of the water.',
    squad: ['tidecaller', 'ropemaster', 'anchorKnight', 'mistAlchemist', 'harpooner'],
    enemies: ['thrall', 'revenant', 'tideHag', 'thrall', 'choirHusk', 'mireHusk'],
    map: [
      '..c......c..',
      '.H..####..E.',
      '.H..#~~#..E.',
      '....#~~#.c..',
      '.H..=~~=..E.',
      '....#~~#....',
      '.H..#~~#..E.',
      '.H..####..E.',
      '..c......E..',
    ] },
  { id: 'm3', name: 'Hold the Ninth Bell', objective: 'protect', objectiveText: 'Protect the bell (30 HP) — rout them',
    briefing: 'They are not coming for you. They are coming for the bell. Stand in the way.',
    squad: ['bellwarden', 'anchorKnight', 'candleNun', 'tidecaller', 'choirArcher'],
    enemies: ['thrall', 'thrall', 'harpoonWraith', 'mireHusk', 'thrall', 'gullSniper', 'thrall'],
    bellHp: 30,
    map: [
      '....~~....E.',
      '.H..~~..c...',
      '.H..~~....E.',
      '..c.BB..##..',
      '.H..BB..##E.',
      '..c.....c...',
      '.H..~~....E.',
      '.H..~~..c...',
      '....~~...E..',
    ] },
  { id: 'm4', name: 'Rooftop Psalm', objective: 'survive', objectiveText: 'Survive 6 rounds',
    briefing: 'The stairs are gone. Hold the rooftops until the tide turns at round six.',
    squad: ['choirArcher', 'harpooner', 'ropemaster', 'diver', 'mistAlchemist'],
    enemies: ['gullSniper', 'thrall', 'choirHusk', 'thrall', 'gullSniper', 'mireMite', 'mireMite'],
    surviveRounds: 6,
    map: [
      '.^^....^^.E.',
      '.H^..gg.^...',
      '.H...gg...E.',
      '....c..c....',
      '.H..~~~~..E.',
      '....~~~~....',
      '.H..c..c..E.',
      '.H^..gg..^..',
      '.^^..gg.^^E.',
    ] },
  { id: 'm5', name: 'The Glass Causeway', objective: 'reach', objectiveText: 'Get any keeper to the far shrine (Z)',
    briefing: 'One bridge, broken glass, and everything the flood owns. Cross it.',
    squad: ['diver', 'ropemaster', 'tidecaller', 'bellwarden', 'candleNun'],
    enemies: ['revenant', 'thrall', 'harpoonWraith', 'brineMender', 'thrall', 'gullSniper'],
    map: [
      '~~~~~gg~~~~Z',
      '~~~~~gg~~~..',
      '.H...==...E.',
      '.H.c.==.c...',
      '.H...==...E.',
      '.H.c.==.c.E.',
      '.H...==...E.',
      '~~~~~gg~~~E.',
      '~~~~~gg~~~~.',
    ] },
  { id: 'm6', name: 'Choir of Husks', objective: 'rout', objectiveText: 'Rout the choir — mind the mender',
    briefing: 'The drowned choir still sings in harmony. Break the harmony, then the singers.',
    squad: ['mistAlchemist', 'choirArcher', 'anchorKnight', 'diver', 'candleNun'],
    enemies: ['choirHusk', 'choirHusk', 'brineMender', 'revenant', 'mireHusk', 'tideHag', 'thrall'],
    map: [
      '..c..~~..cE.',
      '.H...~~.....',
      '.H.c.~~..E..',
      '.....==.....',
      '.H..cBBc..E.',
      '.....==.....',
      '.H.c.~~..E..',
      '.H...~~...E.',
      '..c..~~..cE.',
    ] },
  { id: 'm7', name: 'The Longest Night', objective: 'survive', objectiveText: 'Survive 8 rounds — protect the bell',
    briefing: 'Eight rounds until dawn. The bell must still be ringing when it comes.',
    squad: ['bellwarden', 'anchorKnight', 'tidecaller', 'harpooner', 'candleNun'],
    enemies: ['thrall', 'mireHusk', 'harpoonWraith', 'thrall', 'tideHag', 'gullSniper', 'revenant', 'thrall'],
    surviveRounds: 8, bellHp: 36,
    map: [
      '.E..~~....E.',
      '....~~..c...',
      '.H..~~....E.',
      '..c.BB..##..',
      '.H..BB..##E.',
      '..c.....c...',
      '.H..~~....E.',
      '.H..~~..c...',
      '.H..~~...E..',
    ] },
  { id: 'm8', name: 'The Sunken Cantor', objective: 'boss', objectiveText: 'Silence the Sunken Cantor',
    briefing: 'It conducts the flood from the drowned nave. End the hymn.',
    squad: ['bellwarden', 'diver', 'choirArcher', 'candleNun', 'tidecaller'],
    enemies: ['sunkenCantor', 'choirHusk', 'brineMender', 'thrall', 'thrall', 'revenant'],
    map: [
      '..c......c..',
      '.H..~~~~..E.',
      '.H..~^^~....',
      '....~^^~..E.',
      '.H..=BB=..E.',
      '....~~~~....',
      '.H..c..c..E.',
      '.H...~~...E.',
      '..c..~~..c..',
    ] },
];

export function missionById(id) {
  return MISSIONS.find((m) => m.id === id);
}

// Skirmish: a seeded map assembled from terrain bands, five keepers drawn
// from the roster, a revenant pack scaled to the seed.
export function makeSkirmishMission(rng) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const squadPool = ['bellwarden', 'tidecaller', 'harpooner', 'candleNun', 'ropemaster', 'diver', 'choirArcher', 'anchorKnight', 'mistAlchemist'];
  const squad = [];
  for (let guard = 0; squad.length < 5 && guard < 200; guard++) {
    const c = pick(squadPool);
    if (!squad.includes(c)) squad.push(c);
  }
  for (const c of squadPool) { if (squad.length >= 5) break; if (!squad.includes(c)) squad.push(c); }
  const enemyPool = ['thrall', 'thrall', 'mireHusk', 'gullSniper', 'choirHusk', 'harpoonWraith', 'revenant', 'brineMender', 'tideHag'];
  const enemies = Array.from({ length: 7 }, () => pick(enemyPool));
  const rows = [];
  for (let y = 0; y < 9; y++) {
    let row = '';
    for (let x = 0; x < 12; x++) {
      if (x === 1 && y % 2 === 0 && y < 9 && rows.length < 9 && [0, 2, 4, 6, 8].includes(y)) row += 'H';
      else if (x === 10 && [0, 2, 4, 6, 8].includes(y)) row += 'E';
      else if (x === 9 && y === 4) row += 'E';
      else if (x === 10 && y === 3) row += 'E';
      else {
        const r = rng();
        row += x < 3 || x > 8 ? (r < 0.12 ? 'c' : '.') : r < 0.22 ? '~' : r < 0.32 ? 'c' : r < 0.4 ? '^' : r < 0.46 ? '#' : r < 0.5 ? 'g' : '.';
      }
    }
    rows.push(row);
  }
  return { id: 'skirmish', name: 'Skirmish', objective: 'rout', objectiveText: 'Rout the revenants',
    briefing: 'A seeded street of the drowned city. No two floods alike.', squad, enemies, map: rows };
}

// Endless: hold the bell street against rising waves. The engine spawns a
// fresh wave whenever the board clears, scaling with the wave number.
export function makeEndlessMission() {
  return { id: 'endless', name: 'Endless Tolling', objective: 'endless', objectiveText: 'Survive the waves — how long can the bell ring?',
    briefing: 'Wave after wave. The bell counts them all.',
    squad: ['bellwarden', 'tidecaller', 'harpooner', 'candleNun', 'anchorKnight'],
    enemies: ['thrall', 'thrall', 'mireMite', 'thrall', 'gullSniper'],
    map: [
      '....~~....E.',
      '.H..~~..c...',
      '.H..~~....E.',
      '..c.BB..##..',
      '.H..BB..##E.',
      '..c.....c...',
      '.H..~~....E.',
      '.H..~~..c...',
      '....~~...E..',
    ] };
}
