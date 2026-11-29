// puzzle.js — the slow rotating starwheel: its arcs, its turning, and settling.
//
// One session is one wheel. Five constellation arcs ride on it, each with a
// small notch star at its middle. A still moonbeam waits at the top. The player
// turns the wheel — by dragging, or with the arrow keys — until a notch meets
// the beam; the arc settles with a soft chime, its constellation lights, and
// the night grows one step darker and quieter. No score, no timer, no fail.

export const ARC_COUNT = 5;
export const BEAM_ANGLE = -Math.PI / 2; // straight up
export const SNAP_WINDOW = 0.11; // radians either side of the beam that catch
export const TURN_SPEED = 0.9; // radians per second on the arrow keys

// Each arc: the animal its stars draw, its home angle on the wheel, and the
// little star pattern (offsets in wheel-local polar degrees, radius 0..1).
export const ARCS = [
  { name: 'the moth', home: 0.0, stars: [[0, 0.62], [-14, 0.78], [14, 0.78], [-8, 0.9], [8, 0.9]] },
  { name: 'the fox', home: 1.2566, stars: [[0, 0.6], [-16, 0.74], [16, 0.74], [0, 0.88], [-20, 0.55], [20, 0.55]] },
  { name: 'the owl', home: 2.5133, stars: [[0, 0.64], [-13, 0.8], [13, 0.8], [-6, 0.9], [6, 0.9], [0, 0.52]] },
  { name: 'the hare', home: 3.7699, stars: [[0, 0.62], [-15, 0.76], [15, 0.76], [0, 0.9]] },
  { name: 'the turtle', home: 5.0265, stars: [[0, 0.6], [-17, 0.72], [17, 0.72], [-9, 0.86], [9, 0.86], [0, 0.92]] },
];

export function createPuzzle() {
  return {
    angle: 0.35, // wheel rotation, radians; drifts nowhere on its own
    settled: new Array(ARC_COUNT).fill(false),
    targetAngle: 0.35, // the wheel eases toward this; dragging sets it directly
    dragging: false,
    settledCount: 0,
    justSettled: -1, // arc index settled on the latest turn, cleared each frame
    done: false,
  };
}

// Smallest signed gap between two angles, in (-PI, PI].
export function angleGap(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  return d;
}

// Where an arc's notch star sits on screen right now, as an absolute angle.
export function notchAngle(puzzle, arcIndex) {
  return puzzle.angle + ARCS[arcIndex].home;
}

// Turn the wheel by delta radians (dragging or keys). Returns nothing; the
// settle check in settleCheck() decides whether a notch has met the beam.
export function turnWheel(puzzle, delta) {
  puzzle.angle += delta;
  puzzle.targetAngle = puzzle.angle;
}

// Ease the wheel toward its target so a snap lands softly, never in a jump.
export function easeWheel(puzzle, dt) {
  const gap = angleGap(puzzle.targetAngle, puzzle.angle);
  puzzle.angle += gap * Math.min(1, dt * 10);
}

// Check every unsettled arc: one whose notch rests inside the snap window
// settles. Returns the settled arc index, or -1.
export function settleCheck(puzzle) {
  puzzle.justSettled = -1;
  if (puzzle.done) return -1;
  for (let i = 0; i < ARC_COUNT; i++) {
    if (puzzle.settled[i]) continue;
    if (Math.abs(angleGap(notchAngle(puzzle, i), BEAM_ANGLE)) < SNAP_WINDOW) {
      // Snap the wheel so the notch sits exactly on the beam, then hold it.
      puzzle.angle += angleGap(BEAM_ANGLE, notchAngle(puzzle, i));
      puzzle.targetAngle = puzzle.angle;
      puzzle.settled[i] = true;
      puzzle.settledCount += 1;
      puzzle.justSettled = i;
      if (puzzle.settledCount === ARC_COUNT) puzzle.done = true;
      return i;
    }
  }
  return -1;
}

// How far the night has dimmed: 0 at the bright opening, 1 at the last star.
export function dimLevel(puzzle) {
  return puzzle.settledCount / ARC_COUNT;
}

// How quiet the lullaby has grown: full at the start, a hush by the end.
export function quietLevel(puzzle) {
  return 1 - 0.78 * dimLevel(puzzle);
}

export function resetPuzzle(puzzle) {
  puzzle.angle = 0.35;
  puzzle.targetAngle = 0.35;
  puzzle.settled.fill(false);
  puzzle.settledCount = 0;
  puzzle.justSettled = -1;
  puzzle.done = false;
  puzzle.dragging = false;
}
