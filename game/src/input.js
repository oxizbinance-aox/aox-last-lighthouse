// Mouse and keyboard for the game. Clicks are resolved top-down: a popup eats
// the click, then the HUD buttons, then the inventory bar, then the scene's
// hotspots. Tab cycles hotspots (a focus ring is drawn), Enter activates the
// focused one, Esc closes popups, H highlights every hotspot, M mutes.
import { VIEW_H, VIEW_W } from './config.js';
import { hotspotsFor } from './scenes.js';

export const ACTION_NONE = 0;

function pointInHotspot(x, y, h) {
  if (h.kind === 'circle') {
    const dx = x - h.cx;
    const dy = y - h.cy;
    return dx * dx + dy * dy <= h.r * h.r;
  }
  return x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h;
}

export function hotspotAt(state, x, y) {
  const list = hotspotsFor(state);
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (pointInHotspot(x, y, list[i])) return list[i];
  }
  return null;
}

/**
 * Wire the canvas up. `game` is the controller object main.js builds: it owns
 * the state and exposes onHotspot(hotspot), onInventory(index), onHint(),
 * onMute(), onClosePopup(), onPlayAgain(), onTitleClick() and hover(state).
 * Returns { setFocus, focus, hover } for the renderer.
 */
export function createInput(canvas, game) {
  let hover = { x: -1, y: -1, hotspot: null };
  let focusIndex = -1;

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  function refreshHover(point) {
    hover = { ...point, hotspot: game.state.screen === 'play' ? hotspotAt(game.state, point.x, point.y) : null };
    canvas.style.cursor = hover.hotspot ? 'pointer' : 'default';
    return hover;
  }

  canvas.addEventListener('mousemove', (event) => {
    refreshHover(toGameCoords(event));
  });
  canvas.addEventListener('mouseleave', () => {
    hover = { x: -1, y: -1, hotspot: null };
    canvas.style.cursor = 'default';
  });

  canvas.addEventListener('click', (event) => {
    const point = toGameCoords(event);
    game.onClick(point.x, point.y);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      game.onEscape();
      return;
    }
    if (game.state.screen !== 'play') {
      if (event.key === 'Enter' || event.key === ' ') game.onConfirm();
      return;
    }
    if (event.key === 'm' || event.key === 'M') {
      game.onMute();
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      game.onHint();
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const list = hotspotsFor(game.state);
      if (list.length === 0) return;
      focusIndex = (focusIndex + (event.shiftKey ? list.length - 1 : 1)) % list.length;
      const focused = list[focusIndex];
      hover = { x: focused.kind === 'circle' ? focused.cx : focused.x + focused.w / 2, y: focused.kind === 'circle' ? focused.cy : focused.y + focused.h / 2, hotspot: focused };
      return;
    }
    if (event.key === 'Enter' && focusIndex >= 0) {
      const list = hotspotsFor(game.state);
      const focused = list[focusIndex];
      if (focused) game.onHotspot(focused);
    }
  });

  return {
    get hover() {
      return hover;
    },
    get focusIndex() {
      return focusIndex;
    },
    clearFocus() {
      focusIndex = -1;
    },
    refreshHover,
  };
}
