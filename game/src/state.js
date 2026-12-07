// The whole game state: where the apprentice is, what is carried, which of the
// five puzzles are solved, the ship's clock, and the line of dialogue showing
// right now. Pure data plus small helpers; no drawing, no sound.
import { SHIP_SECONDS } from './config.js';

export const SCENE_CLIFF = 'cliff';
export const SCENE_ROOM = 'room';
export const SCENE_LAMP = 'lamp';

export function createState() {
  return {
    scene: SCENE_CLIFF,
    screen: 'title', // title | play | win | lose
    timeLeft: SHIP_SECONDS,
    elapsed: 0,
    clicks: 0,
    itemsFound: 0,
    inventory: [], // item ids, in pickup order
    selected: null, // item id the player is holding up to use, or null
    flags: {
      keyFound: false,
      doorUnlocked: false,
      matLifted: false,
      oilTaken: false,
      lampFilled: false,
      crankPlaced: false,
      lensWound: false,
      lampLit: false,
      lensCleaned: false,
      journalRead: false,
      cupboardOpen: false,
      catPetted: false,
    },
    // The dialogue line under the scene, and an optional popup (title + body).
    message: 'Dusk is falling. The lamp is dark, and a ship is coming through the rocks.',
    popup: null, // { title, body } | null
    hintUntil: 0, // animation clock time until which hotspots glow
    muted: false,
    winAt: 0, // animation time the win celebration started, 0 = not started
    winStats: null, // { timeLeft, clicks, itemsFound, bright } filled at win time
    shipTurned: false,
  };
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function giveItem(state, id) {
  if (hasItem(state, id)) return false;
  state.inventory.push(id);
  state.itemsFound += 1;
  return true;
}

export function takeItem(state, id) {
  const at = state.inventory.indexOf(id);
  if (at === -1) return false;
  state.inventory.splice(at, 1);
  if (state.selected === id) state.selected = null;
  return true;
}

/** The objective line the HUD shows, driven by the furthest puzzle solved. */
export function objective(state) {
  const f = state.flags;
  if (f.lampLit) return 'The lamp is lit — watch the ship turn away!';
  if (f.lensWound && f.lampFilled) return 'Strike the flint on the wick to light the lamp.';
  if (f.lampFilled) return 'Wind the clockwork so the great lens turns.';
  if (f.oilTaken) return 'Climb to the lamp room and fill the lamp.';
  if (f.doorUnlocked) return 'Search the keeper’s room for lamp oil.';
  if (f.keyFound) return 'Unlock the lighthouse door with the brass key.';
  return 'Something is hidden under the doormat. Look around.';
}

/** 0 = ship far on the horizon, 1 = ship on the rocks. */
export function shipProgress(state) {
  return 1 - state.timeLeft / SHIP_SECONDS;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
