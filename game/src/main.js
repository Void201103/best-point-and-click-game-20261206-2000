// Boot and the one loop: input is read every frame, the game advances in
// fixed 1/60 s steps, and the renderer paints what is there. Clicks do the
// work: a plain click looks or talks, a click with an item held uses it.
//
// ?seed=N fixes the stars, clouds and waves. ?shot=cover|chest|lamp|lit (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGame, EVENT_DIALOGUE, EVENT_PURR, EVENT_TAKE, EVENT_USE, EVENT_WIN, EVENT_WRONG } from './state.js';
import { ACTION_CYCLE, ACTION_HELP, ACTION_MUTE, createInput, HOTSPOT_RECTS, hotspotCenter } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_WIN } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame();
const renderer = createRenderer(canvas, createRandom(seed));
const audio = createAudio();
const input = createInput(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

/** Announce a line for screen readers and the status line. */
function announce() {
  const d = game.state.dialogue;
  status.textContent = `${d.speaker}: ${d.text}`;
}

function playEvents(events) {
  if (events & EVENT_WIN) {
    audio.ignite();
    audio.win();
    const secs = Math.round(game.state.elapsed);
    const best = readBest();
    if (best === 0 || secs < best) saveBest(secs);
  } else if (events & EVENT_USE) {
    audio.creak();
  } else if (events & EVENT_TAKE) {
    audio.paper();
  } else if (events & EVENT_PURR) {
    audio.purr();
  } else if (events & EVENT_WRONG) {
    audio.wrong();
  } else if (events & EVENT_DIALOGUE) {
    audio.click();
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(
      game.state,
      scene.win ? SCREEN_WIN : SCREEN_PLAY,
      scene.hover,
      { x: 0, y: 0, inside: false },
      1.2,
      false,
      scene.sparks,
    );
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_PLAY;
  let showHelp = false;
  let time = 0;
  let last = performance.now();
  let accumulator = 0;
  let gullTimer = 9;

  /** A click on a hotspot, or on an inventory slot. */
  function handleClick(click) {
    // Inventory slots first: a click on a filled slot selects that item.
    for (let i = 0; i < renderer.slots.length; i += 1) {
      const slot = renderer.slots[i];
      if (click.x >= slot.x && click.x < slot.x + slot.size && click.y >= slot.y && click.y < slot.y + slot.size) {
        const item = game.state.inventory[i] ?? null;
        if (item !== null) {
          game.state.selected = game.state.selected === item ? null : item;
          audio.click();
        }
        return;
      }
    }
    if (screen === SCREEN_WIN) {
      // A fresh game: reset the story and keep playing.
      const fresh = createGame();
      Object.assign(game.state, fresh.state);
      screen = SCREEN_PLAY;
      announce();
      return;
    }
    if (showHelp) {
      showHelp = false;
      return;
    }
    if (click.hotspot === null) {
      game.state.selected = null;
      return;
    }
    const selected = game.state.selected;
    let events;
    if (selected !== null) {
      events = game.useOn(selected, click.hotspot);
    } else {
      events = game.look(click.hotspot);
    }
    playEvents(events);
    if (events & EVENT_WIN) screen = SCREEN_WIN;
    announce();
  }

  function handleKeys() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) audio.toggleMute();
    if (actions & ACTION_HELP) showHelp = !showHelp;
    if (actions & ACTION_CYCLE) {
      const ids = HOTSPOT_RECTS.map((r) => r.id);
      const current = input.hover === null ? -1 : ids.indexOf(input.hover);
      const next = ids[(current + 1) % ids.length];
      const centre = hotspotCenter(next);
      if (centre !== null) {
        canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: centre.x, clientY: centre.y }));
      }
    }
    const slot = input.takeSlot();
    if (slot === -1) {
      game.state.selected = null;
      showHelp = false;
    } else if (slot >= 1 && slot <= 4) {
      const item = game.state.inventory[slot - 1] ?? null;
      if (item !== null) {
        game.state.selected = game.state.selected === item ? null : item;
        audio.click();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    accumulator += dt;
    handleKeys();
    for (const click of input.takeClicks()) handleClick(click);
    while (accumulator >= STEP) {
      game.step(STEP);
      accumulator -= STEP;
    }
    gullTimer -= dt;
    if (gullTimer <= 0) {
      gullTimer = 14 + Math.random() * 10;
      audio.gull();
    }
    renderer.draw(game.state, screen, input.hover, input.pointer, time, showHelp, false);
  }

  announce();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// A handle for tests and the screenshot driver: the live game, its hotspots,
// and a plain snapshot of the state.
window.__gullrock = {
  debugState: () => game.debugState(),
  hotspotCenter: (id) => {
    const centre = hotspotCenter(id);
    if (centre === null) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + (centre.x / 1280) * rect.width,
      y: rect.top + (centre.y / 720) * rect.height,
    };
  },
};
window.__gameReady = true;
