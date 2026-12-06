// Every tuning number, colour and piece of writing in one place. The scene is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. Gull Rock Light is a one-scene point & click
// adventure: Pip, apprentice keeper, must light the great lamp before midnight.

export const FIELD = { width: 1280, height: 720, sceneBottom: 556 };

/** The dialogue panel and the inventory strip share the bottom of the screen. */
export const DIALOGUE = { top: 556, bottom: 648 };
export const INVENTORY_BAR = { top: 648, bottom: 720 };

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

/** Midnight comes in 4 minutes of play; the clock on the wall shows it coming. */
export const MIDNIGHT_SECONDS = 240;

export const PALETTE = {
  backdrop: '#0d1526',
  wallTop: '#1d2f4d',
  wallBottom: '#16233a',
  wainscot: '#232c3d',
  floor: '#4a3220',
  floorDark: '#3a2718',
  rugOuter: '#7a2e2e',
  rugInner: '#a34a3a',
  rugRing: '#d9a441',
  skyTop: '#0a1030',
  skyMid: '#1b2a55',
  skyLow: '#3a4a7a',
  sea: '#16324a',
  seaLight: '#2a5a7a',
  moon: '#f4ead0',
  moonGlow: '#f4ead055',
  brass: '#c9922e',
  brassDark: '#8a6420',
  brassLight: '#f2c94c',
  glass: '#ffe9a8',
  lampDark: '#3a3f4a',
  wood: '#6b4423',
  woodDark: '#4e3018',
  woodLight: '#8a5a30',
  paper: '#efe3c2',
  paperDark: '#d8c69a',
  ink: '#2c2118',
  pipCoat: '#2e5a8a',
  pipScarf: '#c0392b',
  pipSkin: '#f2c9a0',
  pipHair: '#4a2f1d',
  bramCoat: '#5a4a6a',
  bramBeard: '#e8e0d0',
  bramSkin: '#e0b890',
  catOrange: '#d97b2e',
  catCream: '#f2d8a0',
  text: '#f2ead8',
  muted: '#a8b0c0',
  panel: '#1a2438',
  panelEdge: '#c9922e',
  slot: '#232f45',
  slotEdge: '#5a6a85',
  gold: '#f2c94c',
  danger: '#e5534b',
  ok: '#7ec850',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Inventory item ids, in the order their slots are drawn. */
export const ITEM_LETTER = 'letter';
export const ITEM_KEY = 'key';
export const ITEM_FLINT = 'flint';
export const ITEM_STAR = 'star';

/** Hotspot ids. */
export const HOT_LAMP = 'lamp';
export const HOT_CHEST = 'chest';
export const HOT_BRAM = 'bram';
export const HOT_WINDOW = 'window';
export const HOT_CAT = 'cat';
export const HOT_DESK = 'desk';

/** What each hotspot is called when the cursor rests on it. */
export const HOTSPOT_LABELS = {
  [HOT_LAMP]: 'The Great Lamp',
  [HOT_CHEST]: 'Bram\u2019s sea-chest',
  [HOT_BRAM]: 'Bram, the old keeper',
  [HOT_WINDOW]: 'The arched window',
  [HOT_CAT]: 'Mackerel the cat',
  [HOT_DESK]: 'Bram\u2019s desk',
};

/** The story, line by line. Pip speaks; Bram answers; the narrator notes. */
export const LINES = {
  intro: {
    speaker: 'Pip',
    text: 'The lamp is dark, and the tide waits for no one. Bram, we need light before midnight!',
  },
  lampLocked: {
    speaker: 'Pip',
    text: 'The great lamp, cold and dark. It wants a spark \u2014 and Bram keeps the flint locked away, of course.',
  },
  lampLit: {
    speaker: 'Pip',
    text: 'One good strike \u2014 the wick catches! Light climbs the glass like sunrise in a bottle.',
  },
  chestLocked: {
    speaker: 'Pip',
    text: 'Locked tight. Bram\u2019s chest, Bram\u2019s rules \u2014 and Bram is watching me like a hawk. A very sleepy hawk.',
  },
  chestNoKey: {
    speaker: 'Pip',
    text: 'The padlock grins at me. I need the brass key \u2014 the one Bram swears he never loses. Twice a week.',
  },
  chestOpen: {
    speaker: 'Bram',
    text: 'Take the flint, Pip. Take anything. Just light her.',
  },
  bramFirst: {
    speaker: 'Bram',
    text: 'Flint\u2019s in my sea-chest, boy. Key\u2019s\u2026 where did I put it? Ah \u2014 your pocket, probably. I gave it to you last Tuesday. Or was it Thursday?',
  },
  bramAfterLetter: {
    speaker: 'Bram',
    text: 'My daughter\u2019s letter\u2026 she still writes. Light the lamp, Pip \u2014 for her, and for every ship out there.',
  },
  bramIdle: {
    speaker: 'Bram',
    text: 'No dawdling, boy. The ships won\u2019t wait, and neither will midnight.',
  },
  letterGiven: {
    speaker: 'Bram',
    text: '\u201CDear Father \u2014 the mainland misses its lighthouse\u2026\u201D Oh. Oh, my girl wrote.',
  },
  windowLook: {
    speaker: 'Pip',
    text: 'Beyond the glass: black water, a white moon, and three ships waiting for our light.',
  },
  catPet: {
    speaker: 'Mackerel',
    text: 'Purrr. The cat has no opinion on lighthouses, but fully supports the warm lamp.',
  },
  deskLook: {
    speaker: 'Pip',
    text: 'Bram\u2019s logbook: \u201CDay 4,102. The sea is still wet. The lamp is still mine.\u201D',
  },
  useKeyOnChest: {
    speaker: 'Pip',
    text: 'The brass key turns like it was oiled yesterday. Inside: coils of rope, a compass that points home, and Bram\u2019s good flint.',
  },
  wrongUse: {
    speaker: 'Pip',
    text: 'That won\u2019t work here. Bram always says: the right tool, the right moment, no shortcuts.',
  },
  win: {
    speaker: 'Pip',
    text: 'She\u2019s lit! The beam sweeps the sea \u2014 and somewhere out there, a captain tips his hat to Gull Rock.',
  },
  winBram: {
    speaker: 'Bram',
    text: 'Ha! There she is. You\u2019ll make a keeper yet, Pip. Here \u2014 the Keeper\u2019s Star. You earned it.',
  },
};

/** Objective checklist lines, in order. */
export const OBJECTIVES = [
  { id: 'talk', label: 'Talk to Bram' },
  { id: 'chest', label: 'Open the sea-chest' },
  { id: 'lamp', label: 'Strike the flint' },
];

/** Where the best (fastest) win is kept between visits (this browser only). */
export const BEST_KEY = 'gull-rock-light.best-seconds';
