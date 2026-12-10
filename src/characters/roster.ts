// Who is on each team: their role, gun, speed, load and where they start (SPEC 3, 18.2
// and 18.14). This file holds data only, with no 3D drawing, so tests can check it.

import { type Point } from '../geometry';
import { bases, type TeamName, teams, towardsNoMansLand } from '../field/layout';
import { guns, load, speeds, teamMakeup, teamStart } from '../settings';

/** The roles, in the order the game options panel lists them (SPEC 18.14). */
export const roles = [
  'squadLeader',
  'rifleman',
  'subMachineGunner',
  'medic',
  'supportGunner',
  'mortarSoldier',
] as const;
export type Role = (typeof roles)[number];

/** The role a saved value or a button names, or undefined if it names none. */
export function asRole(value: unknown): Role | undefined {
  return roles.find((role) => role === value);
}
export type GunName = keyof typeof guns;

/** How many of each role a team has (SPEC 18.14). */
export type TeamMakeup = Readonly<Record<Role, number>>;

/** The game options: the team makeup, and the player's role (James, question 28). */
export interface GameOptions {
  readonly makeup: TeamMakeup;
  readonly playerRole: Role;
}

export const startingOptions: GameOptions = {
  makeup: teamMakeup.starting,
  playerRole: teamMakeup.playerRole,
};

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

/** Each role's gun (SPEC 3.1 and 18.14). */
export const gunOfRole: Readonly<Record<Role, GunName>> = {
  squadLeader: 'pistol',
  rifleman: 'rifle',
  subMachineGunner: 'subMachineGun',
  medic: 'rifle',
  supportGunner: 'machineGun',
  mortarSoldier: 'rifle',
};

/** Each role's name, for the game options panel and messages (SPEC 18.14). */
export const roleNames: Readonly<Record<Role, string>> = {
  squadLeader: 'Squad leader',
  rifleman: 'Rifleman',
  subMachineGunner: 'Sub-machine gunner',
  medic: 'Medic',
  supportGunner: 'Support gunner',
  mortarSoldier: 'Mortar soldier',
};

/**
 * Riflemen, sub-machine gunners and the mortar soldier are all soldiers: they give
 * nothing, look the same, and do a soldier's job (SPEC 11.2 and 18.14).
 */
export function isSoldier(role: Role): boolean {
  return role === 'rifleman' || role === 'subMachineGunner' || role === 'mortarSoldier';
}

/**
 * The places in a team, in order. The player's role comes first, so its first character
 * stands on the spawn point. On the red team, that is the player (SPEC 18.14).
 */
export function teamPlaces(options: GameOptions = startingOptions): Place[] {
  const order = [options.playerRole, ...roles.filter((r) => r !== options.playerRole)];
  return order.flatMap((role) =>
    Array.from({ length: options.makeup[role] }, (_, i): Place => ({ role, number: i + 1 })),
  );
}

/** The id of a character, such as "red-rifleman-1". */
export function characterId(team: TeamName, place: Place): string {
  return `${team}-${place.role}-${place.number}`;
}

/** The mortar soldier (James, SPEC 18.13 and 18.14). */
export function isMortarSoldier(place: Place): boolean {
  return place.role === 'mortarSoldier';
}

/** The player: the first red character of the player's role (SPEC 18.14). */
export function playerIdFor(role: Role): string {
  return characterId('red', { role, number: 1 });
}

/** The player with the starting options: red rifleman 1. Tests use it. */
export const playerId = playerIdFor(startingOptions.playerRole);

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

function makeTeam(team: TeamName, options: GameOptions): Character[] {
  const spawn = bases[team].normalSpawn;
  const ahead = towardsNoMansLand(team);
  const places = teamPlaces(options);
  const spots = startSpots(places.length);
  const player = playerIdFor(options.playerRole);
  return places.map((place, i) => {
    const spot = spots[i] ?? { back: 0, across: 0 };
    const id = characterId(team, place);
    return {
      ...place,
      id,
      team,
      gun: gunOfRole[place.role],
      speed: speeds[place.role],
      isPlayer: id === player,
      start: {
        x: spawn.x - ahead * spot.back * teamStart.spacingSteps,
        z: spawn.z + spot.across * teamStart.spacingSteps,
      },
      startYaw: team === 'red' ? eastYaw : westYaw,
      load: fullLoad(),
    };
  });
}

/** Both teams, made the same way from the game options (SPEC 18.14). */
export function makeTeams(options: GameOptions = startingOptions): Character[] {
  return teams.flatMap((team) => makeTeam(team, options));
}
