// The four screenshot scenes behind ?shot=cliff|room|lamp|win. Each one builds
// the real game state forward to a moment a player could actually reach —
// nothing is faked, the frames are what the live game paints — and returns the
// animation time the renderer should freeze at, so waves, gulls and the beam
// sit in a good pose.
import { SCENE_CLIFF, SCENE_LAMP, SCENE_ROOM, createState, giveItem } from './state.js';

/** Animation seconds each shot freezes at. */
const SHOT_TIME = { cliff: 6, room: 9, lamp: 12, win: 4 };

function baseState() {
  const state = createState();
  state.screen = 'play';
  return state;
}

/**
 * Set `state` to the named scene and return the animation time to paint it at.
 * Unknown names stage the cliff, the game's cover.
 */
export function stageShot(name, state) {
  if (name === 'room') {
    const fresh = baseState();
    fresh.scene = SCENE_ROOM;
    fresh.timeLeft = 132;
    fresh.elapsed = 48;
    fresh.clicks = 9;
    giveItem(fresh, 'key');
    giveItem(fresh, 'oil');
    fresh.flags.keyFound = true;
    fresh.flags.doorUnlocked = true;
    fresh.flags.matLifted = true;
    fresh.flags.cupboardOpen = true;
    fresh.flags.oilTaken = true;
    fresh.popup = {
      title: 'The Keeper’s Journal',
      body: '“Day 214 — The lamp drinks a full can of oil each night. Never light her dry, or the wick will catch and die.\n\nDay 226 — The clockwork must turn or the beam stands still. Wind the crank till the lens hums.\n\nDay 231 — A dirty lens steals half the light. Wipe her clean before you strike the flint, and the ships will see us twice as far.”',
    };
    fresh.message = 'Three short notes, in a careful hand. The keeper planned for this night.';
    Object.assign(state, fresh);
    return SHOT_TIME.room;
  }
  if (name === 'lamp') {
    const fresh = baseState();
    fresh.scene = SCENE_LAMP;
    fresh.timeLeft = 58;
    fresh.elapsed = 122;
    fresh.clicks = 21;
    giveItem(fresh, 'flint');
    fresh.flags.keyFound = true;
    fresh.flags.doorUnlocked = true;
    fresh.flags.matLifted = true;
    fresh.flags.cupboardOpen = true;
    fresh.flags.oilTaken = true;
    fresh.flags.lampFilled = true;
    fresh.flags.crankPlaced = true;
    fresh.flags.lensWound = true;
    fresh.flags.lensCleaned = true;
    fresh.flags.lampLit = true;
    fresh.flags.shipTurned = true;
    fresh.message = 'The flint strikes — a spark — and the wick catches! Light floods the lens. The beam sweeps out to sea!';
    Object.assign(state, fresh);
    return SHOT_TIME.lamp;
  }
  if (name === 'win') {
    const fresh = baseState();
    fresh.screen = 'win';
    fresh.flags.keyFound = true;
    fresh.flags.doorUnlocked = true;
    fresh.flags.oilTaken = true;
    fresh.flags.lampFilled = true;
    fresh.flags.crankPlaced = true;
    fresh.flags.lensWound = true;
    fresh.flags.lensCleaned = true;
    fresh.flags.lampLit = true;
    fresh.flags.shipTurned = true;
    fresh.winStats = { timeLeft: 58, clicks: 24, itemsFound: 5, bright: true };
    Object.assign(state, fresh);
    return SHOT_TIME.win;
  }
  const fresh = baseState();
  fresh.scene = SCENE_CLIFF;
  fresh.timeLeft = 148;
  fresh.elapsed = 32;
  fresh.clicks = 3;
  fresh.message = 'Dusk is falling. The lamp is dark, and a ship is coming through the rocks.';
  Object.assign(state, fresh);
  return SHOT_TIME.cliff;
}
