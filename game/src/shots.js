// Screenshot scenes (?shot=cover|campaign|boss|victory): real game states,
// arranged deterministically so the cover shows a mid-battle grid with the
// selected warden's move + range overlays, the turn order, and the foe force.
import { buildBattle } from './world.js';

function wound(game, side, fractions) {
  game.units.filter((u) => u.side === side).forEach((unit, i) => {
    const f = fractions[i % fractions.length];
    unit.hp = Math.max(1, Math.round(unit.maxHp * f));
  });
}

export function applyShot(game, shot) {
  if (shot === 'campaign') {
    game.screen = 'campaign';
    game.phase = 'campaign';
    game.save.unlocked = Math.max(game.save.unlocked, 6);
    game.campaignCursor = 5;
    return;
  }
  if (shot === 'boss') {
    buildBattle(game, 7, game.seed);
    game.screen = 'battle';
    game.round = 4;
    wound(game, 'hero', [0.8, 0.62, 0.9, 0.55, 0.74, 0.86]);
    wound(game, 'foe', [0.68, 0.8, 0.5, 0.9, 0.4, 0.75]);
    // pull the fight to the middle so ranges and intents overlap the bell
    const spots = [[3, 1], [3, 4], [4, 6], [2, 3], [4, 2], [3, 5]];
    game.units.filter((u) => u.side === 'hero').forEach((unit, i) => {
      [unit.x, unit.y] = spots[i];
    });
    const archer = game.units.find((u) => u.templateId === 'ivo');
    game.activeId = archer.id;
    game.selectedId = archer.id;
    game.order = game.units.filter((u) => u.alive).slice()
      .sort((a, b) => b.speed - a.speed || a.id - b.id).map((u) => u.id);
    game.cursor = { x: 9, y: 3 };
    game.hover = { x: 9, y: 3 };
    game.log = ['THE DROWNED BELL tolls — every warden in earshot burns.',
      'Ivo Lark has the high ground: Height Tax is armed.', ...game.log].slice(0, 6);
    return;
  }
  if (shot === 'victory') {
    buildBattle(game, 5, game.seed);
    game.screen = 'battle';
    game.round = 7;
    wound(game, 'hero', [0.66, 0.48, 0.82, 0.7, 0.58, 0.9]);
    for (const foe of game.units.filter((u) => u.side === 'foe')) {
      foe.alive = false;
      foe.hp = 0;
    }
    game.phase = 'victory';
    game.log = ['The field is quiet. The emberline stops walking.',
      'Halla Ember feeds the line — 3 tiles catch, walking S.'];
    return;
  }
  // cover: battle 4 mid-fight, archer selected with overlays up
  buildBattle(game, 3, game.seed);
  game.screen = 'battle';
  game.round = 3;
  wound(game, 'hero', [0.85, 1, 0.7, 0.92, 0.64, 1]);
  wound(game, 'foe', [0.75, 0.55, 0.88, 0.62, 1, 0.45]);
  const heroSpots = [[3, 1], [4, 3], [5, 5], [3, 6], [4, 1], [5, 3]];
  game.units.filter((u) => u.side === 'hero').forEach((unit, i) => {
    [unit.x, unit.y] = heroSpots[i];
  });
  const foeSpots = [[7, 2], [8, 5], [8, 3], [9, 1], [9, 6], [7, 6]];
  game.units.filter((u) => u.side === 'foe').forEach((unit, i) => {
    [unit.x, unit.y] = foeSpots[i];
  });
  const archer = game.units.find((u) => u.templateId === 'ivo');
  const duellist = game.units.find((u) => u.templateId === 'sable');
  duellist.acted = true;
  game.activeId = archer.id;
  game.selectedId = archer.id;
  game.order = game.units.filter((u) => u.alive).slice()
    .sort((a, b) => b.speed - a.speed || a.id - b.id).map((u) => u.id);
  game.cursor = { x: 7, y: 2 };
  game.hover = { x: 7, y: 2 };
  game.log = ['Sable Quinn shoves Pale lancer — lands in the emberline and burns.',
    'The emberline walks W — 4 new tiles catch fire.', ...game.log].slice(0, 6);
}
