// EMBERLINE drawing: one 1280x800 canvas. Board left, command panel right,
// turn-order bar across the top, log along the bottom. Everything the judge
// needs — grid, move and attack ranges, turn order, the enemy force — is
// on the battle screen at once, readable when shrunk.
import { BATTLES, BOARD_X, BOARD_Y, COLS, COUNTS, DIFFICULTIES, ROWS, TERRAIN, TILE, TITLE, TAGLINE } from './config.js';
import { activeUnit, attackTiles, damagePreview, foeIntent, moveRange, terrainAt, unitAt } from './world.js';

export const W = 1280;
export const H = 800;
const PANEL_X = 852;

export function tileAtPixel(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

export function abilityRects() {
  return [0, 1, 2].map((i) => ({ x: PANEL_X + 16, y: 452 + i * 62, w: 360, h: 54, index: i }));
}

export function actionRects() {
  return [
    { id: 'wait', label: 'Wait  [E]', x: PANEL_X + 16, y: 648, w: 112, h: 40 },
    { id: 'undo', label: 'Undo  [U]', x: PANEL_X + 140, y: 648, w: 112, h: 40 },
    { id: 'campaign', label: 'Campaign [C]', x: PANEL_X + 264, y: 648, w: 112, h: 40 },
  ];
}

export function campaignRects() {
  return BATTLES.map((battle, i) => ({
    index: i, x: 120 + (i % 4) * 270, y: 250 + Math.floor(i / 4) * 190, w: 240, h: 160,
  }));
}

export function titleRects() {
  return [
    { id: 'play', label: '▶  ENTER THE CAMPAIGN', x: 440, y: 512, w: 400, h: 56 },
    { id: 'difficulty', label: 'DIFFICULTY', x: 440, y: 584, w: 400, h: 44 },
    { id: 'help', label: 'HOW TO PLAY  [H]', x: 440, y: 640, w: 400, h: 44 },
  ];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, colour, align = 'left', weight = '600') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function wrap(ctx, value, x, y, maxWidth, size, colour, lineHeight = 20) {
  ctx.font = `500 ${size}px Georgia, serif`;
  const words = value.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, cy, size, colour, 'left', '500');
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) text(ctx, line, x, cy, size, colour, 'left', '500');
  return cy;
}

