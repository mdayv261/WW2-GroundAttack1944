// The target range in a flight (Phase 5 part B; D58): keeps the loaded map tiles, places the targets
// around the chosen airfield, moves them, applies the weapons' hits and bursts, catches the player's
// aircraft in its own bomb blast, and serves the target view, the map markers and the notices.

import { buildTargetRange } from './targets/targetRange.js';
import { createTargetWorld, stepTargets, hitTestFor, applyEvents } from './targets/targetWorld.js';
import { createTargetPicker, pickNext, hideMarker, chosen } from './targets/targetPicker.js';
import { createTargetMeshes } from './render/targetMeshes.js';
import { stepFlak } from './flak/flak.js';

export function createTargetSession(scene, puff, mapView) {
  const tiles = new Map(); // "i,j" -> tile, for placing targets on the real map
  let tw = createTargetWorld();
  let meshes = null;
  let hitTest = null;
  let picker = createTargetPicker(); // the chosen target: the marker and the target view (D60)
  let clock = 0; // s, for how long a destroyed target stays marked
  let airTargets = () => []; // enemy aircraft for the marker (Phase 6)
  const everything = () => ({ targets: [...tw.targets, ...airTargets()] });
  const notices = [];
  const clear = () => {
    meshes?.dispose();
    meshes = null;
    tw = createTargetWorld();
    hitTest = null;
    picker = createTargetPicker();
    mapView.setTargets([]);
  };
  return {
    onTile(tile) { tiles.set(`${tile.i},${tile.j}`, tile); },
    onDrop(i, j) { tiles.delete(`${i},${j}`); },
    get world() { return tw; },
    /** A new flight: the target range around airfield `field` if `enabled` (after its tiles are loaded). */
    start(field, enabled, heightOf) {
      clear();
      if (!enabled) return;
      tw = createTargetWorld(buildTargetRange(field, [...tiles.values()], heightOf));
      for (const c of tw.convoys) for (const v of c.vehicles) v.placed = false;
      hitTest = hitTestFor(tw);
      meshes = createTargetMeshes(scene, tw.targets, puff);
      mapView.setTargets(tw.groups);
      notices.push(`Target range: ${tw.groups.map((g) => g.label.toLowerCase()).join(', ')} (M shows them; V for the target view)`);
    },
    /** The ground targets (for the AI fighter-bombers, Phase 6). */
    groundTargets() { return tw.targets; },
    /** For stepProjectiles: which target a round's path strikes. */
    get hitTest() { return hitTest; },
    /** One physics step: move the convoys. */
    step(dt, heightOf) { stepTargets(tw, dt, heightOf); },
    /** One physics step of the flak against the aircraft [{ id, pos, vel, side }] (Part C; Phase 6: AI aircraft too). */
    flak(dt, aircraft, skill, spawn) { if (tw.flak?.length) stepFlak(tw.flak, aircraft, dt, skill, spawn); },
    /** After the projectiles: damage from this step's events; returns the own-aircraft blast result, if any. */
    afterProjectiles(events, ownPos) {
      if (!events.length) return null;
      const { changes, own } = applyEvents(tw, events, ownPos);
      for (const c of changes) notices.push(`${c.target.name[0].toUpperCase()}${c.target.name.slice(1)} ${c.state}`);
      return own;
    },
    /** Notices since the last call, joined (several kills at once read as one line). */
    takeNotice() { return notices.length ? notices.splice(0).slice(-3).join(' · ') : null; },
    /** Each frame: models follow the targets. */
    frame(dt) { clock += dt; meshes?.update(dt); },
    /** The chosen target for the marker ({ target, destroyed }), or null when hidden or none. */
    marker(x, z) { return picker.shown ? chosen(picker, everything(), x, z, clock) : null; },
    /** Enemy aircraft to include in the marker and target view (Phase 6): fn() -> [{ id, pos, size, name, state }]. */
    setAirTargets(fn) { airTargets = fn; },
    /** The target view's target near (x, z): the chosen one, else the nearest standing one. */
    focus(x, z) {
      const c = chosen(picker, everything(), x, z, clock);
      if (!c) return null;
      const t = c.target;
      return { x: t.pos.x, y: t.pos.y + t.size.h / 2, z: t.pos.z, name: t.name };
    },
    /** Tab: show the marker on the next standing target. Returns false if there is none. */
    next(x, z) { return Boolean(pickNext(picker, everything(), x, z)); },
    /** Shift+Tab: hide the marker. */
    hide() { hideMarker(picker); },
  };
}
