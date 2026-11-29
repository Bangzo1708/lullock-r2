// sky.js — everything the eye sees: the dimming sky, the moon, the fireflies,
// the starwheel itself, and the closing breathing circle. All drawing is plain
// canvas 2D, in soft low-contrast colours that stay readable as the night
// deepens. Nothing here flashes, rushes, or jumps: every change is a slow
// blend driven by the puzzle's dim level.

import { ARCS, ARC_COUNT, BEAM_ANGLE, dimLevel, notchAngle } from './puzzle.js';

// Dusk at the opening, deep indigo at the end. Each stop blends in step.
const SKY_STOPS = [
  { dim: 0.0, top: '#f2b98a', mid: '#c99bb8', low: '#7d7fae' },
  { dim: 0.5, top: '#8a6f9e', mid: '#5d5f92', low: '#3a3f6e' },
  { dim: 1.0, top: '#232a52', mid: '#161c3d', low: '#0b0f26' },
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function blendHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const mix = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

function skyAt(dim, key) {
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    const lo = SKY_STOPS[i];
    const hi = SKY_STOPS[i + 1];
    if (dim >= lo.dim && dim <= hi.dim) {
      const t = (dim - lo.dim) / (hi.dim - lo.dim);
      return blendHex(lo[key], hi[key], t);
    }
  }
  return SKY_STOPS[SKY_STOPS.length - 1][key];
}

// A fixed scatter of sky stars, seeded once so the night never reshuffles.
const SKY_STARS = [];
{
  let seed = 20261129;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 130; i++) {
    SKY_STARS.push({
      x: rnd(), y: rnd() * 0.62, r: 0.5 + rnd() * 1.3,
      twinkle: rnd() * Math.PI * 2, appearAt: rnd() * 0.8,
    });
  }
}

// Fireflies drift low over the hill at dusk and fade out as night falls.
const FIREFLIES = [];
for (let i = 0; i < 14; i++) {
  FIREFLIES.push({
    x: 0.08 + (i * 0.071) % 0.86, y: 0.74 + ((i * 37) % 10) / 100,
    phase: i * 1.7, speed: 0.25 + (i % 4) * 0.07,
  });
}

