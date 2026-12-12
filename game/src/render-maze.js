// Canvas rendering: flooded stone, amber lantern light, a golden exit
// you can spot from across the room — and fog that remembers where you went.
import { hashCell } from './seeded-random.js';
import { isExplored, lanternBrightness } from './fog-and-minimap.js';

export function boardGeometry(canvas, floor) {
  const pad = 26;
  const cell = Math.floor(Math.min((canvas.width - pad * 2) / floor.cols, (canvas.height - pad * 2) / floor.rows));
  return { cell, ox: Math.round((canvas.width - cell * floor.cols) / 2), oy: Math.round((canvas.height - cell * floor.rows) / 2) };
}
const cx = (g, x) => g.ox + (x + 0.5) * g.cell;
const cy = (g, y) => g.oy + (y + 0.5) * g.cell;

function drawFloorTiles(ctx, game, g, now) {
  for (let y = 0; y < game.floor.rows; y++) for (let x = 0; x < game.floor.cols; x++) {
    const seen = isExplored(game, x, y);
    const glow = lanternBrightness(game, x, y);
    const variation = hashCell(x, y, game.floor.floorIndex);
    const base = seen ? 44 + variation * 16 + glow * 52 : 22 + variation * 8;
    ctx.fillStyle = `rgb(${base * 0.5 | 0},${base + 34 | 0},${base + 42 | 0})`;
    ctx.fillRect(g.ox + x * g.cell, g.oy + y * g.cell, g.cell, g.cell);
    if (seen && variation > 0.72) { // water sheen on flooded tiles
      ctx.fillStyle = `rgba(120,220,225,${0.05 + glow * 0.13})`;
      ctx.beginPath();
      ctx.ellipse(cx(g, x), cy(g, y) + g.cell * 0.18, g.cell * 0.34, g.cell * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWalls(ctx, game, g) {
  ctx.lineCap = 'round';
  for (const cell of game.floor.cells) {
    const seen = isExplored(game, cell.x, cell.y);
    const glow = lanternBrightness(game, cell.x, cell.y);
    const x0 = g.ox + cell.x * g.cell, y0 = g.oy + cell.y * g.cell;
    const segments = [];
    if (cell.walls.north) segments.push([x0, y0, x0 + g.cell, y0]);
    if (cell.walls.west) segments.push([x0, y0, x0, y0 + g.cell]);
    if (cell.x === game.floor.cols - 1 && cell.walls.east) segments.push([x0 + g.cell, y0, x0 + g.cell, y0 + g.cell]);
    if (cell.y === game.floor.rows - 1 && cell.walls.south) segments.push([x0, y0 + g.cell, x0 + g.cell, y0 + g.cell]);
    for (const [ax, ay, bx, by] of segments) {
      ctx.strokeStyle = seen ? `rgb(${26 + glow * 50 | 0},${140 + glow * 70 | 0},${148 + glow * 60 | 0})` : '#1d5563';
      ctx.lineWidth = Math.max(4, g.cell * 0.16);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      if (glow > 0.25) {
        ctx.strokeStyle = `rgba(255,190,90,${glow * 0.35})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
    }
  }
}

function drawCrackedWalls(ctx, game, g, now) {
  for (const wall of game.floor.crackedWalls) {
    if (wall.broken || !isExplored(game, wall.x, wall.y)) continue;
    const vertical = wall.dir === 'east';
    const mx = g.ox + (wall.x + (vertical ? 1 : 0.5)) * g.cell;
    const my = g.oy + (wall.y + (vertical ? 0.5 : 1)) * g.cell;
    ctx.save();
    ctx.translate(mx, my); if (!vertical) ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#0b2b33'; ctx.lineWidth = Math.max(5, g.cell * 0.2);
    ctx.beginPath(); ctx.moveTo(0, -g.cell / 2); ctx.lineTo(0, g.cell / 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,${170 + Math.sin(now / 300) * 40 | 0},60,0.95)`;
    ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(0, -g.cell * 0.42); ctx.lineTo(4, -g.cell * 0.15); ctx.lineTo(-4, g.cell * 0.1); ctx.lineTo(3, g.cell * 0.42);
    ctx.stroke(); ctx.restore();
  }
}

function label(ctx, text, x, y, color = '#ffe9b0') {
  ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(2,18,24,0.78)';
  const w = ctx.measureText(text).width + 10;
  ctx.fillRect(x - w / 2, y - 10, w, 15);
  ctx.fillStyle = color; ctx.fillText(text, x, y + 2);
}

function drawExitDoor(ctx, game, g, now) {
  const { x, y } = game.floor.exit;
  const px = cx(g, x), py = cy(g, y), s = g.cell;
  const pulse = 0.75 + Math.sin(now / 260) * 0.25;
  const halo = ctx.createRadialGradient(px, py, 2, px, py, s * 1.5);
  halo.addColorStop(0, `rgba(255,205,70,${0.55 * pulse})`); halo.addColorStop(1, 'rgba(255,205,70,0)');
  ctx.fillStyle = halo; ctx.fillRect(px - s * 1.5, py - s * 1.5, s * 3, s * 3);
  ctx.fillStyle = '#8a5a12'; ctx.fillRect(px - s * 0.3, py - s * 0.42, s * 0.6, s * 0.84);
  ctx.fillStyle = '#ffd34d'; ctx.fillRect(px - s * 0.22, py - s * 0.34, s * 0.44, s * 0.68);
  ctx.fillStyle = '#fff6cf'; ctx.fillRect(px - s * 0.1, py - s * 0.34, s * 0.2, s * 0.68);
  ctx.fillStyle = '#7a4d08'; ctx.beginPath(); ctx.arc(px + s * 0.14, py, 3, 0, Math.PI * 2); ctx.fill();
  label(ctx, 'EXIT ↓', px, py - s * 0.58, '#ffd34d');
}

function drawItems(ctx, game, g, now) {
  const bob = Math.sin(now / 320) * 2;
  for (const door of game.floor.doors) {
    if (!isExplored(game, door.x, door.y)) continue;
    const px = cx(g, door.x), py = cy(g, door.y), s = g.cell;
    ctx.fillStyle = door.locked ? '#6e4a10' : 'rgba(110,74,16,0.35)';
    ctx.fillRect(px - s * 0.36, py - s * 0.44, s * 0.72, s * 0.88);
    ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 2;
    ctx.strokeRect(px - s * 0.36, py - s * 0.44, s * 0.72, s * 0.88);
    if (door.locked) label(ctx, '🔒 LOCKED', px, py - s * 0.56, '#ffb020');
  }
  for (const key of game.floor.keys) if (!key.taken && isExplored(game, key.x, key.y)) {
    ctx.font = `${g.cell * 0.62 | 0}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('🗝️', cx(g, key.x), cy(g, key.y) + g.cell * 0.22 + bob);
    label(ctx, 'KEY', cx(g, key.x), cy(g, key.y) - g.cell * 0.42);
  }
  for (const charge of game.floor.charges) if (!charge.taken && isExplored(game, charge.x, charge.y)) {
    ctx.font = `${g.cell * 0.58 | 0}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('🧨', cx(g, charge.x), cy(g, charge.y) + g.cell * 0.22 + bob);
  }
  for (const oil of game.floor.oils) if (!oil.taken && isExplored(game, oil.x, oil.y)) {
    ctx.font = `${g.cell * 0.58 | 0}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('🫙', cx(g, oil.x), cy(g, oil.y) + g.cell * 0.22 + bob);
  }
  for (const trap of game.floor.traps) if (isExplored(game, trap.x, trap.y)) {
    const px = cx(g, trap.x), py = cy(g, trap.y), s = g.cell;
    ctx.fillStyle = trap.sprung ? 'rgba(120,40,40,0.5)' : 'rgba(160,60,50,0.34)';
    ctx.fillRect(px - s * 0.34, py - s * 0.34, s * 0.68, s * 0.68);
    ctx.fillStyle = trap.sprung ? '#ff8a7a' : '#c9d6d8';
    for (const [ox, oy] of [[-0.16, 0.14], [0, -0.05], [0.16, 0.14]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox * s - 4, py + oy * s + 6); ctx.lineTo(px + ox * s, py + oy * s - 7); ctx.lineTo(px + ox * s + 4, py + oy * s + 6);
      ctx.fill();
    }
  }
  for (const wisp of game.floor.wisps) if (!wisp.spent && isExplored(game, wisp.x, wisp.y)) {
    const px = cx(g, wisp.x), py = cy(g, wisp.y) + bob;
    const halo = ctx.createRadialGradient(px, py, 1, px, py, g.cell * 0.55);
    halo.addColorStop(0, 'rgba(170,240,255,0.9)'); halo.addColorStop(1, 'rgba(170,240,255,0)');
    ctx.fillStyle = halo; ctx.fillRect(px - g.cell * 0.55, py - g.cell * 0.55, g.cell * 1.1, g.cell * 1.1);
    ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.arc(px, py, g.cell * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  for (const portal of game.floor.portals) if (isExplored(game, portal.x, portal.y)) {
    const px = cx(g, portal.x), py = cy(g, portal.y);
    ctx.strokeStyle = '#c792ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px, py, g.cell * 0.32, now / 500, now / 500 + Math.PI * 1.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(199,146,255,0.5)';
    ctx.beginPath(); ctx.arc(px, py, g.cell * 0.2, -now / 400, -now / 400 + Math.PI * 1.6); ctx.stroke();
  }
  // start marker
  ctx.fillStyle = 'rgba(160,230,220,0.8)';
  ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('START', cx(g, game.floor.start.x), cy(g, game.floor.start.y) + g.cell * 0.42);
}

function drawPlayer(ctx, game, g, now) {
  let px = cx(g, game.renderPlayer.x), py = cy(g, game.renderPlayer.y);
  if (game.bump && now < game.bump.until) {
    const k = Math.sin((game.bump.until - now) / 160 * Math.PI) * 4;
    px += game.bump.dx * k; py += game.bump.dy * k;
  }
  const radius = (game.floor.recipe.fog + game.oilBonus) * g.cell;
  const glow = ctx.createRadialGradient(px, py, 4, px, py, radius);
  glow.addColorStop(0, 'rgba(255,190,80,0.34)');
  glow.addColorStop(0.55, 'rgba(255,160,60,0.13)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow; ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
  const s = g.cell;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(px, py + s * 0.3, s * 0.24, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4b942'; // cloak
  ctx.beginPath(); ctx.moveTo(px, py - s * 0.34); ctx.lineTo(px + s * 0.26, py + s * 0.3); ctx.lineTo(px - s * 0.26, py + s * 0.3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe3b3'; ctx.beginPath(); ctx.arc(px, py - s * 0.2, s * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#173f4a'; ctx.fillRect(px - s * 0.17, py - s * 0.36, s * 0.34, s * 0.12); // hood brim
  const lx = px + s * 0.34, ly = py + s * 0.05 + Math.sin(now / 240) * 1.5;
  ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2; ctx.strokeRect(lx - 5, ly - 7, 10, 14);
  ctx.fillStyle = '#ffd34d'; ctx.fillRect(lx - 3, ly - 4, 6, 8);
}

function drawFogVeil(ctx, game, g) {
  for (let y = 0; y < game.floor.rows; y++) for (let x = 0; x < game.floor.cols; x++) {
    const glow = lanternBrightness(game, x, y);
    const seen = isExplored(game, x, y);
    const alpha = seen ? Math.max(0, 0.34 - glow * 0.34) : 0.48;
    if (alpha <= 0.02) continue;
    ctx.fillStyle = `rgba(2,16,24,${alpha})`;
    ctx.fillRect(g.ox + x * g.cell, g.oy + y * g.cell, g.cell, g.cell);
  }
}

export function renderMaze(canvas, game, now) {
  const ctx = canvas.getContext('2d');
  const g = boardGeometry(canvas, game.floor);
  game.geometry = g;
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#06222c'); bg.addColorStop(1, '#03141c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawFloorTiles(ctx, game, g, now);
  drawItems(ctx, game, g, now);
  drawExitDoor(ctx, game, g, now);
  drawWalls(ctx, game, g);
  drawCrackedWalls(ctx, game, g, now);
  drawFogVeil(ctx, game, g);
  drawExitDoor(ctx, game, g, now); // exit glow pierces the fog: always findable
  drawPlayer(ctx, game, g, now);
  if (game.flash) {
    ctx.fillStyle = game.flash === 'trap' ? 'rgba(255,60,40,0.16)' : 'rgba(140,220,255,0.14)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}