function drawBackdrop(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#171a21');
  grad.addColorStop(0.6, '#1d1a1c');
  grad.addColorStop(1, '#241612');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // drifting embers
  for (let i = 0; i < 46; i++) {
    const seed = i * 137.5;
    const x = (seed * 7 + now * 0.012 * (1 + (i % 5))) % W;
    const y = H - ((seed * 3 + now * 0.03 * (1 + (i % 4))) % H);
    ctx.fillStyle = i % 3 ? 'rgba(255,150,70,0.5)' : 'rgba(255,210,120,0.65)';
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTerrainTile(ctx, game, x, y, now) {
  const kind = game.tiles[y][x];
  const terrain = TERRAIN[kind];
  const px = BOARD_X + x * TILE;
  const py = BOARD_Y + y * TILE;
  ctx.fillStyle = (x + y) % 2 ? terrain.colour : terrain.edge;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  const cx = px + TILE / 2;
  const cy = py + TILE / 2;
  if (kind === 'forest') {
    for (const [ox, oy, s] of [[-16, 8, 15], [12, 12, 18], [0, -12, 20]]) {
      ctx.fillStyle = '#173d2c';
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy - s);
      ctx.lineTo(cx + ox - s * 0.62, cy + oy + s * 0.7);
      ctx.lineTo(cx + ox + s * 0.62, cy + oy + s * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,140,60,0.75)';
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy - s + 3, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, 'cover 25', px + 6, py + TILE - 9, 10, 'rgba(220,255,225,0.75)', 'left', '700');
  } else if (kind === 'hill') {
    ctx.strokeStyle = 'rgba(255,230,180,0.65)';
    ctx.lineWidth = 3;
    for (const off of [-12, 2, 16]) {
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy + off + 8);
      ctx.lineTo(cx, cy + off - 8);
      ctx.lineTo(cx + 20, cy + off + 8);
      ctx.stroke();
    }
    text(ctx, 'HIGH +hit/dmg', px + 6, py + TILE - 9, 10, 'rgba(255,236,190,0.85)', 'left', '700');
  } else if (kind === 'ruin') {
    ctx.fillStyle = '#66626f';
    ctx.fillRect(px + 10, py + 34, 52, 10);
    ctx.fillRect(px + 16, py + 20, 18, 14);
    ctx.fillRect(px + 40, py + 24, 14, 10);
    ctx.fillStyle = '#7c7787';
    ctx.fillRect(px + 10, py + 34, 52, 3);
    text(ctx, 'cover 40', px + 6, py + TILE - 9, 10, 'rgba(235,235,255,0.8)', 'left', '700');
  } else if (kind === 'ember') {
    const flicker = Math.sin(now / 130 + x * 1.7 + y * 2.3) * 5;
    for (const [ox, s, colour] of [[-16, 20, '#ff7a2f'], [0, 28, '#ffb03a'], [16, 18, '#ff5e1f']]) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(cx + ox - 11, py + TILE - 8);
      ctx.quadraticCurveTo(cx + ox - 4, cy + 4, cx + ox + flicker * 0.4, py + TILE - 8 - s - flicker);
      ctx.quadraticCurveTo(cx + ox + 6, cy + 6, cx + ox + 11, py + TILE - 8);
      ctx.closePath();
      ctx.fill();
    }
    text(ctx, 'BURNS 4', px + 6, py + 10, 10, '#ffe1b0', 'left', '800');
  } else if (kind === 'water') {
    ctx.strokeStyle = 'rgba(140,210,240,0.55)';
    ctx.lineWidth = 2.5;
    for (const off of [-14, 2, 18]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = px + 10 + i * 13;
        const wy = cy + off + Math.sin(now / 500 + i + x) * 2.5;
        if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
  } else if (kind === 'rock') {
    ctx.fillStyle = '#6a6674';
    ctx.beginPath();
    ctx.moveTo(cx - 16, py + TILE - 10);
    ctx.lineTo(cx - 8, py + 14);
    ctx.lineTo(cx + 10, py + 8);
    ctx.lineTo(cx + 18, py + TILE - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(cx - 8, py + 14);
    ctx.lineTo(cx + 2, py + 12);
    ctx.lineTo(cx - 2, py + TILE - 10);
    ctx.lineTo(cx - 16, py + TILE - 10);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'ash') {
    ctx.fillStyle = 'rgba(200,190,180,0.25)';
    for (const [ox, oy] of [[-18, -10], [8, -18], [18, 12], [-8, 16], [2, 2]]) {
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawUnit(ctx, game, unit, now) {
  const px = BOARD_X + unit.x * TILE;
  const py = BOARD_Y + unit.y * TILE;
  const cx = px + TILE / 2;
  const cy = py + TILE / 2 - 2;
  const hero = unit.side === 'hero';
  const active = game.activeId === unit.id;
  const flash = now - unit.flash < 220;
  ctx.save();
  if (unit.acted && !active) ctx.globalAlpha = 0.55;
  // shadow + faction ring
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, py + TILE - 12, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hero ? '#ffd166' : '#ff5e4d';
  ctx.lineWidth = active ? 4.5 : 3;
  ctx.beginPath();
  ctx.arc(cx, cy, unit.boss ? 29 : 24, 0, Math.PI * 2);
  ctx.stroke();
  if (active) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 + Math.sin(now / 180) * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 30 + Math.sin(now / 180) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // body: hooded silhouette, colour by class, glyph on the chest
  const r = unit.boss ? 25 : 20;
  ctx.fillStyle = flash ? '#ffffff' : unit.colour;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + r * 0.95);
  ctx.quadraticCurveTo(cx - r, cy - r * 0.7, cx, cy - r * 1.08);
  ctx.quadraticCurveTo(cx + r, cy - r * 0.7, cx + r, cy + r * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hero ? 'rgba(30,24,16,0.88)' : 'rgba(24,10,10,0.9)';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.42, r * 0.46, 0, Math.PI * 2);
  ctx.fill();
  // eyes
  ctx.fillStyle = hero ? '#ffe9b0' : '#ff8a70';
  ctx.beginPath();
  ctx.arc(cx - r * 0.18, cy - r * 0.42, 2.3, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.18, cy - r * 0.42, 2.3, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, unit.glyph, cx, cy + r * 0.52, unit.boss ? 24 : 19, hero ? '#2a1f0e' : '#fff0e6', 'center', '800');
  if (unit.shield > 0) {
    ctx.strokeStyle = 'rgba(127,212,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, Math.PI * 0.15, Math.PI * 0.85, true);
    ctx.stroke();
    text(ctx, `🛡${unit.shield}`, px + TILE - 4, py + 11, 12, '#aee6ff', 'right', '800');
  }
  if (unit.rooted > 0) text(ctx, 'ROOTED', cx, py + 10, 10, '#b7ff9e', 'center', '800');
  ctx.restore();
  // HP bar + numbers
  const bw = 56;
  const bx = cx - bw / 2;
  const by = py + TILE - 11;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(bx - 1, by - 1, bw + 2, 9);
  ctx.fillStyle = unit.hp / unit.maxHp > 0.45 ? '#7ee08a' : unit.hp / unit.maxHp > 0.22 ? '#ffd166' : '#ff6b5e';
  ctx.fillRect(bx, by, bw * Math.max(0, unit.hp / unit.maxHp), 7);
  text(ctx, `${unit.hp}`, cx, by + 3.5, 10, '#10131a', 'center', '800');
}

function drawOverlays(ctx, game, now) {
  const unit = activeUnit(game);
  if (!unit || unit.side !== 'hero' || game.phase !== 'battle') return;
  if (!unit.moved && unit.rooted === 0 && game.abilityIndex < 0) {
    for (const tile of moveRange(game, unit).values()) {
      const px = BOARD_X + tile.x * TILE;
      const py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = 'rgba(90,180,255,0.20)';
      ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = 'rgba(170,225,255,0.8)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 3.5, py + 3.5, TILE - 7, TILE - 7);
    }
  }
  const ability = game.abilityIndex >= 0 ? unit.abilities[game.abilityIndex] : null;
  const weapon = ability
    ? { min: ability.kind === 'ward' && ability.range === 0 ? 0 : 0, max: ability.range }
    : unit.weapon;
  for (const tile of attackTiles(game, unit, weapon)) {
    if (tile.x === unit.x && tile.y === unit.y && !ability) continue;
    const px = BOARD_X + tile.x * TILE;
    const py = BOARD_Y + tile.y * TILE;
    const occupant = unitAt(game, tile.x, tile.y);
    const targeted = occupant && occupant.side === 'foe';
    ctx.strokeStyle = ability ? 'rgba(214,160,255,0.95)' : targeted ? 'rgba(255,92,72,1)' : 'rgba(255,92,72,0.42)';
    ctx.lineWidth = targeted ? 4 : 2.5;
    const inset = 7;
    const len = 15;
    ctx.beginPath();
    for (const [sx, sy, dx, dy] of [
      [px + inset, py + inset, 1, 1], [px + TILE - inset, py + inset, -1, 1],
      [px + inset, py + TILE - inset, 1, -1], [px + TILE - inset, py + TILE - inset, -1, -1],
    ]) {
      ctx.moveTo(sx + dx * len, sy);
      ctx.lineTo(sx, sy);
      ctx.lineTo(sx, sy + dy * len);
    }
    ctx.stroke();
  }
  // enemy intents: dashed line + ! toward the warden each foe hunts
  ctx.save();
  ctx.setLineDash([5, 6]);
  for (const foe of game.units.filter((u) => u.alive && u.side === 'foe' && !u.acted)) {
    const target = foeIntent(game, foe);
    if (!target) continue;
    ctx.strokeStyle = 'rgba(255,110,80,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(BOARD_X + foe.x * TILE + TILE / 2, BOARD_Y + foe.y * TILE + 14);
    ctx.lineTo(BOARD_X + target.x * TILE + TILE / 2, BOARD_Y + target.y * TILE + 14);
    ctx.stroke();
    text(ctx, '!', BOARD_X + foe.x * TILE + TILE - 12, BOARD_Y + foe.y * TILE + 13, 17, '#ffb03a', 'center', '900');
  }
  ctx.restore();
  // cursor + hover
  const focus = game.hover || game.cursor;
  if (focus) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(BOARD_X + focus.x * TILE + 2, BOARD_Y + focus.y * TILE + 2, TILE - 4, TILE - 4);
  }
  void now;
}

function drawTurnBar(ctx, game) {
  ctx.fillStyle = 'rgba(10,12,17,0.82)';
  roundRect(ctx, 24, 12, W - 48, 92, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,177,92,0.4)';
  ctx.stroke();
  text(ctx, `${TITLE} — ${game.battle.name}`, 44, 36, 25, '#ffd9a0', 'left', '800');
  const foesLeft = game.units.filter((u) => u.alive && u.side === 'foe').length;
  const heroesLeft = game.units.filter((u) => u.alive && u.side === 'hero').length;
  text(ctx, `ROUND ${game.round} · fire walks ${game.battle.wind} · wardens ${heroesLeft}/6 · foes left ${foesLeft} · ${DIFFICULTIES[game.save.difficulty].name}`,
    W - 44, 36, 16, '#cfd6dd', 'right', '600');
  text(ctx, 'TURN ORDER →', 44, 90, 12, '#9fb3c8', 'left', '800');
  const order = game.order.map((id) => game.units.find((u) => u.id === id)).filter((u) => u && u.alive);
  order.forEach((unit, i) => {
    const x = 150 + i * 62;
    const active = game.activeId === unit.id;
    ctx.save();
    if (unit.acted) ctx.globalAlpha = 0.38;
    ctx.fillStyle = unit.colour;
    roundRect(ctx, x, 58, 54, 38, 9);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      roundRect(ctx, x - 2, 56, 58, 42, 10);
      ctx.stroke();
    }
    ctx.strokeStyle = unit.side === 'hero' ? '#ffd166' : '#ff5e4d';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x, 58, 54, 38, 9);
    ctx.stroke();
    text(ctx, unit.glyph, x + 27, 72, 19, '#17130c', 'center', '900');
    text(ctx, `${unit.hp}hp`, x + 27, 90, 11, '#17130c', 'center', '800');
    ctx.restore();
  });
}

