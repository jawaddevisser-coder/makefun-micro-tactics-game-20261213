// The revenants of the flood: ten kinds, each with a behaviour the player
// can read from its telegraphed intent and plan around.

export const ENEMY_KINDS = [
  { id: 'thrall', name: 'Drowned Thrall', glyph: 'claw', color: '#5e8c7b', hp: 18, move: 5, range: 1, damage: 7, armor: 1, speed: 6,
    behaviour: 'charger', blurb: 'Charges the nearest keeper and claws. Simple, wet, relentless.' },
  { id: 'revenant', name: 'Bell Revenant', glyph: 'shield', color: '#8a7f6a', hp: 30, move: 3, range: 1, damage: 8, armor: 4, speed: 4,
    behaviour: 'shieldbearer', blurb: 'Shields the revenants beside it, then advances behind the ward.' },
  { id: 'gullSniper', name: 'Gull Sniper', glyph: 'eye', color: '#cfd8dc', hp: 15, move: 4, range: 6, damage: 8, armor: 0, speed: 8,
    behaviour: 'sniper', blurb: 'Perches on high ground and shoots the frailest keeper it can see.' },
  { id: 'tideHag', name: 'Tide Hag', glyph: 'hat', color: '#7d6ba8', hp: 20, move: 4, range: 3, damage: 6, armor: 1, speed: 5,
    behaviour: 'summoner', blurb: 'Every other round she calls a Drowned Thrall out of the flood.' },
  { id: 'brineMender', name: 'Brine Mender', glyph: 'cross', color: '#6ba8a0', hp: 17, move: 5, range: 3, damage: 4, armor: 1, speed: 7,
    behaviour: 'mender', blurb: 'Stitches revenants back together with salt thread. Kill it first.' },
  { id: 'mireHusk', name: 'Mire Husk', glyph: 'husk', color: '#7a8c4f', hp: 24, move: 4, range: 1, damage: 8, armor: 2, speed: 5,
    behaviour: 'splitter', blurb: 'When it bursts, two Mire Mites crawl out of the shell.' },
  { id: 'mireMite', name: 'Mire Mite', glyph: 'mite', color: '#a8b85e', hp: 9, move: 6, range: 1, damage: 5, armor: 0, speed: 11,
    behaviour: 'charger', blurb: 'Fast, small, and far too many legs.' },
  { id: 'harpoonWraith', name: 'Harpoon Wraith', glyph: 'hook', color: '#9fc5c9', hp: 19, move: 5, range: 4, damage: 6, armor: 1, speed: 9,
    behaviour: 'puller', blurb: 'Hooks a keeper and drags them into the flood and the pack.' },
  { id: 'choirHusk', name: 'Choir Husk', glyph: 'note', color: '#b88aa0', hp: 18, move: 4, range: 4, damage: 7, armor: 1, speed: 6,
    behaviour: 'chanter', blurb: 'Its drowned hymn marks a keeper for the whole pack.' },
  { id: 'sunkenCantor', name: 'The Sunken Cantor', glyph: 'cantor', color: '#e5484d', hp: 95, move: 3, range: 3, damage: 12, armor: 3, speed: 6,
    behaviour: 'boss', blurb: 'Conducts the flood. Wounded it summons; near death, its peal rings around it.' },
];

export function enemyKindById(id) {
  return ENEMY_KINDS.find((e) => e.id === id);
}
