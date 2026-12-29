// Round-gauge drawing for the instrument panel (canvas 2D). The angle maths is exported and
// tested; the drawing only paints. Angles are radians clockwise from 12 o'clock.

const FACE = '#141414';
const RIM = '#55585c';
const INK = '#e8e4d8';
const NEEDLE = '#f2efe6';
const DIM = '#9a978e';

/** Needle angle for `value` on a dial from `min` (at `start`) sweeping `sweep` to `max`; clamped. */
export function needleAngle(value, min, max, start, sweep) {
  const f = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return start + f * sweep;
}

/** Altimeter hands: the long hand turns once per `perRev`, the short hand once per 10 × that. */
export function altimeterAngles(height, perRev) {
  const turns = height / perRev;
  return { long: (turns % 1) * 2 * Math.PI, short: ((turns / 10) % 1) * 2 * Math.PI };
}

const polar = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];

export function drawFace(ctx, cx, cy, r, title, unit) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.fillStyle = FACE;
  ctx.fill();
  ctx.lineWidth = r * 0.07;
  ctx.strokeStyle = RIM;
  ctx.stroke();
  ctx.fillStyle = DIM;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.round(r * 0.16)}px system-ui, sans-serif`;
  if (title) ctx.fillText(title, cx, cy - r * 0.34);
  if (unit) ctx.fillText(unit, cx, cy + r * 0.38);
}

/** Tick marks and numbers: `labels` is a list of [value, text]; minor ticks every `minor`. */
export function drawScale(ctx, cx, cy, r, { min, max, start, sweep, labels = [], minor }) {
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.font = `${Math.round(r * 0.2)}px system-ui, sans-serif`;
  if (minor) {
    ctx.lineWidth = r * 0.025;
    for (let v = min; v <= max + 1e-9; v += minor) {
      const a = needleAngle(v, min, max, start, sweep);
      const [x1, y1] = polar(cx, cy, r * 0.88, a);
      const [x2, y2] = polar(cx, cy, r * 0.8, a);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  }
  ctx.lineWidth = r * 0.045;
  for (const [v, text] of labels) {
    const a = needleAngle(v, min, max, start, sweep);
    const [x1, y1] = polar(cx, cy, r * 0.9, a);
    const [x2, y2] = polar(cx, cy, r * 0.74, a);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const [tx, ty] = polar(cx, cy, r * 0.58, a);
    ctx.fillText(text, tx, ty);
  }
}

/** Second-engine needle colour on the twins' dials (left engine white, right engine amber). */
export const NEEDLE_RIGHT = '#f0a830';

export function drawNeedle(ctx, cx, cy, r, angle, lengthFraction = 0.8, width = 0.06, color = NEEDLE) {
  const [x, y] = polar(cx, cy, r * lengthFraction, angle);
  const [bx, by] = polar(cx, cy, r * 0.15, angle + Math.PI);
  ctx.strokeStyle = color;
  ctx.lineWidth = r * width;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.07, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawReadout(ctx, cx, cy, r, text) {
  ctx.fillStyle = INK;
  ctx.font = `bold ${Math.round(r * 0.22)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, cy + r * 0.62);
}

/** Artificial horizon: pitch (rad, nose up +) and bank (rad, right wing down +). */
export function drawHorizon(ctx, cx, cy, r, pitch, bank) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.93, 0, 2 * Math.PI);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-bank);
  const shift = Math.max(-1, Math.min(1, pitch / (30 * Math.PI / 180))) * r * 0.8;
  ctx.fillStyle = '#3d6fa8';
  ctx.fillRect(-2 * r, -2 * r + shift, 4 * r, 2 * r);
  ctx.fillStyle = '#6b4b2a';
  ctx.fillRect(-2 * r, shift, 4 * r, 2 * r);
  ctx.strokeStyle = INK;
  ctx.lineWidth = r * 0.03;
  ctx.beginPath(); ctx.moveTo(-2 * r, shift); ctx.lineTo(2 * r, shift); ctx.stroke();
  ctx.restore();
  // Fixed aircraft symbol.
  ctx.strokeStyle = '#f4c542';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.5, cy); ctx.lineTo(cx - r * 0.15, cy); ctx.lineTo(cx, cy + r * 0.1);
  ctx.lineTo(cx + r * 0.15, cy); ctx.lineTo(cx + r * 0.5, cy);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.lineWidth = r * 0.07;
  ctx.strokeStyle = RIM;
  ctx.stroke();
}

/** Turn and slip: turn needle (standard rate 3°/s at the mark) and slip ball. */
export function drawTurnSlip(ctx, cx, cy, r, turnRateDegPerS, slipG) {
  drawFace(ctx, cx, cy, r, 'TURN', '');
  for (const s of [-1, 1]) {
    const [x1, y1] = polar(cx, cy, r * 0.88, s * 0.5);
    const [x2, y2] = polar(cx, cy, r * 0.72, s * 0.5);
    ctx.strokeStyle = INK; ctx.lineWidth = r * 0.05;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  drawNeedle(ctx, cx, cy, r, needleAngle(turnRateDegPerS, -6, 6, -1, 2), 0.75);
  // Ball in a curved tube: lateral specific force pushes it to the side.
  const offset = Math.max(-1, Math.min(1, -slipG * 4)) * r * 0.45;
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(cx - r * 0.55, cy + r * 0.42, r * 1.1, r * 0.2);
  ctx.beginPath();
  ctx.arc(cx + offset, cy + r * 0.52, r * 0.09, 0, 2 * Math.PI);
  ctx.fillStyle = INK;
  ctx.fill();
}

/** Compass: heading readout with a rotating card. */
export function drawCompass(ctx, cx, cy, r, headingDeg) {
  drawFace(ctx, cx, cy, r, '', '');
  ctx.fillStyle = INK;
  ctx.font = `bold ${Math.round(r * 0.22)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [deg, text] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']]) {
    const [x, y] = polar(cx, cy, r * 0.68, ((deg - headingDeg) * Math.PI) / 180);
    ctx.fillText(text, x, y);
  }
  ctx.strokeStyle = '#f4c542';
  ctx.lineWidth = r * 0.05;
  ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.92); ctx.lineTo(cx, cy - r * 0.78); ctx.stroke();
  ctx.fillText(String(Math.round((headingDeg + 360) % 360)).padStart(3, '0'), cx, cy + r * 0.05);
}

/** A red arc on the dial from `from` to `to` (a limit, such as the jet's exhaust temperature). */
export function drawRedArc(ctx, cx, cy, r, { min, max, start, sweep }, from, to) {
  const a1 = needleAngle(from, min, max, start, sweep) - Math.PI / 2;
  const a2 = needleAngle(to, min, max, start, sweep) - Math.PI / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.84, a1, a2);
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = r * 0.08;
  ctx.stroke();
}
