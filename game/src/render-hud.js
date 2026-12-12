// HUD text updates: timer, moves, hearts, tools, floor warning, overlay.
import { exploredPercent } from './fog-and-minimap.js';
import { FLOOR_RECIPES } from './floor-builder.js';

export const formatClock = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
export function elapsedSeconds(game, now) {
  const live = game.state === 'playing' ? (now - game.startedAt) / 1000 : game.frozenSeconds;
  return live + game.penaltySeconds;
}
export function computeScore(game, now) {
  const base = game.floorIndex * 400 + game.explored.size * 2;
  return Math.max(0, Math.round(base + 1200 - elapsedSeconds(game, now) * 2 - game.moves));
}

export function renderHud(elements, game, now) {
  elements.floorLabel.textContent = `Floor ${game.floorIndex + 1} / ${FLOOR_RECIPES.length} — ${game.floor.recipe.name}`;
  elements.timerLabel.textContent = formatClock(elapsedSeconds(game, now));
  elements.movesLabel.textContent = String(game.moves);
  elements.heartsLabel.textContent = '♥'.repeat(Math.max(0, game.hearts)) + '♡'.repeat(Math.max(0, 3 - game.hearts));
  elements.keysLabel.textContent = String(game.keysHeld);
  elements.chargesLabel.textContent = String(game.chargesHeld);
  elements.oilsLabel.textContent = String(game.oilsHeld);
  elements.exploredLabel.textContent = `${exploredPercent(game)}% explored`;
  elements.scoreLabel.textContent = String(computeScore(game, now));
  elements.warningLabel.textContent = game.floor.recipe.warning;
  elements.oilButton.disabled = game.oilsHeld <= 0;
}

export function showOverlay(elements, title, bodyHtml, buttonText) {
  elements.overlayTitle.textContent = title;
  elements.overlayBody.innerHTML = bodyHtml;
  elements.overlayButton.textContent = buttonText;
  elements.overlay.classList.add('visible');
}
export const hideOverlay = (elements) => elements.overlay.classList.remove('visible');
