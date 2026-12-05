// Where each AI player wants to be (SPEC 11.2 and 11.5). The job decides the spot; the
// path finding gets them there. It holds no 3D drawing, so tests can check it.
//
// | Role            | Attack                              | Defend                  |
// | Squad leader    | Go for the enemy flag               | Guard own flag circle   |
// | Soldiers (AI)   | Go for the enemy flag               | Guard own flag area     |
// | Mortar soldier  | Stay at the mortar                  | Stay at the mortar      |
// | Medics          | 1 follows the attackers, 1 stays    | Stay in own flag area   |
// | Support gunners | Go for the enemy flag               | Guard own flag area     |
// (SPEC 11.2, with James's changes in 18.2, 18.13 and 18.14.) Soldiers are riflemen and
// sub-machine gunners. A mortar soldier the player sent into the fight is a soldier.
//
// Before the job come: carrying a flag home, healing (medics), a dropped flag close by,
// and looking after themselves (brushes from a medic, paintballs from the ammo box,
// grenades from the grenade box).

import { isMortarSoldier, type Place, roles } from '../characters/roster';
import { bases, flagCircleRadius, type TeamName, teams, towardsNoMansLand } from '../field/layout';
import { carriedFlag, type Flags } from '../flags';
import { distance, type Point } from '../geometry';
import type { Order } from '../points';
import { otherTeam } from '../points';
import { ai, mortar } from '../settings';
import { meetingSpot } from './waves';

/** What the jobs need to know about each character. */
export interface Member {
  readonly id: string;
  readonly team: TeamName;
  readonly place: Place;
  readonly position: Point;
  readonly frozen: boolean;
  /** Climbing a tower ladder, or up on a tower platform. */
  readonly upTower: boolean;
  readonly paintballs: number;
  readonly grenades: number;
  readonly brushes: number;
  /** True while standing in the enemy flag circle, counting up to take the flag. */
  readonly takingFlag: boolean;
  /**
   * True while this character's job is the team's mortar (SPEC 18.13 and 18.14): the AI
   * mortar soldier, unless the player sent him into the fight, or the rifleman who fires
   * it while a player mortar soldier is away. src/ai/mortar-soldier.ts decides.
   */
  readonly mortarJob: boolean;
}

/** Why an AI player is going somewhere. Handy for tests and for watching the AI. */
export type Reason =
  | 'carryFlagHome'
  | 'heal'
  | 'droppedFlag'
  | 'getBrushes'
  | 'getPaintballs'
  | 'getGrenades'
  | 'attack'
  | 'gather'
  | 'escort'
  | 'guardCircle'
  | 'guardArea'
  | 'followAttackers'
  | 'mortar';

export interface Goal {
  readonly to: Point;
  readonly reason: Reason;
  /** A teammate to ask for items on arrival, if any. */
  readonly askId?: string;
}

/** How many different guard spots the spread gives, in a row from north to south. */
const spreadSpots = 11;

/**
 * Spreads teammates out, so they do not all stand on one spot: each place in the team
 * gets its own distance north (-) or south (+), in steps. It works for any team makeup
 * (SPEC 18.14), so two places can now and then share a spot. They bump apart.
 */
function spread(place: Place): number {
  const i = (roles.indexOf(place.role) * 3 + place.number) % spreadSpots;
  return (i - (spreadSpots - 1) / 2) * ai.spreadSteps;
}

/**
 * True if this character goes for the enemy flag under the order (SPEC 11.2, 18.2 and
 * 18.14). Whoever has the mortar job stays at the mortar under both orders (18.13). With
 * no mortar job given, the mortar soldier has it.
 */
export function attacks(place: Place, order: Order, mortarJob = isMortarSoldier(place)): boolean {
  if (mortarJob) return false;
  switch (place.role) {
    case 'rifleman':
    case 'subMachineGunner':
    case 'mortarSoldier':
      return order === 'attack' || place.number <= ai.soldiersAttackingOnDefend;
    case 'squadLeader':
    case 'supportGunner':
      // James's ruling: the squad leader and the support gunners join the attack on Attack.
      return order === 'attack';
    case 'medic':
      return false; // Medics follow the attackers instead (see goalFor).
  }
}

function guardCircleSpot(team: TeamName, place: Place): Point {
  const pole = bases[team].flagPole;
  return {
    x: pole.x + towardsNoMansLand(team) * (flagCircleRadius - 1),
    z: pole.z + spread(place),
  };
}

/** Beside the team's mortar, towards No Man's Land, within reach (SPEC 18.13). */
export function mortarGuardSpot(team: TeamName): Point {
  const at = bases[team].mortar;
  return { x: at.x + towardsNoMansLand(team) * mortar.reachSteps * 0.75, z: at.z };
}

function guardAreaSpot(team: TeamName, place: Place): Point {
  const pole = bases[team].flagPole;
  return { x: pole.x + towardsNoMansLand(team) * 7, z: pole.z + spread(place) * 3 };
}

