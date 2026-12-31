// Entry point. Choose an aircraft and a start, and fly with the joystick (Logitech Extreme 3D Pro)
// or the keyboard. The physics runs at a fixed 120 Hz (core/fixedStepLoop.js); the screen draws
// the latest state.

import { createScene } from './render/scene.js';
import { createFixedStepLoop } from './core/fixedStepLoop.js';
import { createControlInput } from './core/controlInput.js';
import { AIRCRAFT } from './aircraft/index.js';
import { buildModel } from './physics/aircraftModel.js';
import { createFlightState, step } from './physics/flightModel.js';
import { levelTrim } from './physics/performance.js';
import { createAutopilot, engageAutopilot, disengageAutopilot, autopilotControls, pilotOverride } from './physics/autopilot.js';
import { createKeyboard } from './input/keyboard.js';
import { Joystick } from './input/joystick.js';
import { updateControls } from './input/inputMapper.js';
import { createTwinLevers, applyTwinLevers, selectNextEngine, toggleRunning, toggleFeather } from './input/twinLevers.js';
import { equivalentAirspeed } from './physics/atmosphere.js';
import { UNIT } from './core/units.js';
import { createAircraftPlaceholder } from './render/aircraftPlaceholder.js';
import { createCameraRig } from './render/cameraRig.js';
import { createVisionEffects } from './render/visionEffects.js';
import { createTerrain } from './world/terrain.js';
import { createTileStreamer } from './world/tileStreamer.js';
import { AIRFIELDS, addAirfieldFlats, runwayStart } from './world/airfieldFlats.js';
import { concretePads } from './world/airfieldLayout.js';
import { createTerrainRenderer } from './render/terrainMesh.js';
import { createAirfieldMeshes } from './render/airfieldMeshes.js';
import { createLandmarkMeshes } from './render/landmarkMeshes.js';
import { createMapView } from './ui/mapView.js';
import { attitude } from './ui/instruments.js';
import { createDebugOverlay } from './ui/debugOverlay.js';
import { createTestPanel } from './ui/testPanel.js';
import { createInstruments } from './ui/instruments.js';
import { JoystickPanel } from './ui/joystickPanel.js';
import { createArmament, loadStores, fireGuns, releaseBombs, fireRockets, jettison, ammunition } from './weapons/armament.js';
import { createProjectiles, spawn, stepProjectiles } from './weapons/projectiles.js';
import { createWeaponMeshes, createStoreMeshes } from './render/weaponMeshes.js';
import { createGunsight } from './render/gunsight.js';
import { createPlaceLabels } from './render/placeLabels.js';
import { namesInRange } from './world/placeNames.js';
import { createTargetSession } from './targetSession.js';
import { createTargetMarker } from './render/targetMarker.js';
import { createAudioEngine } from './audio/audioEngine.js';
import { createEngineSound } from './audio/engineSound.js';
import { createWeaponSound } from './audio/weaponSound.js';
import { latencyWarning } from './audio/soundData.js';
import { aircraftTestFor, applyAircraftHits, ownBlastDamage, damageNotice, damageTrails } from './aircraftDamage.js';
import { createAirCombat, defaultRole } from './airCombat.js';
import * as THREE from 'three';

const START_THROTTLE = 0.7;
const NOTICE_SECONDS = 4;

const { renderer, scene, camera, followGround, groundPlane } = createScene(document.getElementById('app'));
const status = document.getElementById('status');
const noticeEl = document.getElementById('notice');
const overlay = createDebugOverlay(document.getElementById('flightdata'));
const instruments = createInstruments(document.getElementById('instruments'));
const keyboard = createKeyboard();
const rig = createCameraRig(camera, renderer.domElement);
const vision = createVisionEffects(document.body);
const weaponMeshes = createWeaponMeshes(scene);
const gunsight = createGunsight(document.body);
const placeLabels = createPlaceLabels(document.body); // town and airfield names within 10 miles (O, D56)
const targetMarker = createTargetMarker(document.body); // the chosen ground target (Tab, D60)
// Sound (D61): made in code; starts with the Start button or a key press (browsers require one).
const audio = createAudioEngine();
const engineSound = createEngineSound(audio);
const weaponSound = createWeaponSound(audio);
window.addEventListener('keydown', () => audio.start());
const WHISTLE_NEAR = 400; // m: a falling bomb this close to the camera is heard
let latencyChecked = false; // the sound output delay is checked once, after the sound starts
const WEAPON_VIEW_LINGER = 4; // s the weapon view stays on the impact point (after any fuze delay)
const eyeVec = new THREE.Vector3();

