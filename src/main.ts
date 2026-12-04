// The entry point of the game. It connects the controls, the game rules, the screens, the
// sounds and the 3D view. The rules live in src/game.ts; this file only joins things up.
//
// The game is always on one of these: the start screen, playing, paused, or the end screen.

import './style.css';
import './screens.css';
import './touch/touch.css';
import { showFrozenLook } from './characters/frost';
import { addCharacters, showCharacters } from './characters/show';
import { buildViewmodel } from './characters/viewmodel';
import { GrenadeView } from './combat/grenade-view';
import { FlyingPaint, Splashes } from './combat/paint-view';
import type { Point3 } from './combat/rays';
import { startFrameCounter } from './fps';
import { FlagView } from './field/flag-view';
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
import { carriedFlag } from './flags';
import { startControls } from './input';
import { hintLines, loadKeys, resetKeys, saveKeys, type KeyTable } from './keys';
import { secondsLeft, type Winner } from './points';
import { makeControlsScreen } from './screens/controls';
import { makeFrozenScreen } from './screens/frozen';
import { makeHud } from './screens/hud';
import { makeEndScreen, makePauseScreen, makeStartScreen } from './screens/menus';
import { byId, type Overlay, showLines } from './screens/page';
import { progressRing } from './progress';
import { placeCamera } from './camera';
import { teamColours } from './settings';
import { showEvents } from './show-events';
import { isSoundOn, setSoundOn, startSound, startVictoryMusic, stopVictoryMusic } from './sound';
import { addTestHooks } from './test-hooks';
import { createView } from './view';
import { wantsTouch } from './touch/choose';
import { startTouchScreen } from './touch/touch-controls';
import { keepOfflineCopy } from './offline/register';
import { browserStore } from './storage';
import { recordGame } from './best-score';

const container = byId('view');
const hint = byId('hint');
const hudElement = byId('hud');
document.documentElement.style.setProperty('--team-red', teamColours.red);

keepOfflineCopy();
const store = browserStore();
let keys: KeyTable = loadKeys(store);

let game: GameState = newGame();
const found = game.fighters.find((f) => f.info.isPlayer)?.info;
if (!found) throw new Error('The teams have no player.');
const you = found;

// An iPad gets touch controls and light graphics (SPEC 17). A computer keeps the keys and mouse.
const touchScreen = wantsTouch((query) => window.matchMedia(query).matches, location.search);
const view = createView(container, touchScreen);
const controls = startControls(container, you.startYaw, keys, !touchScreen);
const touchControls = touchScreen ? startTouchScreen(controls) : null;
const frameCounter = startFrameCounter();
const hud = makeHud();

// The player sees their own arm and gun. Their model shows only in the victory dance.
const models = addCharacters(game.fighters, view.scene);
const viewmodel = buildViewmodel(you);
view.camera.add(viewmodel.object);
const flyingPaint = new FlyingPaint(view.scene);
const splashes = new Splashes(view.scene);
const flagView = new FlagView(view.scene);
const grenadeView = new GrenadeView(view.scene);

type Mode = 'start' | 'playing' | 'paused' | 'ended';
let mode: Mode = 'start';
/** Seconds since the game ended, for the victory dance. */
let endedSeconds = 0;

// Browsers only allow sound after a click or a key press.
window.addEventListener('keydown', startSound);
window.addEventListener('mousedown', startSound);

function distanceToPlayer(at: Point3): number {
  const eye = eyes(fighter(game, you.id));
  return Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
}

const frozenScreen = makeFrozenScreen(() => handle(respawn(game, you.id)));

function handle(result: { state: GameState; events: GameEvent[] }): void {
  game = result.state;
  showEvents(result.events, {
    playerId: you.id,
    hud,
    splashes,
    distanceToPlayer,
    playerFrozen: (frozen) => {
      if (!frozen) return frozenScreen.hide();
      controls.unlock(); // So the player can click a button.
      frozenScreen.show();
    },
  });
}

const showHint = () => showLines(hint, hintLines(keys));
showHint();

function useKeys(table: KeyTable): void {
  keys = table;
  saveKeys(store, keys);
  controls.setKeys(keys);
  showHint();
}

function toggleSound(): void {
  setSoundOn(!isSoundOn());
  startScreen.showSound(isSoundOn());
}

