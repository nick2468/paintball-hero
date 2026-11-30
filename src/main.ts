// The entry point of the game. It connects the controls, the game rules, the sounds and
// the 3D view. The rules live in src/game.ts; this file only joins things up.

import './style.css';
import { showFrozenLook } from './characters/frost';
import { buildCharacter, type CharacterModel } from './characters/model';
import { buildViewmodel } from './characters/viewmodel';
import { FlyingPaint, showPaintOn, Splashes } from './combat/paint-view';
import type { Point3 } from './combat/rays';
import { startFrameCounter } from './fps';
import type { TeamName } from './field/layout';
import {
  eyes,
  fighter,
  type GameEvent,
  type GameState,
  newGame,
  paintHit,
  respawn,
  update,
} from './game';
import { startControls } from './input';
import { makeFrozenScreen } from './screens/frozen';
import { makeHud } from './screens/hud';
import { byId } from './screens/page';
import { orderFor, secondsLeft } from './points';
import { loudnessAt, playClick, playShot, playSplat, startSound } from './sound';
import { addTestHooks } from './test-hooks';
import { createView } from './view';

const container = byId('view');
const hint = byId('hint');

let game: GameState = newGame();
const found = game.fighters.find((f) => f.info.isPlayer)?.info;
if (!found) throw new Error('The teams have no player.');
const you = found;

const view = createView(container);
const controls = startControls(container, you.startYaw);
const frameCounter = startFrameCounter();
const hud = makeHud();

// Every other character gets a model. The player sees their own arm and gun instead.
const models = new Map<string, CharacterModel>();
for (const f of game.fighters) {
  if (f.info.isPlayer) continue;
  const model = buildCharacter(f.info);
  view.scene.add(model.object);
  models.set(f.info.id, model);
}
const viewmodel = buildViewmodel(you);
view.camera.add(viewmodel.object);
const flyingPaint = new FlyingPaint(view.scene);
const splashes = new Splashes(view.scene);

const frozenScreen = makeFrozenScreen(() => {
  handle(respawn(game, you.id));
});

// Browsers only allow sound after a click or a key press.
window.addEventListener('keydown', startSound);
window.addEventListener('mousedown', startSound);

function distanceToPlayer(at: Point3): number {
  const eye = eyes(fighter(game, you.id));
  return Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
}

/** Plays sounds and shows pictures for the things that happened. */
function show(events: readonly GameEvent[]): void {
  for (const e of events) {
    switch (e.kind) {
      case 'shot':
        playShot(loudnessAt(distanceToPlayer(e.at)));
        break;
      case 'click':
        if (e.characterId === you.id) playClick();
        break;
      case 'splat':
        playSplat(loudnessAt(distanceToPlayer(e.at)));
        splashes.add(e.at, e.team);
        break;
      case 'froze':
        if (e.characterId === you.id) {
          controls.unlock(); // So the player can click a button.
          frozenScreen.show();
        }
        break;
      case 'respawned':
        if (e.characterId === you.id) frozenScreen.hide();
        break;
      case 'friendlyPaint':
        break; // Points come in phase 6.
    }
  }
}

function handle(result: { state: GameState; events: GameEvent[] }): void {
  game = result.state;
  show(result.events);
}

addTestHooks(
  () => game,
  (state) => (game = state),
  (id: string, team: TeamName) => handle(paintHit(game, id, team)),
  (text) => hud.message(text),
);

container.dataset.characters = String(game.fighters.length);
container.dataset.characterModels = String(models.size);

view.start((seconds) => {
  frameCounter?.(seconds);
  const { look } = controls;
  handle(
    update(
      game,
      {
        forward: controls.held('moveForward'),
        back: controls.held('moveBack'),
        left: controls.held('moveLeft'),
        right: controls.held('moveRight'),
        jump: controls.held('jump'),
        shoot: controls.held('shoot'),
        yaw: look.yaw,
        pitch: look.pitch,
      },
      seconds,
    ),
  );

  for (const f of game.fighters) {
    const model = models.get(f.info.id);
    if (!model) continue;
    model.object.position.set(f.mover.position.x, f.mover.feetY, f.mover.position.z);
    model.object.rotation.y = f.yaw;
    model.gun.setPaintballs(f.load.paintballs);
    showPaintOn(model.object, f.status.paint);
    showFrozenLook(model.object, f.status.frozen, true);
  }
  flyingPaint.show(game.paintballs);
  splashes.update(seconds);

  const me = fighter(game, you.id);
  viewmodel.gun.setPaintballs(me.load.paintballs);
  showFrozenLook(viewmodel.object, me.status.frozen, false);
  const eye = eyes(me);
  view.camera.position.set(eye.x, eye.y, eye.z);
  view.camera.rotation.set(look.pitch, look.yaw, 0);

  hud.show({
    score: game.score,
    secondsLeft: secondsLeft(game.time),
    captures: game.captures,
    load: me.load,
    health: me.status.health,
    order: orderFor(you.team, game.score),
  });
  hint.hidden = controls.locked() || me.status.frozen;
  // Browser tests read these.
  container.dataset.playerX = me.mover.position.x.toFixed(2);
  container.dataset.playerZ = me.mover.position.z.toFixed(2);
  container.dataset.playerHealth = String(me.status.health);
  container.dataset.playerPaintballs = String(me.load.paintballs);
});