// The France map (D43): terrain streamed in 10 km tiles around the aircraft, the 1944 airfields,
// and the 2D map. Until it loads (or if the data is missing) the aircraft flies over the flat field.
const MAP_URL = `${import.meta.env.BASE_URL}map/`;
const terrain = createTerrain();
const worldView = createTerrainRenderer(scene, terrain);
let landmarks = null; // the cathedrals and the Eiffel Tower (Phase 4 part B)
const streamer = createTileStreamer(MAP_URL, terrain, {
  onTile: (tile) => { worldView.addTile(tile); landmarks?.setHeights(); targets?.onTile(tile); },
  onDrop: (i, j) => { worldView.dropTile(i, j); targets?.onDrop(i, j); },
});
const mapView = createMapView(document.body, MAP_URL);
const targets = createTargetSession(scene, (kind, pos, size) => weaponMeshes.puff(kind, pos, size), mapView); // Phase 5 part B
const heightAt = (x, z) => terrain.height(x, z);
const air = createAirCombat(scene, (kind, pos, size) => weaponMeshes.puff(kind, pos, size)); // AI aircraft (Phase 6)
targets.setAirTargets(() => air.markers());
let worldReady = false;
const worldLoading = streamer.loadOverview().then((overview) => {
  addAirfieldFlats(terrain, concretePads);
  worldView.addHorizon(overview);
  scene.add(createAirfieldMeshes((g) => terrain.height(g.x, g.z)));
  landmarks = createLandmarkMeshes((x, z) => terrain.height(x, z));
  scene.add(landmarks.group);
  groundPlane.visible = false;
  worldReady = true;
}).catch((e) => {
  console.warn(`France map not loaded (${e.message}); flying over flat ground`);
});

let noticeUntil = 0;
function notice(text) {
  noticeEl.textContent = text;
  noticeEl.style.display = 'block';
  noticeUntil = performance.now() + NOTICE_SECONDS * 1000;
}
const joystick = new Joystick();
const joystickPanel = new JoystickPanel(joystick);
let joystickSeen = false;

const sim = { model: null, state: null, controls: createControlInput(), autopilot: createAutopilot(), levers: null, mesh: null, start: null, paused: false, messageIds: [], gearWarned: false, flapEvents: 0, flapWarned: false,
  arm: null, stores: null, world: createProjectiles(), events: [], followed: null, shots: {}, flakShots: 0 };
const SIDE = ['Left engine', 'Right engine'];
if (import.meta.env.DEV) { window.__sim = sim; window.__scene = scene; window.__targets = targets; window.__audio = () => audio; window.__air = air; } // development only: lets the browser checks place the aircraft

