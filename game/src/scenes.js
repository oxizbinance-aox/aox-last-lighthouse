// The three scenes and everything clickable in them. Each hotspot knows its
// shape, its hover label, what it says when examined, what happens when it is
// clicked bare-handed, and what happens when an inventory item is used on it.
// The five puzzles live here, in order: key, oil, crank, flint, cloth.
import { SCENE_CLIFF, SCENE_LAMP, SCENE_ROOM, giveItem, takeItem } from './state.js';

function rect(id, label, x, y, w, h, handlers) {
  return { id, label, kind: 'rect', x, y, w, h, ...handlers };
}
function circle(id, label, cx, cy, r, handlers) {
  return { id, label, kind: 'circle', cx, cy, r, ...handlers };
}

const WRONG_USE = {
  key: 'The key fits nothing here.',
  oil: 'Pouring oil here would only make a mess.',
  flint: 'Striking flint here would only make sparks.',
  cloth: 'Nothing here needs wiping.',
  crank: 'The crank fits no socket here.',
};

function wrongUse(itemId) {
  return { text: WRONG_USE[itemId] ?? 'That does not work here.', sound: 'wrong' };
}

/** Move the apprentice to another scene, with a line of arrival text. */
function travel(state, scene, text) {
  state.scene = scene;
  state.selected = null;
  state.message = text;
  return { sound: 'click' };
}

// ---------------------------------------------------------------- cliff path

