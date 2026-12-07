// Boot and the one loop: the controller owns the state, resolves every click
// (popup, then HUD buttons, then inventory, then the scene's hotspots), runs
// the ship's clock, and hands the win/lose screens over at the right moment.
//
// ?seed=N fixes the stars, gulls and dust. ?shot=cliff|room|lamp|win (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { VIEW_H, VIEW_W, WIN_DELAY, SHIP_SECONDS, ITEMS } from './config.js';
import { createRandom } from './random.js';
import { createState, hasItem } from './state.js';
import { createRenderer } from './render.js';
import { createInput, hotspotAt } from './input.js';
import { hotspotsFor } from './scenes.js';
import { stageShot } from './shots.js';
import { isMuted, setMuted, sfx, unlockAudio } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState();
const renderer = createRenderer(canvas, createRandom(seed));
// Exposed for automated play-testing (and curious players): the live state.
window.__gameState = state;

function announce(message) {
  status.textContent = message;
}

/** The controller input.js talks to. */
const game = {
  state,
  onClick(x, y) {
    unlockAudio();
    if (state.screen === 'title') {
      startGame();
      return;
    }
    if (state.screen === 'win' || state.screen === 'lose') {
      restart();
      return;
    }
    if (state.screen !== 'play') return;
    state.clicks += 1;

    // A popup eats the click.
    if (state.popup) {
      state.popup = null;
      sfx.click();
      return;
    }
    // HUD buttons: hint, then mute.
    if (x >= 1060 && x <= 1144 && y >= 64 && y <= 92) {
      game.onHint();
      return;
    }
    if (x >= 1152 && x <= 1236 && y >= 64 && y <= 92) {
      game.onMute();
      return;
    }
    // Inventory bar: click an item to pick it up, click it again to put it away.
    if (y >= 648 && y <= 712 && x >= 150 && x <= 150 + 6 * 60) {
      const index = Math.floor((x - 150) / 60);
      const itemId = state.inventory[index];
      if (itemId) {
        state.selected = state.selected === itemId ? null : itemId;
        state.message = state.selected
          ? `${ITEMS[itemId].name} in hand — click something in the scene to use it.`
          : `${ITEMS[itemId].name} put away.`;
        sfx.click();
      }
      return;
    }
    // The scene's hotspots.
    const hotspot = hotspotAt(state, x, y);
    if (hotspot) game.onHotspot(hotspot);
    else {
      state.selected = null;
      state.message = 'Nothing there but dusk and sea wind.';
    }
  },
  onHotspot(hotspot) {
    unlockAudio();
    let result;
    if (state.selected) {
      const itemId = state.selected;
      result = hotspot.use ? hotspot.use(itemId) : null;
      if (!result) result = { text: 'That does not work here.', sound: 'wrong' };
      if (result.text) state.message = result.text;
      state.selected = null;
    } else if (hotspot.act) {
      result = hotspot.act(state);
    } else if (hotspot.look) {
      state.message = hotspot.look(state);
      result = { sound: 'click' };
    }
    if (result && result.sound && sfx[result.sound]) sfx[result.sound]();
    if (state.popup) announce(`${state.popup.title}. ${state.popup.body.slice(0, 120)}`);
    else announce(state.message);
  },
  onHint() {
    unlockAudio();
    state.hintUntil = animTime + 3;
    state.message = 'The hotspots shimmer gold. Everything that glows can be touched.';
    sfx.click();
  },
  onMute() {
    unlockAudio();
    state.muted = !state.muted;
    setMuted(state.muted);
    state.message = state.muted ? 'Sound off. The sea goes quiet.' : 'Sound on. The waves return.';
  },
  onEscape() {
    if (state.popup) {
      state.popup = null;
      sfx.click();
    }
  },
  onConfirm() {
    if (state.screen === 'title') startGame();
    else if (state.screen === 'win' || state.screen === 'lose') restart();
  },
};

let animTime = 0;
let last = performance.now();
let winChimed = false;
const input = createInput(canvas, game);

function startGame() {
  const keepMuted = state.muted;
  const fresh = createState();
  Object.assign(state, fresh);
  state.muted = keepMuted;
  state.screen = 'play';
  winChimed = false;
  input.clearFocus();
  unlockAudio();
  announce('Playing. Light the lamp before the ship reaches the rocks.');
}

function restart() {
  startGame();
}

function endWin() {
  state.screen = 'win';
  state.winStats = {
    timeLeft: Math.max(0, Math.ceil(state.timeLeft)),
    clicks: state.clicks,
    itemsFound: state.itemsFound,
    bright: state.flags.lensCleaned,
  };
  announce(`The ship is safe. Time to spare ${state.winStats.timeLeft} seconds.`);
}

function endLose() {
  state.screen = 'lose';
  sfx.foghorn();
  announce('The ship struck the rocks. The light never came.');
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.25);
  last = now;
  animTime += dt;

  if (state.screen === 'play') {
    state.elapsed += dt;
    state.timeLeft -= dt;
    if (state.hintUntil > 0 && animTime > state.hintUntil) state.hintUntil = 0;
    // The lamp is lit: celebrate the beam, then the win screen.
    if (state.flags.lampLit) {
      if (state.winAt === -1) state.winAt = animTime;
      if (!winChimed && animTime - state.winAt > 0.4) {
        winChimed = true;
        sfx.winChime();
      }
      if (animTime - state.winAt > WIN_DELAY) endWin();
    } else if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endLose();
    }
  }

  renderer.draw(state, animTime, input.hover, input.focusIndex);
}

function runShot(name) {
  const t = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, t, { x: -1, y: -1, hotspot: null }, -1);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) runShot(shot);
else {
  announce('The Last Lighthouse. Click to begin.');
  requestAnimationFrame(frame);
}