async function airStart(start) {
  audio.start(); // within the Start click, so the browser allows sound
  if (!latencyChecked) {
    latencyChecked = true;
    // The browser knows the output's delay once the sound is running.
    setTimeout(() => { const w = latencyWarning(audio.ctx?.outputLatency); if (w) notice(w); }, 6000);
  }
  sim.start = start;
  sim.state = null; // stop the old flight, so the map loads around the new start, not the old aircraft
  await worldLoading;
  const field = AIRFIELDS.find((g) => g.id === start.airfield) ?? AIRFIELDS[0];
  const ground = worldReady ? terrain : null;
  let place = { x: field.x, z: field.z, heading: field.headingRad };
  if (start.onGround || start.targets) {
    if (start.onGround) place = runwayStart(field);
    notice(`Loading the map around ${field.name}…`);
    if (worldReady) await streamer.ready(place.x, place.z);
  }
  targets.start(field, Boolean(start.targets) && worldReady, heightAt);
  sim.model = buildModel(AIRCRAFT[start.id]);
  sim.controls = createControlInput();
  disengageAutopilot(sim.autopilot);
  if (start.onGround) {
    // Runway start: engine running at idle, wheels down, brakes on (hold Space or button 12 to keep them on).
    sim.state = createFlightState(sim.model, { ...start, ...place, surface: field.surface, ground });
    sim.controls.throttle = 0;
    sim.controls.gearDown = true;
  } else {
    // Air start over the chosen airfield, at least 300 m above the ground there.
    const altitude = Math.max(start.altitude, (ground?.height(place.x, place.z) ?? 0) + 300);
    const trim = levelTrim(sim.model, start.speed, altitude, sim.model.mass.reference, START_THROTTLE);
    sim.state = createFlightState(sim.model, { ...start, ...place, altitude, ground, pitch: trim?.pitch ?? 0 });
    sim.controls.throttle = START_THROTTLE;
    // Start trimmed: elevator trim set to hold level flight hands-off (within its range).
    sim.controls.pitchTrim = trim ? Math.max(-1, Math.min(1, trim.elevator / sim.model.controls.trim)) : 0;
  }
  // Weapons (Phase 5): the chosen loadout's stores add mass and drag until released.
  sim.arm = createArmament(sim.model, start.id, start.loadout, start.fuze);
  loadStores(sim.arm, sim.state, sim.model);
  sim.world = createProjectiles();
  sim.followed = null;
  // AI aircraft (Phase 6): opponents in their role; in watch mode an AI pilot flies the player's aircraft too.
  const role = start.opponentRole === 'auto' ? defaultRole(sim.model.side) : start.opponentRole;
  const where = { target: { x: field.x, y: heightAt(field.x, field.z), z: field.z }, groundTargets: () => targets.groundTargets() };
  air.start(start.opponents ? { count: start.opponents, type: start.opponentType, skill: start.opponentSkill, role } : null, { state: sim.state, model: sim.model, side: sim.model.side }, ground, where);
  if (start.watch) {
    const ownRole = sim.model.side === 'German' ? 'interceptor' : sim.arm.stations.length ? 'attacker' : 'fighter';
    const pick = () => targets.groundTargets().find((t) => t.state !== 'destroyed' && t.type !== 'flak') ?? { pos: where.target };
    air.watchPlayer({ model: sim.model, state: sim.state, arm: sim.arm, side: sim.model.side }, start.watch, ownRole, pick);
  }
  sim.levers = createTwinLevers(sim.controls, sim.model.engines.length);
  sim.messageIds = sim.state.engines.map((e) => e.messageId ?? 0);
  sim.gearWarned = false;
  sim.flapEvents = 0;
  sim.flapWarned = false;
  if (sim.mesh) scene.remove(sim.mesh);
  sim.mesh = createAircraftPlaceholder(sim.model);
  sim.stores = createStoreMeshes(sim.arm);
  sim.mesh.add(sim.stores.group);
  scene.add(sim.mesh);
  rig.reset();
}

function handle(action) {
  if (action === 'restart') airStart(sim.start);
  else if (action === 'pause') sim.paused = !sim.paused;
  else if (action === 'readout') overlay.toggle();
  else if (action === 'joystickPanel') joystickPanel.toggle();
  else if (action === 'view') notice(`View: ${rig.next()}`);
  else if (action === 'map') mapView.toggle(sim.state ? { x: sim.state.pos.x, z: sim.state.pos.z } : null);
  else if (action === 'labels') notice(placeLabels.toggle() ? 'Place names on (within 10 miles)' : 'Place names off');
  else if (action === 'nextTarget' && sim.state) { if (!targets.next(sim.state.pos.x, sim.state.pos.z)) notice('No targets (tick "Target range" on the panel)'); }
  else if (action === 'hideTarget') targets.hide();
  else if (action === 'sound') notice(audio.toggleMute() ? 'Sound on' : 'Sound off');
  else if (!sim.state) return;
  else if (action === 'engineSelect') notice(selectNextEngine(sim.levers, sim.controls));
  else if (action === 'engineRun') notice(toggleRunning(sim.levers, sim.controls, sim.state.engines.map((e) => (e.jet ? e.lit || e.starting : e.running !== false))));
  else if (action === 'feather') notice(toggleFeather(sim.levers, sim.controls, sim.model));
  else if (action === 'autopilot') toggleAutopilot();
  else if (['releaseBombs', 'fireRockets', 'fireSalvo', 'jettison'].includes(action)) weaponAction(action);
}

