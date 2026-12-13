# EMBERLINE — fire walks one tile a round

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/cashbags/makefun-best-turn-based-tactics-game-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/cashbags/makefun-best-turn-based-tactics-game-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

**8 battles, 6 wardens, 18 abilities, 14 foe kinds, 1 drowned bell — and a line of fire that walks one tile downwind every round.**

A turn-based tactics campaign on a burning 11×8 grid. Six named wardens — a bellwarden, an ash archer, an ember duellist, a mere medic, a fire caller, a stone knight — face an enemy force on every map, and every map ends: defeat the whole force or fall trying. Initiative decides the turn order across the top of the screen. Blue tiles are your move, red corners your weapon range, purple your armed ability, and dashed lines are enemy intents — who each foe hunts next, before it moves.

## Play it

Open `game/index.html` in desktop Chrome — no build step, no network request, works offline. Add `?seed=anything` for a different seeded campaign.

- **Mouse:** click a blue tile to move, a foe in red range to attack, an ability card to arm it, then its target
- **Keyboard:** arrows/WASD cursor · `Enter` confirm · `Tab` next warden · `1`–`3` abilities · `U` undo move · `E` wait · `C` campaign · `H` help · `M` mute · `D` difficulty on the title screen

## What is in the game

- **The signature mechanic — the emberline:** fire tiles walk one tile downwind at each round's end and burn whoever stands in them. Cinderwood and broken walls catch fire, so the cover you are hiding in has a timer; ash and black water stop the line. Shove foes into it, douse a 3×3, feed it a new line of your own — positioning is a clock, not just a place.
- **Maths you can read:** cinderwood cover 25, broken wall 40, bell hills add hit chance and damage, shooting uphill is taxed. Every shot previews hit %, damage, cover and height before you commit, and a miss tells you why — "cover! miss".
- **18 abilities that combine:** pin a runner, then shove it into the fire; toll the deep beside a cluster; douse the line your medic is standing in; height-tax a lancer from the hill it wanted.
- **14 foe kinds with intents:** runners hunt your weakest warden, sappers throw fire at your feet, stokers feed the line, brutes walk through it, wraiths cross the mere — and the Drowned Bell tolls damage to everyone in earshot, every round, until you silence it in battle 8.
- **A campaign that ends:** 8 named battles from The First Furrow to THE DROWNED BELL, unlocks and victories in `localStorage`, 3 difficulties (Ember / Blaze / Inferno), seeded maps, undo, WebAudio synth — bell tolls, bow shots, fire crackle. No network, no assets, no library.

## Structure

`game/src/config.js` (wardens, foes, battles, terrain) · `world.js` (seeded maps, initiative, ranges, cover/height, enemy AI, the walking emberline) · `render.js` (all canvas drawing) · `input.js` (keyboard + mouse) · `audio.js` (synth) · `random.js` (seeded RNG) · `shots.js` (screenshot scenes) · `main.js` (boot and loop). `main.ts` hands the game in; `vendor/makefun-game.ts` is the kit library, unchanged.

Built for the make.fun turn-based tactics competition: https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600 — join make.fun here: https://make.fun/r/qrg7fvky
