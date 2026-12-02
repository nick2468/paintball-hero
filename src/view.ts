// The 3D view: the renderer, the sky, the sunlight with shadows, and the first-person
// camera. It draws the scene. It does not decide anything about the game.

import * as THREE from 'three';
import { buildField } from './field/field';
import { palette } from './draw/palette';
import { field, graphics } from './settings';

const sunHeight = 90;
const sunDistance = 60; // How far north-west of the field centre the sun stands.
const shadowReach = 80; // Half the size of the area that gets shadows.
const fieldOfViewDegrees = 70;

/** Adds sky light and sunlight from high in the north-west (SPEC 13.1). */
function addLights(scene: THREE.Scene, centre: THREE.Vector3, shadowSize: number): void {
  scene.add(new THREE.HemisphereLight(palette.skyLight, palette.groundLight, 1.2));
  const sun = new THREE.DirectionalLight(palette.sunlight, 2.4);
  // North is towards smaller z, and west is towards smaller x.
  sun.position.set(centre.x - sunDistance, sunHeight, centre.z - sunDistance);
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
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

/** What the game needs from the 3D view. */
export interface View {
  /** Everything that is drawn. */
  readonly scene: THREE.Scene;
  /** The camera sees through the player's eyes. Things added to it move with it. */
  readonly camera: THREE.PerspectiveCamera;
  /** Starts drawing. Calls onFrame with the seconds since the last frame, before each draw. */
  start(onFrame: (seconds: number) => void): void;
}

/** The longest time one frame may cover, so a slow frame does not make things jump. */
const longestFrameSeconds = 0.1;

/**
 * Makes the 3D view inside the given element. Light graphics (on a touch screen, SPEC 17.3)
 * draw smaller shadows and a less sharp picture, so an iPad keeps up.
 */
export function createView(container: HTMLElement, light = false): View {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const mostPixelRatio = light ? graphics.lightMostPixelRatio : graphics.mostPixelRatio;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mostPixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.sky);
  const centre = new THREE.Vector3(field.lengthSteps / 2, 0, field.widthSteps / 2);
  addLights(
    scene,
    centre,
    light ? graphics.lightShadowMapSizePixels : graphics.shadowMapSizePixels,
  );
  scene.add(buildField());

  const camera = new THREE.PerspectiveCamera(fieldOfViewDegrees, 1, 0.05, 1000);
  camera.rotation.order = 'YXZ'; // Turn left and right first, then look up and down.
  scene.add(camera); // So that things added to the camera, such as the player's gun, draw.

  function fitToContainer(): void {
    renderer.setSize(container.clientWidth, container.clientHeight);
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
  }
  fitToContainer();
  window.addEventListener('resize', fitToContainer);

  return {
    scene,
    camera,
    start(onFrame) {
      const timer = new THREE.Timer();
      let firstFrame = true;
      renderer.setAnimationLoop(() => {
        timer.update();
        onFrame(Math.min(timer.getDelta(), longestFrameSeconds));
        renderer.render(scene, camera);
        if (firstFrame) {
          firstFrame = false;
          // Browser tests wait for this mark before they check the page.
          container.dataset.view = 'ready';
        }
      });
    },
  };
}
