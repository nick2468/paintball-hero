// Attacking together (James, play test). A team's AI attackers meet at their own end of
// the bridge, then go for the enemy flag as a group: a "wave". They go when they are all
// at the meeting spot, or after waiting a while, so they never wait for ever for someone
// who is frozen. When everyone in the wave is frozen or back on their own side, the
// team gathers again. It holds no 3D drawing, so tests can check it.

import { bridge, riverCentreX, type TeamName, towardsNoMansLand } from '../field/layout';
import { distance, type Point } from '../geometry';
import { ai } from '../settings';

export interface Wave {
  /** True while the attackers go for the flag; false while they gather. */
  readonly going: boolean;
  /** How long the team has gathered, or how long the wave has gone, in seconds. */
  readonly seconds: number;
  /** The attackers who went in this wave, by character id. */
  readonly members: readonly string[];
}

export const gathering: Wave = { going: false, seconds: 0, members: [] };

/** An AI attacker, as the wave sees them. */
export interface Attacker {
  readonly id: string;
  readonly position: Point;
  readonly frozen: boolean;
}

/** Where a team's attackers meet: a few steps back from their own end of the bridge. */
export function meetingSpot(team: TeamName): Point {
  const back = towardsNoMansLand(team) * -ai.meetingSpotSteps;
  const end = team === 'red' ? bridge.minX : bridge.maxX;
  return { x: end + back, z: (bridge.minZ + bridge.maxZ) / 2 };
}

/** True if a spot is on a team's own side of the river. */
function onOwnSide(team: TeamName, at: Point): boolean {
  return (riverCentreX(at.z) - at.x) * towardsNoMansLand(team) > 0;
}

/** Moves a team's wave on: starts it when the attackers are ready, ends it when it is over. */
export function updateWave(
  wave: Wave,
  team: TeamName,
  attackers: readonly Attacker[],
  seconds: number,
): Wave {
  const time = wave.seconds + seconds;
  const ready = attackers.filter((a) => !a.frozen);
  if (!wave.going) {
    const spot = meetingSpot(team);
    const allThere = ready.every((a) => distance(a.position, spot) <= ai.groupWithinSteps);
    const go = ready.length > 0 && (allThere || time >= ai.groupWaitSeconds);
    return go
      ? { going: true, seconds: 0, members: ready.map((a) => a.id) }
      : { ...wave, seconds: time };
  }
  // The wave is over when none of its members is still on the way.
  const stillGoing = wave.members.some((id) => {
    const a = attackers.find((x) => x.id === id);
    if (!a || a.frozen) return false;
    return time < ai.waveCrossSeconds || !onOwnSide(team, a.position);
  });
  return stillGoing ? { ...wave, seconds: time } : gathering;
}
