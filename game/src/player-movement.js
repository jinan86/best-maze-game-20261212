// Movement rules: walls bump, doors ask for keys, every step is counted.
import { cellAt } from './maze-generator.js';
import { tryUnlockDoor } from './tools-and-traps.js';
import { revealFogAroundPlayer } from './fog-and-minimap.js';
import { applyCellConsequences } from './tools-and-traps.js';
import * as sfx from './sound-effects.js';

export function attemptMove(game, dx, dy, setMessage) {
  if (game.state !== 'playing' || game.animating) return false;
  const dirName = dy === -1 ? 'north' : dy === 1 ? 'south' : dx === 1 ? 'east' : 'west';
  const current = cellAt(game.floor, game.player.x, game.player.y);
  const target = cellAt(game.floor, game.player.x + dx, game.player.y + dy);
  if (!target || current.walls[dirName]) {
    game.bump = { dx, dy, until: performance.now() + 160 };
    sfx.playBumpSound();
    return false;
  }
  const door = game.floor.doors.find((d) => d.x === target.x && d.y === target.y);
  if (door && !tryUnlockDoor(game, door, setMessage)) {
    game.bump = { dx, dy, until: performance.now() + 160 };
    return false;
  }
  game.animFrom = { ...game.player };
  game.player = { x: target.x, y: target.y };
  game.animStart = performance.now();
  game.animating = true;
  game.moves++;
  sfx.playStepSound();
  revealFogAroundPlayer(game);
  const outcome = applyCellConsequences(game, setMessage);
  if (outcome === 'teleported') revealFogAroundPlayer(game);
  if (game.hearts <= 0) game.pendingFloorRestart = true;
  if (game.player.x === game.floor.exit.x && game.player.y === game.floor.exit.y) {
    game.pendingFloorClear = true;
  }
  return true;
}

export function updatePlayerAnimation(game, now) {
  if (!game.animating) { game.renderPlayer = { ...game.player }; return; }
  const t = Math.min(1, (now - game.animStart) / 130);
  const eased = 1 - (1 - t) * (1 - t);
  game.renderPlayer = {
    x: game.animFrom.x + (game.player.x - game.animFrom.x) * eased,
    y: game.animFrom.y + (game.player.y - game.animFrom.y) * eased,
  };
  if (t >= 1) game.animating = false;
}
