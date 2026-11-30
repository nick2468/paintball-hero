// The entry point of the game. It connects the controls, the player and the 3D view.

import './style.css';
import { bases } from './field/layout';
import { startControls } from './input';
import { type MoverState, startState, step } from './movement';
import { body, speeds } from './settings';
import { createView } from './view';

/** The player starts facing east, towards No Man's Land (SPEC 4.4). */
const startYaw = -Math.PI / 2;

const container = document.querySelector<HTMLElement>('#view');
const hint = document.querySelector<HTMLElement>('#hint');
if (!container || !hint) throw new Error('The page is missing #view or #hint.');

const view = createView(container);
const controls = startControls(container, startYaw);
let player: MoverState = startState(bases.red.normalSpawn);

view.start((seconds) => {
  const { look } = controls;
  player = step(
    player,
    {
      forward: controls.held('moveForward'),
      back: controls.held('moveBack'),
      left: controls.held('moveLeft'),
      right: controls.held('moveRight'),
      jump: controls.held('jump'),
      yaw: look.yaw,
    },
    speeds.soldier,
    seconds,
  );

  const { camera } = view;
  camera.position.set(player.position.x, player.feetY + body.eyeHeightSteps, player.position.z);
  camera.rotation.set(look.pitch, look.yaw, 0);

  hint.hidden = controls.locked();
  // Browser tests read the player's position from here.
  container.dataset.playerX = player.position.x.toFixed(2);
  container.dataset.playerZ = player.position.z.toFixed(2);
});
