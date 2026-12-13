// EMBERLINE content tables: every named thing the campaign can field.
// Counts in the title are read straight from these arrays.
export const TITLE = 'EMBERLINE';
export const TAGLINE = 'fire walks one tile a round';
export const COLS = 11;
export const ROWS = 8;
export const TILE = 72;
export const BOARD_X = 36;
export const BOARD_Y = 118;

export const TERRAIN = {
  plain: { name: 'Ash plain', cover: 0, height: 0, cost: 1, colour: '#3d4a43', edge: '#2c3831' },
  forest: { name: 'Cinderwood', cover: 25, height: 0, cost: 2, colour: '#27473a', edge: '#1b3329' },
  hill: { name: 'Bell hill', cover: 10, height: 1, cost: 2, colour: '#6b5a3e', edge: '#50422d' },
  ruin: { name: 'Broken wall', cover: 40, height: 0, cost: 1, colour: '#4c4a55', edge: '#373541' },
  ember: { name: 'Emberline', cover: 0, height: 0, cost: 1, colour: '#7a2d12', edge: '#a8431a', hazard: 4 },
  ash: { name: 'Burnt ash', cover: 0, height: 0, cost: 1, colour: '#2e2c30', edge: '#232125' },
  water: { name: 'Black mere', cover: 0, height: 0, cost: 99, colour: '#17384a', edge: '#102a39', blocked: true },
  rock: { name: 'Standing stone', cover: 0, height: 2, cost: 99, colour: '#55525e', edge: '#3c3a44', blocked: true },
};

// Six wardens, three abilities each: 18 abilities in all. kind drives the
// resolver in world.js: strike, shot, blast, heal, shove, ward, dash, snare.
export const HEROES = [
  { id: 'mara', name: 'Mara Vane', role: 'Bellwarden', glyph: 'M', colour: '#ffd166', hp: 30, move: 4, speed: 7, armour: 2,
    weapon: { name: 'Bell maul', min: 1, max: 1, dmg: 9, hit: 90 },
    abilities: [
      { name: 'Toll the Deep', kind: 'blast', range: 2, dmg: 6, hit: 85, cd: 3, note: 'ring hits every foe beside the target tile' },
      { name: 'Iron Psalm', kind: 'ward', range: 3, amount: 8, cd: 3, note: 'shield an ally for 8' },
      { name: 'Shoulder the Gate', kind: 'shove', range: 1, dmg: 5, hit: 95, cd: 2, note: 'push a foe 2 tiles — into fire, ideally' } ] },
  { id: 'ivo', name: 'Ivo Lark', role: 'Ash archer', glyph: 'I', colour: '#8be0a4', hp: 22, move: 5, speed: 9, armour: 0,
    weapon: { name: 'Yew longbow', min: 2, max: 5, dmg: 8, hit: 82 },
    abilities: [
      { name: 'Height Tax', kind: 'shot', range: 6, dmg: 11, hit: 88, cd: 3, note: '+4 damage from a hill' },
      { name: 'Pinning Arrow', kind: 'snare', range: 5, dmg: 4, hit: 90, cd: 2, note: 'root a foe for one round' },
      { name: 'Smoke Step', kind: 'dash', range: 3, cd: 2, note: 'slip 3 tiles, ignoring the fire' } ] },
  { id: 'sable', name: 'Sable Quinn', role: 'Ember duellist', glyph: 'S', colour: '#ff8fa3', hp: 24, move: 6, speed: 11, armour: 1,
    weapon: { name: 'Twin cinder knives', min: 1, max: 1, dmg: 7, hit: 95 },
    abilities: [
      { name: 'Crosscut', kind: 'strike', range: 1, dmg: 12, hit: 88, cd: 3, note: 'one heavy cut' },
      { name: 'Ash Veil', kind: 'ward', range: 0, amount: 10, cd: 3, note: 'shield herself for 10' },
      { name: 'Hook and Haul', kind: 'shove', range: 1, dmg: 4, hit: 92, cd: 2, note: 'drag a foe 2 tiles toward the line' } ] },
  { id: 'tomas', name: 'Tomas Reed', role: 'Mere medic', glyph: 'T', colour: '#7fd4ff', hp: 23, move: 4, speed: 6, armour: 1,
    weapon: { name: 'Reed spear', min: 1, max: 2, dmg: 6, hit: 88 },
    abilities: [
      { name: 'Cold Compress', kind: 'heal', range: 3, amount: 12, cd: 2, note: 'heal an ally for 12' },
      { name: 'Douse', kind: 'douse', range: 3, cd: 2, note: 'put out a 3x3 of emberline' },
      { name: 'Reed Snare', kind: 'snare', range: 4, dmg: 3, hit: 92, cd: 3, note: 'root a foe for one round' } ] },
  { id: 'halla', name: 'Halla Ember', role: 'Fire caller', glyph: 'H', colour: '#ffb26b', hp: 21, move: 4, speed: 8, armour: 0,
    weapon: { name: 'Ember wand', min: 1, max: 4, dmg: 7, hit: 85 },
    abilities: [
      { name: 'Feed the Line', kind: 'ignite', range: 4, cd: 3, note: 'set a 3-tile line of fire walking' },
      { name: 'Backdraft', kind: 'blast', range: 4, dmg: 9, hit: 84, cd: 3, note: 'burst that loves burning ground' },
      { name: 'Cinder Ward', kind: 'ward', range: 3, amount: 7, cd: 2, note: 'shield an ally for 7' } ] },
  { id: 'rook', name: 'Rook Alden', role: 'Stone knight', glyph: 'R', colour: '#c9b8ff', hp: 36, move: 3, speed: 5, armour: 4,
    weapon: { name: 'Stone greatsword', min: 1, max: 1, dmg: 11, hit: 86 },
    abilities: [
      { name: 'Quarry Blow', kind: 'strike', range: 1, dmg: 15, hit: 82, cd: 3, note: 'the heaviest hit on the field' },
      { name: 'Stand Fast', kind: 'ward', range: 0, amount: 14, cd: 3, note: 'shield himself for 14' },
      { name: 'Bull Rush', kind: 'shove', range: 1, dmg: 7, hit: 90, cd: 2, note: 'shove a foe 2 tiles and follow' } ] },
];

