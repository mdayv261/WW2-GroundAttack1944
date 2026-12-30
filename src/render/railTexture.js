// Railway track as drawn (D51): two black rails on light-brown timber sleepers with stone ballast
// between them, painted in code into a small image that repeats along every railway ribbon. The
// image spans the full width of the track and one sleeper pitch along it.
//
// Drawn at twice real size so the rails can be seen from the air (product owner, D51); real figures
// in docs/MAP_DATA.md (S61, S62). Real rail heads (about 7 cm) would vanish from any height, so
// the rails are drawn wider still.

import * as THREE from 'three';

const SCALE = 2; // drawn size against real size (product owner, D51)

/** Real track sizes, m (docs/MAP_DATA.md). */
const REAL = {
  gauge: 1.435, // S61, standard gauge, used in France
  sleeperLength: 2.6, // S62, 2.59 m
  sleeperWidth: 0.25, // S62
  sleeperPitch: 0.65, // estimate: between S62's 0.79 m (UK, historical) and 0.48-0.50 m (North America)
};

/** Track as drawn, m. */
export const TRACK = {
  gauge: REAL.gauge * SCALE, // between the inner faces of the rails
  sleeperLength: REAL.sleeperLength * SCALE,
  sleeperWidth: REAL.sleeperWidth * SCALE,
  pitch: REAL.sleeperPitch * SCALE,
  railWidth: 0.3, // display choice: about twice the doubled rail head, so it shows from 300 m
  shoulder: 0.6, // display choice: ballast showing beyond the sleeper ends, each side
  colours: { rail: 0x1a1a1a, sleeper: 0xb08a5c, ballast: 0x8a847a }, // product owner: black rails, light-brown sleepers
};
TRACK.width = TRACK.sleeperLength + 2 * TRACK.shoulder; // the railway ribbon's width

/**
 * What lies at a point of the repeating image: `across` 0..1 over the track width, `along` 0..1 over
 * one sleeper pitch (the sleeper centred). Returns 'rail', 'sleeper' or 'ballast'.
 */
export function trackPartAt(across, along) {
  const x = Math.abs((across - 0.5) * TRACK.width); // m from the centre line
  const railIn = TRACK.gauge / 2;
  if (x >= railIn && x <= railIn + TRACK.railWidth) return 'rail';
  const y = Math.abs((along - 0.5) * TRACK.pitch); // m from the sleeper's centre line
  if (x <= TRACK.sleeperLength / 2 && y <= TRACK.sleeperWidth / 2) return 'sleeper';
  return 'ballast';
}

const PIXELS = { across: 128, along: 32 };

/** The repeating track image as a texture: clamped across, repeating along (texture v in pitches). */
export function createRailTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = PIXELS.across;
  canvas.height = PIXELS.along;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(PIXELS.across, PIXELS.along);
  for (let py = 0; py < PIXELS.along; py += 1) for (let px = 0; px < PIXELS.across; px += 1) {
    const hex = TRACK.colours[trackPartAt((px + 0.5) / PIXELS.across, (py + 0.5) / PIXELS.along)];
    const k = (py * PIXELS.across + px) * 4;
    img.data[k] = (hex >> 16) & 255; img.data[k + 1] = (hex >> 8) & 255; img.data[k + 2] = hex & 255; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}