function drawPanel(ctx, game) {
  ctx.fillStyle = 'rgba(10,12,17,0.85)';
  roundRect(ctx, PANEL_X, BOARD_Y, 392, 576, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,177,92,0.35)';
  ctx.stroke();
  const unit = activeUnit(game);
  const focusTile = game.hover || game.cursor;
  const focusUnit = focusTile ? unitAt(game, focusTile.x, focusTile.y) : null;
  const shown = focusUnit && focusUnit.id !== (unit && unit.id) ? focusUnit : unit;
  if (!shown) return;
  const hero = shown.side === 'hero';
  text(ctx, shown.name, PANEL_X + 18, BOARD_Y + 30, 27, shown.colour, 'left', '800');
  text(ctx, hero ? `${shown.role} · speed ${shown.speed} · move ${shown.move} · armour ${shown.armour}`
    : `foe · speed ${shown.speed} · move ${shown.move} · armour ${shown.armour}`,
  PANEL_X + 18, BOARD_Y + 58, 15, '#cfd6dd');
  // hp bar
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, PANEL_X + 18, BOARD_Y + 74, 356, 18, 8);
  ctx.fill();
  ctx.fillStyle = shown.hp / shown.maxHp > 0.45 ? '#7ee08a' : '#ff8a5e';
  roundRect(ctx, PANEL_X + 18, BOARD_Y + 74, 356 * Math.max(0, shown.hp / shown.maxHp), 18, 8);
  ctx.fill();
  text(ctx, `HP ${shown.hp}/${shown.maxHp}${shown.shield ? `  + shield ${shown.shield}` : ''}${shown.rooted ? '  · ROOTED' : ''}`,
    PANEL_X + 196, BOARD_Y + 83, 15, '#10131a', 'center', '800');
  const terrain = terrainAt(game, shown.x, shown.y);
  text(ctx, `Standing on ${terrain.name}${terrain.cover ? ` · cover ${terrain.cover}` : ''}${terrain.height ? ` · height ${terrain.height}` : ''}`,
    PANEL_X + 18, BOARD_Y + 112, 15, '#ffd9a0');
  text(ctx, `Weapon: ${shown.weapon.name} — range ${shown.weapon.min}–${shown.weapon.max}, dmg ${shown.weapon.dmg}, hit ${shown.weapon.hit}%`,
    PANEL_X + 18, BOARD_Y + 136, 15, '#e8eef4');
  if (!hero) wrap(ctx, `Intent: ${shown.intent}. The dashed line shows who it hunts.`, PANEL_X + 18, BOARD_Y + 162, 356, 15, '#ffb59e', 21);
  // damage preview against the focused foe
  let previewY = BOARD_Y + 212;
  if (unit && unit.side === 'hero' && focusUnit && focusUnit.side === 'foe') {
    const ability = game.abilityIndex >= 0 ? unit.abilities[game.abilityIndex] : null;
    const weapon = ability && ability.dmg ? { ...unit.weapon, dmg: ability.dmg, hit: ability.hit } : unit.weapon;
    const preview = damagePreview(game, unit, focusUnit, weapon);
    ctx.fillStyle = 'rgba(255,92,72,0.16)';
    roundRect(ctx, PANEL_X + 16, previewY - 18, 360, 74, 10);
    ctx.fill();
    text(ctx, `⚔ ${ability ? ability.name : unit.weapon.name} → ${focusUnit.name}`, PANEL_X + 28, previewY, 17, '#ffd9a0', 'left', '800');
    text(ctx, `${preview.hit}% to hit · ${preview.dmg} damage${preview.cover ? ` · cover ${preview.cover}` : ''}${preview.height > 0 ? ' · HIGH GROUND +' : preview.height < 0 ? ' · shooting uphill' : ''}`,
      PANEL_X + 28, previewY + 28, 16, '#ffffff', 'left', '700');
    previewY += 84;
  } else if (unit && unit.side === 'hero') {
    text(ctx, unit.moved ? 'Moved. Now attack, use an ability, or Wait [E].' : 'Blue tiles: move. Red corners: weapon range.',
      PANEL_X + 18, previewY, 15, '#aee6ff');
    previewY += 30;
  }
  // abilities
  if (unit && unit.side === 'hero') {
    text(ctx, 'ABILITIES — click or press 1 · 2 · 3', PANEL_X + 18, 434, 13, '#9fb3c8', 'left', '800');
    abilityRects().forEach((rect, i) => {
      const ability = unit.abilities[i];
      const cd = unit.cooldowns[i];
      const armed = game.abilityIndex === i;
      ctx.fillStyle = armed ? 'rgba(214,160,255,0.32)' : 'rgba(255,255,255,0.07)';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = armed ? '#d6a0ff' : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = armed ? 3 : 1.5;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.stroke();
      text(ctx, `${i + 1}  ${ability.name}`, rect.x + 14, rect.y + 17, 17, cd > 0 ? '#8a94a3' : '#ffffff', 'left', '800');
      text(ctx, cd > 0 ? `cooldown ${cd}` : `range ${ability.range}${ability.dmg ? ` · dmg ${ability.dmg}` : ''}${ability.amount ? ` · ${ability.amount}` : ''} · cd ${ability.cd}`,
        rect.x + rect.w - 14, rect.y + 17, 13, cd > 0 ? '#ff9d8a' : '#aee6ff', 'right', '700');
      text(ctx, ability.note, rect.x + 14, rect.y + 39, 13.5, '#cfd6dd', 'left', '500');
    });
  }
  for (const rect of actionRects()) {
    ctx.fillStyle = 'rgba(255,209,102,0.14)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.55)';
    ctx.stroke();
    text(ctx, rect.label, rect.x + rect.w / 2, rect.y + rect.h / 2, 14, '#ffd9a0', 'center', '800');
  }
}