/**
 * The enemy flag: at its pole, carried, or on the ground. While the team gathers to attack
 * together, the way to the pole starts at the meeting spot (src/ai/waves.ts).
 */
function attackGoal(
  me: Member,
  flags: Flags,
  everyone: readonly Member[],
  gathering: boolean,
): Goal {
  const enemy = otherTeam(me.team);
  const f = flags[enemy];
  if (f.where === 'ground') return { to: f.at, reason: 'droppedFlag' };
  if (f.where === 'carried') {
    const carrier = everyone.find((m) => m.id === f.carrierId);
    if (carrier) return { to: carrier.position, reason: 'escort' };
  }
  if (gathering) {
    const spot = meetingSpot(me.team);
    return { to: { x: spot.x, z: spot.z + spread(me.place) / 2 }, reason: 'gather' };
  }
  const pole = bases[enemy].flagPole;
  return { to: { x: pole.x, z: pole.z + spread(me.place) / 2 }, reason: 'attack' };
}

/** The nearest teammate for whom this is true, within a distance, or null. */
function nearestTeammate(
  me: Member,
  everyone: readonly Member[],
  within: number,
  test: (m: Member) => boolean,
): Member | null {
  let best: Member | null = null;
  for (const m of everyone) {
    if (m.id === me.id || m.team !== me.team || !test(m)) continue;
    const d = distance(me.position, m.position);
    if (d <= within && (!best || d < distance(me.position, best.position))) best = m;
  }
  return best;
}

/** The frozen teammate a medic goes to heal: the nearest one, or null. */
export function patientOf(medic: Member, everyone: readonly Member[]): Member | null {
  return nearestTeammate(medic, everyone, Infinity, (m) => m.frozen);
}

/** Where an AI player wants to be now, and why. */
export function goalFor(
  me: Member,
  order: Order,
  flags: Flags,
  everyone: readonly Member[],
  gathering = false,
): Goal {
  // Carrying a flag: take it to our own flag circle, by the shortest path (SPEC 11.2).
  if (carriedFlag(flags, me.id) !== null)
    return { to: bases[me.team].flagPole, reason: 'carryFlagHome' };

  // Medics heal frozen teammates, however far away (SPEC 6 and 11.2).
  if (me.place.role === 'medic') {
    const patient = patientOf(me, everyone);
    if (patient) return { to: patient.position, reason: 'heal' };
  }

  // Started taking the enemy flag: stay in the circle until it is done, whatever the order.
  if (me.takingFlag) return { to: me.position, reason: 'attack' };

  // A dropped flag close by (SPEC 11.2).
  for (const team of teams) {
    const f = flags[team];
    if (f.where === 'ground' && distance(me.position, f.at) <= ai.droppedFlagNoticeSteps) {
      return { to: f.at, reason: 'droppedFlag' };
    }
  }

  // Looking after themselves (SPEC 11.5).
  if (me.brushes === 0 && me.place.role !== 'medic') {
    const medic = nearestTeammate(
      me,
      everyone,
      ai.medicWithinSteps,
      (m) => m.place.role === 'medic' && !m.frozen,
    );
    if (medic) return { to: medic.position, reason: 'getBrushes', askId: medic.id };
  }
  if (me.paintballs < ai.ammoBelowPaintballs)
    return { to: bases[me.team].ammoBox, reason: 'getPaintballs' };
  if (me.grenades === 0) return { to: bases[me.team].grenadeBox, reason: 'getGrenades' };

  // The job (SPEC 11.2).
  if (attacks(me.place, order, me.mortarJob)) return attackGoal(me, flags, everyone, gathering);
  const guardArea: Goal = { to: guardAreaSpot(me.team, me.place), reason: 'guardArea' };
  if (me.mortarJob) return { to: mortarGuardSpot(me.team), reason: 'mortar' };
  switch (me.place.role) {
    case 'squadLeader':
      return { to: guardCircleSpot(me.team, me.place), reason: 'guardCircle' };
    case 'medic': {
      // Under Attack, the first medics follow the attackers; the rest stay home (James).
      const follows = order === 'attack' && me.place.number <= ai.medicsFollowingAttackers;
      if (!follows) return guardArea;
      // Follow a few steps behind the nearest attacker on the ground. The medic does not
      // climb towers, so it skips anyone up a tower (James's ruling).
      const attacker = nearestTeammate(
        me,
        everyone,
        Infinity,
        (m) => !m.frozen && !m.upTower && attacks(m.place, order, m.mortarJob),
      );
      const behind = {
        x: (attacker?.position.x ?? 0) - towardsNoMansLand(me.team) * 3,
        z: attacker?.position.z ?? 0,
      };
      return attacker ? { to: behind, reason: 'followAttackers' } : guardArea;
    }
    default:
      return guardArea;
  }
}
