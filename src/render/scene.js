// Three.js scene for the Phase 0 skeleton: a blue sky, a sun and a flat ground plane.
// Terrain, clouds and aircraft replace these placeholders in later phases.

import * as THREE from 'three';

/** Placeholder look of the empty world. Colours are display choices, not physical data. */
const LOOK = {
  skyColour: 0x7eb6e8,
  groundColour: 0x6f8f4e,
  groundSizeM: 20000,
  sunColour: 0xfff4e0,
  sunIntensity: 2.2,
  skyLightIntensity: 1.0,
  // Sun direction: high in the south-south-west, as on a summer afternoon in northern France.
  sunDirection: new THREE.Vector3(-0.3, 0.8, 0.5),
  cameraFovDeg: 60,
  cameraNearM: 0.5,
  cameraFarM: 30000,
  cameraHeightM: 300,
  cameraPitchDeg: -4,
};

export function createScene(canvasParent) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  canvasParent.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(LOOK.skyColour);
  scene.fog = new THREE.Fog(LOOK.skyColour, LOOK.cameraFarM * 0.2, LOOK.cameraFarM * 0.6);

  const sky = new THREE.HemisphereLight(LOOK.skyColour, LOOK.groundColour, LOOK.skyLightIntensity);
  scene.add(sky);

  const sun = new THREE.DirectionalLight(LOOK.sunColour, LOOK.sunIntensity);
  sun.position.copy(LOOK.sunDirection).normalize();
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(LOOK.groundSizeM, LOOK.groundSizeM),
    new THREE.MeshLambertMaterial({ color: LOOK.groundColour }),
  );
  ground.rotation.x = -Math.PI / 2; // lie flat: +Y is up
  scene.add(ground);

  const camera = new THREE.PerspectiveCamera(
    LOOK.cameraFovDeg,
    window.innerWidth / window.innerHeight,
    LOOK.cameraNearM,
    LOOK.cameraFarM,
  );
  camera.position.set(0, LOOK.cameraHeightM, 0);
  camera.rotation.x = THREE.MathUtils.degToRad(LOOK.cameraPitchDeg);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { renderer, scene, camera };
}