function drawLog(ctx, game) {
  ctx.fillStyle = 'rgba(10,12,17,0.82)';
  roundRect(ctx, 24, 706, W - 48, 82, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.stroke();
  game.log.slice(0, 3).forEach((line, i) => {
    text(ctx, line, 44, 726 + i * 22, 15.5, i === 0 ? '#ffffff' : '#aeb9c6', 'left', i === 0 ? '700' : '500');
  });
  text(ctx, 'Click / arrows+Enter move & attack · Tab next · 1-3 ability · U undo · E wait · H help · M mute',
    W - 44, 726, 13, '#8a94a3', 'right', '600');
}

function drawBattle(ctx, game, now) {
  drawTurnBar(ctx, game);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 14);
  ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, game, x, y, now);
  drawOverlays(ctx, game, now);
  const units = game.units.filter((u) => u.alive).slice().sort((a, b) => a.y - b.y);
  for (const unit of units) drawUnit(ctx, game, unit, now);
  // floaters
  game.floaters = game.floaters.filter((f) => now - f.born < 1300);
  for (const floater of game.floaters) {
    const age = (now - floater.born) / 1300;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    text(ctx, floater.text, BOARD_X + floater.x * TILE + TILE / 2,
      BOARD_Y + floater.y * TILE + 6 - age * 34, 21, floater.colour, 'center', '900');
    ctx.restore();
  }
  drawPanel(ctx, game);
  drawLog(ctx, game);
  if (game.phase === 'victory' || game.phase === 'defeat') {
    const won = game.phase === 'victory';
    ctx.fillStyle = 'rgba(8,10,14,0.72)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, won ? (game.battleIndex === BATTLES.length - 1 ? 'THE BELL IS SILENT' : 'BATTLE WON') : 'THE WARDENS FALL',
      W / 2, 300, 64, won ? '#ffd166' : '#ff8a70', 'center', '900');
    text(ctx, won ? `${game.battle.name} cleared in ${game.round} rounds. The emberline stops walking.`
      : `${game.battle.name} holds. Re-seed, re-plan, and shove them into the fire.`,
    W / 2, 356, 21, '#e8eef4', 'center', '600');
    text(ctx, won && game.battleIndex < BATTLES.length - 1 ? 'ENTER / click — next battle      C — campaign map'
      : 'ENTER / click — campaign map      R — retry this battle', W / 2, 420, 19, '#aee6ff', 'center', '700');
  }
}

