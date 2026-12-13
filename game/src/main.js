// EMBERLINE boot: canvas, seeded game state, render loop, enemy ticker.
import { H, W, render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { newGame, tickEnemy } from './world.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const game = newGame(params.get('seed') || 'emberline');
const shot = params.get('shot');
if (shot) applyShot(game, shot);
window.__emberline = game;

attachInput(canvas, game);

const status = document.getElementById('status');
let lastStatus = '';
function frame(now) {
  tickEnemy(game, now);
  render(ctx, game, now);
  const line = game.log[0] || '';
  if (line !== lastStatus) {
    lastStatus = line;
    if (status) status.textContent = line;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
