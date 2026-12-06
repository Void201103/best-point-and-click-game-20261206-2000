// Keyboard and pointer input. Clicks are queued as one-shot events and taken
// once by the loop, so a click between two frames is never lost and never
// counted twice. Hover is tracked live for the cursor and the hotspot labels.
import { FIELD } from './config.js';

export const ACTION_MUTE = 1;
export const ACTION_HELP = 2;
export const ACTION_CYCLE = 4;

/** Hotspot hit boxes in logical field coordinates, front to back. */
export const HOTSPOT_RECTS = [
  { id: 'lamp', x: 560, y: 110, w: 170, h: 320 },
  { id: 'chest', x: 80, y: 420, w: 230, h: 115 },
  { id: 'bram', x: 950, y: 270, w: 270, h: 270 },
  { id: 'cat', x: 545, y: 490, w: 150, h: 55 },
  { id: 'desk', x: 55, y: 330, w: 310, h: 105 },
  { id: 'window', x: 425, y: 25, w: 430, h: 320 },
];

export function hotspotAt(x, y) {
  for (const rect of HOTSPOT_RECTS) {
    if (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) return rect.id;
  }
  return null;
}

export function hotspotCenter(id) {
  const rect = HOTSPOT_RECTS.find((r) => r.id === id);
  if (!rect) return null;
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

const SLOT_KEYS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4']);

export function createInput(canvas, view) {
  let hover = null;
  let pointer = { x: 0, y: 0, inside: false };
  let clicks = [];
  let actions = 0;
  let slotPressed = 0;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer = { x: p.x, y: p.y, inside: true };
    hover = hotspotAt(p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = { x: 0, y: 0, inside: false };
    hover = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    clicks.push({ x: p.x, y: p.y, hotspot: hotspotAt(p.x, p.y) });
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (SLOT_KEYS.has(event.code)) {
      slotPressed = Number(event.code.slice(-1));
      event.preventDefault();
    } else if (event.code === 'KeyM') {
      actions |= ACTION_MUTE;
      event.preventDefault();
    } else if (event.code === 'KeyH') {
      actions |= ACTION_HELP;
      event.preventDefault();
    } else if (event.code === 'Tab') {
      actions |= ACTION_CYCLE;
      event.preventDefault();
    } else if (event.code === 'Escape') {
      slotPressed = -1;
      event.preventDefault();
    }
  });

  return {
    /** The hotspot under the pointer, or null. */
    get hover() {
      return hover;
    },
    /** The pointer in logical coordinates, for the cursor item. */
    get pointer() {
      return pointer;
    },
    /** The clicks since the last call, each with its hotspot. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
    /** One-shot keyboard actions since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The inventory slot number pressed (1-4), -1 for Escape, else 0. */
    takeSlot() {
      const taken = slotPressed;
      slotPressed = 0;
      return taken;
    },
  };
}
