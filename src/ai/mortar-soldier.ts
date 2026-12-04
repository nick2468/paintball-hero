// The AI mortar soldier (James, SPEC 18.13, question 24). It stays beside its team's
// mortar, unless the player sent it into the fight (James, play test). When the mortar has loaded, it fires at the middle of the biggest group of
// enemies its team can see: 3 or more within 6 steps of one another. It holds no 3D
// drawing, so tests can check it.

import { isMortarSoldier } from '../characters/roster';
import { isLoaded } from '../combat/mortar';
import type { Fighter } from '../fighters';
import type { Flags } from '../flags';
import { canUseMortar, type Mortars } from '../game-steps';
import type { Point } from '../geometry';
import { mortar } from '../settings';
import { biggestGroup, enemyGroups, seenByTeam } from './team-sight';

/** The spot the mortar soldier fires at this frame, or null. */
export function mortarTarget(
  me: Fighter,
  everyone: readonly Fighter[],
  flags: Flags,
  mortars: Mortars,
): Point | null {
  const { team } = me.info;
  if (!isMortarSoldier(me.info) || mortars.soldiersAway[team]) return null;
  if (!canUseMortar(me, flags) || !isLoaded(mortars.loads, team)) return null;
  const seen = seenByTeam(team, everyone);
  const group = biggestGroup(enemyGroups(seen, mortar.aiGroupSize, mortar.aiGroupSteps));
  return group?.middle ?? null;
}
