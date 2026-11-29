// sound.js — the lullaby: a soft two-note pad that never hurries, and a single
// low chime when a star settles. The volume follows the puzzle's quiet level,
// so the music fades to a hush as the night dims. Everything is synthesized
// with the Web Audio API; no sound files, no network. Sound starts only after
// the player's first touch or key, as browsers require, and a toggle silences
// it entirely.

const CHORDS = [
  [261.63, 329.63, 392.0], // C major, low and warm
  [220.0, 261.63, 329.63], // A minor
  [174.61, 220.0, 261.63], // F major
  [196.0, 246.94, 293.66], // G major
];
const CHORD_SECONDS = 9; // one slow chord per nine seconds; nothing hurries

export function createSound() {
  return {
    ctx: null,
    master: null,
    padGain: null,
    chordIndex: 0,
    chordTimer: 0,
    enabled: true,
    started: false,
  };
}

function ensureContext(sound) {
  if (sound.ctx) return true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    sound.ctx = new Ctx();
    sound.master = sound.ctx.createGain();
    sound.master.gain.value = 0;
    sound.master.connect(sound.ctx.destination);
    sound.padGain = sound.ctx.createGain();
    sound.padGain.gain.value = 0.5;
    sound.padGain.connect(sound.master);
    return true;
  } catch {
    return false;
  }
}

// Begin the lullaby after the player's first gesture. Safe to call often.
export function startSound(sound) {
  if (sound.started) return;
  if (!ensureContext(sound)) return;
  if (sound.ctx.state === 'suspended') sound.ctx.resume();
  sound.started = true;
  playChord(sound);
}

// One chord: three sine voices that swell in over four seconds and fade out
// over the rest, so the pad breathes instead of starting or stopping.
function playChord(sound) {
  if (!sound.ctx || !sound.enabled) return;
  const notes = CHORDS[sound.chordIndex % CHORDS.length];
  const now = sound.ctx.currentTime;
  for (const freq of notes) {
    const osc = sound.ctx.createOscillator();
    const gain = sound.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 4);
    gain.gain.linearRampToValueAtTime(0, now + CHORD_SECONDS);
    osc.connect(gain);
    gain.connect(sound.padGain);
    osc.start(now);
    osc.stop(now + CHORD_SECONDS + 0.1);
  }
  sound.chordIndex += 1;
}

// Advance the chord clock; call once a frame with the frame's seconds.
export function updateSound(sound, dt, quietLevel) {
  if (!sound.started || !sound.ctx) return;
  if (sound.enabled) {
    sound.master.gain.setTargetAtTime(0.5 * quietLevel, sound.ctx.currentTime, 1.2);
  }
  sound.chordTimer += dt;
  if (sound.chordTimer >= CHORD_SECONDS) {
    sound.chordTimer -= CHORD_SECONDS;
    playChord(sound);
  }
}

// The settle chime: one soft plucked note, lower for each star that comes
// home, so the last star sounds the deepest and quietest.
export function playSettleChime(sound, settledCount) {
  if (!sound.started || !sound.ctx || !sound.enabled) return;
  const scale = [523.25, 493.88, 440.0, 392.0, 329.63];
  const freq = scale[Math.min(settledCount - 1, scale.length - 1)] ?? 392.0;
  const now = sound.ctx.currentTime;
  const osc = sound.ctx.createOscillator();
  const gain = sound.ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
  osc.connect(gain);
  gain.connect(sound.master);
  osc.start(now);
  osc.stop(now + 2.5);
}

export function setSoundEnabled(sound, enabled) {
  sound.enabled = enabled;
  if (sound.ctx && sound.master) {
    sound.master.gain.setTargetAtTime(enabled ? 0.5 : 0, sound.ctx.currentTime, 0.4);
  }
}
