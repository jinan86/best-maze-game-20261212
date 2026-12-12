// Deterministic randomness: the same seed always floods the same temple.
export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}
export function randomInt(random, limit) { return Math.floor(random() * limit); }
export function shuffleWithRandom(items, random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(random, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function hashCell(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 1274126177) >>> 0;
  h = (h ^ (h >> 13)) >>> 0; h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}
export const cellKey = (x, y) => `${x},${y}`;
export const parseCellKey = (key) => key.split(',').map(Number);