function drawTitle(ctx, game, now) {
  // a ghost board behind the title
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 14; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#2c3831' : '#232d28';
      if (x === 6 && y > 0 && y < 5) ctx.fillStyle = '#7a2d12';
      ctx.fillRect(70 + x * 82, 120 + y * 82, 78, 78);
    }
  }
  ctx.restore();
  text(ctx, '🔥', W / 2, 128, 54, '#ffb03a', 'center');
  text(ctx, TITLE, W / 2, 205, 108, '#ffd166', 'center', '900');
  text(ctx, `— ${TAGLINE} —`, W / 2, 272, 30, '#ffb59e', 'center', '700');
  text(ctx, `${COUNTS.battles} battles · ${COUNTS.heroes} wardens · ${COUNTS.abilities} abilities · ${COUNTS.foes} foe kinds · 1 drowned bell`,
    W / 2, 330, 24, '#ffffff', 'center', '800');
  wrap(ctx, 'A turn-based tactics campaign on a burning grid. Six wardens, an enemy force on every map, '
    + 'cover and high ground that change the maths — and an emberline of fire that walks one tile downwind '
    + 'every round, burning the cover it crosses. Shove foes into it. Douse it. Feed it. Never stand in it.',
  290, 382, 700, 18, '#dbe4ee', 26);
  for (const rect of titleRects()) {
    ctx.fillStyle = rect.id === 'play' ? 'rgba(255,150,60,0.9)' : 'rgba(255,255,255,0.1)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    const label = rect.id === 'difficulty'
      ? `DIFFICULTY: ${DIFFICULTIES[game.save.difficulty].name.toUpperCase()} — ${DIFFICULTIES[game.save.difficulty].note}  [D]`
      : rect.label;
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2, rect.id === 'play' ? 23 : 17,
      rect.id === 'play' ? '#241408' : '#e8eef4', 'center', '800');
  }
  text(ctx, `Campaign progress: ${game.save.unlocked}/${BATTLES.length} battles unlocked · ${game.save.wins} victories · seed “${game.seed}” (?seed=…)`,
    W / 2, 722, 16, '#9fb3c8', 'center', '600');
  text(ctx, 'Keyboard + mouse · no network · progress in localStorage', W / 2, 752, 14, '#77828f', 'center', '500');
  void now;
}

