// EMBERLINE rules: seeded maps, initiative turns, move/attack ranges,
// cover and height, enemy intents, and the emberline that walks each round.
import { BATTLES, COLS, DIFFICULTIES, FOES, HEROES, ROWS, TERRAIN } from './config.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export const key = (x, y) => `${x},${y}`;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const WIND = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };

export function loadSave() {
  try {
    const raw = localStorage.getItem('emberline-save');
    if (raw) return { unlocked: 1, wins: 0, difficulty: 1, ...JSON.parse(raw) };
  } catch { /* private mode: play without saving */ }
  return { unlocked: 1, wins: 0, difficulty: 1 };
}

export function storeSave(save) {
  try { localStorage.setItem('emberline-save', JSON.stringify(save)); } catch { /* ignore */ }
}

let nextId = 1;
function makeUnit(template, side, x, y, difficulty) {
  const foeScale = side === 'foe' ? difficulty : null;
  const hp = Math.round(template.hp * (foeScale ? foeScale.foeHp : 1));
  return {
    id: nextId++, templateId: template.id, name: template.name, role: template.role || 'foe',
    glyph: template.glyph, colour: template.colour, side, x, y,
    hp, maxHp: hp, move: template.move, speed: template.speed, armour: template.armour,
    weapon: template.weapon, abilities: template.abilities || [], intent: template.intent || '',
    boss: !!template.boss, shield: 0, rooted: 0, acted: false, moved: false, alive: true,
    cooldowns: (template.abilities || []).map(() => 0), flash: 0, dmgScale: foeScale ? foeScale.foeDmg : 1,
  };
}

// A seeded map: terrain clumps, a starting emberline on the upwind edge,
// heroes west, foes east. Same seed + battle always builds the same field.
export function buildBattle(game, battleIndex, seedText) {
  const battle = BATTLES[battleIndex];
  const rng = makeRng(`${seedText}:${battleIndex}`);
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) row.push('plain');
    tiles.push(row);
  }
  const scatter = (kind, count, xLo, xHi) => {
    for (let i = 0; i < count; i++) {
      const x = rng.range(xLo, xHi);
      const y = rng.range(0, ROWS - 1);
      if (tiles[y][x] === 'plain') tiles[y][x] = kind;
    }
  };
  scatter('forest', 9, 2, COLS - 3);
  scatter('hill', 5, 2, COLS - 3);
  scatter('ruin', 5, 3, COLS - 4);
  scatter('rock', 3, 3, COLS - 4);
  if (battleIndex === 2 || battleIndex === 7) {
    const riverX = 5;
    for (let y = 0; y < ROWS; y++) if (y !== 3 && y !== 4) tiles[y][riverX] = 'water';
  }
  // The emberline starts as a broken column/row on the upwind edge.
  const [wx, wy] = WIND[battle.wind];
  for (let i = 0; i < (wx !== 0 ? ROWS : COLS); i++) {
    if (rng.chance(62)) {
      const x = wx === 1 ? 1 : wx === -1 ? COLS - 2 : i;
      const y = wy === 1 ? 1 : wy === -1 ? ROWS - 2 : i;
      if (inBoard(x, y)) tiles[y][x] = 'ember';
    }
  }
  const difficulty = DIFFICULTIES[game.save.difficulty];
  const units = [];
  const heroSpots = [[0, 1], [0, 3], [0, 5], [1, 2], [1, 4], [1, 6]];
  HEROES.forEach((hero, i) => {
    const [x, y] = heroSpots[i];
    tiles[y][x] = 'plain';
    units.push(makeUnit(hero, 'hero', x, y, difficulty));
  });
  battle.foes.forEach((foeId, i) => {
    const template = FOES.find((f) => f.id === foeId);
    let x = COLS - 1 - (i % 3);
    let y = Math.min(ROWS - 1, 1 + i);
    if (template.boss) { x = COLS - 2; y = 3; }
    while (units.some((u) => u.x === x && u.y === y)) y = (y + 1) % ROWS;
    if (TERRAIN[tiles[y][x]].blocked || tiles[y][x] === 'ember') tiles[y][x] = 'plain';
    units.push(makeUnit(template, 'foe', x, y, difficulty));
  });
  game.battleIndex = battleIndex;
  game.battle = battle;
  game.tiles = tiles;
  game.units = units;
  game.round = 1;
  game.log = [`${battle.name} — ${battle.brief}`, `Wind ${battle.wind}: the emberline walks one tile that way each round.`];
  game.floaters = [];
  game.selectedId = null;
  game.abilityIndex = -1;
  game.undoStack = [];
  game.phase = 'battle';
  game.rng = makeRng(`${seedText}:dice:${battleIndex}`);
  startRound(game);
}

