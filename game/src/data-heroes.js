// The nine bell-keeper classes of the drowned city, and the eighteen
// abilities they ring, throw, haul and sing with. Every class carries a
// distinct silhouette glyph so the board reads at a glance.

export const STATUS_INFO = {
  soaked:   { label: 'Soaked',   short: 'SOAK', color: '#39c2c9', blurb: 'Takes +3 from lightning and pressure strikes; flood spreads it.' },
  stunned:  { label: 'Stunned',  short: 'STUN', color: '#ffd166', blurb: 'Loses its next activation.' },
  shielded: { label: 'Shielded', short: 'SHLD', color: '#e8dcc0', blurb: 'The next hit is halved, then the ward breaks.' },
  marked:   { label: 'Marked',   short: 'MARK', color: '#e5484d', blurb: 'Attackers gain +25% hit and +2 damage against it.' },
  anchored: { label: 'Anchored', short: 'ANCH', color: '#c98a3d', blurb: 'Cannot move; it can still act.' },
};

export const ABILITIES = {
  tollingGuard: { id: 'tollingGuard', name: 'Tolling Guard', glyph: 'bell', range: 0, shape: 'ring', power: 0, energy: 2, cooldown: 3, target: 'self',
    status: 'shielded', desc: 'Ring the hand-bell: you and allies beside you gain Shielded.' },
  ninthPeal: { id: 'ninthPeal', name: 'Ninth Peal', glyph: 'peal', range: 1, shape: 'cross', power: 7, energy: 3, cooldown: 3, target: 'tile',
    status: 'stunned', desc: 'A cross of concussive sound. 7 damage and Stunned to every foe in it.' },
  riptide: { id: 'riptide', name: 'Riptide', glyph: 'wave', range: 4, shape: 'line', power: 6, energy: 2, cooldown: 2, target: 'tile',
    status: 'soaked', push: 2, desc: 'A line of harbour water: 6 damage, Soaked, and foes are pushed 2 tiles.' },
  floodgate: { id: 'floodgate', name: 'Floodgate', glyph: 'gate', range: 3, shape: 'cone', power: 8, energy: 3, cooldown: 3, target: 'tile',
    status: 'soaked', desc: 'Open the gate: a cone of floodwater for 8 damage and Soaked.' },
  skewer: { id: 'skewer', name: 'Skewer', glyph: 'harpoon', range: 5, shape: 'line', power: 9, energy: 2, cooldown: 2, target: 'tile',
    status: 'marked', desc: 'One harpoon through the whole line: 9 damage and Marked.' },
  anchorShot: { id: 'anchorShot', name: 'Anchor Shot', glyph: 'anchor', range: 4, shape: 'single', power: 6, energy: 2, cooldown: 2, target: 'foe',
    status: 'anchored', desc: 'Pin a foe to the stones: 6 damage and Anchored.' },
  mendingFlame: { id: 'mendingFlame', name: 'Mending Flame', glyph: 'flame', range: 3, shape: 'single', power: -12, energy: 2, cooldown: 2, target: 'ally',
    desc: 'Cup the candle to an ally: restore 12 HP and cleanse one status.' },
  waxSeal: { id: 'waxSeal', name: 'Wax Seal', glyph: 'seal', range: 3, shape: 'cross', power: -6, energy: 3, cooldown: 3, target: 'tile',
    status: 'shielded', desc: 'Seal a cross of allies: heal 6 and Shielded.' },
  snareNet: { id: 'snareNet', name: 'Snare Net', glyph: 'net', range: 3, shape: 'cross', power: 4, energy: 2, cooldown: 2, target: 'tile',
    status: 'anchored', desc: 'Throw the rope net in a cross: 4 damage and Anchored.' },
  haul: { id: 'haul', name: 'Haul', glyph: 'hook', range: 4, shape: 'single', power: 5, energy: 2, cooldown: 2, target: 'foe',
    pull: 3, desc: 'Hook a foe and haul it 3 tiles toward you, 5 damage.' },
  pressureKnife: { id: 'pressureKnife', name: 'Pressure Knife', glyph: 'knife', range: 1, shape: 'single', power: 10, energy: 2, cooldown: 2, target: 'foe',
    bonusVsSoaked: 7, desc: '10 damage, +7 more against a Soaked foe. The deep always collects.' },
  breach: { id: 'breach', name: 'Breach', glyph: 'fin', range: 4, shape: 'single', power: 8, energy: 3, cooldown: 3, target: 'foe',
    dash: true, desc: 'Surface beside a foe anywhere within 4 and strike for 8.' },
  verseVolley: { id: 'verseVolley', name: 'Verse Volley', glyph: 'bow', range: 5, shape: 'ring', power: 7, energy: 3, cooldown: 3, target: 'tile',
    desc: 'A ring of arrows falls on the marked tile and its neighbours: 7 damage.' },
  markingNote: { id: 'markingNote', name: 'Marking Note', glyph: 'note', range: 6, shape: 'single', power: 4, energy: 1, cooldown: 1, target: 'foe',
    status: 'marked', desc: 'Sing the note only hunters hear: 4 damage and Marked.' },
  dropAnchor: { id: 'dropAnchor', name: 'Drop Anchor', glyph: 'anchor', range: 0, shape: 'self', power: 0, energy: 2, cooldown: 3, target: 'self',
    status: 'shielded', taunt: true, desc: 'Plant the anchor: Shielded, and foes must target you if they can reach you.' },
  chainSweep: { id: 'chainSweep', name: 'Chain Sweep', glyph: 'chain', range: 1, shape: 'ring', power: 8, energy: 3, cooldown: 3, target: 'self',
    push: 1, desc: 'Swing the harbour chain in a ring: 8 damage and push foes 1 tile.' },
  brineFlask: { id: 'brineFlask', name: 'Brine Flask', glyph: 'flask', range: 4, shape: 'cross', power: 7, energy: 2, cooldown: 2, target: 'tile',
    status: 'soaked', desc: 'A cross of bursting brine: 7 damage and Soaked.' },
  fogVeil: { id: 'fogVeil', name: 'Fog Veil', glyph: 'fog', range: 2, shape: 'ring', power: 0, energy: 2, cooldown: 3, target: 'tile',
    status: 'shielded', desc: 'Mist swallows a ring of allies: Shielded for each.' },
};

