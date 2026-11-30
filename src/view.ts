// The 3D view: the renderer, the sky, the sunlight with shadows, and the camera.
// Phase 2 uses a temporary camera that looks down at the whole field.

import * as THREE from 'three';
import { buildField } from './field/field';
import { palette } from './field/palette';
import { field } from './settings';

const sunHeight = 90;
const sunDistance = 60; // How far north-west of the field centre the sun stands.
const shadowMapSize = 4096;
const shadowReach = 80; // Half the size of the area that gets shadows.
const overviewCamera = { fov: 42, height: 85, south: 80, margin: 1.15 };

/**
 * Moves the overview camera back until the whole field fits in the view, whatever the
 * shape of the window. The camera keeps the same tilt.
 */
function fitOverview(camera: THREE.PerspectiveCamera, centre: THREE.Vector3): void {
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  const halfWideFov = Math.atan(Math.tan(halfFov) * camera.aspect);
  const halfLength = (field.lengthSteps / 2) * overviewCamera.margin;
  const halfWidth = (field.widthSteps / 2) * overviewCamera.margin;
  const distance = Math.max(halfLength / Math.tan(halfWideFov), halfWidth / Math.tan(halfFov));
  const direction = new THREE.Vector3(0, overviewCamera.height, overviewCamera.south).normalize();
  camera.position.copy(centre).addScaledVector(direction, distance);
  camera.lookAt(centre);
}

/** Adds sky light and sunlight from high in the north-west (SPEC 13.1). */
function addLights(scene: THREE.Scene, centre: THREE.Vector3): void {
  scene.add(new THREE.HemisphereLight(palette.skyLight, palette.groundLight, 1.2));
  const sun = new THREE.DirectionalLight(palette.sunlight, 2.4);
  // North is towards smaller z, and west is towards smaller x.
  sun.position.set(centre.x - sunDistance, sunHeight, centre.z - sunDistance);
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  const cam = sun.shadow.camera;
  cam.left = -shadowReach;
  cam.right = shadowReach;
  cam.top = shadowReach;
  cam.bottom = -shadowReach;
  cam.near = 1;
  cam.far = 300;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
}

/** Starts the 3D view inside the given element. */
export function startView(container: HTMLElement): void {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.sky);
  const centre = new THREE.Vector3(field.lengthSteps / 2, 0, field.widthSteps / 2);
  addLights(scene, centre);
  scene.add(buildField());

  const camera = new THREE.PerspectiveCamera(overviewCamera.fov, 1, 0.5, 1000);

  function fitToContainer(): void {
    const width = container.clientWidth;
    const height = container.clientHeight;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fitOverview(camera, centre);
  }
  fitToContainer();
  window.addEventListener('resize', fitToContainer);

  let firstFrame = true;
  renderer.setAnimationLoop(() => {
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      // Browser tests wait for this mark before they check the page.
      container.dataset.view = 'ready';
    }
  });
}
