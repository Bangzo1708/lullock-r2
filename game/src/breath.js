// breath.js — the closing breathing cue. Once the fifth star settles, the
// wheel fades and a single soft circle takes the screen: it grows while the
// player breathes in and shrinks while they breathe out, four seconds in and
// six seconds out, three slow breaths, then a quiet goodnight. No counting,
// no score, nothing to win — only the cue, paced to slow breaths.

export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_COUNT = 3;

export function createBreath() {
  return {
    active: false,
    elapsed: 0, // seconds since the cue began
    breathsDone: 0,
    finished: false,
  };
}

export function beginBreath(breath) {
  breath.active = true;
  breath.elapsed = 0;
  breath.breathsDone = 0;
  breath.finished = false;
}

// Advance the cue by dt seconds. Returns true on the frame a breath ends.
export function updateBreath(breath, dt) {
  if (!breath.active || breath.finished) return false;
  breath.elapsed += dt;
  const oneBreath = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const done = Math.floor(breath.elapsed / oneBreath);
  if (done !== breath.breathsDone) {
    breath.breathsDone = done;
    if (breathsDoneReached(breath)) {
      breath.finished = true;
      return true;
    }
    return true;
  }
  return false;
}

function breathsDoneReached(breath) {
  return breath.breathsDone >= BREATH_COUNT;
}

// Where the circle is inside the current breath: 0 at the start of the
// in-breath, 1 at the end of the out-breath.
export function breathPhase(breath) {
  const oneBreath = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  return (breath.elapsed % oneBreath) / oneBreath;
}

// Seconds of the cue that have passed, for the gentle fade from the wheel.
export function breathElapsed(breath) {
  return breath.elapsed;
}

export function resetBreath(breath) {
  breath.active = false;
  breath.elapsed = 0;
  breath.breathsDone = 0;
  breath.finished = false;
}
