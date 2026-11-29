// main.js — boots Lullock: the canvas loop, the pointer and keyboard turning
// of the wheel, and the handover from puzzle to breathing cue. One session is
// one wheel, one dimming, one short breath — no score, no timer, no fail.

import { createPuzzle, turnWheel, easeWheel, settleCheck, quietLevel, resetPuzzle, angleGap, BEAM_ANGLE } from './puzzle.js';
import { drawWheelScene, drawBreathScene } from './sky.js';
import { createSound, startSound, updateSound, playSettleChime, setSoundEnabled } from './sound.js';
import { createBreath, beginBreath, updateBreath, breathPhase, resetBreath } from './breath.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const soundToggle = document.getElementById('soundToggle');
const againButton = document.getElementById('againButton');

const puzzle = createPuzzle();
const sound = createSound();
const breath = createBreath();

let fadeToBreath = 0; // 0 during the puzzle, easing to 1 as the cue takes over
let lastTime = performance.now();

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// The maker's screenshot states (?shot=start|dimmed|breath) set the puzzle
// before the first frame, so each shot is a real render of a real state.
applyShot(puzzle, breath, new URLSearchParams(window.location.search));
if (breath.active) fadeToBreath = 1;

function announce(text) {
  status.textContent = text;
}

function pointerAngle(event) {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height * 0.54;
  return Math.atan2(y, x);
}

let lastPointerAngle = 0;

canvas.addEventListener('pointerdown', (event) => {
  if (breath.active) return;
  startSound(sound);
  puzzle.dragging = true;
  canvas.classList.add('dragging');
  lastPointerAngle = pointerAngle(event);
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  if (!puzzle.dragging || breath.active) return;
  const now = pointerAngle(event);
  turnWheel(puzzle, angleGap(now, lastPointerAngle));
  lastPointerAngle = now;
});

function endDrag() {
  puzzle.dragging = false;
  canvas.classList.remove('dragging');
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// Arrow keys turn the wheel slowly, for players who prefer the keyboard.
window.addEventListener('keydown', (event) => {
  if (breath.active) return;
  startSound(sound);
  if (event.key === 'ArrowLeft') turnWheel(puzzle, -0.045);
  if (event.key === 'ArrowRight') turnWheel(puzzle, 0.045);
});

soundToggle.addEventListener('click', () => {
  startSound(sound);
  setSoundEnabled(sound, !sound.enabled);
  soundToggle.textContent = sound.enabled ? 'sound · on' : 'sound · off';
});

againButton.addEventListener('click', () => {
  resetPuzzle(puzzle);
  resetBreath(breath);
  fadeToBreath = 0;
  againButton.hidden = true;
  announce('A new quiet night begins. Turn the wheel gently.');
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;
  const w = window.innerWidth;
  const h = window.innerHeight;

  if (!breath.active) {
    easeWheel(puzzle, dt);
    const settled = settleCheck(puzzle);
    if (settled >= 0) {
      playSettleChime(sound, puzzle.settledCount);
      announce(`A star settles home. ${puzzle.settledCount} of five stars home.`);
      if (puzzle.done) {
        beginBreath(breath);
        announce('All five stars are home. Breathe with the light.');
      }
    }
  } else {
    updateBreath(breath, dt);
    fadeToBreath = Math.min(1, fadeToBreath + dt * 0.5);
    if (breath.finished) againButton.hidden = false;
  }

  updateSound(sound, dt, quietLevel(puzzle));

  // Crossfade from the wheel to the breathing circle once the cue begins.
  if (fadeToBreath < 1) {
    drawWheelScene(ctx, w, h, puzzle, time);
  }
  if (fadeToBreath > 0) {
    ctx.save();
    ctx.globalAlpha = fadeToBreath;
    drawBreathScene(ctx, w, h, 1, breathPhase(breath), time);
    ctx.restore();
  }

  requestAnimationFrame(frame);
}

announce('Lullock. Turn the wheel gently to settle each star into the moonbeam.');
requestAnimationFrame(frame);
