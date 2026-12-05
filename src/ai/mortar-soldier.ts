// The AI mortar soldier (James, SPEC 18.13, question 24). It stays beside its team's
// mortar, unless the player sent it into the fight (James, play test). When the player is
// the mortar soldier and is away from the mortar, a rifleman does the job (18.14). When the mortar has loaded, it fires at the middle of the biggest group of
// enemies its team can see: 3 or more within 6 steps of one another. It holds no 3D
// drawing, so tests can check it.

import { isMortarSoldier } from '../characters/roster';
import { inMortarReach } from '../combat/mortar';
import { isLoaded } from '../combat/mortar';
import type { Fighter } from '../fighters';
import type { Flags } from '../flags';
import { canUseMortar, type Mortars } from '../game-steps';
import type { Point } from '../geometry';
import { mortar } from '../settings';
import { biggestGroup, enemyGroups, seenByTeam } from './team-sight';

/**
 * True if this AI rifleman fires the mortar for the player: the player is the team's
 * mortar soldier and is out of the mortar's reach, and this is the team's first rifleman
 * (James, question 28). When the player comes back, the rifleman goes back to his job.
 */
function standsInForPlayer(me: Fighter, everyone: readonly Fighter[]): boolean {
  const { team, role, number } = me.info;
  if (me.info.isPlayer || role !== 'rifleman' || number !== 1) return false;
  const player = everyone.find((f) => f.info.isPlayer && f.info.team === team);
  if (!player || !isMortarSoldier(player.info)) return false;
  return !inMortarReach(team, player.mover.position);
}

/**
 * True if the team's mortar is this AI player's job now: the mortar soldier unless the
 * player sent him into the fight (18.13), or the rifleman standing in for the player.
 */
export function hasMortarJob(me: Fighter, everyone: readonly Fighter[], mortars: Mortars): boolean {
  if (isMortarSoldier(me.info)) return !mortars.soldiersAway[me.info.team];
  return standsInForPlayer(me, everyone);
}

/** The spot the mortar soldier fires at this frame, or null. */
export function mortarTarget(
  me: Fighter,
  everyone: readonly Fighter[],
  flags: Flags,
  mortars: Mortars,
): Point | null {
  const { team } = me.info;
  if (!hasMortarJob(me, everyone, mortars)) return null;
  if (!canUseMortar(me, flags) || !isLoaded(mortars.loads, team)) return null;
  const seen = seenByTeam(team, everyone);
  const group = biggestGroup(enemyGroups(seen, mortar.aiGroupSize, mortar.aiGroupSteps));
  return group?.middle ?? null;
}
