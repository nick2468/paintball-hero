// Puts every character's 3D model where the game says they are, with their paint, their
// icy look and their gun's paintballs. After a red win, the red team does the victory dance
// at their flag instead (SPEC 10.5).

import { showPaintOn } from '../combat/paint-view';
import type { Fighter } from '../fighters';
import type { TeamName } from '../field/layout';
import { armsUp, bounce, danceSpots } from '../victory';
import { showFrozenLook } from './frost';
import type { CharacterModel } from './model';

/** A model for every character, by id. The player's own model shows only in the dance. */
export type Models = ReadonlyMap<string, CharacterModel>;

/** The dance: which team dances, and for how long it has danced, in seconds. */
export interface Dance {
  readonly team: TeamName;
  readonly seconds: number;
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
      showFrozenLook(model.object, false, true); // Everyone joins the dance.
    } else {
      // The player sees their own arm and gun instead of their model, until the dance.
      model.object.visible = !f.info.isPlayer;
      model.object.position.set(f.mover.position.x, f.mover.feetY, f.mover.position.z);
      model.object.rotation.y = f.yaw;
      model.arms.rotation.x = 0;
      showFrozenLook(model.object, f.status.frozen, true);
    }
    model.gun.setPaintballs(f.load.paintballs);
    showPaintOn(model.object, f.status.paint);
  }
}
