// What a team can see of its enemies (SPEC 11.3), and groups of enemies standing close
// together. The AI players use it to shoot and to aim grenades and the mortar, and the
// mortar's map shows the same enemies, so both sides play fair (SPEC 18.13, question 25).
// It holds no 3D drawing, so tests can check it.

import { eyes, type Fighter, heightOf } from '../fighters';
import type { TeamName } from '../field/layout';
import { distance, type Point } from '../geometry';
import { isHidden } from '../hiding';
import { canSee } from './sight';

/** The enemies this character can see now (SPEC 11.3). */
export function visibleEnemies(me: Fighter, everyone: readonly Fighter[]): Fighter[] {
  const looker = { eyes: eyes(me), yaw: me.yaw };
  return everyone.filter(
    (f) =>
      f.info.team !== me.info.team &&
      !f.status.frozen &&
      canSee(looker, {
        feet: { ...f.mover.position, y: f.mover.feetY },
        height: heightOf(f),
        hidden: isHidden(f.mover.position, f.gaveAwayIn),
      }),
  );
}

/** The enemies that anyone on a team can see now. Frozen characters see nothing. */
export function seenByTeam(team: TeamName, everyone: readonly Fighter[]): Fighter[] {
  const seen = new Set<Fighter>();
  for (const f of everyone) {
    if (f.info.team !== team || f.status.frozen) continue;
    for (const enemy of visibleEnemies(f, everyone)) seen.add(enemy);
  }
  return everyone.filter((f) => seen.has(f));
}

/** A group of enemies standing close together, and its middle. */
export interface Group {
  readonly middle: Point;
  readonly size: number;
}

/**
 * Every group of at least "size" enemies within "withinSteps" of one of them, in the
 * order of the enemies given. The grenade (11.3) and the mortar (18.13) both use it.
 */
export function enemyGroups(
  enemies: readonly Fighter[],
  size: number,
  withinSteps: number,
): Group[] {
  const groups: Group[] = [];
  for (const e of enemies) {
    const group = enemies.filter(
      (o) => distance(o.mover.position, e.mover.position) <= withinSteps,
    );
    if (group.length < size) continue;
    const middle = {
      x: group.reduce((sum, o) => sum + o.mover.position.x, 0) / group.length,
      z: group.reduce((sum, o) => sum + o.mover.position.z, 0) / group.length,
    };
    groups.push({ middle, size: group.length });
  }
  return groups;
}

/** The biggest group, or null if there is none. The first one wins a tie. */
export function biggestGroup(groups: readonly Group[]): Group | null {
  return groups.reduce<Group | null>((best, g) => (!best || g.size > best.size ? g : best), null);
}
