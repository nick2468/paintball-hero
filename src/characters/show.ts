// Puts every character's 3D model where the game says they are, with their paint, their
// icy look and their gun's paintballs. After a red win, the red team does the victory dance
// at their flag instead (SPEC 10.5).

import type * as THREE from 'three';
import { showPaintOn } from '../combat/paint-view';
import type { Fighter } from '../fighters';
import type { TeamName } from '../field/layout';
import { armsUp, bounce, danceSpots } from '../victory';
import { distance, type Point } from '../geometry';
import { showFrozenLook } from './frost';
import { buildCharacter, type CharacterModel } from './model';
import { showPose, strideAfter } from './pose';

/** A model for every character, by id. The player's own model shows only in the dance. */
export type Models = ReadonlyMap<string, CharacterModel>;

/** The dance: which team dances, and for how long it has danced, in seconds. */
export interface Dance {
  readonly team: TeamName;
  readonly seconds: number;
}

/** Where each character was last frame, and how far along their stride their legs are. */
const strides = new Map<string, { at: Point; stride: number }>();

/** Moving further than this in one frame is a jump to a spawn point, not running. */
const teleportSteps = 1;
/** Moving less than this in one frame is standing still. */
const stillSteps = 0.001;

/** Swings a character's legs as they run, and folds them while they crouch. */
function runAndCrouch(f: Fighter, model: CharacterModel): void {
  const at = f.mover.position;
  const was = strides.get(f.info.id);
  const moved = was ? distance(was.at, at) : 0;
  const running = moved > stillSteps && moved < teleportSteps && !f.status.frozen;
  const stride = was && running ? strideAfter(was.stride, moved) : (was?.stride ?? 0);
  strides.set(f.info.id, { at, stride });
  showPose(model, { crouching: f.crouching, stride, running });
}

/** Builds a model for every character and adds it to the scene, by character id. */
export function addCharacters(
  fighters: readonly Fighter[],
  scene: THREE.Object3D,
): Map<string, CharacterModel> {
  const models = new Map<string, CharacterModel>();
  for (const f of fighters) {
    const model = buildCharacter(f.info);
    scene.add(model.object);
    models.set(f.info.id, model);
  }
  return models;
}

/** Shows the characters for this frame. With a dance, the dancing team gathers to dance. */
export function showCharacters(
  fighters: readonly Fighter[],
  models: Models,
  dance: Dance | null,
): void {
  const dancers = dance ? fighters.filter((f) => f.info.team === dance.team) : [];
  const spots = dance ? danceSpots(dance.team, dancers.length) : [];
  for (const f of fighters) {
    const model = models.get(f.info.id);
    if (!model) continue;
    const spot = spots[dancers.indexOf(f)];
    if (dance && spot) {
      model.object.visible = true;
      model.object.position.set(spot.at.x, bounce(dance.seconds), spot.at.z);
      model.object.rotation.y = spot.yaw;
      model.arms.rotation.x = armsUp(dance.seconds);
      showPose(model, { crouching: false, stride: 0, running: false });
      showFrozenLook(model.object, false, true); // Everyone joins the dance.
    } else {
      // The player sees their own arm and gun instead of their model, until the dance.
      model.object.visible = !f.info.isPlayer;
      model.object.position.set(f.mover.position.x, f.mover.feetY, f.mover.position.z);
      model.object.rotation.y = f.yaw;
      model.arms.rotation.x = 0;
      runAndCrouch(f, model);
      showFrozenLook(model.object, f.status.frozen, true);
    }
    model.gun.setPaintballs(f.load.paintballs);
    showPaintOn(model.object, f.status.paint);
  }
}
