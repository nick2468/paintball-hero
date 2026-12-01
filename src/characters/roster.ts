// Who is on each team: their role, job, gun, speed, load and where they start (SPEC 3).
// This file holds data only, with no 3D drawing, so tests can check it.

import { type Point } from '../geometry';
import { bases, type TeamName, teams, towardsNoMansLand } from '../field/layout';
import { guns, load, speeds } from '../settings';

export type Role = 'squadLeader' | 'soldier' | 'medic' | 'supportGunner';
export type GunName = keyof typeof guns;

/**
 * Each team has 6 jobs (SPEC 3.1). The 3 soldiers have different jobs: one gives
 * grenades, one gives paintballs, and the third gives nothing.
 */
export type Job =
  'squadLeader' | 'grenadeSoldier' | 'ammoSoldier' | 'thirdSoldier' | 'medic' | 'supportGunner';

export interface Load {
  readonly paintballs: number;
  readonly grenades: number;
  readonly brushes: number;
}

export interface Character {
  /** A name that is different for every character, such as "red-medic". */
  readonly id: string;
  readonly team: TeamName;
  readonly job: Job;
  readonly role: Role;
  readonly gun: GunName;
  /** Steps per second (SPEC 3.2). */
  readonly speed: number;
  readonly isPlayer: boolean;
  readonly start: Point;
  /** Which way the character faces at the start: towards No Man's Land. */
  readonly startYaw: number;
  readonly load: Load;
}

const roleOfJob: Readonly<Record<Job, Role>> = {
  squadLeader: 'squadLeader',
  grenadeSoldier: 'soldier',
  ammoSoldier: 'soldier',
  thirdSoldier: 'soldier',
  medic: 'medic',
  supportGunner: 'supportGunner',
};

/** Each role's gun (SPEC 3.1). */
export const gunOfRole: Readonly<Record<Role, GunName>> = {
  squadLeader: 'pistol',
  soldier: 'subMachineGun',
  medic: 'rifle',
  supportGunner: 'machineGun',
};

const speedOfRole: Readonly<Record<Role, number>> = {
  squadLeader: speeds.squadLeader,
  soldier: speeds.soldier,
  medic: speeds.medic,
  supportGunner: speeds.supportGunner,
};

/**
 * Where each job stands at the start, around the team's normal spawn point. The first
 * number is steps towards No Man's Land; the second is steps south. The third soldier
 * stands on the spawn point itself. On the red team, that is the player.
 */
const startOffsets: Readonly<Record<Job, Point>> = {
  thirdSoldier: { x: 0, z: 0 },
  grenadeSoldier: { x: 0, z: -2.5 },
  ammoSoldier: { x: 0, z: 2.5 },
  squadLeader: { x: -2, z: -1.5 },
  medic: { x: -2, z: 1.5 },
  supportGunner: { x: -3.5, z: 0 },
};

/** Facing east (towards blue) and facing west (towards red). See src/movement.ts. */
const eastYaw = -Math.PI / 2;
const westYaw = Math.PI / 2;

/** The order the jobs are listed in. */
export const jobs: readonly Job[] = [
  'squadLeader',
  'grenadeSoldier',
  'ammoSoldier',
  'thirdSoldier',
  'medic',
  'supportGunner',
];

export function fullLoad(): Load {
  return {
    paintballs: load.mostPaintballs,
    grenades: load.mostGrenades,
    brushes: load.mostBrushes,
  };
}

function makeCharacter(team: TeamName, job: Job): Character {
  const role = roleOfJob[job];
  const spawn = bases[team].normalSpawn;
  const ahead = towardsNoMansLand(team);
  const offset = startOffsets[job];
  return {
    id: `${team}-${job}`,
    team,
    job,
    role,
    gun: gunOfRole[role],
    speed: speedOfRole[role],
    isPlayer: team === 'red' && job === 'thirdSoldier',
    start: { x: spawn.x + ahead * offset.x, z: spawn.z + offset.z },
    startYaw: team === 'red' ? eastYaw : westYaw,
    load: fullLoad(),
  };
}

/** Both teams: 12 characters. The player is the red third soldier (SPEC 3.1). */
export function makeTeams(): Character[] {
  return teams.flatMap((team) => jobs.map((job) => makeCharacter(team, job)));
}