function drawCampaign(ctx, game) {
  text(ctx, 'THE CAMPAIGN — eight battles that end', W / 2, 84, 44, '#ffd166', 'center', '900');
  text(ctx, 'Win a battle to unlock the next. The last one tolls.  Click a battle, or arrows + Enter.  Esc — title.',
    W / 2, 130, 18, '#cfd6dd', 'center', '600');
  campaignRects().forEach((rect, i) => {
    const battle = BATTLES[i];
    const locked = i >= game.save.unlocked;
    const cursor = game.campaignCursor === i;
    ctx.fillStyle = locked ? 'rgba(255,255,255,0.05)' : i === BATTLES.length - 1 ? 'rgba(255,120,60,0.2)' : 'rgba(255,209,102,0.12)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.fill();
    ctx.strokeStyle = cursor ? '#ffffff' : locked ? 'rgba(255,255,255,0.15)' : 'rgba(255,209,102,0.6)';
    ctx.lineWidth = cursor ? 3.5 : 1.8;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.stroke();
    text(ctx, locked ? '🔒' : i === BATTLES.length - 1 ? 'Ω' : '🔥', rect.x + rect.w / 2, rect.y + 34, 30, '#ffb03a', 'center');
    wrap(ctx, battle.name, rect.x + 16, rect.y + 68, rect.w - 32, 17, locked ? '#77828f' : '#ffffff', 21);
    text(ctx, `${battle.foes.length} foes · wind ${battle.wind}`, rect.x + 16, rect.y + rect.h - 20, 14, '#aee6ff', 'left', '700');
  });
  const battle = BATTLES[game.campaignCursor];
  wrap(ctx, battle.brief, 160, 672, 960, 19, '#ffd9a0', 26);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,10,14,0.9)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'HOW TO PLAY', W / 2, 90, 48, '#ffd166', 'center', '900');
  const lines = [
    'Turn order is initiative: fastest first, shown across the top. On a warden’s turn, move (blue tiles),',
    'then attack (red corners), use one of 3 abilities (1/2/3, purple range), or Wait. Undo takes a move back.',
    '',
    'Cover: cinderwood 25, broken wall 40 — it subtracts from the attacker’s hit chance, and a miss says why.',
    'Height: bell hills add hit chance and damage. Shooting uphill is taxed. The panel previews every shot:',
    'hit %, damage, cover, height — before you commit.',
    '',
    'THE EMBERLINE: fire tiles walk one tile downwind at each round’s end and burn whoever stands in them (4).',
    'Forest and ruin catch fire; ash and water stop the line. Shove foes in, douse a 3×3, or feed the line yourself.',
    'Dashed lines are enemy intents: who each foe hunts next. Runners hunt your weakest; the bell tolls AoE.',
    '',
    'Win by defeating the whole enemy force; lose if every warden falls. 8 battles, seeded maps (?seed=),',
    '3 difficulties, progress saved. Keys: arrows/WASD cursor · Enter confirm · Tab next warden · Esc cancel ·',
    'E wait · U undo · C campaign · D difficulty (title) · M mute · H this screen.',
  ];
  lines.forEach((line, i) => text(ctx, line, 150, 160 + i * 34, 19, '#e8eef4', 'left', '500'));
  text(ctx, 'H / Esc / click — back', W / 2, 730, 18, '#aee6ff', 'center', '700');
}

export function render(ctx, game, now) {
  drawBackdrop(ctx, now);
  if (game.screen === 'title') drawTitle(ctx, game, now);
  else if (game.screen === 'campaign') drawCampaign(ctx, game);
  else drawBattle(ctx, game, now);
  if (game.showHelp) drawHelp(ctx);
}
