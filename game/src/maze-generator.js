// Maze carving: recursive backtracker for the spine, then a few loops so
// a wrong turn is a detour with a price, not always a dead stop.
import { randomInt, shuffleWithRandom, cellKey } from './seeded-random.js';

export const DIRECTIONS = [
  { name: 'north', dx: 0, dy: -1, opposite: 'south' },
  { name: 'east', dx: 1, dy: 0, opposite: 'west' },
  { name: 'south', dx: 0, dy: 1, opposite: 'north' },
  { name: 'west', dx: -1, dy: 0, opposite: 'east' },
];

export function createCellGrid(cols, rows) {
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    cells.push({ x, y, walls: { north: true, east: true, south: true, west: true }, visited: false });
  }
  return cells;
}
export const cellAt = (floor, x, y) =>
  (x < 0 || y < 0 || x >= floor.cols || y >= floor.rows) ? null : floor.cells[y * floor.cols + x];

export function knockDownWallBetween(a, b) {
  const dir = DIRECTIONS.find((d) => a.x + d.dx === b.x && a.y + d.dy === b.y);
  if (!dir) return false;
  a.walls[dir.name] = false; b.walls[dir.opposite] = false;
  return true;
}

export function generateMazeWalls(cols, rows, random) {
  const floor = { cols, rows, cells: createCellGrid(cols, rows) };
  const stack = [cellAt(floor, 0, rows - 1)];
  stack[0].visited = true;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = shuffleWithRandom(DIRECTIONS, random)
      .map((d) => cellAt(floor, current.x + d.dx, current.y + d.dy))
      .filter((c) => c && !c.visited);
    if (!options.length) { stack.pop(); continue; }
    const next = options[0];
    knockDownWallBetween(current, next);
    next.visited = true;
    stack.push(next);
  }
  carveExtraLoops(floor, random, Math.floor(cols * rows / 14));
  return floor;
}

export function carveExtraLoops(floor, random, count) {
  let carved = 0, guard = 0;
  while (carved < count && guard++ < count * 40) {
    const cell = floor.cells[randomInt(random, floor.cells.length)];
    const dir = DIRECTIONS[randomInt(random, 4)];
    const neighbour = cellAt(floor, cell.x + dir.dx, cell.y + dir.dy);
    if (neighbour && cell.walls[dir.name]) { knockDownWallBetween(cell, neighbour); carved++; }
  }
}

export function openNeighbours(floor, cell, blocked = new Set()) {
  const result = [];
  for (const dir of DIRECTIONS) {
    if (cell.walls[dir.name]) continue;
    const next = cellAt(floor, cell.x + dir.dx, cell.y + dir.dy);
    if (next && !blocked.has(cellKey(next.x, next.y))) result.push(next);
  }
  return result;
}

export function findShortestPath(floor, from, to, blocked = new Set()) {
  const startKey = cellKey(from.x, from.y), goalKey = cellKey(to.x, to.y);
  const previous = new Map([[startKey, null]]);
  const queue = [cellAt(floor, from.x, from.y)];
  while (queue.length) {
    const current = queue.shift();
    if (cellKey(current.x, current.y) === goalKey) break;
    for (const next of openNeighbours(floor, current, blocked)) {
      const key = cellKey(next.x, next.y);
      if (!previous.has(key)) { previous.set(key, current); queue.push(next); }
    }
  }
  if (!previous.has(goalKey)) return null;
  const path = [];
  let cursor = cellAt(floor, to.x, to.y);
  while (cursor) { path.unshift({ x: cursor.x, y: cursor.y }); cursor = previous.get(cellKey(cursor.x, cursor.y)); }
  return path;
}

export function distancesFrom(floor, from, blocked = new Set()) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [cellAt(floor, from.x, from.y)];
  while (queue.length) {
    const current = queue.shift();
    const d = dist.get(cellKey(current.x, current.y));
    for (const next of openNeighbours(floor, current, blocked)) {
      const key = cellKey(next.x, next.y);
      if (!dist.has(key)) { dist.set(key, d + 1); queue.push(next); }
    }
  }
  return dist;
}

export function deadEndCells(floor) {
  return floor.cells.filter((c) => Object.values(c.walls).filter(Boolean).length === 3);
}