export function unitAt(game, x, y) {
  return game.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function terrainAt(game, x, y) {
  return TERRAIN[game.tiles[y][x]];
}

// Dijkstra over terrain costs; occupied and blocked tiles are walls,
// except the wraith and the hound, who cross water and fire alike.
export function moveRange(game, unit) {
  const reach = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, from: null }]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  const flies = unit.templateId === 'wraith' || unit.templateId === 'hound';
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx;
      const y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const terrain = terrainAt(game, x, y);
      if (terrain.blocked && !flies) continue;
      const occupant = unitAt(game, x, y);
      if (occupant && occupant.id !== unit.id) continue;
      const cost = cur.cost + (flies ? 1 : terrain.cost);
      if (cost > unit.move) continue;
      const seen = reach.get(key(x, y));
      if (!seen || cost < seen.cost) {
        reach.set(key(x, y), { x, y, cost, from: key(cur.x, cur.y) });
        queue.push({ x, y, cost });
      }
    }
  }
  reach.delete(key(unit.x, unit.y));
  return reach;
}

export function attackTiles(game, unit, weapon) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= weapon.min && d <= weapon.max) tiles.push({ x, y });
    }
  }
  return tiles;
}

// Hit chance: weapon base, minus target cover, plus height advantage.
export function hitChance(game, attacker, defender, baseHit) {
  const cover = terrainAt(game, defender.x, defender.y).cover;
  const height = terrainAt(game, attacker.x, attacker.y).height - terrainAt(game, defender.x, defender.y).height;
  return Math.max(25, Math.min(98, baseHit - cover + height * 10));
}

export function damagePreview(game, attacker, defender, weapon, bonus = 0) {
  const height = terrainAt(game, attacker.x, attacker.y).height - terrainAt(game, defender.x, defender.y).height;
  const raw = Math.round((weapon.dmg + bonus + Math.max(0, height) * 2) * attacker.dmgScale);
  return {
    hit: hitChance(game, attacker, defender, weapon.hit),
    dmg: Math.max(1, raw - defender.armour),
    cover: terrainAt(game, defender.x, defender.y).cover,
    height,
  };
}

function addFloater(game, x, y, text, colour) {
  game.floaters.push({ x, y, text, colour, born: performance.now() });
}

export function logLine(game, text) {
  game.log.unshift(text);
  game.log = game.log.slice(0, 6);
}

function applyDamage(game, target, amount, source) {
  let left = amount;
  if (target.shield > 0) {
    const soaked = Math.min(target.shield, left);
    target.shield -= soaked;
    left -= soaked;
    if (soaked) addFloater(game, target.x, target.y, `shield -${soaked}`, '#7fd4ff');
  }
  target.hp -= left;
  target.flash = performance.now();
  addFloater(game, target.x, target.y, left > 0 ? `-${left}` : 'blocked', left > 0 ? '#ff6b5e' : '#cfd6dd');
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    target.hp = 0;
    logLine(game, `${target.name} falls${source ? ` to ${source}` : ''}.`);
    sfx.death();
  }
  return left;
}

function resolveAttack(game, attacker, defender, weapon, bonus = 0, label = null) {
  const preview = damagePreview(game, attacker, defender, weapon, bonus);
  if (weapon.max > 1) sfx.shot(); else sfx.swing();
  if (game.rng.chance(preview.hit)) {
    const dealt = applyDamage(game, defender, preview.dmg, attacker.name);
    logLine(game, `${attacker.name} ${label || `hits with ${weapon.name}`} — ${dealt} damage to ${defender.name}.`);
    sfx.hit();
    return true;
  }
  addFloater(game, defender.x, defender.y, preview.cover ? `cover! miss` : 'miss', '#ffd166');
  logLine(game, `${attacker.name} misses ${defender.name}${preview.cover ? ` — ${terrainAt(game, defender.x, defender.y).name} cover ${preview.cover}` : ''}.`);
  sfx.miss();
  return false;
}

export function turnOrder(game) {
  return game.units.filter((u) => u.alive).slice()
    .sort((a, b) => b.speed - a.speed || a.id - b.id);
}

export function activeUnit(game) {
  return game.units.find((u) => u.id === game.activeId && u.alive) || null;
}

function startRound(game) {
  for (const unit of game.units) {
    unit.acted = false;
    unit.moved = false;
    unit.cooldowns = unit.cooldowns.map((cd) => Math.max(0, cd - 1));
    if (unit.rooted > 0) unit.rooted -= 1;
  }
  game.order = turnOrder(game).map((u) => u.id);
  advanceTurn(game);
}

