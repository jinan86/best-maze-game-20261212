// Lantern Below — orchestration: floors, state, the render loop, and the
// ?shot= demo states that pose the game for its own screenshots.
import { createSeededRandom } from './seeded-random.js';
import { buildFloor, FLOOR_RECIPES } from './floor-builder.js';
import { findShortestPath } from './maze-generator.js';
import { revealFogAroundPlayer, drawMinimap } from './fog-and-minimap.js';
import { attemptMove, updatePlayerAnimation } from './player-movement.js';
import { breakCrackedWall, useLanternOil } from './tools-and-traps.js';
import { renderMaze } from './render-maze.js';
import { renderHud, showOverlay, hideOverlay, formatClock, elapsedSeconds, computeScore } from './render-hud.js';
import { bindKeyboard, bindBoardClicks } from './input-controls.js';
import { unlockSound, playWinSound } from './sound-effects.js';

const elements = {};
for (const id of ['board', 'minimap', 'floorLabel', 'timerLabel', 'movesLabel', 'heartsLabel',
  'keysLabel', 'chargesLabel', 'oilsLabel', 'exploredLabel', 'scoreLabel', 'warningLabel',
  'messageLabel', 'oilButton', 'restartButton', 'overlay', 'overlayTitle', 'overlayBody', 'overlayButton']) {
  elements[id] = document.getElementById(id);
}
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261212;
const shotMode = params.get('shot');

const game = {
  state: 'playing', floorIndex: 0, floor: null, player: { x: 0, y: 0 },
  renderPlayer: { x: 0, y: 0 }, animFrom: { x: 0, y: 0 }, animStart: 0, animating: false,
  explored: new Set(), moves: 0, hearts: 3, keysHeld: 0, chargesHeld: 0, oilsHeld: 0,
  oilBonus: 0, penaltySeconds: 0, startedAt: performance.now(), frozenSeconds: 0,
  bump: null, flash: null, portalCooldown: false, geometry: null,
  pendingFloorClear: false, pendingFloorRestart: false, totalMovesAtFloorStart: 0,
};

function setMessage(text) { elements.messageLabel.textContent = text; }

function loadFloor(floorIndex, keepInventory) {
  game.floorIndex = floorIndex;
  game.floor = buildFloor(floorIndex, createSeededRandom(seed + floorIndex * 7919));
  game.player = { ...game.floor.start };
  game.renderPlayer = { ...game.player };
  game.explored = new Set();
  game.oilBonus = 0;
  game.portalCooldown = false;
  game.pendingFloorClear = false;
  game.pendingFloorRestart = false;
  if (!keepInventory) { game.keysHeld = 0; game.chargesHeld = 0; game.oilsHeld = 0; }
  revealFogAroundPlayer(game);
  setMessage(`${game.floor.recipe.name}. Reach the golden EXIT door.`);
}

function startRun() {
  game.moves = 0; game.hearts = 3; game.penaltySeconds = 0;
  game.startedAt = performance.now(); game.frozenSeconds = 0;
  game.state = 'playing';
  hideOverlay(elements);
  loadFloor(0, false);
}

function clearFloor() {
  const now = performance.now();
  if (game.floorIndex >= FLOOR_RECIPES.length - 1) {
    game.state = 'finished';
    game.frozenSeconds = (now - game.startedAt) / 1000;
    playWinSound();
    showOverlay(elements, '🏮 The Lantern Rises',
      `You carried the light through all ${FLOOR_RECIPES.length} floors.<br>` +
      `<b>Time ${formatClock(elapsedSeconds(game, now))}</b> · <b>${game.moves} moves</b> · ` +
      `<b>${game.hearts} hearts left</b><br>Final score <b>${computeScore(game, now) + 2000}</b>` +
      `<br><span class="dim">Penalties paid: ${game.penaltySeconds}s. Fewer wrong turns, brighter legend.</span>`,
      'Descend again');
    return;
  }
  game.state = 'between';
  game.frozenSeconds = (now - game.startedAt) / 1000;
  game.hearts = Math.min(3, game.hearts + 1);
  playWinSound();
  showOverlay(elements, `Floor ${game.floorIndex + 1} cleared`,
    `The golden door closes behind you. +1 heart.<br>` +
    `Time so far <b>${formatClock(elapsedSeconds(game, now))}</b> · ${game.moves} moves.<br>` +
    `<span class="dim">Next: ${FLOOR_RECIPES[game.floorIndex + 1].name} — ${FLOOR_RECIPES[game.floorIndex + 1].warning}</span>`,
    'Descend');
}

function restartFloor(reason) {
  game.penaltySeconds += 20;
  game.hearts = 3;
  game.state = 'playing';
  loadFloor(game.floorIndex, true);
  setMessage(`${reason} The floor resets (+20s). Your tools stay in your pack.`);
}

