// Every pixel of THE LAST LIGHTHOUSE, painted on one canvas: the dusk cliff
// with its tower and ship, the warm keeper's room with its sleeping cat, the
// lamp room with its great Fresnel lens and sweeping beam, plus the HUD, the
// inventory bar, dialogue, popups, and the title / win / lose screens.
// Nothing is an image file: sky, sea, wood, brass and glass are all gradients
// and shapes, so the game loads with no network request at all.
import { PALETTE, VIEW_H, VIEW_W, ITEMS } from './config.js';
import { formatTime, objective, shipProgress, SCENE_LAMP, SCENE_ROOM } from './state.js';
import { hotspotsFor, sceneName } from './scenes.js';
import { scatter } from './random.js';

const HUD_H = 64;
const INV_Y = 648;
const INV_H = 64;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A gull: two arcs for wings, flapping with `flap`. */
function drawGull(ctx, x, y, size, flap) {
  ctx.strokeStyle = '#e8ecf2';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  const lift = Math.sin(flap) * size * 0.45;
  ctx.beginPath();
  ctx.moveTo(x - size, y - lift);
  ctx.quadraticCurveTo(x - size * 0.4, y + size * 0.25, x, y);
  ctx.quadraticCurveTo(x + size * 0.4, y + size * 0.25, x + size, y - lift);
  ctx.stroke();
}