function checkEnd(game) {
  const heroes = game.units.some((u) => u.alive && u.side === 'hero');
  const foes = game.units.some((u) => u.alive && u.side === 'foe');
  if (!foes) {
    game.phase = 'victory';
    game.save.wins += 1;
    game.save.unlocked = Math.min(BATTLES.length, Math.max(game.save.unlocked, game.battleIndex + 2));
    storeSave(game.save);
    logLine(game, 'The field is quiet. The emberline stops walking.');
    sfx.win();
    return true;
  }
  if (!heroes) {
    game.phase = 'defeat';
    logLine(game, 'Every warden is down. The bell keeps tolling.');
    sfx.lose();
    return true;
  }
  return false;
}

// The signature: at each round's end the emberline walks one tile downwind,
// burning what it crosses. Forest and ruin catch; ash and water stop it.
function walkEmberline(game) {
  const [wx, wy] = WIND[game.battle.wind];
  const next = game.tiles.map((row) => row.slice());
  let spread = 0;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (game.tiles[y][x] !== 'ember') continue;
      const nx = x + wx;
      const ny = y + wy;
      if (inBoard(nx, ny) && ['plain', 'forest', 'ruin', 'hill'].includes(game.tiles[ny][nx])) {
        next[ny][nx] = 'ember';
        spread += 1;
      }
      next[y][x] = 'ash';
    }
  }
  game.tiles = next;
  for (const unit of game.units) {
    if (!unit.alive) continue;
    const immune = unit.templateId === 'hound' || unit.templateId === 'brute' || unit.templateId === 'bellking';
    if (game.tiles[unit.y][unit.x] === 'ember' && !immune) {
      applyDamage(game, unit, TERRAIN.ember.hazard, 'the emberline');
      logLine(game, `${unit.name} stands in the emberline and burns for ${TERRAIN.ember.hazard}.`);
    }
  }
  if (spread) {
    logLine(game, `The emberline walks ${game.battle.wind} — ${spread} new tile${spread === 1 ? '' : 's'} catch fire.`);
    sfx.fire();
  }
}

function advanceTurn(game) {
  if (checkEnd(game)) return;
  const next = game.order
    .map((id) => game.units.find((u) => u.id === id))
    .find((u) => u && u.alive && !u.acted);
  if (!next) {
    walkEmberline(game);
    if (checkEnd(game)) return;
    game.round += 1;
    logLine(game, `Round ${game.round}.`);
    startRound(game);
    return;
  }
  game.activeId = next.id;
  game.selectedId = next.side === 'hero' ? next.id : game.selectedId;
  game.abilityIndex = -1;
  game.undoStack = [];
  game.cursor = { x: next.x, y: next.y };
  if (next.side === 'foe') {
    game.enemyTimer = performance.now() + 650;
  } else {
    sfx.turn();
  }
}

function finishActivation(game, unit) {
  unit.acted = true;
  game.abilityIndex = -1;
  advanceTurn(game);
}

export function moveActiveTo(game, x, y) {
  const unit = activeUnit(game);
  if (!unit || unit.side !== 'hero' || unit.moved || unit.rooted > 0) return false;
  const reach = moveRange(game, unit);
  if (!reach.has(key(x, y))) return false;
  game.undoStack.push({ unitId: unit.id, x: unit.x, y: unit.y });
  unit.x = x;
  unit.y = y;
  unit.moved = true;
  game.cursor = { x, y };
  sfx.move();
  if (game.tiles[y][x] === 'ember') {
    applyDamage(game, unit, TERRAIN.ember.hazard, 'the emberline');
    logLine(game, `${unit.name} crosses the emberline and burns for ${TERRAIN.ember.hazard}.`);
    checkEnd(game);
  }
  return true;
}

export function undoMove(game) {
  const unit = activeUnit(game);
  const last = game.undoStack.pop();
  if (!unit || !last || last.unitId !== unit.id) return false;
  unit.x = last.x;
  unit.y = last.y;
  unit.moved = false;
  game.cursor = { x: unit.x, y: unit.y };
  logLine(game, `${unit.name} steps back.`);
  return true;
}

export function waitActive(game) {
  const unit = activeUnit(game);
  if (!unit || unit.side !== 'hero') return;
  logLine(game, `${unit.name} holds position.`);
  finishActivation(game, unit);
}