function cliffHotspots(state) {
  const f = state.flags;
  return [
    rect('doormat', 'Doormat', 928, 636, 104, 30, {
      look: () => f.matLifted
        ? 'The mat is pushed aside. Bare stone underneath.'
        : 'A worn coir doormat. One corner curls up, as if something was tucked under it.',
      act: () => {
        if (!f.matLifted) {
          f.matLifted = true;
          state.message = 'You lift the mat. Something brass glints underneath — a key!';
          return { sound: 'click' };
        }
        if (!f.keyFound) {
          f.keyFound = true;
          giveItem(state, 'key');
          state.message = 'Brass key taken. It is heavy, warm, and polished by a hundred winters.';
          return { sound: 'keyJingle' };
        }
        state.message = 'Nothing left under the mat but dust and a beetle.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('door', 'Lighthouse door', 946, 508, 68, 132, {
      look: () => (f.doorUnlocked
        ? 'The heavy oak door stands open to the keeper’s room, lamplight spilling out.'
        : 'A heavy oak door, banded with iron. Locked. The keyhole is brass.'),
      act: () => {
        if (!f.doorUnlocked) {
          state.message = 'Locked fast. The keeper never leaves his door open to the sea wind.';
          return { sound: 'wrong' };
        }
        return travel(state, SCENE_ROOM, 'Inside: warm wood, lamp oil, and the smell of the sea. The keeper’s room.');
      },
      use: (itemId) => {
        if (itemId === 'key') {
          if (f.doorUnlocked) return { text: 'The door is already unlocked.', sound: 'click' };
          f.doorUnlocked = true;
          takeItem(state, 'key');
          state.message = 'The key turns with a deep, satisfying clunk. The door is open.';
          return { sound: 'doorCreak' };
        }
        return wrongUse(itemId);
      },
    }),
    rect('signpost', 'Signpost', 168, 500, 90, 140, {
      look: () => 'A weathered signpost. Its board reads: “LIGHT THE LAMP BEFORE THE SHIP REACHES THE ROCKS.”',
      act: () => {
        state.message = '“LIGHT THE LAMP BEFORE THE SHIP REACHES THE ROCKS.” The keeper’s own hand, carved deep.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    circle('gulls', 'Gulls', 420, 140, 90, {
      look: () => 'Gulls wheel over the cliff, crying at the coming dark.',
      act: () => {
        state.message = 'The gulls scatter, crying. Even the birds know a ship is coming.';
        return { sound: 'gull' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('tower', 'The lighthouse', 880, 130, 200, 380, {
      look: () => 'The old tower, stone and iron, its great lamp dark at the top. It has guided ships for eighty years — tonight it must do it once more.',
      act: () => {
        state.message = 'The tower hums faintly in the wind. Its lamp room waits at the top of the stairs.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('ship', 'The ship', 120, 420, 560, 70, {
      look: () => 'A ship on the horizon, sails lit gold by the last sun. She is making for the gap in the rocks — and she cannot see the lighthouse is dark.',
      act: () => {
        state.message = 'The ship draws closer with every minute. Her lanterns are lit; she trusts the light to be there.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('cliff', 'Cliff grass', 40, 620, 700, 100, {
      look: () => 'Salt grass and thrift, bent flat by the sea wind. The cliff drops away to the rocks below.',
      act: () => {
        state.message = 'The wind tugs at your coat. Below, the waves chew at the rocks.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
  ];
}

// ------------------------------------------------------------- keeper's room

function roomHotspots(state) {
  const f = state.flags;
  return [
    rect('cupboard', 'Cupboard', 70, 210, 160, 270, {
      look: () => (f.cupboardOpen
        ? 'The cupboard stands open. Shelves of tins, rope, and one oil can.'
        : 'A tall pine cupboard. Something sloshes faintly inside when the wind shakes the house.'),
      act: () => {
        if (!f.cupboardOpen) {
          f.cupboardOpen = true;
          state.message = 'The cupboard creaks open. On the middle shelf: a full can of lamp oil.';
          return { sound: 'doorCreak' };
        }
        if (!f.oilTaken) {
          f.oilTaken = true;
          giveItem(state, 'oil');
          state.message = 'Oil can taken. It sloshes, full to the brim — enough for one long night.';
          return { sound: 'pickup' };
        }
        state.message = 'Only tins of tea and coils of rope left. The keeper was a tidy man.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('desk', 'Desk', 470, 400, 310, 160, {
      look: () => 'The keeper’s desk: charts of the coast, a brass compass, and a lantern burning low.',
      act: () => {
        state.message = 'Charts of the coast, marked with every rock and wreck. The keeper knew these waters by heart.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('journal', 'Keeper’s journal', 560, 420, 130, 60, {
      look: () => 'A leather journal, open at the last page the keeper ever wrote.',
      act: () => {
        f.journalRead = true;
        state.popup = {
          title: 'The Keeper’s Journal',
          body: '“Day 214 — The lamp drinks a full can of oil each night. Never light her dry, or the wick will catch and die.\n\nDay 226 — The clockwork must turn or the beam stands still. Wind the crank till the lens hums.\n\nDay 231 — A dirty lens steals half the light. Wipe her clean before you strike the flint, and the ships will see us twice as far.”',
        };
        state.message = 'Three short notes, in a careful hand. The keeper planned for this night.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('flint', 'Flint striker', 700, 430, 70, 50, {
      look: () => 'A steel striker and a shard of flint, kept by the lantern for lighting it.',
      act: () => {
        if (hasFlint(state)) {
          state.message = 'You already carry the flint striker.';
          return { sound: 'click' };
        }
        giveItem(state, 'flint');
        state.message = 'Flint striker taken. Steel and flint — one good strike makes a spark.';
        return { sound: 'pickup' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('portrait', 'Portrait', 300, 150, 120, 180, {
      look: () => 'The old keeper, painted in his best coat, eyes on the sea. He left you one line under the frame: “Keep the light.”',
      act: () => {
        state.message = '“Keep the light.” The old keeper’s eyes follow you across the room.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('stove', 'Stove', 830, 380, 170, 180, {
      look: () => 'A black iron stove, its fire banked low, ticking as it cools.',
      act: () => {
        state.message = 'The stove ticks as it cools. The keeper banked the fire before he left — he meant to come back.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    circle('cat', 'The cat', 1040, 572, 55, {
      look: () => 'Marmalade, the keeper’s cat, curled asleep by the stove. Her sides rise and fall, slow as the tide.',
      act: () => {
        f.catPetted = true;
        state.message = 'You scratch behind Marmalade’s ear. She purrs once, without waking, and dreams of fish.';
        return { sound: 'meow' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('crankHook', 'Crank handle', 1030, 230, 60, 70, {
      look: () => 'A brass crank handle hangs on a hook by the stairs, polished bright by use.',
      act: () => {
        if (hasCrank(state)) {
          state.message = 'You already carry the crank handle.';
          return { sound: 'click' };
        }
        giveItem(state, 'crank');
        state.message = 'Crank handle taken. It fits the clockwork socket in the lamp room.';
        return { sound: 'pickup' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('clothHook', 'Lens cloth', 245, 260, 55, 80, {
      look: () => 'A folded linen cloth hangs by the cupboard, soft and clean. Made for wiping glass.',
      act: () => {
        if (hasCloth(state)) {
          state.message = 'You already carry the lens cloth.';
          return { sound: 'click' };
        }
        giveItem(state, 'cloth');
        state.message = 'Lens cloth taken. Soft, clean linen — the keeper wiped the great lens with it every dusk.';
        return { sound: 'pickup' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('stairs', 'Stairs up', 1090, 200, 130, 280, {
      look: () => 'A narrow spiral stair climbs into the dark of the tower, up to the lamp room.',
      act: () => travel(state, SCENE_LAMP, 'Up the spiral stair, round and round, to the lamp room at the top of the world.'),
      use: (itemId) => wrongUse(itemId),
    }),
    rect('doorOut', 'Door out', 1090, 500, 130, 140, {
      look: () => 'The door back out to the cliff path, where the sea wind waits.',
      act: () => travel(state, SCENE_CLIFF, 'Back out onto the cliff path. The ship is closer now.'),
      use: (itemId) => wrongUse(itemId),
    }),
  ];
}

function hasFlint(state) {
  return state.inventory.includes('flint');
}
function hasCrank(state) {
  return state.inventory.includes('crank');
}
function hasCloth(state) {
  return state.inventory.includes('cloth');
}

// ---------------------------------------------------------------- lamp room

function lampHotspots(state) {
  const f = state.flags;
  return [
    circle('lens', 'The great lens', 640, 320, 175, {
      look: () => (f.lensCleaned
        ? 'The great Fresnel lens, wiped clean, each ring of glass catching the dusk like a jewel.'
        : 'The great Fresnel lens, rings of glass in brass. Salt and soot have dimmed it — it needs a wipe before it can throw a beam.'),
      act: () => {
        state.message = f.lensCleaned
          ? 'The lens gleams. When the lamp burns behind it, the beam will reach twice as far.'
          : 'The lens is filmed with salt. A cloth would bring it back to life.';
        return { sound: 'click' };
      },
      use: (itemId) => {
        if (itemId !== 'cloth') return wrongUse(itemId);
        if (f.lampLit) {
          state.message = 'The glass is far too hot to touch now. The lens must be wiped before the lamp is lit.';
          return { sound: 'wrong' };
        }
        if (f.lensCleaned) {
          state.message = 'The lens is already clean enough to see your face in.';
          return { sound: 'click' };
        }
        f.lensCleaned = true;
        state.message = 'You wipe the great lens, ring by ring, until it shines. The beam will be twice as bright.';
        return { sound: 'pickup' };
      },
    }),
    rect('lamp', 'The lamp', 590, 470, 100, 90, {
      look: () => (f.lampFilled
        ? 'The lamp reservoir is full of oil, the wick trimmed and waiting.'
        : 'The great lamp, its reservoir bone dry. It needs a full can of oil before it can burn.'),
      act: () => {
        state.message = f.lampFilled
          ? 'The lamp is full and waiting. Strike the flint on the wick — once the lens is turning.'
          : 'The lamp is empty. Without oil, the wick would catch and die.';
        return { sound: 'click' };
      },
      use: (itemId) => {
        if (itemId !== 'oil') return wrongUse(itemId);
        if (f.lampFilled) {
          state.message = 'The lamp is already full.';
          return { sound: 'click' };
        }
        f.lampFilled = true;
        takeItem(state, 'oil');
        state.message = 'You pour the oil in, slow and steady, until the reservoir brims. The wick drinks it in.';
        return { sound: 'oilPour' };
      },
    }),
    rect('wick', 'The wick', 622, 440, 36, 40, {
      look: () => 'The wick, trimmed short, ready for a spark.',
      act: () => {
        state.message = 'The wick waits for a spark. Strike the flint — but only once the lamp is full and the lens is turning.';
        return { sound: 'click' };
      },
      use: (itemId) => {
        if (itemId !== 'flint') return wrongUse(itemId);
        if (!f.lampFilled) {
          state.message = 'The wick is dry. Never light her dry — fill the lamp with oil first, or the wick will catch and die.';
          return { sound: 'wrong' };
        }
        if (!f.lensWound) {
          state.message = 'Not yet. The lens stands still — wind the clockwork first, or the beam will point at one rock all night.';
          return { sound: 'wrong' };
        }
        if (f.lampLit) {
          state.message = 'The lamp is already burning bright.';
          return { sound: 'click' };
        }
        f.lampLit = true;
        f.shipTurned = true;
        state.winAt = -1; // main loop stamps the real time and starts the celebration
        state.message = 'The flint strikes — a spark — and the wick catches! Light floods the lens. The beam sweeps out to sea!';
        return { sound: 'lampHum' };
      },
    }),
    rect('socket', 'Crank socket', 950, 470, 110, 110, {
      look: () => (f.crankPlaced
        ? 'The brass crank sits in its socket, ready to wind the clockwork.'
        : 'A brass socket in the clockwork housing, shaped for a crank handle.'),
      act: () => {
        if (!f.crankPlaced) {
          state.message = 'An empty brass socket. It wants the crank handle from the keeper’s room.';
          return { sound: 'click' };
        }
        if (!f.lensWound) {
          f.lensWound = true;
          state.message = 'You wind the crank — click, click, click — until the clockwork catches and the great lens begins to turn, slow and stately.';
          return { sound: 'windCrank' };
        }
        state.message = 'The clockwork hums. The great lens turns, slow and stately, sweeping the dark.';
        return { sound: 'click' };
      },
      use: (itemId) => {
        if (itemId !== 'crank') return wrongUse(itemId);
        if (f.crankPlaced) {
          state.message = 'The crank is already in its socket.';
          return { sound: 'click' };
        }
        f.crankPlaced = true;
        takeItem(state, 'crank');
        state.message = 'The crank slides into the socket with a brass click. Now wind it.';
        return { sound: 'keyJingle' };
      },
    }),
    rect('beamWindow', 'The sea window', 90, 180, 300, 220, {
      look: () => 'Through the lamp room glass: the sea, the rocks, and the ship, closer now, her lanterns lit.',
      act: () => {
        state.message = f.lampLit
          ? 'The beam sweeps the sea, and the ship is turning away from the rocks. She saw the light in time.'
          : 'The ship is out there in the dark, trusting a light that is not yet lit.';
        return { sound: 'click' };
      },
      use: (itemId) => wrongUse(itemId),
    }),
    rect('stairsDown', 'Stairs down', 60, 540, 160, 140, {
      look: () => 'The spiral stair down to the keeper’s room.',
      act: () => travel(state, SCENE_ROOM, 'Down the spiral stair to the keeper’s room.'),
      use: (itemId) => wrongUse(itemId),
    }),
  ];
}

/** Every clickable thing in the current scene, in draw order. */
export function hotspotsFor(state) {
  if (state.scene === SCENE_ROOM) return roomHotspots(state);
  if (state.scene === SCENE_LAMP) return lampHotspots(state);
  return cliffHotspots(state);
}

/** The scene's name for the HUD. */
export function sceneName(state) {
  if (state.scene === SCENE_ROOM) return 'Keeper’s Room';
  if (state.scene === SCENE_LAMP) return 'Lamp Room';
  return 'Cliff Path';
}