/** The ship, a dark silhouette with lit portholes, sailing at `x` on `y`. */
function drawShip(ctx, x, y, scale, turned) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (turned) ctx.scale(-1, 1);
  ctx.fillStyle = '#0d1524';
  // hull
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.lineTo(52, 0);
  ctx.lineTo(40, 16);
  ctx.lineTo(-40, 16);
  ctx.closePath();
  ctx.fill();
  // masts and sails
  ctx.fillRect(-4, -52, 3, 52);
  ctx.fillRect(24, -40, 3, 40);
  ctx.fillStyle = '#e9dcc0';
  ctx.beginPath();
  ctx.moveTo(-2, -50);
  ctx.lineTo(-2, -8);
  ctx.lineTo(-30, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, -50);
  ctx.lineTo(2, -8);
  ctx.lineTo(28, -8);
  ctx.closePath();
  ctx.fill();
  // lit portholes
  ctx.fillStyle = PALETTE.amberBright;
  [-30, -12, 6, 24].forEach((px) => {
    ctx.beginPath();
    ctx.arc(px, 7, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/** Layered animated waves across the sea band. */
function drawSea(ctx, t, yTop, yBottom, seed) {
  const g = ctx.createLinearGradient(0, yTop, 0, yBottom);
  g.addColorStop(0, PALETTE.seaLight);
  g.addColorStop(0.5, PALETTE.seaMid);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, yTop, VIEW_W, yBottom - yTop);
  ctx.strokeStyle = 'rgba(223, 238, 245, 0.35)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 4; row += 1) {
    const y = yTop + 18 + row * ((yBottom - yTop - 30) / 4);
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const wave = Math.sin(x * 0.012 + t * (0.9 + row * 0.22) + row * 2.1 + seed) * 4;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  // foam at the cliff base
  ctx.fillStyle = 'rgba(223, 238, 245, 0.25)';
  for (let i = 0; i < 10; i += 1) {
    const fx = (i * 137 + Math.sin(t * 0.7 + i) * 20) % VIEW_W;
    ctx.beginPath();
    ctx.ellipse(fx, yBottom - 4 + Math.sin(t + i * 1.7) * 2, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The apprentice: a small hooded figure with a lantern, the game's character. */
function drawApprentice(ctx, x, y, t, facing = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  // cloak
  const sway = Math.sin(t * 1.2) * 2;
  ctx.fillStyle = '#3a2f4a';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-20 + sway, -44, -8, -58);
  ctx.quadraticCurveTo(0, -64, 8, -58);
  ctx.quadraticCurveTo(20 + sway, -44, 16, 0);
  ctx.closePath();
  ctx.fill();
  // hood + face
  ctx.fillStyle = '#3a2f4a';
  ctx.beginPath();
  ctx.arc(0, -62, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(2, -61, 7, 0, Math.PI * 2);
  ctx.fill();
  // lantern, swaying in the hand
  const lx = 20 + Math.sin(t * 0.9) * 2;
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, -30);
  ctx.lineTo(lx, -22);
  ctx.stroke();
  glow(ctx, lx, -14, 26, 'rgba(255, 179, 71, 0.55)', 0.8);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(lx - 5, -22, 10, 14);
  ctx.fillStyle = PALETTE.amberBright;
  ctx.fillRect(lx - 3, -19, 6, 8);
  ctx.restore();
}

// ------------------------------------------------------------ the cliff path

function drawCliff(ctx, state, t, stars) {
  // dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(0.85, PALETTE.skyLow);
  sky.addColorStop(1, PALETTE.horizonGlow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 470);
  // stars, fading in as the sky darkens
  stars.forEach((s) => {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + s.p));
    ctx.globalAlpha = tw * (1 - s.y * 0.6);
    ctx.fillStyle = '#f4f6ff';
    ctx.beginPath();
    ctx.arc(s.x * VIEW_W, s.y * 260, s.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  // moon, clear of the HUD buttons
  glow(ctx, 955, 82, 70, 'rgba(244, 234, 208, 0.35)', 0.9);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(955, 82, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 190, 160, 0.5)';
  ctx.beginPath();
  ctx.arc(945, 74, 6, 0, Math.PI * 2);
  ctx.arc(965, 90, 4, 0, Math.PI * 2);
  ctx.fill();

  // sea
  drawSea(ctx, t, 430, 600, 1.3);
  // the ship, sailing from the horizon toward the rocks as the clock runs down
  const progress = shipProgress(state);
  const shipX = 140 + progress * 720;
  const shipY = 468 + Math.sin(t * 0.8) * 2;
  drawShip(ctx, shipX, shipY, 0.9, state.flags.shipTurned);
  if (state.flags.shipTurned) {
    text(ctx, 'She is turning away!', shipX, shipY - 70, 15, PALETTE.good, 'center', '700');
  }

  // rocky cliff + grass foreground
  const cliff = ctx.createLinearGradient(0, 560, 0, VIEW_H);
  cliff.addColorStop(0, '#4c4438');
  cliff.addColorStop(1, '#2e2820');
  ctx.fillStyle = cliff;
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.quadraticCurveTo(240, 560, 480, 590);
  ctx.quadraticCurveTo(760, 616, 980, 588);
  ctx.quadraticCurveTo(1150, 570, VIEW_W, 596);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
  // grass tufts
  ctx.strokeStyle = '#5d7a4a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const gx = (i * 53 + 20) % VIEW_W;
    const gy = 592 + ((i * 37) % 90);
    const lean = Math.sin(t * 1.4 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4 + lean, gy - 12);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + lean, gy - 15);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 5 + lean, gy - 11);
    ctx.stroke();
  }

  // the lighthouse tower
  const tx = 880;
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.beginPath();
  ctx.moveTo(tx + 8, 640);
  ctx.lineTo(tx + 26, 150);
  ctx.lineTo(tx + 174, 150);
  ctx.lineTo(tx + 192, 640);
  ctx.closePath();
  ctx.fill();
  // stone courses
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  for (let y = 200; y < 620; y += 46) {
    ctx.beginPath();
    ctx.moveTo(tx + 22, y);
    ctx.lineTo(tx + 178, y);
    ctx.stroke();
  }
  // warm glowing windows up the tower
  const lit = state.flags.lampLit;
  for (let i = 0; i < 3; i += 1) {
    const wy = 240 + i * 110;
    const ww = 16 + i * 3;
    glow(ctx, tx + 100, wy, 30, 'rgba(255, 179, 71, 0.5)', lit ? 0.9 : 0.55);
    ctx.fillStyle = lit ? PALETTE.amberBright : '#e8a34c';
    rr(ctx, tx + 100 - ww / 2, wy - 14, ww, 28, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.stoneDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx + 100, wy - 14);
    ctx.lineTo(tx + 100, wy + 14);
    ctx.stroke();
  }
  // gallery + lamp housing
  ctx.fillStyle = '#2e2820';
  ctx.fillRect(tx + 14, 132, 172, 20);
  ctx.fillStyle = '#1d2733';
  ctx.fillRect(tx + 52, 96, 96, 38);
  ctx.fillStyle = lit ? PALETTE.amberBright : '#3a4a5a';
  ctx.beginPath();
  ctx.arc(tx + 100, 115, 14, 0, Math.PI * 2);
  ctx.fill();
  if (lit) glow(ctx, tx + 100, 115, 60, 'rgba(255, 209, 102, 0.8)', 0.9);
  ctx.fillStyle = '#2e2820';
  ctx.beginPath();
  ctx.moveTo(tx + 44, 96);
  ctx.lineTo(tx + 100, 66);
  ctx.lineTo(tx + 156, 96);
  ctx.closePath();
  ctx.fill();
  // beam, once the lamp is lit
  if (lit) {
    const angle = Math.sin(t * 0.5) * 0.5 - 0.4;
    ctx.save();
    ctx.translate(tx + 100, 115);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, -420, 0);
    beam.addColorStop(0, 'rgba(255, 209, 102, 0.5)');
    beam.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(-420, -70);
    ctx.lineTo(-420, 70);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // the door at the tower's foot + doormat
  ctx.fillStyle = '#3a2415';
  rr(ctx, 942, 504, 76, 136, 8);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  rr(ctx, 950, 512, 60, 128, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(998, 580, 5, 0, Math.PI * 2);
  ctx.stroke();
  if (!state.flags.doorUnlocked) {
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(996, 596, 4, 12);
  }
  ctx.fillStyle = state.flags.matLifted ? '#6e5138' : '#8a6a45';
  rr(ctx, 928, 640, 104, 26, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(936, 646 + i * 5);
    ctx.lineTo(1024, 646 + i * 5);
    ctx.stroke();
  }
  if (state.flags.matLifted && !state.flags.keyFound) {
    glow(ctx, 980, 640, 26, 'rgba(255, 209, 102, 0.8)', 0.7 + 0.3 * Math.sin(t * 4));
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(980, 640, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(980, 640, 14, 3);
  }

  // signpost
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(206, 500, 10, 140);
  ctx.fillStyle = PALETTE.wood;
  rr(ctx, 168, 500, 86, 34, 4);
  ctx.fill();
  text(ctx, 'LIGHT THE', 211, 512, 11, PALETTE.text, 'center', '700', 'monospace');
  text(ctx, 'LAMP!', 211, 526, 11, PALETTE.amberBright, 'center', '700', 'monospace');

  // gulls wheeling overhead
  drawGull(ctx, 380 + Math.sin(t * 0.4) * 40, 130 + Math.sin(t * 0.9) * 8, 16, t * 6);
  drawGull(ctx, 500 + Math.cos(t * 0.3) * 50, 105 + Math.sin(t * 1.1) * 6, 12, t * 6 + 2);
  drawGull(ctx, 620 + Math.sin(t * 0.5) * 30, 165 + Math.cos(t * 0.7) * 8, 14, t * 6 + 4);

  // the apprentice, lantern in hand, clear of the message bar
  drawApprentice(ctx, 1150, 658, t, -1);
}

// ------------------------------------------------------------ keeper's room

function drawRoom(ctx, state, t, motes) {
  // warm walls + floorboards
  const wall = ctx.createLinearGradient(0, 0, 0, 500);
  wall.addColorStop(0, '#5a3a26');
  wall.addColorStop(1, '#7a5236');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, 500);
  ctx.fillStyle = '#4a2f1d';
  ctx.fillRect(0, 492, VIEW_W, 8);
  const floor = ctx.createLinearGradient(0, 500, 0, VIEW_H);
  floor.addColorStop(0, PALETTE.wood);
  floor.addColorStop(1, '#4a2f1d');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 500, VIEW_W, VIEW_H - 500);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 2;
  for (let y = 520; y < VIEW_H; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  // window with the dusk sea outside
  ctx.fillStyle = '#2c2118';
  rr(ctx, 520, 120, 220, 180, 8);
  ctx.fill();
  const winSky = ctx.createLinearGradient(0, 130, 0, 290);
  winSky.addColorStop(0, '#2c3a5e');
  winSky.addColorStop(1, '#e8955a');
  ctx.fillStyle = winSky;
  ctx.fillRect(532, 132, 196, 156);
  ctx.fillStyle = PALETTE.seaMid;
  ctx.fillRect(532, 248, 196, 40);
  drawShip(ctx, 600 + Math.sin(t * 0.2) * 6, 262, 0.45, false);
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(630, 132);
  ctx.lineTo(630, 288);
  ctx.moveTo(532, 210);
  ctx.lineTo(728, 210);
  ctx.stroke();

  // rug
  ctx.fillStyle = '#7a2e35';
  rr(ctx, 480, 560, 320, 80, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  rr(ctx, 496, 572, 288, 56, 8);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(640, 600, 14, 0, Math.PI * 2);
  ctx.fill();

  // cupboard
  ctx.fillStyle = '#3a2415';
  rr(ctx, 70, 210, 160, 270, 6);
  ctx.fill();
  ctx.fillStyle = state.flags.cupboardOpen ? '#2a1a0e' : PALETTE.wood;
  rr(ctx, 82, 222, 64, 246, 4);
  ctx.fill();
  ctx.fillStyle = state.flags.cupboardOpen ? '#2a1a0e' : PALETTE.woodLight;
  rr(ctx, 152, 222, 64, 246, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(140, 350, 5, 0, Math.PI * 2);
  ctx.arc(158, 350, 5, 0, Math.PI * 2);
  ctx.fill();
  if (state.flags.cupboardOpen && !state.flags.oilTaken) {
    glow(ctx, 185, 300, 30, 'rgba(255, 179, 71, 0.7)', 0.7 + 0.3 * Math.sin(t * 4));
    ctx.fillStyle = '#3f5a3a';
    rr(ctx, 172, 280, 26, 34, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(180, 268, 10, 12);
  }
  // lens cloth on its hook
  if (!state.inventory.includes('cloth')) {
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath();
    ctx.moveTo(245, 262);
    ctx.quadraticCurveTo(272, 262, 272, 290);
    ctx.quadraticCurveTo(272, 330, 258, 338);
    ctx.quadraticCurveTo(246, 330, 245, 290);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.moveTo(250, 280);
    ctx.lineTo(268, 280);
    ctx.moveTo(250, 300);
    ctx.lineTo(266, 300);
    ctx.stroke();
  }

  // portrait of the old keeper
  ctx.fillStyle = PALETTE.brassDark;
  rr(ctx, 296, 146, 128, 188, 6);
  ctx.fill();
  ctx.fillStyle = '#233246';
  ctx.fillRect(306, 156, 108, 168);
  ctx.fillStyle = '#c9a882';
  ctx.beginPath();
  ctx.arc(360, 218, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.arc(360, 190, 28, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#1d2733';
  ctx.beginPath();
  ctx.moveTo(322, 324);
  ctx.quadraticCurveTo(360, 252, 398, 324);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(330, 300, 60, 8);
  text(ctx, '“KEEP THE LIGHT.”', 360, 348, 11, PALETTE.amberBright, 'center', '700', 'monospace');

  // desk with lantern, journal, flint
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(480, 470, 290, 14);
  ctx.fillRect(495, 484, 12, 76);
  ctx.fillRect(743, 484, 12, 76);
  // lantern glow
  const flick = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.1);
  glow(ctx, 520, 430, 90, 'rgba(255, 179, 71, 0.5)', flick);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(512, 408, 16, 40);
  ctx.fillStyle = PALETTE.amberBright;
  ctx.fillRect(515, 414, 10, 28);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(508, 402, 24, 6);
  // journal
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, 560, 424, 130, 52, 4);
  ctx.fill();
  ctx.strokeStyle = '#8a6d4a';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(570, 436 + i * 12);
    ctx.lineTo(680, 436 + i * 12);
    ctx.stroke();
  }
  // flint striker
  if (!state.inventory.includes('flint')) {
    ctx.fillStyle = '#9aa2ad';
    rr(ctx, 700, 436, 44, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#5c5348';
    ctx.beginPath();
    ctx.moveTo(748, 436);
    ctx.lineTo(764, 444);
    ctx.lineTo(748, 452);
    ctx.closePath();
    ctx.fill();
  }
  // charts + compass
  ctx.fillStyle = '#d9cba8';
  ctx.save();
  ctx.translate(640, 452);
  ctx.rotate(-0.06);
  ctx.fillRect(-40, -12, 80, 24);
  ctx.restore();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(740, 458, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a2e35';
  ctx.beginPath();
  ctx.moveTo(740, 458);
  ctx.lineTo(740, 450);
  ctx.lineTo(746, 458);
  ctx.closePath();
  ctx.fill();

  // stove + fire
  ctx.fillStyle = '#1d1a18';
  rr(ctx, 830, 380, 170, 180, 10);
  ctx.fill();
  ctx.fillStyle = '#2c2622';
  rr(ctx, 850, 400, 130, 90, 8);
  ctx.fill();
  const fire = 0.7 + 0.3 * Math.sin(t * 9) * Math.sin(t * 5.3);
  glow(ctx, 915, 452, 60, 'rgba(255, 120, 40, 0.6)', fire);
  ctx.fillStyle = '#ff7a2a';
  ctx.beginPath();
  ctx.moveTo(895, 478);
  ctx.quadraticCurveTo(900, 430 + Math.sin(t * 9) * 4, 915, 420);
  ctx.quadraticCurveTo(930, 430 - Math.sin(t * 7) * 4, 935, 478);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.amberBright;
  ctx.beginPath();
  ctx.moveTo(905, 478);
  ctx.quadraticCurveTo(910, 448, 915, 442);
  ctx.quadraticCurveTo(922, 448, 925, 478);
  ctx.closePath();
  ctx.fill();
  // chimney pipe
  ctx.fillStyle = '#1d1a18';
  ctx.fillRect(890, 300, 50, 80);

  // Marmalade the cat, breathing by the stove
  const breath = 1 + Math.sin(t * 1.1) * 0.03;
  ctx.save();
  ctx.translate(1040, 572);
  ctx.scale(breath, 1);
  ctx.fillStyle = '#c97e35';
  ctx.beginPath();
  ctx.ellipse(0, 0, 52, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(46, -12, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(36, -26);
  ctx.lineTo(40, -36);
  ctx.lineTo(46, -26);
  ctx.closePath();
  ctx.moveTo(50, -27);
  ctx.lineTo(55, -37);
  ctx.lineTo(59, -26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5a20';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 4, 30, 0.3, Math.PI - 0.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -2, 20, 0.4, Math.PI - 0.4);
  ctx.stroke();
  ctx.restore();

  // crank handle on its hook by the stairs
  if (!state.inventory.includes('crank') && !state.flags.crankPlaced) {
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(1060, 258, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(1056, 258, 8, 34);
    ctx.beginPath();
    ctx.arc(1060, 296, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // stairs door, arched, dark
  ctx.fillStyle = '#241a10';
  ctx.beginPath();
  ctx.moveTo(1090, 480);
  ctx.lineTo(1090, 260);
  ctx.quadraticCurveTo(1155, 190, 1220, 260);
  ctx.lineTo(1220, 480);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1090, 480);
  ctx.lineTo(1090, 260);
  ctx.quadraticCurveTo(1155, 190, 1220, 260);
  ctx.lineTo(1220, 480);
  ctx.stroke();
  // spiral steps hinted in the dark
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(1110, 460 - i * 44);
    ctx.lineTo(1200, 460 - i * 44);
    ctx.stroke();
  }
  text(ctx, '▲ LAMP ROOM', 1155, 300, 12, PALETTE.amberBright, 'center', '700', 'monospace');
  // door out, bottom right
  ctx.fillStyle = '#3a2415';
  rr(ctx, 1090, 500, 130, 140, 6);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  rr(ctx, 1100, 510, 110, 120, 4);
  ctx.fill();
  text(ctx, '▼ CLIFF PATH', 1155, 628, 11, PALETTE.text, 'center', '700', 'monospace');

  // dust motes drifting in the lantern light
  motes.forEach((m) => {
    const mx = 480 + m.x * 320;
    const my = 380 + ((m.y + t * 0.008 * (1 + m.r)) % 1) * 160;
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t + m.p));
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

// -------------------------------------------------------------- the lamp room

function drawLampRoom(ctx, state, t) {
  // brass-panelled walls
  const wall = ctx.createLinearGradient(0, 0, 0, 640);
  wall.addColorStop(0, '#2c2620');
  wall.addColorStop(1, '#4a3a26');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, 640);
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(0, 500, VIEW_W, 140);
  // riveted panels
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 80; x < VIEW_W; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 500);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.brassDark;
  for (let x = 80; x < VIEW_W; x += 160) {
    for (let y = 40; y < 500; y += 110) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // the sea window, left: the ship out in the dark
  ctx.fillStyle = '#101826';
  rr(ctx, 90, 180, 300, 220, 10);
  ctx.fill();
  const seaWin = ctx.createLinearGradient(0, 190, 0, 390);
  seaWin.addColorStop(0, '#2c3a5e');
  seaWin.addColorStop(0.6, '#e8955a');
  seaWin.addColorStop(1, '#1f3a56');
  ctx.fillStyle = seaWin;
  ctx.fillRect(100, 190, 280, 200);
  ctx.fillStyle = PALETTE.seaMid;
  ctx.fillRect(100, 320, 280, 70);
  const progress = shipProgress(state);
  drawShip(ctx, 130 + progress * 180, 340, 0.6, state.flags.shipTurned);
  ctx.strokeStyle = '#101826';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(240, 190);
  ctx.lineTo(240, 390);
  ctx.stroke();
  text(ctx, 'THE SEA', 240, 410, 12, PALETTE.textDim, 'center', '700', 'monospace');

  // the great Fresnel lens, turning slowly once wound
  const cx = 640;
  const cy = 320;
  const rot = state.flags.lensWound ? t * 0.25 : 0;
  if (state.flags.lampLit) glow(ctx, cx, cy, 260, 'rgba(255, 209, 102, 0.55)', 0.85);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  for (let ring = 5; ring >= 1; ring -= 1) {
    const r = ring * 32;
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    if (state.flags.lampLit) {
      g.addColorStop(0, 'rgba(255, 240, 190, 0.95)');
      g.addColorStop(0.7, 'rgba(255, 209, 102, 0.75)');
      g.addColorStop(1, 'rgba(255, 179, 71, 0.45)');
    } else if (state.flags.lensCleaned) {
      g.addColorStop(0, 'rgba(190, 220, 240, 0.5)');
      g.addColorStop(1, 'rgba(120, 160, 200, 0.25)');
    } else {
      g.addColorStop(0, 'rgba(150, 160, 150, 0.4)');
      g.addColorStop(1, 'rgba(110, 120, 110, 0.25)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = state.flags.lampLit ? 'rgba(255, 240, 190, 0.8)' : 'rgba(220, 230, 240, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // spokes
  ctx.strokeStyle = 'rgba(60, 40, 10, 0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
    ctx.lineTo(Math.cos(a) * 160, Math.sin(a) * 160);
    ctx.stroke();
  }
  ctx.restore();
  // brass frame
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 168, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.stroke();
  // grime, unless wiped
  if (!state.flags.lensCleaned) {
    ctx.fillStyle = 'rgba(90, 85, 70, 0.35)';
    ctx.beginPath();
    ctx.arc(cx - 40, cy + 50, 46, 0, Math.PI * 2);
    ctx.arc(cx + 60, cy - 30, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  // the lamp + wick below the lens
  ctx.fillStyle = '#2c2622';
  ctx.fillRect(600, 500, 80, 30);
  ctx.fillStyle = PALETTE.brass;
  rr(ctx, 592, 470, 96, 42, 8);
  ctx.fill();
  ctx.fillStyle = state.flags.lampFilled ? '#3a2a12' : '#241c10';
  ctx.fillRect(600, 478, 80, 26);
  if (state.flags.lampFilled) {
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(600, 478, 80, 4);
  }
  // wick + flame
  ctx.fillStyle = '#1d1a18';
  ctx.fillRect(634, 440, 12, 34);
  if (state.flags.lampLit) {
    const fl = 0.8 + 0.2 * Math.sin(t * 11);
    glow(ctx, 640, 428, 46, 'rgba(255, 179, 71, 0.8)', fl);
    ctx.fillStyle = '#ff7a2a';
    ctx.beginPath();
    ctx.moveTo(628, 444);
    ctx.quadraticCurveTo(632, 408 + Math.sin(t * 11) * 3, 640, 400);
    ctx.quadraticCurveTo(648, 408 - Math.sin(t * 9) * 3, 652, 444);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.amberBright;
    ctx.beginPath();
    ctx.moveTo(634, 444);
    ctx.quadraticCurveTo(637, 424, 640, 420);
    ctx.quadraticCurveTo(644, 424, 646, 444);
    ctx.closePath();
    ctx.fill();
  }

  // the beam, sweeping the sea once lit
  if (state.flags.lampLit) {
    const angle = -0.55 + Math.sin(t * 0.45) * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, -560, 0);
    beam.addColorStop(0, 'rgba(255, 220, 130, 0.55)');
    beam.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(-560, -110);
    ctx.lineTo(-560, 110);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    text(ctx, 'THE BEAM IS OUT — SHE SEES US!', 640, 120, 17, PALETTE.amberBright, 'center', '700');
  }

  // crank socket + crank
  ctx.fillStyle = '#2c2622';
  rr(ctx, 950, 470, 110, 110, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.arc(1005, 525, 22, 0, Math.PI * 2);
  ctx.fill();
  if (state.flags.crankPlaced) {
    const crankAngle = state.flags.lensWound ? t * 1.2 : 0.6;
    ctx.save();
    ctx.translate(1005, 525);
    ctx.rotate(crankAngle);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(34, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(34, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brass;
    ctx.fill();
    ctx.restore();
    text(ctx, state.flags.lensWound ? 'CLOCKWORK TURNING' : 'WIND THE CRANK', 1005, 452, 12, PALETTE.amberBright, 'center', '700', 'monospace');
  } else {
    ctx.fillStyle = '#14100c';
    ctx.beginPath();
    ctx.arc(1005, 525, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'CRANK SOCKET', 1005, 452, 12, PALETTE.textDim, 'center', '700', 'monospace');
  }

  // stairs down
  ctx.fillStyle = '#241a10';
  ctx.beginPath();
  ctx.moveTo(60, 640);
  ctx.lineTo(60, 580);
  ctx.quadraticCurveTo(140, 530, 220, 580);
  ctx.lineTo(220, 640);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, 640);
  ctx.lineTo(60, 580);
  ctx.quadraticCurveTo(140, 530, 220, 580);
  ctx.lineTo(220, 640);
  ctx.stroke();
  text(ctx, '▼ KEEPER’S ROOM', 140, 620, 11, PALETTE.text, 'center', '700', 'monospace');
}

// ------------------------------------------------------- inventory item icons

function drawItemIcon(ctx, icon, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  if (icon === 'key') {
    ctx.strokeStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(-6, 0, 7, 0, Math.PI * 2);
    ctx.moveTo(1, 0);
    ctx.lineTo(16, 0);
    ctx.moveTo(11, 0);
    ctx.lineTo(11, 6);
    ctx.moveTo(15, 0);
    ctx.lineTo(15, 6);
    ctx.stroke();
  } else if (icon === 'oil') {
    ctx.fillStyle = '#3f5a3a';
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(4, -8);
    ctx.lineTo(12, 4);
    ctx.lineTo(12, 12);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(4, -8);
    ctx.lineTo(10, -14);
    ctx.stroke();
    ctx.fillStyle = PALETTE.amberBright;
    ctx.fillRect(-7, -4, 14, 3);
  } else if (icon === 'flint') {
    ctx.fillStyle = '#9aa2ad';
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(0, -8);
    ctx.lineTo(12, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5c5348';
    ctx.beginPath();
    ctx.moveTo(-2, 10);
    ctx.lineTo(12, -2);
    ctx.lineTo(14, 4);
    ctx.lineTo(2, 14);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'cloth') {
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.quadraticCurveTo(0, -14, 12, -10);
    ctx.quadraticCurveTo(14, 0, 10, 12);
    ctx.quadraticCurveTo(0, 8, -10, 12);
    ctx.quadraticCurveTo(-14, 0, -12, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b0a888';
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(8, -4);
    ctx.moveTo(-8, 4);
    ctx.lineTo(8, 4);
    ctx.stroke();
  } else if (icon === 'crank') {
    ctx.strokeStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(-4, -4, 6, 0, Math.PI * 2);
    ctx.moveTo(2, -4);
    ctx.lineTo(12, 6);
    ctx.moveTo(12, 6);
    ctx.lineTo(16, -2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(16, -2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------- the HUD

/** Trim the objective line so it never runs under the ship meter. */
function fitObjective(ctx, line) {
  ctx.font = '600 15px Georgia, serif';
  const max = 600;
  if (ctx.measureText(`◆ ${line}`).width <= max) return line;
  let cut = line;
  while (cut.length > 10 && ctx.measureText(`◆ ${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trim()}…`;
}

function drawHUD(ctx, state, t) {
  // top bar: objective, ship meter, timer
  ctx.fillStyle = PALETTE.hudGlass;
  rr(ctx, 8, 8, VIEW_W - 16, 48, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  rr(ctx, 8, 8, VIEW_W - 16, 48, 10);
  ctx.stroke();
  text(ctx, `◆ ${fitObjective(ctx, objective(state))}`, 24, 33, 15, PALETTE.text, 'left', '600');
  // ship meter: a little sea with the ship sailing toward the rocks
  const mx = 640;
  const my = 32;
  ctx.fillStyle = '#16283f';
  rr(ctx, mx - 190, my - 14, 380, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#2e5578';
  rr(ctx, mx - 186, my - 10, 372, 20, 10);
  ctx.fill();
  const progress = shipProgress(state);
  const sx = mx - 176 + progress * 320;
  drawShip(ctx, sx, my + 2, 0.32, false);
  // rocks at the end
  ctx.fillStyle = '#5c5348';
  ctx.beginPath();
  ctx.moveTo(mx + 158, my + 14);
  ctx.lineTo(mx + 172, my - 10);
  ctx.lineTo(mx + 186, my + 14);
  ctx.closePath();
  ctx.fill();
  const urgent = state.timeLeft <= 30;
  text(ctx, formatTime(state.timeLeft), 1236, 33, 20, urgent ? PALETTE.danger : PALETTE.text, 'right', '700', 'monospace');
  if (urgent && Math.sin(t * 6) > 0) {
    text(ctx, '⚠', 1150, 33, 18, PALETTE.danger, 'center', '700');
  }
  // scene name + buttons
  text(ctx, sceneName(state).toUpperCase(), 24, 76, 13, PALETTE.amberBright, 'left', '700', 'monospace');
  const hintOn = state.hintUntil > 0;
  ctx.fillStyle = hintOn ? PALETTE.amber : PALETTE.hudGlass;
  rr(ctx, 1060, 64, 84, 28, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.stroke();
  text(ctx, 'HINT (H)', 1102, 79, 12, hintOn ? '#1d2733' : PALETTE.text, 'center', '700', 'monospace');
  ctx.fillStyle = state.muted ? PALETTE.amber : PALETTE.hudGlass;
  rr(ctx, 1152, 64, 84, 28, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.stroke();
  text(ctx, state.muted ? 'MUTED (M)' : 'SOUND (M)', 1194, 79, 12, state.muted ? '#1d2733' : PALETTE.text, 'center', '700', 'monospace');
}

function drawInventory(ctx, state) {
  ctx.fillStyle = PALETTE.hudGlass;
  rr(ctx, 8, INV_Y, VIEW_W - 16, INV_H, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  rr(ctx, 8, INV_Y, VIEW_W - 16, INV_H, 10);
  ctx.stroke();
  text(ctx, 'INVENTORY', 24, INV_Y + 33, 12, PALETTE.textDim, 'left', '700', 'monospace');
  const slot = 52;
  const gap = 8;
  const startX = 150;
  for (let i = 0; i < 6; i += 1) {
    const x = startX + i * (slot + gap);
    const y = INV_Y + 6;
    const itemId = state.inventory[i];
    const selected = itemId && state.selected === itemId;
    ctx.fillStyle = selected ? 'rgba(255, 179, 71, 0.35)' : 'rgba(255, 255, 255, 0.06)';
    rr(ctx, x, y, slot, slot, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.amberBright : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    rr(ctx, x, y, slot, slot, 8);
    ctx.stroke();
    if (itemId) {
      drawItemIcon(ctx, ITEMS[itemId].icon, x + slot / 2, y + slot / 2 - 4, 1.15);
      text(ctx, ITEMS[itemId].name.toUpperCase(), x + slot / 2, y + slot - 9, 8, PALETTE.textDim, 'center', '700', 'monospace');
    }
  }
  if (state.selected) {
    text(ctx, `Using: ${ITEMS[state.selected].name} — click something in the scene, or click the item again to put it away.`, 560, INV_Y + 33, 13, PALETTE.amberBright, 'left', '600');
  } else if (state.inventory.length === 0) {
    text(ctx, 'Empty pockets. Click things in the scene to look, take, and use them.', 560, INV_Y + 33, 13, PALETTE.textDim, 'left', '600');
  }
}

function drawMessageBar(ctx, state) {
  ctx.fillStyle = 'rgba(10, 14, 26, 0.72)';
  rr(ctx, 240, 596, 800, 40, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  rr(ctx, 240, 596, 800, 40, 10);
  ctx.stroke();
  const msg = state.message.length > 108 ? `${state.message.slice(0, 105)}…` : state.message;
  text(ctx, msg, 640, 617, 15, PALETTE.text, 'center', '600');
}

function drawHotspotHints(ctx, state, t, hover, focusIndex) {
  const list = hotspotsFor(state);
  const showAll = state.hintUntil > 0;
  list.forEach((h, i) => {
    const isHover = hover && hover.hotspot === h;
    const isFocus = i === focusIndex;
    if (!showAll && !isHover && !isFocus) return;
    const pulse = 0.5 + 0.3 * Math.sin(t * 5);
    ctx.save();
    ctx.globalAlpha = showAll ? pulse : 0.85;
    ctx.strokeStyle = PALETTE.amberBright;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    if (h.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(h.cx, h.cy, h.r + 4, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      rr(ctx, h.x - 3, h.y - 3, h.w + 6, h.h + 6, 8);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    if (isHover || isFocus) {
      const lx = h.kind === 'circle' ? h.cx : h.x + h.w / 2;
      const ly = h.kind === 'circle' ? h.cy - h.r - 16 : h.y - 12;
      ctx.fillStyle = 'rgba(10, 14, 26, 0.85)';
      const w = ctx.measureText(h.label).width + 20;
      rr(ctx, lx - w / 2, ly - 12, w, 24, 6);
      ctx.fill();
      text(ctx, h.label, lx, ly + 1, 12, PALETTE.amberBright, 'center', '700');
    }
  });
}

function drawPopup(ctx, state) {
  const p = state.popup;
  if (!p) return;
  ctx.fillStyle = 'rgba(5, 8, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f5efe0';
  rr(ctx, 320, 130, 560, 360, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, 320, 130, 560, 360, 14);
  ctx.stroke();
  text(ctx, p.title, 600, 170, 26, '#3a2f1d', 'center', '700');
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(380, 194);
  ctx.lineTo(820, 194);
  ctx.stroke();
  ctx.fillStyle = '#3a2f1d';
  ctx.font = '600 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lines = p.body.split('\n');
  let y = 212;
  lines.forEach((line) => {
    if (line === '') {
      y += 12;
      return;
    }
    // simple word wrap at ~56 chars
    let rest = line;
    while (rest.length > 56) {
      const cut = rest.lastIndexOf(' ', 56);
      const take = cut === -1 ? 56 : cut;
      ctx.fillText(rest.slice(0, take), 350, y);
      y += 24;
      rest = rest.slice(take).trim();
    }
    ctx.fillText(rest, 350, y);
    y += 24;
  });
  text(ctx, 'Click anywhere to close  ·  Esc', 600, 468, 13, '#8a7a5a', 'center', '600', 'monospace');
}

// ------------------------------------------------------- title / win / lose

function drawTitle(ctx, state, t, stars) {
  drawCliff(ctx, state, t, stars);
  ctx.fillStyle = 'rgba(8, 12, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  glow(ctx, 640, 260, 320, 'rgba(255, 179, 71, 0.25)', 0.9);
  text(ctx, 'THE LAST', 640, 190, 64, PALETTE.text, 'center', '700');
  text(ctx, 'LIGHTHOUSE', 640, 262, 64, PALETTE.amberBright, 'center', '700');
  text(ctx, 'A point-and-click rescue at dusk', 640, 322, 20, PALETTE.textDim, 'center', '600');
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(440, 350);
  ctx.lineTo(840, 350);
  ctx.stroke();
  text(ctx, 'The lamp is dark. A ship is coming through the rocks.', 640, 386, 17, PALETTE.text, 'center', '600');
  text(ctx, 'Find the key. Fill the lamp. Wind the lens. Light the wick.', 640, 414, 17, PALETTE.text, 'center', '600');
  const pulse = 0.65 + 0.35 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  text(ctx, '—  CLICK TO BEGIN  —', 640, 480, 22, PALETTE.amberBright, 'center', '700', 'monospace');
  ctx.globalAlpha = 1;
  text(ctx, 'Mouse: click objects, then use inventory items on them  ·  H: hint  ·  M: mute  ·  Esc: close', 640, 560, 13, PALETTE.textDim, 'center', '600', 'monospace');
}

function drawWin(ctx, state, t) {
  // dawn breaking over the sea
  const dawn = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  dawn.addColorStop(0, '#2c3a5e');
  dawn.addColorStop(0.45, '#e8955a');
  dawn.addColorStop(0.7, '#f4d58a');
  dawn.addColorStop(1, '#1f3a56');
  ctx.fillStyle = dawn;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawSea(ctx, t, 470, 720, 2.2);
  drawShip(ctx, 880 + Math.sin(t * 0.4) * 10, 510, 1.1, true);
  // the beam sweeping over the dawn sea
  const angle = -0.5 + Math.sin(t * 0.45) * 0.45;
  ctx.save();
  ctx.translate(180, 240);
  ctx.rotate(angle);
  const beam = ctx.createLinearGradient(0, 0, 700, 0);
  beam.addColorStop(0, 'rgba(255, 230, 160, 0.5)');
  beam.addColorStop(1, 'rgba(255, 230, 160, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(700, -120);
  ctx.lineTo(700, 120);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // the lighthouse silhouette on the left
  ctx.fillStyle = '#1d2733';
  ctx.beginPath();
  ctx.moveTo(150, 470);
  ctx.lineTo(168, 220);
  ctx.lineTo(212, 220);
  ctx.lineTo(230, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.amberBright;
  ctx.beginPath();
  ctx.arc(190, 200, 16, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, 190, 200, 60, 'rgba(255, 209, 102, 0.8)', 0.9);

  ctx.fillStyle = 'rgba(8, 12, 24, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // the dawn sun, drawn after the dimming overlay so it stays bright
  glow(ctx, 920, 300, 200, 'rgba(255, 230, 160, 0.7)', 0.9);
  ctx.fillStyle = '#fff3c9';
  ctx.beginPath();
  ctx.arc(920, 300, 42, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'THE SHIP IS SAFE', 640, 150, 56, PALETTE.amberBright, 'center', '700');
  text(ctx, 'The beam swept the dark, the ship turned away, and dawn broke over the rocks.', 640, 205, 18, PALETTE.text, 'center', '600');
  const s = state.winStats;
  if (s) {
    text(ctx, s.bright
      ? 'The lens was wiped clean — the beam reached twice as far. The captain will tell this story in every port.'
      : 'The beam held, though the dirty lens dimmed it. Next time, wipe the glass first.',
    640, 240, 15, s.bright ? PALETTE.good : PALETTE.textDim, 'center', '600');
    // stats card
    ctx.fillStyle = PALETTE.hudGlass;
    rr(ctx, 440, 280, 400, 150, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudBorder;
    ctx.lineWidth = 1.5;
    rr(ctx, 440, 280, 400, 150, 12);
    ctx.stroke();
    text(ctx, `TIME TO SPARE   ${formatTime(s.timeLeft)}`, 640, 312, 16, PALETTE.text, 'center', '600', 'monospace');
    text(ctx, `CLICKS   ${s.clicks}`, 640, 344, 16, PALETTE.text, 'center', '600', 'monospace');
    text(ctx, `ITEMS FOUND   ${s.itemsFound} / 5`, 640, 376, 16, PALETTE.text, 'center', '600', 'monospace');
    text(ctx, `LENS   ${s.bright ? 'SPOTLESS ★' : 'SMUDGED'}`, 640, 408, 16, s.bright ? PALETTE.good : PALETTE.textDim, 'center', '600', 'monospace');
  }
  const pulse = 0.65 + 0.35 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  text(ctx, '—  CLICK TO PLAY AGAIN  —', 640, 490, 20, PALETTE.amberBright, 'center', '700', 'monospace');
  ctx.globalAlpha = 1;
}

function drawLose(ctx, state, t) {
  // night sea, the ship on the rocks
  const night = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  night.addColorStop(0, '#0a1020');
  night.addColorStop(0.6, '#16283f');
  night.addColorStop(1, '#0a1424');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawSea(ctx, t, 420, 620, 4.1);
  drawShip(ctx, 760, 470, 1.0, false);
  ctx.fillStyle = '#5c5348';
  ctx.beginPath();
  ctx.moveTo(700, 520);
  ctx.lineTo(740, 440);
  ctx.lineTo(780, 520);
  ctx.closePath();
  ctx.moveTo(800, 520);
  ctx.lineTo(850, 460);
  ctx.lineTo(890, 520);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(8, 12, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'THE SHIP STRUCK', 640, 170, 52, '#ff8a7a', 'center', '700');
  text(ctx, 'THE ROCKS', 640, 232, 52, '#ff8a7a', 'center', '700');
  text(ctx, 'The light never came. Somewhere out in the dark, a foghorn sounds —', 640, 292, 18, PALETTE.text, 'center', '600');
  text(ctx, 'once for the ship, and once for the keeper who was not there.', 640, 320, 18, PALETTE.text, 'center', '600');
  text(ctx, 'The keeper’s journal is still on the desk. Read it. Try again, faster.', 640, 368, 15, PALETTE.textDim, 'center', '600');
  const pulse = 0.65 + 0.35 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  text(ctx, '—  CLICK TO TRY AGAIN  —', 640, 450, 20, PALETTE.amberBright, 'center', '700', 'monospace');
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ renderer

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  const stars = scatter(random, 90);
  const motes = scatter(random, 26);

  function draw(state, t, hover, focusIndex) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (state.screen === 'title') {
      drawTitle(ctx, state, t, stars);
      return;
    }
    if (state.screen === 'win') {
      drawWin(ctx, state, t);
      return;
    }
    if (state.screen === 'lose') {
      drawLose(ctx, state, t);
      return;
    }
    if (state.scene === SCENE_ROOM) drawRoom(ctx, state, t, motes);
    else if (state.scene === SCENE_LAMP) drawLampRoom(ctx, state, t);
    else drawCliff(ctx, state, t, stars);
    drawHotspotHints(ctx, state, t, hover, focusIndex);
    drawHUD(ctx, state, t);
    drawMessageBar(ctx, state);
    drawInventory(ctx, state);
    drawPopup(ctx, state);
  }

  return { draw };
}