// Fourteen foe kinds. intent is what the telegraph shows before they act.
export const FOES = [
  { id: 'husk', name: 'Ash husk', glyph: 'h', colour: '#b8a88f', hp: 14, move: 3, speed: 4, armour: 0, weapon: { name: 'claw', min: 1, max: 1, dmg: 6, hit: 82 }, intent: 'shambles at the nearest warden' },
  { id: 'runner', name: 'Cinder runner', glyph: 'r', colour: '#ff9d5c', hp: 12, move: 6, speed: 12, armour: 0, weapon: { name: 'shank', min: 1, max: 1, dmg: 6, hit: 88 }, intent: 'darts at the weakest warden' },
  { id: 'archer', name: 'Soot archer', glyph: 'a', colour: '#9db38a', hp: 13, move: 4, speed: 8, armour: 0, weapon: { name: 'soot bow', min: 2, max: 5, dmg: 7, hit: 78 }, intent: 'shoots from cover' },
  { id: 'brute', name: 'Kiln brute', glyph: 'B', colour: '#c96f4a', hp: 34, move: 3, speed: 3, armour: 3, weapon: { name: 'kiln fist', min: 1, max: 1, dmg: 12, hit: 80 }, intent: 'walks through fire to reach you' },
  { id: 'hexer', name: 'Smoke hexer', glyph: 'x', colour: '#a48fd6', hp: 15, move: 4, speed: 7, armour: 0, weapon: { name: 'smoke hex', min: 1, max: 4, dmg: 8, hit: 82 }, intent: 'hexes the clustered wardens' },
  { id: 'hound', name: 'Ember hound', glyph: 'd', colour: '#e07a3f', hp: 16, move: 6, speed: 10, armour: 0, weapon: { name: 'ember bite', min: 1, max: 1, dmg: 8, hit: 86 }, intent: 'runs the flank, ignores fire' },
  { id: 'lancer', name: 'Pale lancer', glyph: 'L', colour: '#cfd6dd', hp: 22, move: 5, speed: 8, armour: 2, weapon: { name: 'pale lance', min: 1, max: 2, dmg: 10, hit: 84 }, intent: 'charges the front line' },
  { id: 'cultist', name: 'Bell cultist', glyph: 'c', colour: '#d6c48f', hp: 16, move: 4, speed: 6, armour: 0, weapon: { name: 'hand bell', min: 1, max: 3, dmg: 7, hit: 84 }, intent: 'rings, and the husks quicken' },
  { id: 'wraith', name: 'Mere wraith', glyph: 'w', colour: '#7fb7c9', hp: 18, move: 5, speed: 9, armour: 1, weapon: { name: 'cold touch', min: 1, max: 1, dmg: 9, hit: 88 }, intent: 'crosses the black mere' },
  { id: 'sapper', name: 'Fire sapper', glyph: 's', colour: '#e0b34f', hp: 15, move: 5, speed: 7, armour: 0, weapon: { name: 'fire pot', min: 2, max: 4, dmg: 6, hit: 80 }, intent: 'throws fire at your feet' },
  { id: 'warden', name: 'Fallen warden', glyph: 'W', colour: '#8f9bb3', hp: 28, move: 4, speed: 6, armour: 3, weapon: { name: 'ruined maul', min: 1, max: 1, dmg: 11, hit: 85 }, intent: 'holds the ruin and swings' },
  { id: 'stoker', name: 'Stoker', glyph: 'k', colour: '#d98a68', hp: 20, move: 4, speed: 5, armour: 1, weapon: { name: 'stoker shovel', min: 1, max: 1, dmg: 9, hit: 84 }, intent: 'feeds the emberline toward you' },
  { id: 'matriarch', name: 'Ash matriarch', glyph: 'A', colour: '#e8dcc3', hp: 40, move: 4, speed: 6, armour: 2, weapon: { name: 'ash sceptre', min: 1, max: 4, dmg: 11, hit: 86 }, intent: 'commands from the high ground' },
  { id: 'bellking', name: 'THE DROWNED BELL', glyph: 'Ω', colour: '#ffd166', hp: 78, move: 3, speed: 5, armour: 4, weapon: { name: 'bell toll', min: 1, max: 3, dmg: 14, hit: 88 }, intent: 'tolls: every warden in earshot burns', boss: true },
];

