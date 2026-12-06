// Drawing only: the game's state and the pointer in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with
// the backdrop colour. Everything is painted shapes and canvas text: the lamp
// room is drawn, not photographed, and every line of it is this file's own.
import {
  DIALOGUE,
  FIELD,
  FONT,
  HOTSPOT_LABELS,
  INVENTORY_BAR,
  ITEM_FLINT,
  ITEM_KEY,
  ITEM_LETTER,
  ITEM_STAR,
  LINES,
  OBJECTIVES,
  PALETTE,
  UI_FONT,
} from './config.js';
import { HOTSPOT_RECTS } from './input.js';
import { ITEM_NAMES } from './state.js';

export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

/** Inventory slot geometry, in the bottom bar. */
const SLOTS = [
  { x: 104, y: 660, size: 52 },
  { x: 168, y: 660, size: 52 },
  { x: 232, y: 660, size: 52 },
  { x: 296, y: 660, size: 52 },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function star(ctx, x, y, r, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Wrap text to at most `maxLines` lines within `width`, with an ellipsis. */
function wrapText(ctx, text, width, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > width && line !== '') {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) return lines;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line !== '') lines.push(line);
  if (lines.length === maxLines && line !== '' && lines[lines.length - 1] !== line) {
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/\s+\S*$/, '')}\u2026`;
  }
  return lines;
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  // The night sky's fixed furniture, drawn once from the seed: stars, clouds,
  // and the three ships waiting for the light.
  const stars = [];
  for (let i = 0; i < 70; i += 1) {
    stars.push({ x: 440 + random() * 400, y: 35 + random() * 150, r: 0.6 + random() * 1.4, tw: random() * Math.PI * 2 });
  }
  const clouds = [];
  for (let i = 0; i < 4; i += 1) {
    clouds.push({ x: 450 + random() * 360, y: 55 + random() * 90, w: 70 + random() * 70, s: 0.2 + random() * 0.4 });
  }
  const ships = [
    { x: 480, y: 292, s: 1 },
    { x: 640, y: 305, s: 0.7 },
    { x: 770, y: 296, s: 0.85 },
  ];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  // Size the canvas to the window at once, and again whenever it changes:
  // without this the bitmap stays its 300x150 default and the scene paints
  // zoomed into one corner.
  resize();
  window.addEventListener('resize', resize);

  const fonts = new Map();
  function text(value, x, y, size, color, align = 'left', font = FONT) {
    const key = `${size}:${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  // ---- the room ----

  function drawWall() {
    const grad = ctx.createLinearGradient(0, 0, 0, 520);
    grad.addColorStop(0, PALETTE.wallTop);
    grad.addColorStop(1, PALETTE.wallBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, 520);
    // Plank seams.
    ctx.strokeStyle = '#0d152633';
    ctx.lineWidth = 2;
    for (let y = 60; y < 430; y += 62) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    // Wainscot.
    ctx.fillStyle = PALETTE.wainscot;
    ctx.fillRect(0, 430, FIELD.width, 90);
    ctx.fillStyle = '#31405c';
    ctx.fillRect(0, 430, FIELD.width, 6);
    // Floor.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, 520, FIELD.width, 36);
    ctx.fillStyle = PALETTE.floorDark;
    for (let x = 0; x < FIELD.width; x += 160) {
      ctx.fillRect(x, 520, 3, 36);
    }
    // Ceiling beams.
    ctx.fillStyle = '#101a2c';
    ctx.fillRect(0, 0, FIELD.width, 18);
    for (const x of [120, 420, 860, 1160]) {
      ctx.fillRect(x, 0, 26, 22);
    }
  }

  function drawWindow(state, time) {
    // Arched window frame.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(425, 345);
    ctx.lineTo(425, 110);
    ctx.quadraticCurveTo(425, 25, 640, 25);
    ctx.quadraticCurveTo(855, 25, 855, 110);
    ctx.lineTo(855, 345);
    ctx.closePath();
    ctx.clip();
    // Night sky.
    const sky = ctx.createLinearGradient(0, 25, 0, 345);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(425, 25, 430, 320);
    // Stars, twinkling.
    for (const s of stars) {
      const a = 0.45 + 0.45 * Math.sin(time * 1.4 + s.tw);
      ctx.fillStyle = `rgba(244, 234, 208, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Moon and its glow.
    const glow = ctx.createRadialGradient(758, 92, 8, 758, 92, 90);
    glow.addColorStop(0, PALETTE.moonGlow);
    glow.addColorStop(1, 'rgba(244, 234, 208, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(660, 0, 200, 190);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(758, 92, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9cba6';
    ctx.beginPath();
    ctx.arc(748, 84, 7, 0, Math.PI * 2);
    ctx.arc(768, 102, 5, 0, Math.PI * 2);
    ctx.fill();
    // Clouds drifting.
    ctx.fillStyle = 'rgba(120, 140, 190, 0.35)';
    for (const c of clouds) {
      const cx = 425 + ((c.x - 425 + time * c.s * 8) % 430);
      ellipse(ctx, cx, c.y, c.w / 2, 12);
      ctx.fill();
    }
    // Sea.
    ctx.fillStyle = PALETTE.sea;
    ctx.fillRect(425, 235, 430, 110);
    ctx.strokeStyle = PALETTE.seaLight;
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row += 1) {
      const y = 252 + row * 22;
      ctx.beginPath();
      for (let x = 425; x <= 855; x += 14) {
        const wave = Math.sin((x + time * 22 + row * 40) / 34) * 4;
        if (x === 425) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    // Moon road on the water.
    ctx.fillStyle = 'rgba(244, 234, 208, 0.28)';
    for (let i = 0; i < 5; i += 1) {
      const w = 60 - i * 8;
      ctx.fillRect(758 - w / 2, 240 + i * 20, w, 5);
    }
    // Three ships waiting for the light.
    for (const ship of ships) {
      ctx.fillStyle = '#0a1220';
      const bob = Math.sin(time * 0.9 + ship.x) * 2;
      const sx = ship.x;
      const sy = ship.y + bob;
      const s = ship.s;
      ctx.beginPath();
      ctx.moveTo(sx - 34 * s, sy);
      ctx.lineTo(sx + 34 * s, sy);
      ctx.lineTo(sx + 26 * s, sy + 12 * s);
      ctx.lineTo(sx - 26 * s, sy + 12 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(sx - 2 * s, sy - 30 * s, 3 * s, 30 * s);
      ctx.beginPath();
      ctx.moveTo(sx + 1 * s, sy - 30 * s);
      ctx.lineTo(sx + 24 * s, sy - 12 * s);
      ctx.lineTo(sx + 1 * s, sy - 12 * s);
      ctx.closePath();
      ctx.fill();
      // Two lit portholes: someone aboard is waiting for our light.
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(sx - 12 * s, sy - 2 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.arc(sx + 8 * s, sy - 2 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // When the lamp is lit, its beam sweeps the sea.
    if (state.lampLit) {
      const beam = ctx.createLinearGradient(640, 200, 855, 300);
      beam.addColorStop(0, 'rgba(255, 233, 168, 0.5)');
      beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(640, 180);
      ctx.lineTo(855, 250);
      ctx.lineTo(855, 330);
      ctx.lineTo(640, 240);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Mullions and frame.
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(425, 345);
    ctx.lineTo(425, 110);
    ctx.quadraticCurveTo(425, 25, 640, 25);
    ctx.quadraticCurveTo(855, 25, 855, 110);
    ctx.lineTo(855, 345);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(640, 25);
    ctx.lineTo(640, 345);
    ctx.moveTo(425, 185);
    ctx.lineTo(855, 185);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(415, 340, 450, 14);
  }

  function drawRug() {
    ctx.fillStyle = PALETTE.rugOuter;
    ellipse(ctx, 620, 522, 260, 26);
    ctx.fill();
    ctx.fillStyle = PALETTE.rugInner;
    ellipse(ctx, 620, 522, 210, 20);
    ctx.fill();
    ctx.strokeStyle = PALETTE.rugRing;
    ctx.lineWidth = 3;
    ellipse(ctx, 620, 522, 235, 23);
    ctx.stroke();
    ellipse(ctx, 620, 522, 150, 14);
    ctx.stroke();
  }

  function drawDesk() {
    // Wooden desk with Bram's logbook, letters, ink and quill.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(55, 420, 310, 14);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(55, 392, 310, 30);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(55, 392, 310, 5);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(70, 434, 14, 86);
    ctx.fillRect(336, 434, 14, 86);
    // Scattered letters.
    ctx.fillStyle = PALETTE.paper;
    ctx.save();
    ctx.translate(120, 372);
    ctx.rotate(-0.08);
    ctx.fillRect(0, 0, 66, 44);
    ctx.restore();
    ctx.save();
    ctx.translate(200, 366);
    ctx.rotate(0.1);
    ctx.fillRect(0, 0, 66, 44);
    ctx.restore();
    ctx.strokeStyle = '#8a7a55';
    ctx.lineWidth = 1.5;
    for (const [lx, ly] of [[132, 386], [132, 396], [212, 380], [212, 390]]) {
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 42, ly);
      ctx.stroke();
    }
    // Ink pot and quill.
    ctx.fillStyle = '#1a1a26';
    ctx.beginPath();
    ctx.arc(300, 380, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.paper;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(312, 372);
    ctx.quadraticCurveTo(330, 350, 326, 332);
    ctx.stroke();
    // The logbook, open.
    ctx.fillStyle = '#7a2e2e';
    ctx.fillRect(140, 400, 110, 22);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(146, 403, 48, 16);
    ctx.fillRect(198, 403, 46, 16);
  }

  function drawChest(state) {
    const open = state.chestOpen;
    // Body.
    ctx.fillStyle = PALETTE.woodDark;
    roundRect(ctx, 80, 452, 230, 82, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.wood;
    roundRect(ctx, 86, 458, 218, 70, 6);
    ctx.fill();
    // Brass bands.
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(108, 452, 14, 82);
    ctx.fillRect(268, 452, 14, 82);
    // Lid: closed, or swung open and leaning back on its hinges.
    if (open) {
      ctx.save();
      ctx.translate(86, 458);
      ctx.rotate(-0.45);
      ctx.fillStyle = PALETTE.wood;
      roundRect(ctx, 0, -34, 218, 34, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(22, -34, 14, 34);
      ctx.fillRect(182, -34, 14, 34);
      ctx.restore();
      // Warm glow from inside, and the flint still nestled there.
      const glow = ctx.createRadialGradient(195, 452, 4, 195, 452, 90);
      glow.addColorStop(0, 'rgba(242, 201, 76, 0.55)');
      glow.addColorStop(1, 'rgba(242, 201, 76, 0)');
      ctx.fillStyle = glow;
      ellipse(ctx, 195, 452, 90, 40);
      ctx.fill();
      ctx.fillStyle = '#5a5a66';
      ctx.beginPath();
      ctx.moveTo(150, 452);
      ctx.lineTo(168, 440);
      ctx.lineTo(182, 452);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2c94c';
      star(ctx, 168, 436, 7);
      ctx.fill();
      // Rope and compass.
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(240, 448, 14, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = PALETTE.woodLight;
      roundRect(ctx, 86, 428, 218, 34, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(108, 428, 14, 34);
      ctx.fillRect(268, 428, 14, 34);
      // Padlock.
      ctx.fillStyle = PALETTE.brassDark;
      roundRect(ctx, 182, 452, 26, 26, 4);
      ctx.fill();
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(195, 452, 10, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#1a1a26';
      ctx.beginPath();
      ctx.arc(195, 464, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rope coil and buoy beside the chest.
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(340, 510, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(340, 510, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawLamp(state, time) {
    const lit = state.lampLit;
    // Pedestal.
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(598, 428, 94, 18);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(624, 360, 42, 70);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(612, 352, 66, 12);
    // The glow, when lit, spills over the whole room.
    if (lit) {
      const halo = ctx.createRadialGradient(645, 260, 20, 645, 260, 320);
      halo.addColorStop(0, 'rgba(255, 233, 168, 0.5)');
      halo.addColorStop(1, 'rgba(255, 233, 168, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(320, 0, 650, 520);
    }
    // Glass lens: brass ribs over glowing (or dark) glass. Unlit, the glass
    // is a cool blue-grey with a moonlit shine and the dark burner inside, so
    // it reads as a lamp waiting for a spark — never a grey slab.
    if (lit) {
      const glass = ctx.createLinearGradient(575, 150, 705, 330);
      glass.addColorStop(0, '#fff3c4');
      glass.addColorStop(0.5, PALETTE.glass);
      glass.addColorStop(1, '#e8a83e');
      ctx.fillStyle = glass;
    } else {
      const glass = ctx.createLinearGradient(585, 150, 705, 330);
      glass.addColorStop(0, '#5a6a86');
      glass.addColorStop(0.5, '#3a455c');
      glass.addColorStop(1, '#232c40');
      ctx.fillStyle = glass;
    }
    ctx.beginPath();
    ctx.moveTo(585, 330);
    ctx.lineTo(585, 190);
    ctx.quadraticCurveTo(585, 150, 645, 150);
    ctx.quadraticCurveTo(705, 150, 705, 190);
    ctx.lineTo(705, 330);
    ctx.closePath();
    ctx.fill();
    if (!lit) {
      // Moonlight shine across the glass.
      ctx.fillStyle = 'rgba(220, 230, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(600, 330);
      ctx.lineTo(640, 160);
      ctx.lineTo(662, 160);
      ctx.lineTo(622, 330);
      ctx.closePath();
      ctx.fill();
      // The dark burner and wick, waiting.
      ctx.fillStyle = '#1a1a26';
      ctx.fillRect(628, 292, 34, 38);
      ctx.fillStyle = '#2e2e3a';
      ctx.beginPath();
      ctx.arc(645, 292, 12, Math.PI, 0);
      ctx.fill();
    }
    // Fresnel ribs.
    ctx.strokeStyle = lit ? 'rgba(138, 100, 32, 0.65)' : 'rgba(200, 200, 210, 0.25)';
    ctx.lineWidth = 3;
    for (const y of [185, 220, 255, 290]) {
      ctx.beginPath();
      ctx.moveTo(586, y);
      ctx.lineTo(704, y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(645, 150);
    ctx.lineTo(645, 330);
    ctx.stroke();
    // Brass cap and finial.
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(575, 152);
    ctx.quadraticCurveTo(645, 118, 715, 152);
    ctx.lineTo(705, 152);
    ctx.quadraticCurveTo(645, 128, 585, 152);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.brassLight;
    ctx.beginPath();
    ctx.arc(645, 128, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(575, 330, 140, 14);
    // The wick flame, dancing when lit.
    if (lit) {
      const flick = Math.sin(time * 9) * 3;
      ctx.fillStyle = '#ffdf6b';
      ctx.beginPath();
      ctx.ellipse(645, 252 + flick, 16, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8dd';
      ctx.beginPath();
      ctx.ellipse(645, 258 + flick, 8, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPip(state, time, hoverHotspot) {
    // Pip stands by the lamp, facing it; his scarf flutters.
    const bob = Math.sin(time * 2) * 1.5;
    const x = 448;
    const y = 348 + bob;
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ellipse(ctx, x + 22, 534, 34, 7);
    ctx.fill();
    // Boots and legs.
    ctx.fillStyle = '#232c3d';
    ctx.fillRect(x + 8, 496, 12, 34);
    ctx.fillRect(x + 26, 496, 12, 34);
    ctx.fillStyle = '#1a1a26';
    ctx.fillRect(x + 4, 524, 18, 10);
    ctx.fillRect(x + 24, 524, 18, 10);
    // Coat.
    ctx.fillStyle = PALETTE.pipCoat;
    ctx.beginPath();
    ctx.moveTo(x, 500);
    ctx.lineTo(x + 4, 420);
    ctx.quadraticCurveTo(x + 22, 408, x + 42, 420);
    ctx.lineTo(x + 46, 500);
    ctx.closePath();
    ctx.fill();
    // Buttons.
    ctx.fillStyle = PALETTE.brassLight;
    for (const by of [440, 462, 484]) {
      ctx.beginPath();
      ctx.arc(x + 23, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Arm: points toward the hovered hotspot, else rests.
    ctx.strokeStyle = PALETTE.pipCoat;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 40, 440);
    if (hoverHotspot === 'lamp') ctx.lineTo(x + 96, 420);
    else if (hoverHotspot === 'bram') ctx.lineTo(x + 120, 452);
    else if (hoverHotspot === 'chest') ctx.lineTo(x + 10, 478);
    else ctx.lineTo(x + 44, 486);
    ctx.stroke();
    // Head.
    ctx.fillStyle = PALETTE.pipSkin;
    ctx.beginPath();
    ctx.arc(x + 23, 388, 24, 0, Math.PI * 2);
    ctx.fill();
    // Hair tuft.
    ctx.fillStyle = PALETTE.pipHair;
    ctx.beginPath();
    ctx.moveTo(x - 1, 384);
    ctx.quadraticCurveTo(x + 8, 356, x + 26, 362);
    ctx.quadraticCurveTo(x + 40, 358, x + 46, 372);
    ctx.quadraticCurveTo(x + 30, 366, x + 22, 370);
    ctx.closePath();
    ctx.fill();
    // Eyes: big, looking toward the lamp.
    ctx.fillStyle = '#1a1a26';
    ctx.beginPath();
    ctx.arc(x + 30, 388, 3.4, 0, Math.PI * 2);
    ctx.arc(x + 42, 388, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // Scarf, fluttering in the sea breeze.
    const flutter = Math.sin(time * 3.2) * 5;
    ctx.fillStyle = PALETTE.pipScarf;
    ctx.beginPath();
    ctx.moveTo(x + 2, 410);
    ctx.quadraticCurveTo(x - 18, 416 + flutter, x - 30, 428 + flutter);
    ctx.lineTo(x - 22, 438 + flutter);
    ctx.quadraticCurveTo(x - 6, 428, x + 6, 422);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + 2, 408, 44, 10);
  }

  function drawBram(state, time) {
    const x = 1010;
    // Armchair.
    ctx.fillStyle = '#5a2e2e';
    roundRect(ctx, x - 70, 330, 210, 200, 24);
    ctx.fill();
    ctx.fillStyle = '#6e3838';
    roundRect(ctx, x - 58, 342, 186, 90, 18);
    ctx.fill();
    ctx.fillStyle = '#5a2e2e';
    roundRect(ctx, x - 78, 400, 26, 110, 12);
    ctx.fill();
    roundRect(ctx, x + 112, 400, 26, 110, 12);
    ctx.fill();
    // Blanket over the knees, draped with a wavy hem.
    ctx.fillStyle = '#3a5a3a';
    ctx.beginPath();
    ctx.moveTo(x - 52, 460);
    ctx.lineTo(x + 112, 460);
    ctx.lineTo(x + 108, 522);
    ctx.quadraticCurveTo(x + 60, 534, x + 30, 524);
    ctx.quadraticCurveTo(x - 6, 534, x - 48, 522);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2c4630';
    ctx.lineWidth = 2;
    for (const by of [480, 500]) {
      ctx.beginPath();
      ctx.moveTo(x - 48, by);
      ctx.quadraticCurveTo(x + 30, by + 6, x + 106, by);
      ctx.stroke();
    }
    // Body and coat.
    ctx.fillStyle = PALETTE.bramCoat;
    ctx.beginPath();
    ctx.moveTo(x - 6, 470);
    ctx.lineTo(x, 400);
    ctx.quadraticCurveTo(x + 30, 388, x + 62, 400);
    ctx.lineTo(x + 66, 470);
    ctx.closePath();
    ctx.fill();
    // Arms resting on the chair arms.
    ctx.strokeStyle = PALETTE.bramCoat;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 2, 420);
    ctx.lineTo(x - 52, 452);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 58, 420);
    ctx.lineTo(x + 116, 448);
    ctx.stroke();
    // Head, then the great white beard flowing down over his coat.
    ctx.fillStyle = PALETTE.bramSkin;
    ctx.beginPath();
    ctx.arc(x + 30, 366, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.bramBeard;
    ctx.beginPath();
    ctx.moveTo(x + 6, 374);
    ctx.quadraticCurveTo(x + 2, 430, x + 18, 452);
    ctx.quadraticCurveTo(x + 30, 460, x + 42, 452);
    ctx.quadraticCurveTo(x + 58, 430, x + 54, 374);
    ctx.quadraticCurveTo(x + 30, 392, x + 6, 374);
    ctx.closePath();
    ctx.fill();
    // A flat cap with a brim, pulled low.
    ctx.fillStyle = '#2e5a3a';
    ctx.beginPath();
    ctx.moveTo(x + 2, 352);
    ctx.quadraticCurveTo(x + 30, 326, x + 58, 352);
    ctx.lineTo(x + 58, 346);
    ctx.quadraticCurveTo(x + 30, 322, x + 2, 346);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + 52, 344, 20, 7);
    ctx.fillStyle = '#24452c';
    ctx.fillRect(x + 2, 348, 56, 5);
    // Eyes: half-closed when sleepy, wide after the letter.
    const open = state.letterGiven ? 4.5 : 2.2;
    ctx.fillStyle = '#1a1a26';
    ctx.beginPath();
    ctx.arc(x + 20, 362, open, 0, Math.PI * 2);
    ctx.arc(x + 40, 362, open, 0, Math.PI * 2);
    ctx.fill();
    // Pipe smoke, curling.
    const smoke = (Math.sin(time * 0.8) + 1) / 2;
    ctx.strokeStyle = `rgba(220, 220, 220, ${0.25 + smoke * 0.2})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 62, 356);
    ctx.quadraticCurveTo(x + 74, 330 - smoke * 8, x + 66, 308 - smoke * 10);
    ctx.stroke();
    // His hand rests on the chair arm; a letter in it after Pip gives it.
    ctx.fillStyle = PALETTE.bramSkin;
    ctx.beginPath();
    ctx.arc(x + 118, 452, 10, 0, Math.PI * 2);
    ctx.fill();
    if (state.letterGiven) {
      ctx.fillStyle = PALETTE.paper;
      ctx.save();
      ctx.translate(x + 100, 428);
      ctx.rotate(-0.3);
      ctx.fillRect(0, 0, 34, 22);
      ctx.restore();
    }
  }

  function drawCat(state, time) {
    // Mackerel, curled on the rug, tail flicking.
    const x = 620;
    const y = 516;
    const flick = Math.sin(time * 1.6) * 6;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ellipse(ctx, x, y + 12, 52, 8);
    ctx.fill();
    // Tail.
    ctx.strokeStyle = PALETTE.catOrange;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 44, y + 4);
    ctx.quadraticCurveTo(x - 62, y - 6, x - 52, y - 18 + flick);
    ctx.stroke();
    // Body, curled.
    ctx.fillStyle = PALETTE.catOrange;
    ellipse(ctx, x, y, 48, 20);
    ctx.fill();
    // Stripes.
    ctx.strokeStyle = '#a34d12';
    ctx.lineWidth = 3;
    for (const sx of [-24, -8, 8, 24]) {
      ctx.beginPath();
      ctx.moveTo(x + sx, y - 16);
      ctx.lineTo(x + sx, y + 6);
      ctx.stroke();
    }
    // Head with ears, eyes closed in a nap.
    ctx.fillStyle = PALETTE.catOrange;
    ctx.beginPath();
    ctx.arc(x + 42, y - 8, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 30, y - 18);
    ctx.lineTo(x + 34, y - 30);
    ctx.lineTo(x + 40, y - 20);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 46, y - 20);
    ctx.lineTo(x + 52, y - 30);
    ctx.lineTo(x + 56, y - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.catCream;
    ellipse(ctx, x + 44, y - 2, 9, 6);
    ctx.fill();
    ctx.strokeStyle = '#1a1a26';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 38, y - 10);
    ctx.quadraticCurveTo(x + 42, y - 8, x + 46, y - 10);
    ctx.stroke();
    // A content "Z" when petted recently.
    if (state.pets > 0) {
      text('z', x + 66, y - 26, 20, PALETTE.muted, 'left', UI_FONT);
      text('z', x + 78, y - 40, 15, PALETTE.muted, 'left', UI_FONT);
    }
  }

  function drawClock(state) {
    // The wall clock, ticking toward midnight.
    const x = 180;
    const y = 82;
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.arc(x, y, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.paper;
    ctx.beginPath();
    ctx.arc(x, y, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(x + Math.sin(a) * 32, y - Math.cos(a) * 32);
      ctx.lineTo(x + Math.sin(a) * 36, y - Math.cos(a) * 36);
      ctx.stroke();
    }
    // 11:47, and the minute hand creeps as the game runs.
    const minutes = 47 + state.elapsed / 60;
    const hourA = ((11 + minutes / 60) / 12) * Math.PI * 2;
    const minA = (minutes / 60) * Math.PI * 2;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(hourA) * 20, y - Math.cos(hourA) * 20);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(minA) * 30, y - Math.cos(minA) * 30);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    text('XII', x, y - 24, 10, PALETTE.ink, 'center', UI_FONT);
  }

  function drawPicture() {
    // A framed painting of a ship in a storm, and a coiled rope below it.
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(1062, 62, 128, 96);
    ctx.fillStyle = '#274b63';
    ctx.fillRect(1070, 70, 112, 80);
    ctx.fillStyle = PALETTE.paper;
    ctx.beginPath();
    ctx.arc(1150, 88, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a1220';
    ctx.beginPath();
    ctx.moveTo(1082, 138);
    ctx.lineTo(1150, 138);
    ctx.lineTo(1140, 146);
    ctx.lineTo(1092, 146);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(1112, 108, 3, 30);
  }

  // ---- hotspot glow, cursor and particles ----

  function drawHotspotGlow(state, hover, time) {
    // Hotspots read as usable through a soft golden glow and one pulsing
    // sparkle each — never a box: boxes make a painted room look debugged.
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
    for (const rect of HOTSPOT_RECTS) {
      const isHover = hover === rect.id;
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;
      const radius = Math.max(rect.w, rect.h) * 0.75;
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
      const alpha = isHover ? 0.34 : 0.1 + pulse * 0.06;
      glow.addColorStop(0, `rgba(242, 201, 76, ${alpha.toFixed(2)})`);
      glow.addColorStop(1, 'rgba(242, 201, 76, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      // A small sparkle that marks the spot as usable, even unhovered.
      const sx = rect.x + rect.w - 14;
      const sy = rect.y + 4;
      const sa = 0.55 + pulse * 0.4;
      ctx.fillStyle = `rgba(242, 201, 76, ${sa.toFixed(2)})`;
      star(ctx, sx, sy, isHover ? 9 : 6);
      ctx.fill();
      if (isHover) {
        const label = HOTSPOT_LABELS[rect.id];
        ctx.font = `600 17px ${UI_FONT}`;
        const w = ctx.measureText(label).width + 24;
        const lx = Math.max(8, Math.min(FIELD.width - w - 8, rect.x + rect.w / 2 - w / 2));
        const ly = Math.max(24, rect.y - 36);
        ctx.fillStyle = 'rgba(13, 21, 38, 0.92)';
        roundRect(ctx, lx, ly, w, 28, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.brass;
        ctx.lineWidth = 1.5;
        roundRect(ctx, lx, ly, w, 28, 8);
        ctx.stroke();
        text(label, lx + w / 2, ly + 20, 17, PALETTE.text, 'center', UI_FONT);
      }
    }
  }

  /** Flint sparks, frozen mid-flight for the lamp screenshot. */
  function drawSparks(time) {
    const cx = 645;
    const cy = 300;
    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * Math.PI * 2 + 0.4;
      const dist = 18 + ((i * 37) % 46);
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist * 0.7 - ((i * 13) % 20);
      const fade = 1 - dist / 70;
      ctx.fillStyle = `rgba(255, 220, 110, ${Math.max(0.15, fade).toFixed(2)})`;
      star(ctx, px, py, 4 + (i % 3));
      ctx.fill();
    }
  }

  // ---- item icons ----

  function drawItemIcon(item, x, y, size) {
    const s = size / 56;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (item === ITEM_LETTER) {
      ctx.fillStyle = PALETTE.paper;
      roundRect(ctx, 6, 12, 44, 32, 3);
      ctx.fill();
      ctx.strokeStyle = '#8a7a55';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, 14);
      ctx.lineTo(28, 32);
      ctx.lineTo(50, 14);
      ctx.stroke();
      ctx.fillStyle = '#7a2e2e';
      ctx.beginPath();
      ctx.arc(28, 30, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.brassLight;
      ctx.beginPath();
      ctx.arc(28, 30, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (item === ITEM_KEY) {
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.fillStyle = PALETTE.brass;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(18, 20, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(26, 28);
      ctx.lineTo(46, 48);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(38, 40);
      ctx.lineTo(46, 34);
      ctx.moveTo(43, 45);
      ctx.lineTo(50, 39);
      ctx.stroke();
    } else if (item === ITEM_FLINT) {
      ctx.fillStyle = '#6a6a76';
      ctx.beginPath();
      ctx.moveTo(10, 42);
      ctx.lineTo(20, 16);
      ctx.lineTo(38, 12);
      ctx.lineTo(48, 34);
      ctx.lineTo(36, 46);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a8a96';
      ctx.beginPath();
      ctx.moveTo(20, 16);
      ctx.lineTo(38, 12);
      ctx.lineTo(34, 26);
      ctx.lineTo(24, 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.gold;
      star(ctx, 44, 16, 8);
      ctx.fill();
    } else if (item === ITEM_STAR) {
      ctx.fillStyle = PALETTE.gold;
      star(ctx, 28, 26, 20);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      star(ctx, 28, 26, 9);
      ctx.fill();
      ctx.fillStyle = '#7a2e2e';
      ctx.beginPath();
      ctx.arc(28, 26, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- dialogue, inventory, objectives, win ----

  function drawDialogue(state) {
    const { top, bottom } = DIALOGUE;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, top, FIELD.width, bottom - top);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, top, FIELD.width, 3);
    // Parchment card.
    ctx.fillStyle = PALETTE.paper;
    roundRect(ctx, 24, top + 12, FIELD.width - 48, bottom - top - 24, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    roundRect(ctx, 24, top + 12, FIELD.width - 48, bottom - top - 24, 10);
    ctx.stroke();
    const line = state.dialogue;
    text(line.speaker, 48, top + 38, 19, '#7a2e2e', 'left', UI_FONT);
    ctx.font = `italic 22px ${FONT}`;
    const lines = wrapText(ctx, `\u201C${line.text}\u201D`, FIELD.width - 120, 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    lines.forEach((l, i) => ctx.fillText(l, 48, top + 66 + i * 28));
  }

  function drawInventory(state) {
    const { top, bottom } = INVENTORY_BAR;
    ctx.fillStyle = '#101a2c';
    ctx.fillRect(0, top, FIELD.width, bottom - top);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, top, FIELD.width, 2);
    text('Satchel', 24, top + 40, 15, PALETTE.muted, 'left', UI_FONT);
    SLOTS.forEach((slot, i) => {
      const item = state.inventory[i] ?? null;
      const selected = item !== null && state.selected === item;
      ctx.fillStyle = selected ? '#3a2f14' : PALETTE.slot;
      roundRect(ctx, slot.x, slot.y, slot.size, slot.size, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.slotEdge;
      ctx.lineWidth = selected ? 3 : 1.5;
      roundRect(ctx, slot.x, slot.y, slot.size, slot.size, 8);
      ctx.stroke();
      if (item !== null) {
        drawItemIcon(item, slot.x, slot.y, slot.size);
        text(String(i + 1), slot.x + 7, slot.y + 15, 11, PALETTE.muted, 'left', UI_FONT);
      } else {
        text('\u00B7', slot.x + slot.size / 2, slot.y + 34, 20, PALETTE.slotEdge, 'center', UI_FONT);
      }
    });
    // What Pip is holding, named in words beside the slots.
    const holding = state.selected ? ITEM_NAMES[state.selected] : null;
    text(
      holding ? `Holding: ${holding}` : 'Holding: nothing \u2014 click an item, then a hotspot',
      372,
      top + 40,
      15,
      holding ? PALETTE.gold : PALETTE.muted,
      'left',
      UI_FONT,
    );
    // Objective checklist, right side.
    const done = state.won ? { talk: true, chest: true, lamp: true } : null;
    const checks = done ?? { talk: state.talked, chest: state.chestOpen, lamp: state.lampLit };
    text('Light the lamp before midnight', 760, top + 26, 16, PALETTE.text, 'left', UI_FONT);
    OBJECTIVES.forEach((obj, i) => {
      const isDone = checks[obj.id];
      const x = 760 + i * 180;
      ctx.fillStyle = isDone ? PALETTE.ok : PALETTE.muted;
      ctx.beginPath();
      ctx.arc(x + 8, top + 48, 8, 0, Math.PI * 2);
      ctx.fill();
      if (isDone) {
        ctx.strokeStyle = '#101a2c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 3, top + 48);
        ctx.lineTo(x + 7, top + 52);
        ctx.lineTo(x + 14, top + 43);
        ctx.stroke();
      }
      text(obj.label, x + 22, top + 54, 15, isDone ? PALETTE.text : PALETTE.muted, 'left', UI_FONT);
    });
    // Sound and help hints, far right.
    text('M sound \u00B7 H help', 1272, top + 26, 13, PALETTE.muted, 'right', UI_FONT);
  }

  function drawWinBanner(state) {
    if (!state.won) return;
    // A compact card at the top-left: the lamp, the window and Bram all stay
    // visible beside it, and the room is only lightly dimmed so the lit lamp
    // still glows through.
    const slide = Math.min(1, state.winTime * 2);
    const y = 56 - (1 - slide) * 40;
    ctx.fillStyle = 'rgba(13, 21, 38, 0.25)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneBottom);
    ctx.fillStyle = PALETTE.paper;
    roundRect(ctx, 56, y, 500, 168, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 3;
    roundRect(ctx, 56, y, 500, 168, 16);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    star(ctx, 100, y + 44, 24);
    ctx.fill();
    text('THE LAMP IS LIT', 136, y + 56, 32, '#7a2e2e', 'left');
    text('Gull Rock shines again \u2014 the ships are coming home.', 136, y + 88, 18, PALETTE.ink, 'left');
    const secs = Math.round(state.elapsed);
    text(`Lit in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}  \u00B7  Click anywhere to play again`, 136, y + 122, 16, '#5a4a3a', 'left', UI_FONT);
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(13, 21, 38, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneBottom);
    ctx.fillStyle = PALETTE.paper;
    roundRect(ctx, 390, 130, 500, 300, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 3;
    roundRect(ctx, 390, 130, 500, 300, 16);
    ctx.stroke();
    text('How to play', 640, 180, 30, '#7a2e2e', 'center');
    const lines = [
      'Click things to look at them, talk, or pick them up.',
      'Click a satchel item (or press 1-4) to hold it,',
      'then click something else to use it there.',
      '',
      'Bram remembers what you do \u2014 and so does Mackerel.',
      'Light the great lamp before the clock strikes twelve.',
    ];
    lines.forEach((l, i) => text(l, 640, 220 + i * 30, 19, PALETTE.ink, 'center'));
    text('H or Esc to close', 640, 410, 16, PALETTE.muted, 'center', UI_FONT);
  }

  /** Paint one frame: the room, its people, the panels, and the win banner. */
  function draw(state, screen, hover, pointer, time, showHelp, showSparks) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawWall();
    drawWindow(state, time);
    drawRug();
    drawDesk();
    drawChest(state);
    drawLamp(state, time);
    drawPip(state, time, hover);
    drawBram(state, time);
    drawCat(state, time);
    drawClock(state);
    drawPicture();
    if (showSparks) drawSparks(time);
    drawHotspotGlow(state, hover, time);
    drawDialogue(state);
    drawInventory(state);
    if (screen === SCREEN_WIN) drawWinBanner(state);
    if (showHelp) drawHelp();
    // The held item follows the pointer.
    if (pointer.inside && state.selected) {
      drawItemIcon(state.selected, pointer.x - 16, pointer.y - 40, 32);
    }
  }

  return { draw, resize, slots: SLOTS };
}
