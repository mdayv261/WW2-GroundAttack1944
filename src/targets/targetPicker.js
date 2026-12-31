// The chosen ground target (D60, a sighting aid): Tab picks the nearest standing target, then the next
// by distance; Shift+Tab hides the marker. A destroyed target is shown as destroyed for a few seconds,
// then the choice moves on to the nearest one still standing. The target view looks at the same one. Pure.

import { liveTargets } from './targetWorld.js';

/** Seconds a destroyed target stays marked before the marker moves on. */
export const DESTROYED_SHOW = 3;

export function createTargetPicker() {
  return { id: null, shown: false, goneAt: null };
}

/** Tab: show the marker on the nearest standing target, or move it to the next by distance. Returns the target or null. */
export function pickNext(picker, tw, x, z) {
  const live = liveTargets(tw, x, z);
  if (!live.length) return null;
  const k = live.findIndex((t) => t.id === picker.id);
  const t = !picker.shown || k < 0 ? live[0] : live[(k + 1) % live.length];
  picker.id = t.id;
  picker.shown = true;
  picker.goneAt = null;
  return t;
}

/** Shift+Tab: hide the marker (the choice is kept for the target view). */
export function hideMarker(picker) { picker.shown = false; }

/**
 * The chosen target at time `now` (s): { target, destroyed } or null. A destroyed one is kept for
 * DESTROYED_SHOW seconds, then the nearest standing target is chosen instead.
 */
export function chosen(picker, tw, x, z, now) {
  let t = tw.targets.find((q) => q.id === picker.id);
  if (t && t.state === 'destroyed') {
    picker.goneAt ??= now;
    if (now - picker.goneAt < DESTROYED_SHOW) return { target: t, destroyed: true };
    t = null;
  }
  if (!t) {
    const live = liveTargets(tw, x, z);
    if (!live.length) return null;
    t = live[0];
    picker.id = t.id;
    picker.goneAt = null;
  }
  return { target: t, destroyed: false };
}