/** Bombs, rockets and jettison (Q, T, Shift+T, Y or their buttons). */
function weaponAction(action) {
  if (sim.state.crashed) return;
  const put = (p) => spawn(sim.world, p);
  if (action === 'releaseBombs') {
    const n = releaseBombs(sim.arm, sim.state, put);
    if (n) weaponSound.bombRelease();
    notice(n ? `${n} bomb${n > 1 ? 's' : ''} away (fuze ${sim.arm.fuzeDelay} s)` : 'No bombs left');
  } else if (action === 'jettison') {
    const j = jettison(sim.arm, sim.state, put);
    notice(j.bombs || j.launchers ? `Jettisoned: ${j.bombs} bombs (unarmed)${j.launchers ? `, ${j.launchers} rocket launchers` : ''}` : 'Nothing to jettison (RP-3s go only by firing)');
  } else if (!fireRockets(sim.arm, sim.state, put, action === 'fireSalvo')) notice('No rockets left');
  else weaponSound.rocket();
  sim.stores.refresh();
  if (sim.arm.released.length) sim.followed = { p: sim.arm.released[0], until: Infinity };
}

/** Autopilot (H, D45): on holds the present heading and height; refused on the ground. */
function toggleAutopilot() {
  const ap = sim.autopilot;
  if (ap.on) { disengageAutopilot(ap); notice('Autopilot off'); return; }
  if (pilotOverride(sim.controls)) { notice('Autopilot: centre the stick and rudder first'); return; }
  notice(engageAutopilot(ap, sim.state, sim.controls) ? `Autopilot on: ${autopilotText()}` : 'Autopilot: not on the ground');
}

/** Held heading and height, in the aircraft's units (Allied feet, German metres). */
function autopilotText() {
  const ap = sim.autopilot;
  const height = sim.model.side === 'German' ? `${Math.round(ap.height)} m` : `${Math.round(ap.height / UNIT.FT).toLocaleString('en-GB')} ft`;
  return `heading ${String(Math.round(ap.heading) % 360).padStart(3, '0')}° · ${height}`;
}

/** The autopilot hands back control on a firm stick movement, a crash or touching down. */
function checkAutopilot() {
  const ap = sim.autopilot;
  if (!ap.on) return;
  if (pilotOverride(sim.controls)) { disengageAutopilot(ap); notice('Autopilot off: you have control'); }
  else if (sim.state.crashed || sim.state.onGround) disengageAutopilot(ap);
}

/** Engine events (jet flame-out, compressor stall, relight refused) and the Me 262's gear-speed limit. */
function engineMessages() {
  sim.state.engines.forEach((e, i) => {
    if (e.messageId !== undefined && e.messageId !== sim.messageIds[i]) {
      sim.messageIds[i] = e.messageId;
      notice(`${sim.state.engines.length > 1 ? SIDE[i] : 'Engine'}: ${e.message}`);
    }
  });
  const limit = sim.model.gearSpeedLimit;
  const ias = equivalentAirspeed(sim.state.out.speed ?? 0, sim.state.pos.y);
  if (limit && sim.controls.gearDown && sim.state.gearPos < 1 && ias > limit && !sim.gearWarned) {
    sim.gearWarned = true;
    notice(`Undercarriage lowered above ${Math.round(limit * 3.6)} km/h: the nose rises sharply (S47)`);
  }
  if (!sim.controls.gearDown) sim.gearWarned = false;
  // Flap overspeed (D47): a warning when the limit is passed, and each stage of damage.
  const fd = sim.state.flapDamage;
  if (fd.over > 0 && !sim.flapWarned) notice('Flap speed limit exceeded: raise the flaps or slow down');
  sim.flapWarned = fd.over > 0;
  if (fd.events !== sim.flapEvents) {
    sim.flapEvents = fd.events;
    notice(fd.torn ? `Overspeed: the ${fd.torn} flap has torn away` : 'Overspeed: the flaps are bent and jammed');
  }
}

