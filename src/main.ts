// The entry point of the game. It connects the controls, the characters and the 3D view.

import './style.css';
import { buildCharacter } from './characters/model';
import { makeTeams } from './characters/roster';
import { buildViewmodel } from './characters/viewmodel';
import { startControls } from './input';
import { type MoverState, startState, step } from './movement';
import { body } from './settings';
import { createView } from './view';

const container = document.querySelector<HTMLElement>('#view');
const hint = document.querySelector<HTMLElement>('#hint');
if (!container || !hint) throw new Error('The page is missing #view or #hint.');

const characters = makeTeams();
const you = characters.find((c) => c.isPlayer);
if (!you) throw new Error('The teams have no player.');

const view = createView(container);

// Every other character stands at their start, facing No Man's Land. The player has no
// body model: they see their own arm and gun instead.
const others = characters.filter((c) => !c.isPlayer);
for (const c of others) {
  const model = buildCharacter(c);
  const at = startState(c.start);
  model.object.position.set(c.start.x, at.feetY, c.start.z);
  model.object.rotation.y = c.startYaw;
  view.scene.add(model.object);
}
view.camera.add(buildViewmodel(you).object);

const controls = startControls(container, you.startYaw);
let player: MoverState = startState(you.start);

// Browser tests read these.
container.dataset.characters = String(characters.length);
container.dataset.characterModels = String(others.length);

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
    you.speed,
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
