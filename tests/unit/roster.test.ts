import { describe, expect, it } from 'vitest';
import { canStand } from '../../src/collision';
import { bases, flagCircleRadius } from '../../src/field/layout';
import { distance } from '../../src/geometry';
import { makeTeams } from '../../src/characters/roster';
import { body, load, speeds } from '../../src/settings';

const everyone = makeTeams();

describe('teams', () => {
  it('has 12 characters with different ids', () => {
    expect(everyone).toHaveLength(12);
    expect(new Set(everyone.map((c) => c.id)).size).toBe(12);
  });

  it.each(['red', 'blue'] as const)(
    'gives the %s team 1 squad leader, 3 soldiers, 1 medic and 1 support gunner',
    (team) => {
      const roles = everyone.filter((c) => c.team === team).map((c) => c.role);
      const count = (role: string) => roles.filter((r) => r === role).length;
      expect(count('squadLeader')).toBe(1);
      expect(count('soldier')).toBe(3);
      expect(count('medic')).toBe(1);
      expect(count('supportGunner')).toBe(1);
    },
  );

  it('gives each team a grenade soldier, an ammo soldier and a third soldier', () => {
    for (const team of ['red', 'blue']) {
      const jobs = everyone
        .filter((c) => c.team === team && c.role === 'soldier')
        .map((c) => c.job);
      expect(jobs.sort()).toEqual(['ammoSoldier', 'grenadeSoldier', 'thirdSoldier']);
    }
  });

  it('makes the player the red third soldier, and nobody else', () => {
    const players = everyone.filter((c) => c.isPlayer);
    expect(players).toHaveLength(1);
    expect(players[0]?.team).toBe('red');
    expect(players[0]?.job).toBe('thirdSoldier');
    expect(players[0]?.start).toEqual(bases.red.normalSpawn);
  });

  it('gives each role its own gun and speed', () => {
    const leader = everyone.find((c) => c.role === 'squadLeader');
    const gunner = everyone.find((c) => c.role === 'supportGunner');
    expect(leader?.gun).toBe('pistol');
    expect(leader?.speed).toBe(speeds.squadLeader);
    expect(gunner?.gun).toBe('machineGun');
    expect(gunner?.speed).toBe(speeds.supportGunner);
    expect(
      everyone.filter((c) => c.role === 'soldier').every((c) => c.gun === 'subMachineGun'),
    ).toBe(true);
    expect(everyone.find((c) => c.role === 'medic')?.gun).toBe('rifle');
  });

  it('starts everyone with a full load', () => {
    for (const c of everyone) {
      expect(c.load).toEqual({
        paintballs: load.mostPaintballs,
        grenades: load.mostGrenades,
        brushes: load.mostBrushes,
      });
    }
  });

  it('starts everyone near their own spawn point, in a free spot', () => {
    for (const c of everyone) {
      expect(distance(c.start, bases[c.team].normalSpawn)).toBeLessThan(4);
      expect(canStand(c.start, 0), c.id).toBe(true);
      expect(distance(c.start, bases[c.team].flagPole)).toBeGreaterThan(flagCircleRadius);
    }
  });

  it('does not start any 2 characters in the same place', () => {
    for (const a of everyone) {
      for (const b of everyone) {
        if (a !== b) expect(distance(a.start, b.start)).toBeGreaterThan(body.radiusSteps * 2);
      }
    }
  });
});
