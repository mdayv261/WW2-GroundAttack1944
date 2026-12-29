// Three.js scene: a blue sky, the sun, haze, and a flat ground with a field pattern that follows
// the aircraft. The flat ground is the fallback when the France map data is missing; once the map
// loads, main.js hides it and the streamed terrain takes over (src/render/terrainMesh.js).

import * as THREE from 'three';

/** Display choices for the empty world (not physical data). */
const LOOK = {
  skyColour: 0x7eb6e8,
  groundColour: 0x6f8f4e,
  fieldColours: ['#6f8f4e', '#7d9a55', '#8a9e5a', '#667f45', '#93a463'],
  fieldSizeM: 400, // one field square
  fieldsAcross: 16, // fields in the repeating ground texture
  groundSizeM: 60000,
  sunColour: 0xfff4e0,
  sunIntensity: 2.2,
  skyLightIntensity: 1.0,
  // Sun high in the south-south-west, as on a summer afternoon in northern France.
  sunDirection: new THREE.Vector3(-0.3, 0.8, 0.5),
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

export function createScene(canvasParent) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  canvasParent.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(LOOK.skyColour);
  scene.fog = new THREE.Fog(LOOK.skyColour, LOOK.cameraFarM * 0.25, LOOK.cameraFarM * 0.9);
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
