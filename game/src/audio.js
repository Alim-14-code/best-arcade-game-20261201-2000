// Synthesised sound effects through WebAudio: no audio files, nothing to
// download, and silence until the player first interacts (browsers demand
// a gesture before sound). M mutes, and the mute state survives a reload.
const MUTE_KEY = 'novaring.muted';

function tone(ctx, freq, dur, type, gain, slideTo) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noise(ctx, dur, gain, low) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start();
}

export function createAudio() {
  let ctx = null;
  let muted = false;
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function play(fn) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    try {
      fn(c);
    } catch {
      // Sound is garnish: a failed beep never breaks the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      try {
        window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch {
        // Private windows: the mute then lasts this visit only.
      }
      return muted;
    },
    shoot() {
      play((c) => tone(c, 880, 0.09, 'square', 0.06, 440));
    },
    hit() {
      play((c) => {
        noise(c, 0.25, 0.25, 900);
        tone(c, 160, 0.3, 'sawtooth', 0.18, 40);
      });
    },
    graze() {
      play((c) => tone(c, 1320, 0.07, 'sine', 0.08, 1760));
    },
    coreHit() {
      play((c) => {
        noise(c, 0.5, 0.3, 500);
        tone(c, 90, 0.5, 'sawtooth', 0.22, 30);
      });
    },
    waveClear() {
      play((c) => {
        tone(c, 523, 0.12, 'triangle', 0.12);
        setTimeout(() => tone(c, 784, 0.18, 'triangle', 0.12), 110);
      });
    },
    gameOver() {
      play((c) => {
        tone(c, 392, 0.25, 'triangle', 0.14, 196);
        setTimeout(() => tone(c, 262, 0.4, 'triangle', 0.14, 131), 220);
      });
    },
  };
}