// Eight battles that end. wind is where the emberline walks each round.
export const BATTLES = [
  { name: '1 · The First Furrow', wind: 'E', foes: ['husk', 'husk', 'runner', 'archer'], brief: 'Four ash things in a burnt field. Learn the line: it walks east, one tile a round.' },
  { name: '2 · Cinderwood Toll', wind: 'E', foes: ['husk', 'runner', 'runner', 'archer', 'cultist'], brief: 'The wood gives cover — until the line reaches it and the cover burns.' },
  { name: '3 · Black Mere Crossing', wind: 'N', foes: ['wraith', 'wraith', 'archer', 'husk', 'sapper'], brief: 'Water stops everyone but the wraiths. Hold the crossing, mind the fire pots.' },
  { name: '4 · The Broken Wall', wind: 'W', foes: ['lancer', 'lancer', 'warden', 'archer', 'cultist', 'husk'], brief: 'A wall worth 40 cover, and lancers who want you off it.' },
  { name: '5 · Kiln Yard', wind: 'E', foes: ['brute', 'stoker', 'stoker', 'hound', 'hound', 'sapper'], brief: 'Brutes walk through fire. Stokers feed the line. Shove both into it anyway.' },
  { name: '6 · Bell Hill', wind: 'S', foes: ['matriarch', 'hexer', 'hexer', 'lancer', 'runner', 'runner'], brief: 'Height bends every shot. Take the hill or be taxed from it.' },
  { name: '7 · The Ash Procession', wind: 'W', foes: ['warden', 'warden', 'cultist', 'cultist', 'hound', 'hexer', 'brute'], brief: 'Seven in procession, and the line walking west behind them. End it fast.' },
  { name: '8 · THE DROWNED BELL', wind: 'E', foes: ['bellking', 'matriarch', 'warden', 'hexer', 'runner', 'sapper'], brief: 'The bell that drowned the valley tolls once a round. Silence it, and the fire stops.' },
];

export const DIFFICULTIES = [
  { id: 'ember', name: 'Ember', foeHp: 0.85, foeDmg: 0.85, note: 'a gentler fire' },
  { id: 'blaze', name: 'Blaze', foeHp: 1, foeDmg: 1, note: 'the intended fire' },
  { id: 'inferno', name: 'Inferno', foeHp: 1.25, foeDmg: 1.2, note: 'the fire, hungry' },
];

export const COUNTS = {
  battles: BATTLES.length,
  heroes: HEROES.length,
  abilities: HEROES.reduce((n, h) => n + h.abilities.length, 0),
  foes: FOES.length,
};
