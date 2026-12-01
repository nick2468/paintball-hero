// Where each AI player wants to be (SPEC 11.2 and 11.5). The job decides the spot; the
// path finding gets them there. It holds no 3D drawing, so tests can check it.
//
// | Role           | Attack                        | Defend                                  |
// | Squad leader   | Go for the enemy flag         | Guard own flag circle                   |
// | Soldiers (AI)  | Go for the enemy flag         | 1 goes for the enemy flag, others guard |
// | Medic          | Follow the attackers          | Stay in own flag area                   |
// | Support gunner | Go for the enemy flag         | Guard own flag area                     |
//
// Before the job come: carrying a flag home, healing (medics), a dropped flag close by,
// and looking after themselves (brushes from the medic, paintballs from the ammo box).

import type { Job } from '../characters/roster';
import { bases, flagCircleRadius, type TeamName, teams, towardsNoMansLand } from '../field/layout';
import { carriedFlag, type Flags } from '../flags';
import { distance, type Point } from '../geometry';
import type { Order } from '../points';
import { otherTeam } from '../points';
import { ai } from '../settings';
import { meetingSpot } from './waves';

/** What the jobs need to know about each character. */
export interface Member {
  readonly id: string;
  readonly team: TeamName;
  readonly job: Job;
  readonly position: Point;
  readonly frozen: boolean;
  /** Climbing a tower ladder, or up on a tower platform. */
  readonly upTower: boolean;
  readonly paintballs: number;
  readonly brushes: number;
  /** True while standing in the enemy flag circle, counting up to take the flag. */
  readonly takingFlag: boolean;
}

/** Why an AI player is going somewhere. Handy for tests and for watching the AI. */
export type Reason =
  | 'carryFlagHome'
  | 'heal'
  | 'droppedFlag'
  | 'getBrushes'
  | 'getPaintballs'
  | 'attack'
  | 'gather'
  | 'escort'
  | 'guardCircle'
  | 'guardArea'
  | 'followAttackers';

export interface Goal {
  readonly to: Point;
  readonly reason: Reason;
  /** A teammate to ask for items on arrival, if any. */
  readonly askId?: string;
}

/** Spreads teammates out, so they do not all stand on one spot. Each job has its own place. */
const spread: Readonly<Record<Job, number>> = {
  squadLeader: 0,
  grenadeSoldier: -2,
  ammoSoldier: 2,
  thirdSoldier: 0,
  medic: -3,
  supportGunner: 3,
};

/** True if this job goes for the enemy flag under the order (SPEC 11.2). */
export function attacks(job: Job, order: Order): boolean {
  if (job === 'grenadeSoldier') return true; // The one soldier who attacks even on Defend.
  // James's ruling: the squad leader and the support gunner join the attack on Attack.
  const onAttack: readonly Job[] = ['squadLeader', 'ammoSoldier', 'thirdSoldier', 'supportGunner'];
  return order === 'attack' && onAttack.includes(job);
}

function guardCircleSpot(team: TeamName, job: Job): Point {
  const pole = bases[team].flagPole;
  return { x: pole.x + towardsNoMansLand(team) * (flagCircleRadius - 1), z: pole.z + spread[job] };
}

function guardAreaSpot(team: TeamName, job: Job): Point {
  const pole = bases[team].flagPole;
  return { x: pole.x + towardsNoMansLand(team) * 7, z: pole.z + spread[job] * 3 };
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
    return { to: { x: spot.x, z: spot.z + spread[me.job] / 2 }, reason: 'gather' };
  }
  const pole = bases[enemy].flagPole;
  return { to: { x: pole.x, z: pole.z + spread[me.job] / 2 }, reason: 'attack' };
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
  if (me.job === 'medic') {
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
  if (me.brushes === 0 && me.job !== 'medic') {
    const medic = nearestTeammate(
      me,
      everyone,
      ai.medicWithinSteps,
      (m) => m.job === 'medic' && !m.frozen,
    );
    if (medic) return { to: medic.position, reason: 'getBrushes', askId: medic.id };
  }
  if (me.paintballs < ai.ammoBelowPaintballs)
    return { to: bases[me.team].ammoBox, reason: 'getPaintballs' };

  // The job (SPEC 11.2).
  if (attacks(me.job, order)) return attackGoal(me, flags, everyone, gathering);
  switch (me.job) {
    case 'squadLeader':
      return { to: guardCircleSpot(me.team, me.job), reason: 'guardCircle' };
    case 'medic': {
      if (order === 'defend') return { to: guardAreaSpot(me.team, me.job), reason: 'guardArea' };
      // Follow a few steps behind the nearest attacker on the ground. The medic does not
      // climb towers, so it skips anyone up a tower (James's ruling).
      const attacker = nearestTeammate(
        me,
        everyone,
        Infinity,
        (m) => !m.frozen && !m.upTower && attacks(m.job, order),
      );
      const behind = {
        x: (attacker?.position.x ?? 0) - towardsNoMansLand(me.team) * 3,
        z: attacker?.position.z ?? 0,
      };
      return attacker
        ? { to: behind, reason: 'followAttackers' }
        : { to: guardAreaSpot(me.team, me.job), reason: 'guardArea' };
    }
    default:
      return { to: guardAreaSpot(me.team, me.job), reason: 'guardArea' };
  }
}
