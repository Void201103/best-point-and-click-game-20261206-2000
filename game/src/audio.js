// Sound, synthesised live with WebAudio: no audio files, no network. Every
// effect is a few oscillators or a burst of filtered noise, kept short so it
// never outstays its welcome. Mute with M; the choice is remembered.
import { BEST_KEY } from './config.js';

const MUTE_KEY = 'gull-rock-light.muted';

export function createAudio() {
  let context = null;
  let muted = false;
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, filterFreq, gain, when = 0, slideTo = null) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const t0 = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (slideTo !== null) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(t0);
    source.stop(t0 + dur + 0.05);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      try {
        window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch {
        // Storage can be off: the mute then lasts this visit only.
      }
      return muted;
    },
    /** A soft UI click. */
    click() {
      tone(660, 0.06, 'triangle', 0.08);
    },
    /** Paper unfolding: the moon letter. */
    paper() {
      noise(0.25, 2400, 0.1);
      noise(0.18, 3600, 0.06, 0.08);
    },
    /** The sea-chest's old hinges. */
    creak() {
      tone(140, 0.5, 'sawtooth', 0.05, 0, 70);
      noise(0.4, 300, 0.06, 0.05, 900);
    },
    /** Flint on steel: a bright ping over a spark burst. */
    strike() {
      noise(0.12, 5200, 0.14);
      tone(2093, 0.25, 'sine', 0.07, 0.02);
      tone(2637, 0.3, 'sine', 0.05, 0.05);
    },
    /** The lamp catching: a whoosh, then a warm chord that stays lit. */
    ignite() {
      noise(0.7, 500, 0.12, 0, 2400);
      tone(262, 1.4, 'sine', 0.06, 0.15);
      tone(330, 1.4, 'sine', 0.06, 0.15);
      tone(392, 1.6, 'sine', 0.06, 0.2);
    },
    /** Mackerel's purr: a low wobble. */
    purr() {
      tone(52, 0.9, 'sine', 0.1, 0, 58);
      tone(104, 0.7, 'triangle', 0.04, 0.1);
    },
    /** A distant gull, now and then, from the window. */
    gull() {
      tone(880, 0.18, 'sine', 0.04, 0, 620);
      tone(880, 0.14, 'sine', 0.03, 0.22, 700);
    },
    /** The win: a small rising arpeggio. */
    win() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => tone(freq, 0.5, 'triangle', 0.09, i * 0.12));
    },
    /** A wrong use: a dull wooden knock. */
    wrong() {
      tone(180, 0.12, 'square', 0.05);
    },
  };
}