const loop = createFixedStepLoop({
  step: (dt) => {
    if (!sim.state || sim.paused) return;
    const player = { id: 'player', state: sim.state, side: sim.model.side, model: sim.model, arm: sim.arm };
    const groundOf = worldReady ? heightAt : () => 0;
    if (air.watching) air.flyPlayer(dt, groundOf, player, sim.controls, sim.world);
    step(sim.model, sim.state, autopilotControls(sim.autopilot, sim.state, sim.controls, dt), dt);
    if (!sim.state.crashed) {
      fireGuns(sim.arm, sim.state, { mg: sim.controls.fireMg, cannon: sim.controls.fireCannon }, dt, (p) => {
        sim.shots[p.type] = (sim.shots[p.type] ?? 0) + 1;
        spawn(sim.world, { ...p, owner: 'player' }); // never strikes its own aircraft
      });
    }
    targets.step(dt, heightAt);
    if (sim.start.flak) {
      // The guns engage the nearest enemy aircraft, the AI's included; their accuracy follows the AI level unless set.
      const flying = [player, ...air.aircraft].filter((a) => !a.state.crashed).map((a) => ({ id: a.id, pos: a.state.pos, vel: a.state.vel, side: a.side }));
      const skill = sim.start.flakSkill === 'AI' ? sim.start.opponentSkill : sim.start.flakSkill;
      targets.flak(dt, flying, skill, (p) => { sim.flakShots += 1; spawn(sim.world, p); });
    }
    air.step(dt, sim.world, groundOf, player);
    stepProjectiles(sim.world, dt, worldReady ? terrain : null, targets.hitTest, aircraftTestFor([player, ...air.aircraft], dt));
    applyAircraftHits(sim.world.events);
    const blast = ownBlastDamage(sim.state, targets.afterProjectiles(sim.world.events, sim.state.pos));
    if (blast) notice(blast);
    sim.events.push(...sim.world.events);
  },
});

createTestPanel(document.getElementById('panel'), AIRCRAFT, airStart, (v) => audio.setVolume(v)).start();

let lastMs = performance.now();
let frames = 0;
let secondStart = lastMs;
let fps = 0;

