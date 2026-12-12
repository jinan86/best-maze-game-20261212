// Floor recipes: each descent is bigger, darker and meaner for a reason
// the HUD names out loud, so difficulty never feels like a dice roll.
import { generateMazeWalls, findShortestPath, distancesFrom, deadEndCells, cellAt } from './maze-generator.js';
import { shuffleWithRandom, cellKey } from './seeded-random.js';

export const FLOOR_RECIPES = [
  { name: 'The Drowned Steps', cols: 13, rows: 9, fog: 4.2, traps: 2, wisps: 2, cracked: 1, keys: 0, portals: false,
    warning: 'Shallow water. Learn the lantern.' },
  { name: 'Brass Lock Gallery', cols: 15, rows: 10, fog: 3.7, traps: 3, wisps: 3, cracked: 1, keys: 1, portals: true,
    warning: 'A brass door bars the way — find its key.' },
  { name: 'The Cracked Vault', cols: 17, rows: 11, fog: 3.3, traps: 5, wisps: 3, cracked: 2, keys: 1, portals: true,
    warning: 'Cracked walls hide shortcuts. Spend charges wisely.' },
  { name: 'Wisp Hollow', cols: 19, rows: 12, fog: 2.9, traps: 7, wisps: 5, cracked: 2, keys: 1, portals: true,
    warning: 'Hollow wisps bait dead ends. Your lantern is shrinking.' },
  { name: 'The Sunken Lantern', cols: 21, rows: 13, fog: 2.5, traps: 9, wisps: 5, cracked: 3, keys: 1, portals: true,
    warning: 'The last door. Almost no light left.' },
];

function farthestCell(floor, from, blocked) {
  let best = from, bestDist = -1;
  for (const [key, d] of distancesFrom(floor, from, blocked)) {
    if (d > bestDist) { bestDist = d; const [x, y] = key.split(',').map(Number); best = { x, y }; }
  }
  return best;
}

function pickSpreadCells(candidates, count, taken, random) {
  const picked = [];
  for (const cell of shuffleWithRandom(candidates, random)) {
    if (picked.length >= count) break;
    const key = cellKey(cell.x, cell.y);
    if (taken.has(key)) continue;
    if (picked.some((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) < 3)) continue;
    picked.push({ x: cell.x, y: cell.y }); taken.add(key);
  }
  return picked;
}

export function buildFloor(floorIndex, random) {
  const recipe = FLOOR_RECIPES[floorIndex];
  const floor = generateMazeWalls(recipe.cols, recipe.rows, random);
  const start = { x: 0, y: recipe.rows - 1 };
  const exit = farthestCell(floor, start);
  const solution = findShortestPath(floor, start, exit) || [start, exit];
  const taken = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);
  const onSolution = new Set(solution.map((c) => cellKey(c.x, c.y)));

  // Locked door sits ON the solution path; its key waits in a branch you
  // can reach without passing the door, so the floor is always solvable.
  const doors = [], keys = [];
  if (recipe.keys > 0) {
    const doorCell = solution[Math.floor(solution.length * 0.62)];
    doors.push({ x: doorCell.x, y: doorCell.y, locked: true });
    taken.add(cellKey(doorCell.x, doorCell.y));
    const reachable = distancesFrom(floor, start, new Set([cellKey(doorCell.x, doorCell.y)]));
    const keySpots = deadEndCells(floor)
      .filter((c) => reachable.has(cellKey(c.x, c.y)) && !taken.has(cellKey(c.x, c.y)))
      .sort((a, b) => (reachable.get(cellKey(b.x, b.y)) || 0) - (reachable.get(cellKey(a.x, a.y)) || 0));
    const keyCell = keySpots[0] || solution[Math.floor(solution.length * 0.3)];
    keys.push({ x: keyCell.x, y: keyCell.y, taken: false });
    taken.add(cellKey(keyCell.x, keyCell.y));
  }

  const offPath = floor.cells.filter((c) => !onSolution.has(cellKey(c.x, c.y)));
  const deadEnds = deadEndCells(floor).filter((c) => !taken.has(cellKey(c.x, c.y)));
  const wisps = pickSpreadCells(deadEnds, recipe.wisps, taken, random)
    .map((c) => ({ ...c, spent: false }));
  const traps = pickSpreadCells(
    floor.cells.filter((c) => Math.abs(c.x - start.x) + Math.abs(c.y - start.y) > 4),
    recipe.traps, taken, random).map((c) => ({ ...c, sprung: false }));
  const charges = pickSpreadCells(offPath, 1 + (floorIndex > 1 ? 1 : 0), taken, random)
    .map((c) => ({ ...c, taken: false }));
  const oils = pickSpreadCells(offPath, 1, taken, random).map((c) => ({ ...c, taken: false }));

  const crackedWalls = collectCrackedWalls(floor, recipe.cracked, random, start, exit);
  let portals = [];
  if (recipe.portals) {
    const spots = pickSpreadCells(deadEnds, 2, taken, random);
    if (spots.length === 2) portals = spots.map((c, i) => ({ ...c, pair: 1 - i }));
  }

  return { ...floor, recipe, floorIndex, start, exit, solution, doors, keys,
    wisps, traps, charges, oils, crackedWalls, portals };
}

function collectCrackedWalls(floor, count, random, start, exit) {
  const candidates = [];
  for (const cell of floor.cells) {
    for (const [dir, dx, dy] of [['east', 1, 0], ['south', 0, 1]]) {
      if (!cell.walls[dir]) continue;
      const other = cellAt(floor, cell.x + dx, cell.y + dy);
      if (!other) continue;
      const nearStart = Math.abs(cell.x - start.x) + Math.abs(cell.y - start.y) < 3;
      const nearExit = Math.abs(cell.x - exit.x) + Math.abs(cell.y - exit.y) < 2;
      if (!nearStart && !nearExit) candidates.push({ x: cell.x, y: cell.y, dir, broken: false });
    }
  }
  return shuffleWithRandom(candidates, random).slice(0, count);
}