export function attackWith(game, defender) {
  const unit = activeUnit(game);
  if (!unit || unit.side !== 'hero' || !defender || defender.side !== 'foe') return false;
  const d = dist(unit, defender);
  if (d < unit.weapon.min || d > unit.weapon.max) return false;
  resolveAttack(game, unit, defender, unit.weapon);
  finishActivation(game, unit);
  return true;
}

function shove(game, attacker, defender, weapon) {
  const hit = resolveAttack(game, attacker, defender, weapon, 0, 'shoves');
  if (!hit || !defender.alive) return;
  const dx = Math.sign(defender.x - attacker.x);
  const dy = Math.sign(defender.y - attacker.y);
  for (let step = 0; step < 2; step++) {
    const nx = defender.x + dx;
    const ny = defender.y + dy;
    if (!inBoard(nx, ny) || terrainAt(game, nx, ny).blocked || unitAt(game, nx, ny)) {
      applyDamage(game, defender, 3, 'the impact');
      logLine(game, `${defender.name} slams into what stops the shove (+3).`);
      break;
    }
    defender.x = nx;
    defender.y = ny;
    if (game.tiles[ny][nx] === 'ember') {
      applyDamage(game, defender, TERRAIN.ember.hazard, 'the emberline');
      logLine(game, `${defender.name} lands in the emberline and burns.`);
    }
  }
}

export function useAbility(game, targetTile) {
  const unit = activeUnit(game);
  if (!unit || unit.side !== 'hero' || game.abilityIndex < 0) return false;
  const ability = unit.abilities[game.abilityIndex];
  if (!ability || unit.cooldowns[game.abilityIndex] > 0) return false;
  const d = Math.abs(targetTile.x - unit.x) + Math.abs(targetTile.y - unit.y);
  if (d > ability.range) return false;
  const target = unitAt(game, targetTile.x, targetTile.y);
  const weapon = { name: ability.name, min: 0, max: ability.range, dmg: ability.dmg || 0, hit: ability.hit || 100 };
  let done = true;
  switch (ability.kind) {
    case 'strike':
    case 'shot': {
      if (!target || target.side !== 'foe') return false;
      const hillBonus = ability.name === 'Height Tax' && terrainAt(game, unit.x, unit.y).height > 0 ? 4 : 0;
      resolveAttack(game, unit, target, weapon, hillBonus, `uses ${ability.name} on`);
      break;
    }
    case 'blast': {
      sfx.blast();
      let hitAny = false;
      for (const foe of game.units.filter((u) => u.alive && u.side === 'foe')) {
        if (Math.abs(foe.x - targetTile.x) + Math.abs(foe.y - targetTile.y) <= 1) {
          const burning = game.tiles[foe.y][foe.x] === 'ember' ? 4 : 0;
          resolveAttack(game, unit, foe, weapon, burning, `blasts with ${ability.name}`);
          hitAny = true;
        }
      }
      if (!hitAny) logLine(game, `${ability.name} bursts on empty ash.`);
      break;
    }
    case 'heal': {
      if (!target || target.side !== 'hero') return false;
      target.hp = Math.min(target.maxHp, target.hp + ability.amount);
      addFloater(game, target.x, target.y, `+${ability.amount}`, '#8be0a4');
      logLine(game, `${unit.name} heals ${target.name} for ${ability.amount}.`);
      sfx.heal();
      break;
    }
    case 'ward': {
      const ally = ability.range === 0 ? unit : target;
      if (!ally || ally.side !== 'hero') return false;
      ally.shield += ability.amount;
      addFloater(game, ally.x, ally.y, `shield +${ability.amount}`, '#7fd4ff');
      logLine(game, `${unit.name} wards ${ally.name} (+${ability.amount} shield).`);
      sfx.ward();
      break;
    }
    case 'shove': {
      if (!target || target.side !== 'foe') return false;
      shove(game, unit, target, weapon);
      break;
    }
    case 'snare': {
      if (!target || target.side !== 'foe') return false;
      if (resolveAttack(game, unit, target, weapon, 0, `snares with ${ability.name}`) && target.alive) {
        target.rooted = 2;
        logLine(game, `${target.name} is rooted for a round.`);
      }
      break;
    }
    case 'dash': {
      if (target || terrainAt(game, targetTile.x, targetTile.y).blocked) return false;
      unit.x = targetTile.x;
      unit.y = targetTile.y;
      unit.moved = true;
      sfx.move();
      logLine(game, `${unit.name} slips through the smoke.`);
      break;
    }
    case 'douse': {
      let put = 0;
      for (let y = targetTile.y - 1; y <= targetTile.y + 1; y++) {
        for (let x = targetTile.x - 1; x <= targetTile.x + 1; x++) {
          if (inBoard(x, y) && game.tiles[y][x] === 'ember') { game.tiles[y][x] = 'ash'; put += 1; }
        }
      }
      logLine(game, `${unit.name} douses ${put} burning tile${put === 1 ? '' : 's'}.`);
      sfx.heal();
      break;
    }
    case 'ignite': {
      const [wx, wy] = WIND[game.battle.wind];
      let lit = 0;
      for (let i = -1; i <= 1; i++) {
        const x = targetTile.x + (wy !== 0 ? i : 0);
        const y = targetTile.y + (wx !== 0 ? i : 0);
        if (inBoard(x, y) && ['plain', 'forest', 'ruin', 'hill'].includes(game.tiles[y][x])) {
          game.tiles[y][x] = 'ember';
          lit += 1;
        }
      }
      logLine(game, `${unit.name} feeds the line — ${lit} tiles catch, walking ${game.battle.wind}.`);
      sfx.fire();
      break;
    }
    default:
      done = false;
  }
  if (!done) return false;
  unit.cooldowns[game.abilityIndex] = ability.cd;
  finishActivation(game, unit);
  return true;
}

