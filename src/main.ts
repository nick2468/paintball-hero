// The entry point of the game. It connects the controls, the game rules, the sounds and
// the 3D view. The rules live in src/game.ts; this file only joins things up.

import './style.css';
import { showFrozenLook } from './characters/frost';
import { buildCharacter, type CharacterModel } from './characters/model';
import { buildViewmodel } from './characters/viewmodel';
import { GrenadeView } from './combat/grenade-view';
import { burstSize, FlyingPaint, showPaintOn, Splashes } from './combat/paint-view';
import type { Point3 } from './combat/rays';
import { startFrameCounter } from './fps';
import { FlagView } from './field/flag-view';
import type { TeamName } from './field/layout';
import {
  eyes,
  type Fighter,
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
import { secondsLeft } from './points';
import {
  loudnessAt,
  playBurst,
  playCheer,
  playClick,
  playShot,
  playSplat,
  startSound,
} from './sound';
import { addTestHooks } from './test-hooks';
import type { Job } from './characters/roster';
import type { AskResult } from './items';
import { brush, flag, movement } from './settings';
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
const flagView = new FlagView(view.scene);
const grenadeView = new GrenadeView(view.scene);

/** Each giver's name, for messages. */
const giverName: Readonly<Record<Job, string>> = {
  squadLeader: 'Squad leader',
  grenadeSoldier: 'Grenade soldier',
  ammoSoldier: 'Ammo soldier',
  thirdSoldier: 'Soldier',
  medic: 'Medic',
  supportGunner: 'Support gunner',
};

/** The message for asking a giver (SPEC 10.3). Getting the item needs no message. */
function askMessage(giver: Job, result: AskResult): string | null {
  switch (result.kind) {
    case 'frozen':
      return `${giverName[giver]} is frozen`;
    case 'wait':
      return `Wait ${result.seconds}s`;
    case 'full':
      return 'You are full';
    case 'given':
    case 'givesNothing':
      return null;
  }
}

/** A team's name, with a capital letter, for messages. */
const teamName: Readonly<Record<TeamName, string>> = { red: 'Red', blue: 'Blue' };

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
      case 'flagTaken':
        hud.message(`${teamName[e.flag]} flag taken!`);
        break;
      case 'flagDropped':
        hud.message(`${teamName[e.flag]} flag dropped!`);
        break;
      case 'flagHome':
        hud.message(`${teamName[e.flag]} flag is home`);
        break;
      case 'capture':
        hud.message(`${teamName[e.team]} captures!`);
        playCheer();
        break;
      case 'won':
        // The end screen comes in phase 10. Until then, the game stops with a message.
        hud.message(`${teamName[e.team]} wins!`);
        break;
      case 'burst':
        playBurst(loudnessAt(distanceToPlayer(e.at)));
        splashes.add(e.at, e.team, burstSize);
        break;
      case 'asked': {
        const text = askMessage(e.giverJob, e.result);
        if (text) hud.message(text);
        break;
      }
      case 'healed':
        if (e.characterId === you.id) frozenScreen.hide();
        break;
      case 'friendlyPaint':
      case 'flagPickedUp':
      case 'threw':
      case 'brushed':
        break;
    }
  }
}

function handle(result: { state: GameState; events: GameEvent[] }): void {
  game = result.state;
  show(result.events);
}

/** The browser tests can switch the AI players off, to test the player's own actions. */
let aiPlayers = true;

addTestHooks(
  () => game,
  (state) => (game = state),
  (id: string, team: TeamName) => handle(paintHit(game, id, team)),
  (text) => hud.message(text),
  (on) => (aiPlayers = on),
);

container.dataset.characters = String(game.fighters.length);
container.dataset.characterModels = String(models.size);

/**
 * How full the progress ring is (SPEC 10.2): while the player uses a brush, waits in the
 * enemy flag circle, or climbs a ladder. Null hides the ring.
 */
function progressRing(me: Fighter): number | null {
  const waited = game.pickUpSeconds[me.info.id];
  if (waited !== undefined && waited > 0) return waited / flag.pickUpSeconds;
  if (me.brushing) return 1 - me.brushing.secondsLeft / brush.useSeconds;
  const climb = me.mover.climb;
  if (climb) return climb.elapsedSeconds / movement.ladderClimbSeconds;
  return null;
}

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
        throwGrenade: controls.takePress('throwGrenade'),
        useBrush: controls.takePress('useBrush'),
        ask: controls.takeDoublePress('askGiver'),
        yaw: look.yaw,
        pitch: look.pitch,
      },
      seconds,
      Math.random,
      { aiPlayers },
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
  grenadeView.show(game.grenades, game.time);
  flagView.show(game.flags, (id) => {
    const holder = game.fighters.find((f) => f.info.id === id);
    return (
      holder && { position: holder.mover.position, feetY: holder.mover.feetY, yaw: holder.yaw }
    );
  });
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
    order: game.ai.orders.order[you.team],
    progress: progressRing(me),
  });
  hint.hidden = controls.locked() || me.status.frozen;
  // Browser tests read these.
  container.dataset.playerX = me.mover.position.x.toFixed(2);
  container.dataset.playerZ = me.mover.position.z.toFixed(2);
  container.dataset.playerHealth = String(me.status.health);
  container.dataset.playerPaintballs = String(me.load.paintballs);
});
