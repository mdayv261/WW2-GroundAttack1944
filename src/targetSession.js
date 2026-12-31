// The target range in a flight (Phase 5 part B; D58): keeps the loaded map tiles, places the targets
// around the chosen airfield, moves them, applies the weapons' hits and bursts, catches the player's
// aircraft in its own bomb blast, and serves the target view, the map markers and the notices.

import { buildTargetRange } from './targets/targetRange.js';
import { createTargetWorld, stepTargets, hitTestFor, applyEvents, liveTargets } from './targets/targetWorld.js';
import { createTargetMeshes } from './render/targetMeshes.js';

export function createTargetSession(scene, puff, mapView) {
  const tiles = new Map(); // "i,j" -> tile, for placing targets on the real map
  let tw = createTargetWorld();
  let meshes = null;
  let hitTest = null;
  let focusId = null; // the target the target view looks at
  const notices = [];
  const clear = () => {
    meshes?.dispose();
    meshes = null;
    tw = createTargetWorld();
    hitTest = null;
    focusId = null;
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
    /** For stepProjectiles: which target a round's path strikes. */
    get hitTest() { return hitTest; },
    /** One physics step: move the convoys. */
    step(dt, heightOf) { stepTargets(tw, dt, heightOf); },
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
    frame(dt) { meshes?.update(dt); },
    /** The target view's target near (x, z): the chosen one while it stands, else the nearest standing one. */
    focus(x, z) {
      const live = liveTargets(tw, x, z);
      let t = live.find((q) => q.id === focusId) ?? live[0];
      if (!t) return null;
      focusId = t.id;
      return { x: t.pos.x, y: t.pos.y + t.size.h / 2, z: t.pos.z, name: t.name };
    },
    /** Tab: the next standing target, by distance. Returns its name. */
    next(x, z) {
      const live = liveTargets(tw, x, z);
      if (!live.length) return null;
      const k = live.findIndex((q) => q.id === focusId);
      const t = live[(k + 1) % live.length];
      focusId = t.id;
      return `${t.name}, ${(Math.hypot(t.pos.x - x, t.pos.z - z) / 1000).toFixed(1)} km`;
    },
  };
}
