// Tools change the route; traps and wisps make wrong turns cost something.
import { knockDownWallBetween, cellAt } from './maze-generator.js';
import * as sfx from './sound-effects.js';

const sameCell = (a, b) => a.x === b.x && a.y === b.y;

export function applyCellConsequences(game, setMessage) {
  const p = game.player, floor = game.floor;
  for (const key of floor.keys) if (!key.taken && sameCell(key, p)) {
    key.taken = true; game.keysHeld++; sfx.playPickupSound();
    setMessage('Brass key taken. The locked door will open for you now.');
  }
  for (const charge of floor.charges) if (!charge.taken && sameCell(charge, p)) {
    charge.taken = true; game.chargesHeld++; sfx.playPickupSound();
    setMessage('Blast charge pocketed — click a cracked wall beside you to break through.');
  }
  for (const oil of floor.oils) if (!oil.taken && sameCell(oil, p)) {
    oil.taken = true; game.oilsHeld++; sfx.playPickupSound();
    setMessage('Lantern oil found. Press F (or the oil button) to widen your light.');
  }
  for (const trap of floor.traps) if (!trap.sprung && sameCell(trap, p)) {
    trap.sprung = true; game.hearts--; game.penaltySeconds += 8; sfx.playTrapSound();
    game.flash = 'trap';
    setMessage('Spike trap! −1 heart, +8s penalty. Watch the floor plates.');
  }
  for (const wisp of floor.wisps) if (!wisp.spent && sameCell(wisp, p)) {
    wisp.spent = true; game.penaltySeconds += 6; sfx.playTrapSound();
    game.flash = 'wisp';
    setMessage('A hollow wisp stole your time: +6s. Dead ends lie.');
  }
  for (const portal of floor.portals) {
    if (sameCell(portal, p) && !game.portalCooldown) {
      const twin = floor.portals[portal.pair];
      game.player = { x: twin.x, y: twin.y };
      game.renderPlayer = { ...game.player };
      game.portalCooldown = true; sfx.playPortalSound();
      setMessage('The shrine folds the temple — you step out somewhere else.');
      return 'teleported';
    }
  }
  if (!floor.portals.some((portal) => sameCell(portal, p))) game.portalCooldown = false;
  return null;
}

export function tryUnlockDoor(game, door, setMessage) {
  if (!door.locked) return true;
  if (game.keysHeld > 0) {
    game.keysHeld--; door.locked = false; sfx.playDoorSound();
    setMessage('Brass key turns. The door grinds open.');
    return true;
  }
  setMessage('Locked brass door. Somewhere on this floor is its key.');
  return false;
}

export function breakCrackedWall(game, wall, setMessage) {
  if (wall.broken) return false;
  if (game.chargesHeld <= 0) { setMessage('That wall is cracked — you need a blast charge to break it.'); return false; }
  const a = cellAt(game.floor, wall.x, wall.y);
  const b = wall.dir === 'east' ? cellAt(game.floor, wall.x + 1, wall.y) : cellAt(game.floor, wall.x, wall.y + 1);
  if (!a || !b) return false;
  knockDownWallBetween(a, b);
  wall.broken = true; game.chargesHeld--; sfx.playBreakSound();
  setMessage('Boom. A shortcut where the temple said no.');
  return true;
}

export function useLanternOil(game, setMessage) {
  if (game.oilsHeld <= 0) { setMessage('No lantern oil left.'); return false; }
  game.oilsHeld--; game.oilBonus += 1.1; sfx.playPickupSound();
  setMessage('Oil feeds the flame — your lantern reaches further.');
  return true;
}
