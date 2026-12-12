// Lantern fog: explored stone stays remembered on the minimap, but the
// main view only glows where the lantern actually reaches.
import { cellKey } from './seeded-random.js';

export function revealFogAroundPlayer(game) {
  const radius = game.floor.recipe.fog + game.oilBonus;
  const { x: px, y: py } = game.player;
  for (let y = 0; y < game.floor.rows; y++) for (let x = 0; x < game.floor.cols; x++) {
    if (Math.hypot(x - px, y - py) <= radius) game.explored.add(cellKey(x, y));
  }
}
export const isExplored = (game, x, y) => game.explored.has(cellKey(x, y));
export function lanternBrightness(game, x, y) {
  const radius = game.floor.recipe.fog + game.oilBonus;
  const d = Math.hypot(x - game.player.x, y - game.player.y);
  return Math.max(0, 1 - d / (radius + 0.6));
}
export function exploredPercent(game) {
  return Math.round(100 * game.explored.size / (game.floor.cols * game.floor.rows));
}

export function drawMinimap(canvas, game) {
  const ctx = canvas.getContext('2d');
  const { cols, rows } = game.floor;
  const cw = canvas.width / cols, ch = canvas.height / rows;
  ctx.fillStyle = '#04141a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const seen = isExplored(game, x, y);
    ctx.fillStyle = seen ? '#2e8b96' : '#081c26';
    ctx.fillRect(x * cw + 0.5, y * ch + 0.5, cw - 1, ch - 1);
    if (!seen) continue;
    const cell = game.floor.cells[y * cols + x];
    ctx.strokeStyle = '#06222b'; ctx.lineWidth = 1.6; ctx.beginPath();
    if (cell.walls.north) { ctx.moveTo(x * cw, y * ch); ctx.lineTo((x + 1) * cw, y * ch); }
    if (cell.walls.west) { ctx.moveTo(x * cw, y * ch); ctx.lineTo(x * cw, (y + 1) * ch); }
    if (cell.walls.east) { ctx.moveTo((x + 1) * cw, y * ch); ctx.lineTo((x + 1) * cw, (y + 1) * ch); }
    if (cell.walls.south) { ctx.moveTo(x * cw, (y + 1) * ch); ctx.lineTo((x + 1) * cw, (y + 1) * ch); }
    ctx.stroke();
  }
  const dot = (x, y, color, r) => {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.arc((x + 0.5) * cw, (y + 0.5) * ch, r, 0, Math.PI * 2); ctx.fill();
  };
  dot(game.floor.exit.x, game.floor.exit.y, '#ffd34d', 4.5);
  for (const k of game.floor.keys) if (!k.taken && isExplored(game, k.x, k.y)) dot(k.x, k.y, '#ffb020', 3);
  dot(game.player.x, game.player.y, '#fff3c4', 4);
  ctx.strokeStyle = '#2e7d86'; ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
}