// Enemy intent, shown as a telegraph before they act: who they will hunt.
export function foeIntent(game, foe) {
  const heroes = game.units.filter((u) => u.alive && u.side === 'hero');
  if (!heroes.length) return null;
  const sorted = heroes.slice().sort((a, b) => {
    if (foe.templateId === 'runner') return a.hp - b.hp;
    return dist(foe, a) - dist(foe, b);
  });
  return sorted[0];
}

function enemyAct(game, foe) {
  const target = foeIntent(game, foe);
  if (!target) { finishActivation(game, foe); return; }
  if (foe.boss) {
    sfx.bell();
    logLine(game, 'THE DROWNED BELL tolls — every warden in earshot burns.');
    for (const hero of game.units.filter((u) => u.alive && u.side === 'hero' && dist(foe, u) <= 4)) {
      applyDamage(game, hero, 4, 'the bell');
    }
    if (checkEnd(game)) return;
  }
  const inRange = () => {
    const d = dist(foe, target);
    return d >= foe.weapon.min && d <= foe.weapon.max;
  };
  if (!inRange() && foe.rooted === 0) {
    const reach = [...moveRange(game, foe).values()];
    reach.sort((a, b) => {
      const da = Math.abs(a.x - target.x) + Math.abs(a.y - target.y);
      const db = Math.abs(b.x - target.x) + Math.abs(b.y - target.y);
      const fireA = game.tiles[a.y][a.x] === 'ember' ? 3 : 0;
      const fireB = game.tiles[b.y][b.x] === 'ember' ? 3 : 0;
      const coverA = terrainAt(game, a.x, a.y).cover / 25;
      const coverB = terrainAt(game, b.x, b.y).cover / 25;
      return (da + fireA - coverA) - (db + fireB - coverB);
    });
    const best = reach[0];
    if (best && dist(foe, target) > Math.abs(best.x - target.x) + Math.abs(best.y - target.y)) {
      foe.x = best.x;
      foe.y = best.y;
      foe.moved = true;
      sfx.move();
      if (game.tiles[foe.y][foe.x] === 'ember' && foe.templateId !== 'hound' && foe.templateId !== 'brute') {
        applyDamage(game, foe, TERRAIN.ember.hazard, 'the emberline');
      }
    }
  }
  if (foe.alive && target.alive && inRange()) {
    resolveAttack(game, foe, target, foe.weapon);
  } else if (foe.alive) {
    logLine(game, `${foe.name} advances — ${foe.intent}.`);
  }
  if (checkEnd(game)) return;
  finishActivation(game, foe);
}

export function tickEnemy(game, now) {
  if (game.phase !== 'battle') return;
  const unit = activeUnit(game);
  if (unit && unit.side === 'foe' && game.enemyTimer && now >= game.enemyTimer) {
    game.enemyTimer = 0;
    enemyAct(game, unit);
  }
}

export function newGame(seedText) {
  const save = loadSave();
  return {
    screen: 'title', phase: 'title', save, seed: seedText || 'emberline',
    battleIndex: 0, battle: BATTLES[0], tiles: [], units: [], order: [],
    round: 1, activeId: null, selectedId: null, abilityIndex: -1,
    cursor: { x: 0, y: 0 }, hover: null, log: [], floaters: [],
    undoStack: [], enemyTimer: 0, rng: makeRng(seedText || 'emberline'),
    campaignCursor: 0, showHelp: false,
  };
}
