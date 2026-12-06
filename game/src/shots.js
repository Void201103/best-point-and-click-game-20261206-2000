// The screenshot scenes behind ?shot=cover|chest|lamp|lit. Each one sets the
// real game state to a fixed point in the story — the same flags a player would
// have after playing that far — so the frame is what a real game looks like
// and the same seed always gives the same frame. Nothing here is faked: the
// dialogue, the inventory and the checklist all come from the real state.
import { LINES } from './config.js';
import { ITEM_FLINT, ITEM_KEY, ITEM_LETTER, ITEM_STAR } from './config.js';

/**
 * Set `game` to the named scene and return what the shot should show: which
 * hotspot the cursor rests on, whether sparks fly, and whether the win banner
 * is up. Any other name is the cover.
 */
export function stageShot(name, game) {
  const state = game.state;
  if (name === 'chest') {
    // The letter given, Bram softened, the chest open, flint in the satchel.
    state.talked = true;
    state.letterGiven = true;
    state.chestOpen = true;
    state.inventory = [ITEM_KEY, ITEM_FLINT];
    state.selected = null;
    state.dialogue = LINES.chestOpen;
    return { hover: 'chest', sparks: false, win: false };
  }
  if (name === 'lamp') {
    // Flint in hand, held over the lamp, sparks in the air.
    state.talked = true;
    state.letterGiven = true;
    state.chestOpen = true;
    state.inventory = [ITEM_KEY, ITEM_FLINT];
    state.selected = ITEM_FLINT;
    state.dialogue = LINES.lampLit;
    return { hover: 'lamp', sparks: true, win: false };
  }
  if (name === 'lit') {
    // The lamp lit, the Keeper's Star earned, Bram beaming.
    state.talked = true;
    state.letterGiven = true;
    state.chestOpen = true;
    state.lampLit = true;
    state.won = true;
    state.winTime = 1;
    state.elapsed = 187;
    state.inventory = [ITEM_FLINT, ITEM_STAR];
    state.selected = null;
    state.dialogue = LINES.win;
    return { hover: 'lamp', sparks: false, win: true };
  }
  // cover: the opening moment, letter and key in the satchel.
  state.inventory = [ITEM_LETTER, ITEM_KEY];
  state.selected = null;
  state.dialogue = LINES.intro;
  return { hover: 'lamp', sparks: false, win: false };
}
