// The AI mortar soldier (James, SPEC 18.13, question 24). It stays beside its team's
// mortar. When the mortar has loaded, it fires at the middle of the biggest group of
// enemies its team can see: 3 or more within 6 steps of one another. It holds no 3D
// drawing, so tests can check it.

import { isMortarSoldier } from '../characters/roster';
import { isLoaded, type MortarLoads } from '../combat/mortar';
import type { Fighter } from '../fighters';
import type { Flags } from '../flags';
import { canUseMortar } from '../game-steps';
import type { Point } from '../geometry';
import { mortar } from '../settings';
import { biggestGroup, enemyGroups, seenByTeam } from './team-sight';

/** The spot the mortar soldier fires at this frame, or null. */
export function mortarTarget(
  me: Fighter,
  everyone: readonly Fighter[],
  flags: Flags,
  loads: MortarLoads,
): Point | null {
  const { team } = me.info;
  if (!isMortarSoldier(me.info) || !canUseMortar(me, flags) || !isLoaded(loads, team)) {
    return null;
  }
  const seen = seenByTeam(team, everyone);
  const group = biggestGroup(enemyGroups(seen, mortar.aiGroupSize, mortar.aiGroupSteps));
  return group?.middle ?? null;
}
