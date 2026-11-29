// shots.js — deterministic states for the maker's screenshots, so each shot
// shows a real render of the app at a different point of the session arc.
// ?shot=start   — the bright opening, no star settled yet.
// ?shot=dimmed — three stars home, the sky deep into night, one notch near
//                 the beam, the lullaby already quieted.
// ?shot=breath — the closing cue, mid in-breath, all five stars home.
// With no ?shot the game opens normally at the bright start.

import { ARCS, BEAM_ANGLE, angleGap } from './puzzle.js';

export function applyShot(puzzle, breath, params) {
  const shot = params.get('shot');
  if (!shot) return shot;

  if (shot === 'start') {
    puzzle.angle = 0.35;
    puzzle.targetAngle = 0.35;
    return shot;
  }

  if (shot === 'dimmed') {
    // Settle the first three arcs, then turn the wheel so the fourth arc's
    // notch hovers just short of the beam, mid-turn.
    for (let i = 0; i < 3; i++) {
      puzzle.settled[i] = true;
    }
    puzzle.settledCount = 3;
    const gap = angleGap(BEAM_ANGLE, puzzle.angle + ARCS[3].home);
    puzzle.angle += gap - 0.35;
    puzzle.targetAngle = puzzle.angle;
    return shot;
  }

  if (shot === 'breath') {
    for (let i = 0; i < ARCS.length; i++) {
      puzzle.settled[i] = true;
    }
    puzzle.settledCount = ARCS.length;
    puzzle.done = true;
    breath.active = true;
    breath.elapsed = 2.0; // halfway through the in-breath: circle grown
    breath.breathsDone = 0;
    return shot;
  }

  return shot;
}
