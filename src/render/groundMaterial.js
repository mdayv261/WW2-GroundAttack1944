// The ground's material: land-cover colours from the vertices, with a patchwork of 1944 fields
// painted over the farmland in the shader, so field edges stay sharp at any height. Fields are small
// strips everywhere (before the post-war land consolidation) and small hedged squares in the bocage
// (src/world/countryside1944.js); each takes a summer crop colour. The strips' direction changes
// from one square kilometre to the next, like the old open-field furlongs.
// Vertex attributes: `field` (1 on farmland, 0 elsewhere) and `bocage` (1 in the bocage).

import * as THREE from 'three';
import { COUNTRYSIDE, BOCAGE_ROW_SHIFT } from '../world/countryside1944.js';

/** Display choices (not geographical data): summer crop colours, July-August. */
const LOOK = {
  open: [0xc4ad62, 0xd3c590, 0x8da05a, 0xb59e58, 0x9aa865, 0x8a7a58], // ripe wheat, stubble, pasture, barley, hay, fallow
  bocage: [0x76944f, 0x6a8a46, 0x84a05a, 0xb9a560, 0x7f9a55, 0x93a663], // mostly pasture, some corn
  blockSize: 1000, // m: the strips keep one direction within each block
  edgeShade: 0.86, // brightness at a field's edge, for a faint boundary line
  edgeWidth: 0.06, // share of a field across its edge line
  fadeNear: 2500, // m: beyond this the patchwork blends into the average crop colour (no shimmer)
  fadeFar: 7000,
};

const average = (list) => {
  const sum = new THREE.Color(0, 0, 0);
  for (const c of list) sum.add(new THREE.Color(c));
  return sum.multiplyScalar(1 / list.length).getHex();
};

const glslColours = (list) => list.map((c) => {
  const k = new THREE.Color(c);
  return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})`;
}).join(', ');

export function createGroundMaterial() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float field;
        attribute float bocage;
        varying float vField;
        varying float vBocage;
        varying vec2 vGround;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vField = field;
        vBocage = bocage;
        vGround = (modelMatrix * vec4(position, 1.0)).xz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vField;
        varying float vBocage;
        varying vec2 vGround;
        const vec3 OPEN[6] = vec3[6](${glslColours(LOOK.open)});
        const vec3 BOCAGE[6] = vec3[6](${glslColours(LOOK.bocage)});
        const vec3 OPEN_AVG = ${glslColours([average(LOOK.open)])};
        const vec3 BOCAGE_AVG = ${glslColours([average(LOOK.bocage)])};
        float fieldHash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vField > 0.01) {
          vec2 block = floor(vGround / ${LOOK.blockSize.toFixed(1)});
          float small = step(0.5, vBocage);
          // Open-field strips turn from block to block; the bocage grid stays square to the map, so
          // the field-edge trees (countrysideMeshes.js) line up with it.
          float turn = fieldHash(block) * 3.14159 * (1.0 - small);
          vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * vGround;
          // Bocage rows are staggered (BOCAGE_ROW_SHIFT m per row, wrapped), like countrysideMeshes.js.
          q.x += small * mod(floor(q.y / ${COUNTRYSIDE.bocageField.toFixed(1)}) * ${BOCAGE_ROW_SHIFT.toFixed(1)}, ${COUNTRYSIDE.bocageField.toFixed(1)});
          vec2 size = mix(vec2(${COUNTRYSIDE.fieldWidth.toFixed(1)}, ${COUNTRYSIDE.fieldLength.toFixed(1)}), vec2(${COUNTRYSIDE.bocageField.toFixed(1)}), small);
          vec2 f = q / size;
          vec2 cell = floor(f);
          int pick = int(fieldHash(cell + block * 17.0) * 5.999);
          vec3 crop = mix(OPEN[pick], BOCAGE[pick], small);
          vec2 e = min(fract(f), 1.0 - fract(f));
          float edge = mix(${LOOK.edgeShade.toFixed(2)}, 1.0, smoothstep(0.0, ${LOOK.edgeWidth.toFixed(2)}, min(e.x, e.y)));
          float fade = smoothstep(${LOOK.fadeNear.toFixed(1)}, ${LOOK.fadeFar.toFixed(1)}, length(vViewPosition));
          vec3 far = mix(OPEN_AVG, BOCAGE_AVG, small);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(crop * edge, far, fade), vField);
        }`);
  };
  return mat;
}
