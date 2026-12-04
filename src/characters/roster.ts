// Who is on each team: their role, gun, speed, load and where they start (SPEC 3 and 18.2).
// This file holds data only, with no 3D drawing, so tests can check it.

import { type Point } from '../geometry';
import { bases, type TeamName, teams, towardsNoMansLand } from '../field/layout';
import { guns, load, mortar, speeds, teamSize, teamStart } from '../settings';

export type Role = 'squadLeader' | 'soldier' | 'medic' | 'supportGunner';
export type GunName = keyof typeof guns;

/** Where a character is in their team: their role, and their number within it (from 1). */
export interface Place {
  readonly role: Role;
  readonly number: number;
}

export interface Load {
  readonly paintballs: number;
  readonly grenades: number;
  readonly brushes: number;
}

export interface Character extends Place {
  /** A name that is different for every character, such as "red-medic-2". */
  readonly id: string;
  readonly team: TeamName;
  readonly gun: GunName;
  /** Steps per second (SPEC 3.2). */
  readonly speed: number;
  readonly isPlayer: boolean;
  readonly start: Point;
  /** Which way the character faces at the start: towards No Man's Land. */
  readonly startYaw: number;
  readonly load: Load;
}

/** Each role's gun (SPEC 3.1). */
export const gunOfRole: Readonly<Record<Role, GunName>> = {
  squadLeader: 'pistol',
  soldier: 'rifle', // James, phase 13: was the sub-machine gun (SPEC 18.2)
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
 * The places in a team, in order. Soldier 1 comes first: they stand on the spawn point,
 * and on the red team that is the player.
 */
export const teamPlaces: readonly Place[] = (
  ['soldier', 'squadLeader', 'medic', 'supportGunner'] as const
).flatMap((role) =>
  Array.from({ length: teamSize[role] }, (_, i): Place => ({ role, number: i + 1 })),
);

/** The id of a character, such as "red-soldier-1". */
export function characterId(team: TeamName, place: Place): string {
  return `${team}-${place.role}-${place.number}`;
}

/** The fifth soldier on each team is the mortar soldier (James, SPEC 18.13). */
export function isMortarSoldier(place: Place): boolean {
  return place.role === 'soldier' && place.number === mortar.aiSoldierNumber;
}

/** The player: red soldier 1 (SPEC 18.2). */
export const playerId = characterId('red', { role: 'soldier', number: 1 });

/**
 * The start spots around the spawn point, nearest first, in grid squares: "back" counts
 * rows away from No Man's Land, and "across" counts north (-) or south (+). The first spot
 * is the spawn point itself.
 */
export function startSpots(count: number): { back: number; across: number }[] {
  const spots: { back: number; across: number }[] = [];
  const reach = Math.ceil(count / teamStart.rowsBack);
  for (let back = 0; back < teamStart.rowsBack; back++) {
    for (let across = -reach; across <= reach; across++) spots.push({ back, across });
  }
  const size = (s: { back: number; across: number }) => Math.hypot(s.back, s.across);
  // Nearest first. Ties go to the front row, then north before south, so it never changes.
  spots.sort((a, b) => size(a) - size(b) || a.back - b.back || a.across - b.across);
  return spots.slice(0, count);
}

export function fullLoad(): Load {
  return {
    paintballs: load.mostPaintballs,
    grenades: load.mostGrenades,
    brushes: load.mostBrushes,
  };
}

/** Facing east (towards blue) and facing west (towards red). See src/movement.ts. */
const eastYaw = -Math.PI / 2;
const westYaw = Math.PI / 2;

function makeTeam(team: TeamName): Character[] {
  const spawn = bases[team].normalSpawn;
  const ahead = towardsNoMansLand(team);
  const spots = startSpots(teamPlaces.length);
  return teamPlaces.map((place, i) => {
    const spot = spots[i] ?? { back: 0, across: 0 };
    const id = characterId(team, place);
    return {
      ...place,
      id,
      team,
      gun: gunOfRole[place.role],
      speed: speedOfRole[place.role],
      isPlayer: id === playerId,
      start: {
        x: spawn.x - ahead * spot.back * teamStart.spacingSteps,
        z: spawn.z + spot.across * teamStart.spacingSteps,
      },
      startYaw: team === 'red' ? eastYaw : westYaw,
      load: fullLoad(),
    };
  });
}

/** Both teams: 20 characters. The player is red soldier 1 (SPEC 18.2). */
export function makeTeams(): Character[] {
  return teams.flatMap(makeTeam);
}
