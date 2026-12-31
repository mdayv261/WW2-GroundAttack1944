// Three.js scene: a sky that pales towards the horizon, the sun, summer haze that fades distant land
// into the horizon colour (Phase 4 part B), and a flat ground with a field pattern that follows
// the aircraft. The flat ground is the fallback when the France map data is missing; once the map
// loads, main.js hides it and the streamed terrain takes over (src/render/terrainMesh.js).

import * as THREE from 'three';
import { SUN } from '../world/sun.js';

/** Display choices for the empty world (not physical data). */
const LOOK = {
  skyColour: 0x7eb6e8,
  zenithColour: 0x4f86c9,
  horizonColour: 0xc4d4e0, // hazy summer horizon; distant land fades to it
  hazeStartM: 4000,
  hazeEndM: 38000,
  skyRadiusM: 38000,
  groundColour: 0x6f8f4e,
  fieldColours: ['#6f8f4e', '#7d9a55', '#8a9e5a', '#667f45', '#93a463'],
  fieldSizeM: 400, // one field square
  fieldsAcross: 16, // fields in the repeating ground texture
  groundSizeM: 60000,
  sunColour: 0xfff4e0,
  sunIntensity: 2.2,
  skyLightIntensity: 1.0,
  // Sun high in the south-south-west, as on a summer afternoon in northern France.
  sunDirection: new THREE.Vector3(SUN.x, SUN.y, SUN.z), // 15 July 1944, mid-afternoon (src/world/sun.js, D65)
  cameraFovDeg: 60,
  cameraNearM: 1,
  cameraFarM: 40000,
};

function fieldTexture() {
  const px = 32;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = LOOK.fieldsAcross * px;
  const g = canvas.getContext('2d');
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < LOOK.fieldsAcross; i += 1) {
    for (let j = 0; j < LOOK.fieldsAcross; j += 1) {
      g.fillStyle = LOOK.fieldColours[Math.floor(rand() * LOOK.fieldColours.length)];
      g.fillRect(i * px, j * px, px, px);
    }
  }
  g.strokeStyle = 'rgba(40,60,30,0.5)';
  for (let i = 0; i <= LOOK.fieldsAcross; i += 1) {
    g.beginPath(); g.moveTo(i * px, 0); g.lineTo(i * px, canvas.height); g.stroke();
    g.beginPath(); g.moveTo(0, i * px); g.lineTo(canvas.width, i * px); g.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.anisotropy = 8;
  const tile = LOOK.fieldsAcross * LOOK.fieldSizeM;
  tex.repeat.set(LOOK.groundSizeM / tile, LOOK.groundSizeM / tile);
  return { tex, tile };
}

/** A sky sphere around the camera: deep blue overhead, pale at the horizon. */
function skyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { zenith: { value: new THREE.Color(LOOK.zenithColour) }, horizon: { value: new THREE.Color(LOOK.horizonColour) } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 zenith; uniform vec3 horizon; varying vec3 vDir; void main() { float t = pow(clamp(vDir.y, 0.0, 1.0), 0.45); gl_FragColor = vec4(mix(horizon, zenith, t), 1.0); }',
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(LOOK.skyRadiusM, 32, 16), mat);
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  dome.onBeforeRender = (renderer, scene, camera) => dome.position.copy(camera.position);
  return dome;
}

export function createScene(canvasParent) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  canvasParent.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(LOOK.horizonColour);
  scene.fog = new THREE.Fog(LOOK.horizonColour, LOOK.hazeStartM, LOOK.hazeEndM);
  scene.add(skyDome());
  scene.add(new THREE.HemisphereLight(LOOK.skyColour, LOOK.groundColour, LOOK.skyLightIntensity));
  const sun = new THREE.DirectionalLight(LOOK.sunColour, LOOK.sunIntensity);
  sun.position.copy(LOOK.sunDirection).normalize();
  scene.add(sun);

  const { tex, tile } = fieldTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(LOOK.groundSizeM, LOOK.groundSizeM),
    new THREE.MeshLambertMaterial({ map: tex }),
  );
  ground.rotation.x = -Math.PI / 2; // lie flat: +Y is up
  scene.add(ground);

  const camera = new THREE.PerspectiveCamera(
    LOOK.cameraFovDeg, window.innerWidth / window.innerHeight, LOOK.cameraNearM, LOOK.cameraFarM,
  );
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /** Keep the ground centred under the aircraft, moving in whole texture tiles so it never slides. */
  function followGround(x, z) {
    ground.position.set(Math.round(x / tile) * tile, 0, Math.round(z / tile) * tile);
  }
  return { renderer, scene, camera, followGround, groundPlane: ground };
}
