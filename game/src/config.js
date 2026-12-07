// Constants for THE LAST LIGHTHOUSE: canvas size, the ship's clock, the palette
// and the five inventory items. Nothing here changes at runtime.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The ship reaches the rocks when this runs out. Three minutes of dusk.
export const SHIP_SECONDS = 180;

// How long the beam celebration plays before the win screen appears.
export const WIN_DELAY = 1.6;

export const PALETTE = {
  skyTop: '#141c33',
  skyMid: '#1b2a4a',
  skyLow: '#3b4a6b',
  horizonGlow: '#e8955a',
  seaDeep: '#16283f',
  seaMid: '#1f3a56',
  seaLight: '#2e5578',
  foam: '#dfeef5',
  moon: '#f4ead0',
  amber: '#ffb347',
  amberBright: '#ffd166',
  brass: '#c9a227',
  brassDark: '#8a6d1f',
  woodDark: '#4a2f1d',
  wood: '#6b4a2f',
  woodLight: '#8a5a3b',
  stone: '#7d7468',
  stoneDark: '#5c5348',
  hudGlass: 'rgba(10, 14, 26, 0.78)',
  hudBorder: 'rgba(255, 179, 71, 0.45)',
  text: '#f5efe0',
  textDim: '#c9c2ae',
  danger: '#ff6b5e',
  good: '#7fe0a0',
};

// The five things the apprentice can carry. `icon` names the little drawing
// render.js paints inside an inventory slot.
export const ITEMS = {
  key: { id: 'key', name: 'Brass Key', icon: 'key', blurb: 'Heavy, warm brass. The keeper’s door key.' },
  oil: { id: 'oil', name: 'Oil Can', icon: 'oil', blurb: 'Sloshes, full to the brim. Lamp oil.' },
  flint: { id: 'flint', name: 'Flint Striker', icon: 'flint', blurb: 'Steel and flint. One good strike makes a spark.' },
  cloth: { id: 'cloth', name: 'Lens Cloth', icon: 'cloth', blurb: 'Soft, clean linen. Made for wiping glass.' },
  crank: { id: 'crank', name: 'Crank Handle', icon: 'crank', blurb: 'A brass crank that fits the clockwork socket.' },
};

export const ITEM_ORDER = ['key', 'oil', 'flint', 'cloth', 'crank'];
