// The game's rules and state, with no drawing and no browser in it: Pip's
// inventory, Bram's memory, the chest, the lamp, the dialogue and the win.
// Every click goes through act(), which returns what happened as events, so the
// caller can play sounds and announce without the state knowing about them.
import {
  HOT_BRAM,
  HOT_CAT,
  HOT_CHEST,
  HOT_DESK,
  HOT_LAMP,
  HOT_WINDOW,
  ITEM_FLINT,
  ITEM_KEY,
  ITEM_LETTER,
  ITEM_STAR,
  LINES,
  MIDNIGHT_SECONDS,
} from './config.js';

export const EVENT_DIALOGUE = 1;
export const EVENT_TAKE = 2;
export const EVENT_USE = 4;
export const EVENT_WIN = 8;
export const EVENT_PURR = 16;
export const EVENT_WRONG = 32;

/** Inventory items, in slot order, with the name the strip shows. */
export const ITEM_NAMES = {
  [ITEM_LETTER]: 'Moon Letter',
  [ITEM_KEY]: 'Brass Key',
  [ITEM_FLINT]: 'Flint Striker',
  [ITEM_STAR]: 'Keeper\u2019s Star',
};

export function createGame() {
  const state = {
    /** Seconds of play since the scene opened. */
    elapsed: 0,
    /** What Pip carries, item ids in slot order. */
    inventory: [ITEM_LETTER, ITEM_KEY],
    /** The selected item, or null. */
    selected: null,
    /** Bram remembers: talked once, letter given, chest opened, lamp lit. */
    talked: false,
    letterGiven: false,
    chestOpen: false,
    lampLit: false,
    won: false,
    /** The line the dialogue panel shows. */
    dialogue: LINES.intro,
    /** How many times Mackerel has been petted (the cat keeps count). */
    pets: 0,
    /** Seconds the win banner has been up. */
    winTime: 0,
  };

  function setDialogue(line) {
    state.dialogue = line;
  }

  function has(item) {
    return state.inventory.includes(item);
  }

  function give(item) {
    if (!has(item)) state.inventory.push(item);
  }

  function take(item) {
    const index = state.inventory.indexOf(item);
    if (index >= 0) state.inventory.splice(index, 1);
    if (state.selected === item) state.selected = null;
  }

  /** Which objectives are done, for the checklist. */
  function objectives() {
    return {
      talk: state.talked,
      chest: state.chestOpen,
      lamp: state.lampLit,
    };
  }

  function win() {
    state.lampLit = true;
    state.won = true;
    state.winTime = 0;
    give(ITEM_STAR);
    setDialogue(LINES.win);
    return EVENT_WIN | EVENT_DIALOGUE;
  }

  /**
   * Look at a hotspot (a plain click with nothing selected). Returns events.
   */
  function look(hotspot) {
    switch (hotspot) {
      case HOT_LAMP:
        setDialogue(state.lampLit ? LINES.lampLit : LINES.lampLocked);
        return EVENT_DIALOGUE;
      case HOT_CHEST:
        if (state.chestOpen) {
          setDialogue(LINES.chestOpen);
          return EVENT_DIALOGUE;
        }
        setDialogue(has(ITEM_KEY) ? LINES.chestNoKey : LINES.chestLocked);
        return EVENT_DIALOGUE;
      case HOT_BRAM: {
        if (!state.talked) {
          state.talked = true;
          setDialogue(LINES.bramFirst);
        } else if (state.letterGiven) {
          setDialogue(LINES.bramAfterLetter);
        } else {
          setDialogue(LINES.bramIdle);
        }
        return EVENT_DIALOGUE;
      }
      case HOT_WINDOW:
        setDialogue(LINES.windowLook);
        return EVENT_DIALOGUE;
      case HOT_CAT:
        state.pets += 1;
        setDialogue(LINES.catPet);
        return EVENT_DIALOGUE | EVENT_PURR;
      case HOT_DESK:
        setDialogue(LINES.deskLook);
        return EVENT_DIALOGUE;
      default:
        return 0;
    }
  }

  /**
   * Use the selected inventory item on a hotspot. The puzzle chain, in story
   * order: the letter softens Bram, the key opens his chest, the flint lights
   * the lamp. Anything else is a gentle refusal, never a dead end.
   */
  function useOn(item, hotspot) {
    if (item === ITEM_LETTER && hotspot === HOT_BRAM) {
      if (state.letterGiven) {
        setDialogue(LINES.bramAfterLetter);
        return EVENT_DIALOGUE;
      }
      state.letterGiven = true;
      state.talked = true;
      take(ITEM_LETTER);
      setDialogue(LINES.letterGiven);
      return EVENT_DIALOGUE | EVENT_TAKE;
    }
    if (item === ITEM_KEY && hotspot === HOT_CHEST) {
      if (state.chestOpen) {
        setDialogue(LINES.chestOpen);
        return EVENT_DIALOGUE;
      }
      if (!state.letterGiven) {
        // Bram guards his chest until the letter has softened him.
        setDialogue(LINES.chestLocked);
        return EVENT_DIALOGUE | EVENT_WRONG;
      }
      state.chestOpen = true;
      give(ITEM_FLINT);
      setDialogue(LINES.useKeyOnChest);
      return EVENT_DIALOGUE | EVENT_USE;
    }
    if (item === ITEM_FLINT && hotspot === HOT_LAMP) {
      if (state.lampLit) {
        setDialogue(LINES.lampLit);
        return EVENT_DIALOGUE;
      }
      if (!state.chestOpen) {
        setDialogue(LINES.wrongUse);
        return EVENT_DIALOGUE | EVENT_WRONG;
      }
      return win();
    }
    if (item === ITEM_STAR && hotspot === HOT_BRAM) {
      setDialogue(LINES.bramAfterLetter);
      return EVENT_DIALOGUE;
    }
    setDialogue(LINES.wrongUse);
    return EVENT_DIALOGUE | EVENT_WRONG;
  }

  /**
   * One fixed step: the clock ticks toward midnight and the win banner ages.
   * Nothing here can soft-lock the game: midnight only dims the room, the
   * puzzle stays solvable.
   */
  function step(dt) {
    state.elapsed += dt;
    if (state.won) state.winTime += dt;
  }

  /** Minutes left before midnight, for the wall clock. */
  function minutesLeft() {
    return Math.max(0, (MIDNIGHT_SECONDS - state.elapsed) / 60);
  }

  /** A plain snapshot for tests and the screenshot driver. */
  function debugState() {
    return {
      elapsed: Math.round(state.elapsed * 10) / 10,
      inventory: [...state.inventory],
      selected: state.selected,
      talked: state.talked,
      letterGiven: state.letterGiven,
      chestOpen: state.chestOpen,
      lampLit: state.lampLit,
      won: state.won,
      pets: state.pets,
      dialogue: `${state.dialogue.speaker}: ${state.dialogue.text}`,
      objectives: objectives(),
    };
  }

  return { state, look, useOn, step, minutesLeft, objectives, debugState, has, give };
}