function confirmOverlay() {
  unlockSound();
  if (game.state === 'between') {
    game.state = 'playing';
    game.startedAt = performance.now() - game.frozenSeconds * 1000;
    hideOverlay(elements);
    loadFloor(game.floorIndex + 1, true);
  } else if (game.state === 'finished') startRun();
}

function onBoardClick(px, py) {
  if (game.state !== 'playing' || !game.geometry) return;
  const g = game.geometry;
  const cellX = Math.floor((px - g.ox) / g.cell);
  const cellY = Math.floor((py - g.oy) / g.cell);
  // Clicking a cracked wall beside the player spends a blast charge.
  for (const wall of game.floor.crackedWalls) {
    if (wall.broken) continue;
    const a = { x: wall.x, y: wall.y };
    const b = wall.dir === 'east' ? { x: wall.x + 1, y: wall.y } : { x: wall.x, y: wall.y + 1 };
    const besidePlayer = (a.x === game.player.x && a.y === game.player.y) ||
      (b.x === game.player.x && b.y === game.player.y);
    const clickedWall = (cellX === a.x && cellY === a.y) || (cellX === b.x && cellY === b.y);
    if (besidePlayer && clickedWall && !(cellX === game.player.x && cellY === game.player.y)) {
      if (breakCrackedWall(game, wall, setMessage)) revealFogAroundPlayer(game);
      return;
    }
  }
  const dx = cellX - game.player.x, dy = cellY - game.player.y;
  if (Math.abs(dx) + Math.abs(dy) === 1) attemptMove(game, dx, dy, setMessage);
  else setMessage('Click a cell beside you to step there — or use WASD / arrow keys.');
}

// Demo poses for screenshots: walk the real solution path part-way so the
// fog, minimap, inventory and counters show a run genuinely in progress.
function poseForScreenshot(mode) {
  const targetFloor = mode === 'deep' ? 2 : mode === 'finish' ? 4 : 1;
  game.moves = 0; game.hearts = 3; game.penaltySeconds = mode === 'cover' ? 6 : 14;
  loadFloor(targetFloor, false);
  game.keysHeld = 1; game.chargesHeld = 1; game.oilsHeld = 1;
  const blocked = new Set(game.floor.doors.filter((d) => d.locked).map((d) => `${d.x},${d.y}`));
  let path = findShortestPath(game.floor, game.floor.start, game.floor.exit, blocked);
  if (!path || path.length < 8) path = game.floor.solution;
  const stopAt = Math.floor(path.length * (mode === 'deep' ? 0.52 : 0.58));
  for (let i = 1; i <= stopAt && i < path.length; i++) {
    game.player = { ...path[i] };
    game.moves += 1;
    if (i % 5 === 0) game.moves += 2; // a couple of honest wrong turns
    revealFogAroundPlayer(game);
  }
  game.renderPlayer = { ...game.player };
  game.startedAt = performance.now() - (mode === 'cover' ? 84000 : 187000);
  if (mode === 'finish') {
    game.player = { ...game.floor.exit };
    game.renderPlayer = { ...game.player };
    revealFogAroundPlayer(game);
    game.moves += 40; game.hearts = 2;
    game.startedAt = performance.now() - 412000;
    clearFloor();
  } else {
    setMessage(mode === 'deep'
      ? 'Cracked wall ahead — a blast charge would open a shortcut.'
      : 'Key in pack, lantern lit. Follow the golden EXIT glow.');
  }
}

bindKeyboard({
  onMove: (dx, dy) => attemptMove(game, dx, dy, setMessage),
  onUseOil: () => { if (useLanternOil(game, setMessage)) revealFogAroundPlayer(game); },
  onRestartFloor: () => { if (game.state === 'playing') restartFloor('You retreat to the stairs.'); },
  onConfirm: confirmOverlay,
});
bindBoardClicks(elements.board, { onBoardClick });
elements.oilButton.addEventListener('click', () => {
  unlockSound();
  if (useLanternOil(game, setMessage)) revealFogAroundPlayer(game);
});
elements.restartButton.addEventListener('click', () => {
  unlockSound();
  if (game.state === 'playing') restartFloor('You retreat to the stairs.');
});
elements.overlayButton.addEventListener('click', confirmOverlay);

if (shotMode) poseForScreenshot(shotMode); else startRun();

function frame(now) {
  updatePlayerAnimation(game, now);
  if (!game.animating && game.pendingFloorClear) { game.pendingFloorClear = false; clearFloor(); }
  if (!game.animating && game.pendingFloorRestart) { game.pendingFloorRestart = false; restartFloor('The traps got you.'); }
  if (game.flash) setTimeout(() => { game.flash = null; }, 220);
  renderMaze(elements.board, game, now);
  drawMinimap(elements.minimap, game);
  renderHud(elements, game, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