export const HERO_CLASSES = [
  { id: 'bellwarden', name: 'Bellwarden', glyph: 'bell', color: '#c98a3d', hp: 34, move: 4, range: 1, damage: 9, armor: 4, speed: 5,
    abilities: ['tollingGuard', 'ninthPeal'], role: 'Tank · stun', blurb: 'Carries the ninth bell on a yoke. The flood hates the sound.' },
  { id: 'tidecaller', name: 'Tidecaller', glyph: 'wave', color: '#39c2c9', hp: 22, move: 5, range: 3, damage: 7, armor: 1, speed: 7,
    abilities: ['riptide', 'floodgate'], role: 'Control · push', blurb: 'Reads the harbour like a ledger and calls the water due.' },
  { id: 'harpooner', name: 'Harpooner', glyph: 'harpoon', color: '#e8dcc0', hp: 26, move: 5, range: 4, damage: 8, armor: 2, speed: 8,
    abilities: ['skewer', 'anchorShot'], role: 'Pierce · pin', blurb: 'One throw, one line, everything on it remembers.' },
  { id: 'candleNun', name: 'Candle Nun', glyph: 'flame', color: '#ffd166', hp: 20, move: 5, range: 2, damage: 5, armor: 1, speed: 6,
    abilities: ['mendingFlame', 'waxSeal'], role: 'Healer · ward', blurb: 'Keeps one flame lit under the waterline. Nobody knows how.' },
  { id: 'ropemaster', name: 'Ropemaster', glyph: 'coil', color: '#9db380', hp: 24, move: 6, range: 3, damage: 6, armor: 2, speed: 9,
    abilities: ['snareNet', 'haul'], role: 'Snare · pull', blurb: 'Every knot in the drowned city answers to her hands.' },
  { id: 'diver', name: 'Diver', glyph: 'helmet', color: '#7fb3d5', hp: 28, move: 6, range: 1, damage: 10, armor: 2, speed: 10,
    abilities: ['pressureKnife', 'breach'], role: 'Assassin · dash', blurb: 'Brass helmet, lead boots, and a knife for the deep things.' },
  { id: 'choirArcher', name: 'Choir Archer', glyph: 'bow', color: '#d8a7c3', hp: 21, move: 5, range: 5, damage: 8, armor: 0, speed: 7,
    abilities: ['verseVolley', 'markingNote'], role: 'Artillery · mark', blurb: 'Sings the range, then looses on the last note.' },
  { id: 'anchorKnight', name: 'Anchor Knight', glyph: 'anchor', color: '#b8c4ce', hp: 38, move: 3, range: 1, damage: 11, armor: 5, speed: 4,
    abilities: ['dropAnchor', 'chainSweep'], role: 'Wall · taunt', blurb: 'Swore the harbour oath. The anchor is not a metaphor.' },
  { id: 'mistAlchemist', name: 'Mist Alchemist', glyph: 'flask', color: '#a7d8b8', hp: 22, move: 5, range: 3, damage: 7, armor: 1, speed: 6,
    abilities: ['brineFlask', 'fogVeil'], role: 'Splash · veil', blurb: 'Bottles fog, brine and worse. Labels them all "tea".' },
];

export function heroClassById(id) {
  return HERO_CLASSES.find((h) => h.id === id);
}

export function abilityById(id) {
  return ABILITIES[id];
}