function drawSky(ctx, w, h, dim, time) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, skyAt(dim, 'top'));
  g.addColorStop(0.55, skyAt(dim, 'mid'));
  g.addColorStop(1, skyAt(dim, 'low'));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Stars fade in as the sky darkens, each twinkling almost too slowly to see.
  for (const s of SKY_STARS) {
    const a = Math.max(0, Math.min(1, (dim - s.appearAt * 0.55) * 2.2));
    if (a <= 0) continue;
    const tw = 0.75 + 0.25 * Math.sin(time * 0.4 + s.twinkle);
    ctx.globalAlpha = a * tw * 0.9;
    ctx.fillStyle = '#f5edd8';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon climbs a little and brightens as the last light leaves.
  const moonX = w * 0.82;
  const moonY = h * (0.24 - dim * 0.07);
  const moonR = Math.min(w, h) * 0.052;
  const glow = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.2);
  glow.addColorStop(0, `rgba(245,235,205,${0.28 + dim * 0.25})`);
  glow.addColorStop(1, 'rgba(245,235,205,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(moonX - moonR * 3.2, moonY - moonR * 3.2, moonR * 6.4, moonR * 6.4);
  ctx.fillStyle = '#f6ecd2';
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210,198,165,0.5)';
  ctx.beginPath();
  ctx.arc(moonX - moonR * 0.3, moonY - moonR * 0.15, moonR * 0.16, 0, Math.PI * 2);
  ctx.arc(moonX + moonR * 0.25, moonY + moonR * 0.3, moonR * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // The low hill the wheel rests above, darkening with the sky.
  ctx.fillStyle = skyAt(dim, 'low');
  ctx.beginPath();
  ctx.moveTo(0, h * 0.86);
  ctx.quadraticCurveTo(w * 0.3, h * 0.8, w * 0.55, h * 0.87);
  ctx.quadraticCurveTo(w * 0.8, h * 0.93, w, h * 0.85);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Fireflies: bright at dusk, gone by the last star.
  const fireflyAlpha = Math.max(0, 1 - dim * 1.6);
  if (fireflyAlpha > 0) {
    for (const f of FIREFLIES) {
      const x = (f.x + Math.sin(time * f.speed + f.phase) * 0.012) * w;
      const y = (f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 0.008) * h;
      const glowA = fireflyAlpha * (0.45 + 0.55 * Math.abs(Math.sin(time * 0.7 + f.phase)));
      ctx.globalAlpha = glowA;
      ctx.fillStyle = '#e8f0a0';
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// The still moonbeam at the top of the wheel: the one place that never moves.
function drawBeam(ctx, cx, cy, r, dim, time) {
  const bx = cx;
  const by = cy - r - 46;
  const pulse = 0.75 + 0.25 * Math.sin(time * 0.8);
  ctx.save();
  ctx.globalAlpha = 0.55 + dim * 0.3;
  ctx.strokeStyle = '#f6ecd2';
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 9]);
  ctx.lineDashOffset = -time * 6;
  ctx.beginPath();
  ctx.moveTo(bx, by + 26);
  ctx.lineTo(bx, by + 58);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#f6ecd2';
  ctx.beginPath();
  ctx.arc(bx, by, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

// One constellation arc on the wheel: a brass band, its star pattern, and a
// soft glow once it has settled into the beam.
function drawArc(ctx, cx, cy, r, arc, settled, time) {
  const span = (Math.PI * 2) / ARC_COUNT;
  const band = r * 0.16;
  const mid = r - band / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, arc.home - span * 0.36, arc.home + span * 0.36);
  ctx.arc(cx, cy, r - band, arc.home + span * 0.36, arc.home - span * 0.36, true);
  ctx.closePath();
  ctx.fillStyle = settled ? '#8a6f4d' : '#6d5a40';
  ctx.fill();
  ctx.strokeStyle = settled ? '#e8d9ae' : 'rgba(232,217,174,0.55)';
  ctx.lineWidth = settled ? 2 : 1;
  ctx.stroke();

  // The notch star at the arc's middle, the part that meets the beam.
  const nx = cx + Math.cos(arc.home) * mid;
  const ny = cy + Math.sin(arc.home) * mid;
  const tw = settled ? 1 : 0.55 + 0.25 * Math.sin(time * 0.9 + arc.home * 3);
  ctx.globalAlpha = tw;
  ctx.fillStyle = '#f6ecd2';
  drawStar(ctx, nx, ny, settled ? 9 : 6);
  ctx.globalAlpha = 1;

  // The animal's stars, joined by faint lines, brighter once settled.
  ctx.globalAlpha = settled ? 0.95 : 0.5;
  ctx.strokeStyle = '#f2e7c8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  let first = true;
  const pts = [];
  for (const [deg, rr] of arc.stars) {
    const a = arc.home + (deg * Math.PI) / 180;
    const px = cx + Math.cos(a) * r * rr;
    const py = cy + Math.sin(a) * r * rr;
    pts.push([px, py]);
    if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#f6ecd2';
  for (const [px, py] of pts) {
    ctx.beginPath();
    ctx.arc(px, py, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawStar(ctx, x, y, size) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? size : size * 0.38;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// The wheel, the beam, and the words around them.
export function drawWheelScene(ctx, w, h, puzzle, time) {
  const dim = dimLevel(puzzle);
  drawSky(ctx, w, h, dim, time);
  const cx = w / 2;
  const cy = h * 0.54;
  const r = Math.min(w, h) * 0.34;

  // Soft shadow the wheel rests in.
  ctx.fillStyle = 'rgba(10,12,30,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r + 34, r * 0.95, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  drawBeam(ctx, cx, cy, r, dim, time);

  // The wheel body: a deep brass disc with a pale hub.
  const body = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r * 1.02);
  body.addColorStop(0, '#3d3a55');
  body.addColorStop(0.75, '#2a2740');
  body.addColorStop(1, '#1d1a30');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,217,174,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // The arcs turn with the wheel; settled ones glow a little warmer.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(puzzle.angle);
  ctx.translate(-cx, -cy);
  for (let i = 0; i < ARC_COUNT; i++) {
    drawArc(ctx, cx, cy, r, ARCS[i], puzzle.settled[i], time);
  }
  ctx.restore();

  // Hub: a small sleeping moon face at the wheel's heart.
  ctx.fillStyle = '#e8d9ae';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a4d33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx - r * 0.05, cy - r * 0.01, r * 0.035, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + r * 0.05, cy - r * 0.01, r * 0.035, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();

  // Title and the gentle instruction, in colours that survive the darkening.
  const ink = `rgba(246,236,210,${1 - dim * 0.25})`;
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = 'italic 600 44px Georgia, serif';
  ctx.fillText('Lullock', cx, h * 0.075);
  ctx.font = '16px Georgia, serif';
  ctx.globalAlpha = 0.85;
  ctx.fillText('the starwheel lullaby', cx, h * 0.075 + 26);
  ctx.globalAlpha = 1;

  const hint = puzzle.done
    ? 'all five stars are home — rest now'
    : puzzle.settledCount === 0
      ? 'turn the wheel gently — guide each star into the moonbeam'
      : `${puzzle.settledCount} of five stars home — turn slowly, there is no hurry`;
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = `rgba(246,236,210,${0.92 - dim * 0.2})`;
  ctx.fillText(hint, cx, h * 0.955);

  // Five small stars above the hint line: one lit per settled constellation.
  for (let i = 0; i < ARC_COUNT; i++) {
    const sx = cx + (i - 2) * 30;
    const sy = h * 0.955 - 30;
    ctx.globalAlpha = puzzle.settled[i] ? 1 : 0.3;
    ctx.fillStyle = '#f6ecd2';
    drawStar(ctx, sx, sy, puzzle.settled[i] ? 7 : 5);
  }
  ctx.globalAlpha = 1;
}

// The closing screen: a slow breathing circle over the finished night sky.
export function drawBreathScene(ctx, w, h, dim, breathPhase, time) {
  drawSky(ctx, w, h, 1, time);
  const cx = w / 2;
  const cy = h * 0.46;
  const base = Math.min(w, h) * 0.16;
  const amp = Math.min(w, h) * 0.085;
  // breathPhase 0..1 over one breath: in for the first half, out for the rest.
  const swell = breathPhase < 0.5
    ? 0.5 - 0.5 * Math.cos((breathPhase / 0.5) * Math.PI)
    : 0.5 + 0.5 * Math.cos(((breathPhase - 0.5) / 0.5) * Math.PI);
  const radius = base + amp * swell;

  const glow = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 1.6);
  glow.addColorStop(0, 'rgba(246,236,210,0.22)');
  glow.addColorStop(1, 'rgba(246,236,210,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius * 1.6, cy - radius * 1.6, radius * 3.2, radius * 3.2);

  ctx.strokeStyle = 'rgba(246,236,210,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(246,236,210,0.12)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f6ecd2';
  ctx.textAlign = 'center';
  ctx.font = 'italic 600 40px Georgia, serif';
  ctx.fillText('breathe with the light', cx, h * 0.1);
  ctx.font = '28px Georgia, serif';
  ctx.fillText(breathPhase < 0.5 ? 'breathe in…' : 'breathe out…', cx, cy + 6);
  ctx.font = '16px Georgia, serif';
  ctx.globalAlpha = 0.75;
  ctx.fillText('four slow breaths in, six slow breaths out — then sleep', cx, h * 0.9);
  ctx.fillText('the stars will keep watch', cx, h * 0.9 + 24);
  ctx.globalAlpha = 1;

  // Five lit stars, home at last, strung across the top.
  for (let i = 0; i < ARC_COUNT; i++) {
    const sx = cx + (i - 2) * 34;
    ctx.fillStyle = '#f6ecd2';
    drawStar(ctx, sx, h * 0.1 + 44, 7);
  }
}
