// The entry point of the game. It connects the controls, the game rules, the screens, the
// sounds and the 3D view. The rules live in src/game.ts; this file only joins things up.
//
// The game is always on one of these: the start screen, playing, paused, or the end screen.

import './style.css';
import './screens.css';
import './touch/touch.css';
import { showFrozenLook } from './characters/frost';
import { showCharacters } from './characters/show';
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
import { addTestHooks, showCastData, showTestData } from './test-hooks';
import { createView } from './view';
import { wantsTouch } from './touch/choose';
import { startTouchScreen } from './touch/touch-controls';
import { keepOfflineCopy } from './offline/register';
import { browserStore } from './storage';
import { recordGame } from './best-score';
import { readPlayerInput } from './player-input';
import { makeMortarMap } from './screens/mortar-map';
import { canUseMortar } from './game-steps';
import { makeCast, removeCast } from './cast';
import { makeWorldView } from './world-view';
import { makeOptionsPanel } from './screens/game-options';

const container = byId('view');
const hint = byId('hint');
const hudElement = byId('hud');
document.documentElement.style.setProperty('--team-red', teamColours.red);

keepOfflineCopy();
const store = browserStore();
let keys: KeyTable = loadKeys(store);

// The game options (SPEC 18.14). Each new game uses the options chosen now.
const optionsPanel = makeOptionsPanel(store, () => swap(optionsPanel, startScreen));
let game: GameState = newGame(optionsPanel.options());

// An iPad gets touch controls and light graphics (SPEC 17). A computer keeps the keys and mouse.
const touchScreen = wantsTouch((query) => window.matchMedia(query).matches, location.search);
const view = createView(container, touchScreen);
let cast = makeCast(game, view.scene, view.camera);
const controls = startControls(container, cast.you.startYaw, keys, !touchScreen);
const touchControls = touchScreen ? startTouchScreen(controls) : null;
const frameCounter = startFrameCounter();
const hud = makeHud();

const world = makeWorldView(view.scene);

type Mode = 'start' | 'playing' | 'paused' | 'ended';
let mode: Mode = 'start';
/** Seconds since the game ended, for the victory dance. */
let endedSeconds = 0;

// Browsers only allow sound after a click or a key press.
window.addEventListener('keydown', startSound);
window.addEventListener('mousedown', startSound);

function distanceToPlayer(at: Point3): number {
  const eye = eyes(fighter(game, cast.you.id));
  return Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
}

const frozenScreen = makeFrozenScreen(() => handle(respawn(game, cast.you.id)));
// The mouse is set free to click the map. Click the view to lock it again, as after a pause.
const mortarMap = makeMortarMap({
  opened: () => {
    controls.unlock();
    controls.clear();
  },
  message: hud.message,
});

function handle(result: { state: GameState; events: GameEvent[] }): void {
  game = result.state;
  showEvents(result.events, {
    playerId: cast.you.id,
    playerTeam: cast.you.team,
    hud,
    splashes: world.splashes,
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

/** A new game from the game options, with its own cast of characters (SPEC 18.14). */
function freshGame(): void {
  game = newGame(optionsPanel.options());
  removeCast(cast);
  cast = makeCast(game, view.scene, view.camera);
  showCastData(container, game, cast);
}

/** Starts a fresh game and plays it. */
function play(): void {
  startSound(); // Safari allows sound only after a tap, such as this one on Play.
  startScreen.hide();
  endScreen.hide();
  stopVictoryMusic();
  freshGame();
  frozenScreen.hide();
  controls.face(cast.you.startYaw);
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
  freshGame();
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
  if (winner === cast.you.team) startVictoryMusic();
}

/** Hides one screen and shows another. */
function swap(from: Overlay, to: Overlay): void {
  from.hide();
  to.show();
}

/** The screen to go back to from the controls screen. */
let controlsFrom: Overlay | null = null;
function openControls(from: Overlay): void {
  controlsFrom = from;
  swap(from, controlsScreen);
}

const startScreen = makeStartScreen({
  play,
  options: () => swap(startScreen, optionsPanel),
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
  back: () => controlsFrom && swap(controlsScreen, controlsFrom),
});

// Esc lets go of the mouse. While playing, that pauses the game (SPEC 12.1).
document.addEventListener('pointerlockchange', () => {
  const busy = fighter(game, cast.you.id).status.frozen || mortarMap.isOpen();
  if (!controls.locked() && mode === 'playing' && !busy) pause();
});

/** The browser tests can switch the AI players off, to test the player's own actions. */
let aiPlayers = true;

addTestHooks({
  get: () => game,
  set: (state) => (game = state),
  hit: (id: string, team: TeamName) => handle(paintHit(game, id, team)),
  message: (text) => hud.message(text),
  setAiPlayers: (on) => (aiPlayers = on),
  setOptions: (options) => {
    optionsPanel.setOptions(options);
    freshGame();
  },
});
showCastData(container, game, cast);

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
    const { you } = cast;
    if (controls.takePress('useMortar')) mortarMap.toggle(game, you.id);
    const input = readPlayerInput(controls, mortarMap.frame(game, you.id));
    handle(update(game, input, seconds, Math.random, { aiPlayers }));
    if (game.winner) endGame(game.winner);
  } else {
    controls.clear(); // Keys pressed on a screen do nothing in the game later.
    mortarMap.close();
  }
  if (mode === 'ended') endedSeconds += seconds;

  const { you, models, viewmodel } = cast;
  const dancing = mode === 'ended' && game.winner === you.team;
  showCharacters(game.fighters, models, dancing ? { team: you.team, seconds: endedSeconds } : null);
  world.show(game, seconds);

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
  touchControls?.show(mode === 'playing' && !mortarMap.isOpen());
  touchControls?.showButton('useMortar', canUseMortar(me, game.flags));
  touchControls?.showButton('switchOrder', you.role === 'squadLeader');
  hint.hidden =
    mode !== 'playing' ||
    controls.locked() ||
    me.status.frozen ||
    touchScreen ||
    mortarMap.isOpen();
  hudElement.hidden = mode === 'start' || mode === 'ended';
  showTestData(container, mode, me);
});