/** Starts a fresh game and plays it. */
function play(): void {
  startSound(); // Safari allows sound only after a tap, such as this one on Play.
  startScreen.hide();
  endScreen.hide();
  stopVictoryMusic();
  game = newGame();
  frozenScreen.hide();
  controls.face(you.startYaw);
  controls.clear();
  mode = 'playing';
  controls.lock();
}

function pause(): void {
  if (mode !== 'playing') return;
  mode = 'paused';
  controls.unlock();
  pauseScreen.show();
}

function resume(): void {
  pauseScreen.hide();
  controls.clear();
  mode = 'playing';
  controls.lock();
}

function quitToStart(): void {
  pauseScreen.hide();
  endScreen.hide();
  frozenScreen.hide();
  stopVictoryMusic();
  game = newGame();
  mode = 'start';
  startScreen.show();
}

function endGame(winner: Winner): void {
  mode = 'ended';
  endedSeconds = 0;
  controls.unlock();
  frozenScreen.hide();
  const best = recordGame(store, game.won.red); // Only games that reach this screen count.
  endScreen.show({ winner, score: game.score, captures: game.captures, won: game.won.red, best });
  if (winner === you.team) startVictoryMusic();
}

/** The screen to go back to from the controls screen. */
let controlsFrom: Overlay | null = null;
function openControls(from: Overlay): void {
  from.hide();
  controlsFrom = from;
  controlsScreen.show();
}

const startScreen = makeStartScreen({
  play,
  controls: () => openControls(startScreen),
  sound: (on) => setSoundOn(on),
});
const pauseScreen = makePauseScreen({
  resume,
  controls: () => openControls(pauseScreen),
  quit: quitToStart,
});
const endScreen = makeEndScreen({ again: play, quit: quitToStart });
const controlsScreen = makeControlsScreen({
  keys: () => keys,
  change: useKeys,
  reset: () => useKeys(resetKeys()),
  back: () => {
    controlsScreen.hide();
    controlsFrom?.show();
  },
});

// Esc lets go of the mouse. While playing, that pauses the game (SPEC 12.1).
document.addEventListener('pointerlockchange', () => {
  if (!controls.locked() && mode === 'playing' && !fighter(game, you.id).status.frozen) pause();
});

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
// Not counting the player's own model, which shows only in the victory dance.
container.dataset.characterModels = String(models.size - 1);

view.start((seconds) => {
  frameCounter?.(seconds);
  if (!controlsScreen.waitingForKey()) {
    if (controls.takePress('toggleSound')) toggleSound();
    if (controls.takePress('pause')) {
      if (mode === 'playing') pause();
      else if (mode === 'paused' && pauseScreen.shown()) resume();
    }
  }

  if (mode === 'playing') {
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
          crouch: controls.takePress('crouch'),
          yaw: look.yaw,
          pitch: look.pitch,
        },
        seconds,
        Math.random,
        { aiPlayers },
      ),
    );
    if (game.winner) endGame(game.winner);
  } else {
    controls.clear(); // Keys pressed on a screen do nothing in the game later.
  }
  if (mode === 'ended') endedSeconds += seconds;

  const dancing = mode === 'ended' && game.winner === you.team;
  showCharacters(game.fighters, models, dancing ? { team: you.team, seconds: endedSeconds } : null);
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
  viewmodel.object.visible = !dancing;
  placeCamera(view.camera, eyes(me), controls.look, dancing ? endedSeconds : null, you.team);

  hud.show({
    score: game.score,
    secondsLeft: secondsLeft(game.time),
    captures: game.captures,
    load: me.load,
    health: me.status.health,
    order: game.ai.orders.order[you.team],
    progress: progressRing(game, me),
    carrying: carriedFlag(game.flags, you.id),
  });
  touchControls?.show(mode === 'playing');
  hint.hidden = mode !== 'playing' || controls.locked() || me.status.frozen || touchScreen;
  hudElement.hidden = mode === 'start' || mode === 'ended';
  // Browser tests read these.
  container.dataset.mode = mode;
  container.dataset.playerX = me.mover.position.x.toFixed(2);
  container.dataset.playerZ = me.mover.position.z.toFixed(2);
  container.dataset.playerHealth = String(me.status.health);
  container.dataset.playerPaintballs = String(me.load.paintballs);
});
