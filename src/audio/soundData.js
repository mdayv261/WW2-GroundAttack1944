// Sound choices (D61): which kind of engine each aircraft has, and its cylinders (the note of a
// piston engine is its firing frequency, rpm / 60 × cylinders / 2), and the character of each gun.
// Pure: also the distance rules (sound takes time to arrive and fades) and the limit on how many
// shots are sounded at once.

import { sourced, estimate } from '../aircraft/common.js';

const NOT_IN_SOURCES = (what) => `${what}; the cylinder count is not in the sources read`;

export const ENGINE_SOUND = {
  p47d30: { kind: 'radial', cylinders: estimate(18, NOT_IN_SOURCES('P&W R-2800 Double Wasp, a two-row radial')) },
  fw190a8: { kind: 'radial', cylinders: estimate(14, NOT_IN_SOURCES('BMW 801, a two-row radial')) },
  typhoon1b: { kind: 'sabre', cylinders: sourced(24, 'S32', 'Napier Sabre, H-24') },
  bf109g6: { kind: 'v12', cylinders: sourced(12, 'S40', 'DB 605, inverted V12') },
  p38j25: { kind: 'v12', cylinders: estimate(12, NOT_IN_SOURCES('Allison V-1710, a V12')) },
  mosquitofb6: { kind: 'v12', cylinders: estimate(12, NOT_IN_SOURCES('Rolls-Royce Merlin, a V12')) },
  me262a1a: { kind: 'jet', cylinders: estimate(0, 'Jumo 004 turbojet: no cylinders; a whine and roar instead') },
};

/** Guns: the crack of a shot (display choices): filter centre (Hz), decay (s), loudness, lowest thump (Hz). */
export const GUN_SOUND = {
  browning303: { freq: 2600, decay: 0.035, gain: 0.35, thump: 0 },
  browning50: { freq: 1500, decay: 0.06, gain: 0.5, thump: 110 },
  mg131: { freq: 1600, decay: 0.055, gain: 0.48, thump: 110 },
  hispano20: { freq: 900, decay: 0.09, gain: 0.65, thump: 80 },
  mg151: { freq: 950, decay: 0.085, gain: 0.62, thump: 80 },
  mk108: { freq: 500, decay: 0.14, gain: 0.8, thump: 55 },
};

/** Speed of sound near the ground (m/s), for the delay of distant bursts. */
export const SOUND_SPEED = 340;
/** Shots of one gun type sounded per second at most; more are folded into these (the ear cannot tell). */
export const MAX_SHOTS_PER_SECOND = 40;

/** A piston engine's firing frequency (Hz) at `rpm`: four-stroke, each cylinder fires every second turn. */
export function firingFrequency(rpm, cylinders) {
  return (rpm / 60) * (cylinders / 2);
}

/** Delay (s) and loudness (0..1) of a sound made `d` m away, loudness `ref` at 1 m scaled down with distance. */
export function atDistance(d, refDistance = 50) {
  return { delay: d / SOUND_SPEED, gain: Math.min(1, refDistance / Math.max(refDistance, d)) };
}

/** How many of `count` shots in a frame of `dt` s to sound, so no more than MAX_SHOTS_PER_SECOND play. */
export function shotsToPlay(count, dt) {
  return Math.min(count, Math.max(1, Math.round(MAX_SHOTS_PER_SECOND * dt)));
}

/** Sound output delay (s) above which the player is told (D61): AirPlay adds about 2 s, Bluetooth often 0.2-0.5 s. */
export const LATENCY_WARNING = 0.25;

/** The notice for a long sound output delay, or null when it is short (or unknown). */
export function latencyWarning(outputLatency) {
  if (!(outputLatency > LATENCY_WARNING)) return null;
  return `Your sound output adds ${outputLatency.toFixed(1)} s delay (AirPlay or Bluetooth?). Choose the Mac's speakers or wired headphones in System Settings → Sound for instant sound`;
}

