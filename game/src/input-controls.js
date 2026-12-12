// Keyboard + mouse: WASD/arrows to walk, click a neighbour cell to step,
// click a cracked wall beside you to spend a blast charge on it.
import { unlockSound } from './sound-effects.js';

const KEY_DIRECTIONS = {
  arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
};

export function bindKeyboard(handlers) {
  window.addEventListener('keydown', (event) => {
    unlockSound();
    const key = event.key.toLowerCase();
    if (KEY_DIRECTIONS[key]) {
      event.preventDefault();
      handlers.onMove(...KEY_DIRECTIONS[key]);
    } else if (key === 'f') handlers.onUseOil();
    else if (key === 'r') handlers.onRestartFloor();
    else if (key === 'enter' || key === ' ') handlers.onConfirm();
  });
}

export function bindBoardClicks(canvas, handlers) {
  canvas.addEventListener('pointerdown', (event) => {
    unlockSound();
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * canvas.width / rect.width;
    const py = (event.clientY - rect.top) * canvas.height / rect.height;
    handlers.onBoardClick(px, py);
  });
}
