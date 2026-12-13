// Keyboard and mouse, both real: click a tile or drive the cursor with
// arrows/WASD and confirm with Enter. Tab cycles to the next ready warden.
import { BATTLES, COLS, DIFFICULTIES, ROWS } from './config.js';
import { abilityRects, actionRects, campaignRects, tileAtPixel, titleRects } from './render.js';
import { activeUnit, attackWith, buildBattle, moveActiveTo, storeSave, undoMove, unitAt, useAbility, waitActive } from './world.js';
import { isMuted, setMuted, sfx } from './audio.js';

const inside = (rect, x, y) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;

export function startBattle(game, index) {
  buildBattle(game, index, game.seed);
  game.screen = 'battle';
  sfx.bell();
}

function confirmTile(game, tile) {
  if (!tile || game.phase !== 'battle') return;
  const unit = activeUnit(game);
  if (!unit || unit.side !== 'hero') return;
  game.cursor = { ...tile };
  if (game.abilityIndex >= 0) {
    if (useAbility(game, tile)) return;
    game.abilityIndex = -1;
    return;
  }
  const target = unitAt(game, tile.x, tile.y);
  if (target && target.side === 'foe' && attackWith(game, target)) return;
  if (moveActiveTo(game, tile.x, tile.y)) return;
  if (target && target.side === 'hero') {
    game.selectedId = target.id;
    sfx.select();
  }
}

function nextWarden(game) {
  // Tab: jump the cursor to the next hero still waiting in the order.
  const waiting = game.order
    .map((id) => game.units.find((u) => u.id === id))
    .filter((u) => u && u.alive && u.side === 'hero' && !u.acted);
  if (!waiting.length) return;
  const current = waiting.findIndex((u) => u.id === game.activeId);
  const next = waiting[(current + 1) % waiting.length];
  game.cursor = { x: next.x, y: next.y };
  game.selectedId = next.id;
  sfx.select();
}

export function attachInput(canvas, game) {
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvas(event);
    game.hover = game.screen === 'battle' ? tileAtPixel(point.x, point.y) : null;
    if (game.hover) game.cursor = { ...game.hover };
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toCanvas(event);
    if (game.showHelp) { game.showHelp = false; return; }
    if (game.screen === 'title') {
      for (const rect of titleRects()) {
        if (!inside(rect, point.x, point.y)) continue;
        if (rect.id === 'play') { game.screen = 'campaign'; sfx.select(); }
        if (rect.id === 'difficulty') cycleDifficulty(game);
        if (rect.id === 'help') game.showHelp = true;
        return;
      }
      return;
    }
    if (game.screen === 'campaign') {
      for (const rect of campaignRects()) {
        if (inside(rect, point.x, point.y)) {
          game.campaignCursor = rect.index;
          if (rect.index < game.save.unlocked) startBattle(game, rect.index);
          return;
        }
      }
      return;
    }
    // battle screen
    if (game.phase === 'victory' || game.phase === 'defeat') {
      if (game.phase === 'victory' && game.battleIndex < BATTLES.length - 1) {
        startBattle(game, game.battleIndex + 1);
      } else {
        game.screen = 'campaign';
        game.phase = 'campaign';
      }
      return;
    }
    for (const rect of abilityRects()) {
      if (inside(rect, point.x, point.y)) { armAbility(game, rect.index); return; }
    }
    for (const rect of actionRects()) {
      if (!inside(rect, point.x, point.y)) continue;
      if (rect.id === 'wait') waitActive(game);
      if (rect.id === 'undo') undoMove(game);
      if (rect.id === 'campaign') { game.screen = 'campaign'; game.phase = 'campaign'; }
      return;
    }
    confirmTile(game, tileAtPixel(point.x, point.y));
  });

  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab', ' '].includes(k)) event.preventDefault();
    if (k === 'm') { setMuted(!isMuted()); return; }
    if (k === 'h') { game.showHelp = !game.showHelp; return; }
    if (game.showHelp) { if (k === 'escape') game.showHelp = false; return; }
    if (game.screen === 'title') {
      if (k === 'enter' || k === ' ') { game.screen = 'campaign'; sfx.select(); }
      if (k === 'd') cycleDifficulty(game);
      return;
    }
    if (game.screen === 'campaign') {
      if (k === 'escape') game.screen = 'title';
      if (k === 'arrowright' || k === 'd') game.campaignCursor = Math.min(BATTLES.length - 1, game.campaignCursor + 1);
      if (k === 'arrowleft' || k === 'a') game.campaignCursor = Math.max(0, game.campaignCursor - 1);
      if (k === 'arrowdown' || k === 's') game.campaignCursor = Math.min(BATTLES.length - 1, game.campaignCursor + 4);
      if (k === 'arrowup' || k === 'w') game.campaignCursor = Math.max(0, game.campaignCursor - 4);
      if ((k === 'enter' || k === ' ') && game.campaignCursor < game.save.unlocked) {
        startBattle(game, game.campaignCursor);
      }
      return;
    }
    // battle
    if (game.phase === 'victory' || game.phase === 'defeat') {
      if (k === 'c') { game.screen = 'campaign'; game.phase = 'campaign'; }
      if (k === 'r') startBattle(game, game.battleIndex);
      if (k === 'enter' || k === ' ') {
        if (game.phase === 'victory' && game.battleIndex < BATTLES.length - 1) startBattle(game, game.battleIndex + 1);
        else { game.screen = 'campaign'; game.phase = 'campaign'; }
      }
      return;
    }
    const cursor = game.cursor;
    if (k === 'arrowleft' || k === 'a') cursor.x = Math.max(0, cursor.x - 1);
    else if (k === 'arrowright' || k === 'd') cursor.x = Math.min(COLS - 1, cursor.x + 1);
    else if (k === 'arrowup' || k === 'w') cursor.y = Math.max(0, cursor.y - 1);
    else if (k === 'arrowdown' || k === 's') cursor.y = Math.min(ROWS - 1, cursor.y + 1);
    else if (k === 'enter' || k === ' ') confirmTile(game, { ...cursor });
    else if (k === 'tab') nextWarden(game);
    else if (k === 'escape') { game.abilityIndex = -1; }
    else if (k === 'e') waitActive(game);
    else if (k === 'u') undoMove(game);
    else if (k === 'c') { game.screen = 'campaign'; game.phase = 'campaign'; }
    else if (k === '1' || k === '2' || k === '3') armAbility(game, Number(k) - 1);
    game.hover = null;
  });
}

function armAbility(game, index) {
  const unit = activeUnit(game);
  if (!unit || unit.side !== 'hero') return;
  if (unit.cooldowns[index] > 0) return;
  game.abilityIndex = game.abilityIndex === index ? -1 : index;
  sfx.select();
  // Self-wards fire immediately; everything else waits for a target tile.
  const ability = unit.abilities[index];
  if (game.abilityIndex >= 0 && ability.kind === 'ward' && ability.range === 0) {
    useAbility(game, { x: unit.x, y: unit.y });
  }
}

function cycleDifficulty(game) {
  game.save.difficulty = (game.save.difficulty + 1) % DIFFICULTIES.length;
  storeSave(game.save);
  sfx.select();
}