function frame(nowMs) {
  const dt = Math.min(0.1, (nowMs - lastMs) / 1000);
  lastMs = nowMs;
  const joy = joystick.reading(sim.controls);
  if (joy && !joystickSeen) notice('Joystick found (J shows its controls)');
  joystickSeen = Boolean(joy);
  for (const action of updateControls(sim.controls, sim.model, keyboard, joy, dt)) handle(action);
  if (sim.levers) applyTwinLevers(sim.levers, sim.controls);
  loop.advance(dt);
  if (sim.state) { engineMessages(); checkAutopilot(); }

  if (sim.state) {
    const { pos, q } = sim.state;
    sim.mesh.position.set(pos.x, pos.y, pos.z);
    sim.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    sim.mesh.visible = rig.view !== 'cockpit';
    if (sim.mesh.userData.gear) sim.mesh.userData.gear.visible = sim.state.gearPos > 0.5;
    rig.update(sim.mesh, sim.model, joy?.hat ?? null, dt, followedWeapon(nowMs), rig.view === 'target' ? targets.focus(pos.x, pos.z) : null);
    targets.frame(dt);
    air.frame(dt, nowMs / 1000);
    const airNotice = air.takeNotice();
    if (airNotice) notice(airNotice);
    const aiShots = air.shotsNear(pos.x, pos.y, pos.z);
    if (aiShots) sim.shots.mg151 = (sim.shots.mg151 ?? 0) + aiShots; // enemy guns close by are heard
    targetMarker.update(camera, targets.marker(pos.x, pos.z), pos, sim.model.side === 'German' ? 'km' : 'mi');
    const targetNotice = targets.takeNotice();
    if (targetNotice) notice(targetNotice);
    const hurt = damageNotice(sim.state);
    if (hurt) notice(hurt);
    damageTrails(sim.model, sim.state, dt, (kind, p, size) => weaponMeshes.puff(kind, p, size));
    weaponMeshes.addEvents(sim.events);
    weaponSound.events(sim.events, camera.position);
    sim.events.length = 0;
    weaponSound.guns(sim.shots, dt, rig.view);
    sim.shots = {};
    weaponSound.flak(sim.flakShots);
    sim.flakShots = 0;
    const fp = sim.followed?.p;
    weaponSound.bomb(fp, Boolean(fp) && (rig.view === 'weapon' || Math.hypot(fp.pos.x - camera.position.x, fp.pos.y - camera.position.y, fp.pos.z - camera.position.z) < WHISTLE_NEAR));
    engineSound.update(sim.start.id, sim.paused ? [] : sim.state.out.engines, sim.model, sim.paused ? 0 : sim.state.out.speed ?? 0, rig.view);
    weaponMeshes.update(sim.world, dt, camera);
    gunsight.update(camera, rig.view === 'cockpit', eyeAt(), sim.mesh.quaternion, sim.arm.sight);
    if (worldReady) placeLabels.update(camera, namesInRange(mapView.places, AIRFIELDS, pos.x, pos.z), (x, z) => terrain.height(x, z));
    vision.update(sim.state.pilot, rig.view, sim.model.side);
    followGround(pos.x, pos.z);
    if (worldReady) { streamer.update(pos.x, pos.z); worldView.update(pos.x, pos.z); }
    mapView.update({ x: pos.x, z: pos.z, heading: (attitude(q).heading * Math.PI) / 180 });
    overlay.update(sim.model, sim.state, sim.controls, sim.levers);
    instruments.update(sim.model, sim.state, sim.controls);
  }
  joystickPanel.update();
  renderer.render(scene, camera);

  frames += 1;
  if (nowMs - secondStart >= 1000) {
    fps = frames;
    frames = 0;
    secondStart = nowMs;
  }
  if (nowMs > noticeUntil) noticeEl.style.display = 'none';
  status.textContent = `${fps} frames/s · ${joy ? 'joystick' : 'keyboard (press the trigger to use the joystick)'}${sim.paused ? ' · PAUSED (P)' : ''}${sim.autopilot.on ? ` · AUTOPILOT ${autopilotText()}` : ''}${sim.arm ? ` · ${weaponText()}` : ''}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/** Rounds and stores left, for the status line. */
function weaponText() {
  const a = ammunition(sim.arm);
  const parts = [];
  if (sim.arm.guns.some((g) => g.trigger === 'mg')) parts.push(`MG ${a.mg}`);
  if (sim.arm.guns.some((g) => g.trigger === 'cannon')) parts.push(`cannon ${a.cannon}`);
  if (sim.arm.stations.some((s) => s.store === 'bomb')) parts.push(`bombs ${a.bombs}`);
  if (sim.arm.stations.some((s) => s.store === 'rocket')) parts.push(`rockets ${a.rockets}`);
  return parts.join(' · ');
}

/** The pilot's eye in the world, where the gunsight line starts. */
function eyeAt() {
  return eyeVec.set(sim.arm.eye.x, sim.arm.eye.y, sim.arm.eye.z).applyQuaternion(sim.mesh.quaternion).add(sim.mesh.position);
}

/** The bomb or rocket the weapon view follows: in flight, then its impact point for a few seconds. */
function followedWeapon(nowMs) {
  const f = sim.followed;
  if (!f) return null;
  if (!f.p.done) return f.p;
  if (f.until === Infinity) f.until = nowMs + ((f.p.armed ? f.p.fuzeDelay ?? 0 : 0) + WEAPON_VIEW_LINGER) * 1000;
  if (nowMs > f.until) { sim.followed = null; return null; }
  return { pos: f.p.pos, vel: f.p.vel, landed: true };
}
