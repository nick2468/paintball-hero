import { describe, expect, it } from 'vitest';
import { canStand } from '../../src/collision';
import { bases, flagCircleRadius } from '../../src/field/layout';
import { distance } from '../../src/geometry';
import { makeTeams, playerId } from '../../src/characters/roster';
import { body, load, speeds } from '../../src/settings';

const everyone = makeTeams();

describe('teams', () => {
  it('has 20 characters with different ids', () => {
    expect(everyone).toHaveLength(20);
    expect(new Set(everyone.map((c) => c.id)).size).toBe(20);
  });

  it.each(['red', 'blue'] as const)(
    'gives the %s team 1 squad leader, 4 riflemen, 2 medics, 2 support gunners and 1 mortar soldier',
    (team) => {
      const roles = everyone.filter((c) => c.team === team).map((c) => c.role);
      const count = (role: string) => roles.filter((r) => r === role).length;
      expect(roles).toHaveLength(10);
      expect(count('squadLeader')).toBe(1);
      expect(count('rifleman')).toBe(4);
      expect(count('mortarSoldier')).toBe(1);
      expect(count('medic')).toBe(2);
      expect(count('supportGunner')).toBe(2);
    },
  );

  it('numbers each role from 1, and names each character after it', () => {
    const medics = everyone.filter((c) => c.team === 'blue' && c.role === 'medic');
    expect(medics.map((c) => c.number)).toEqual([1, 2]);
    expect(medics.map((c) => c.id)).toEqual(['blue-medic-1', 'blue-medic-2']);
  });

  it('makes the player red rifleman 1, on the spawn point, and nobody else', () => {
    const players = everyone.filter((c) => c.isPlayer);
    expect(players).toHaveLength(1);
    expect(players[0]?.id).toBe(playerId);
    expect(playerId).toBe('red-rifleman-1');
    expect(players[0]?.start).toEqual(bases.red.normalSpawn);
  });

  it('gives each role its own gun and speed', () => {
    const leader = everyone.find((c) => c.role === 'squadLeader');
    const gunner = everyone.find((c) => c.role === 'supportGunner');
    expect(leader?.gun).toBe('pistol');
    expect(leader?.speed).toBe(speeds.squadLeader);
    expect(gunner?.gun).toBe('machineGun');
    expect(gunner?.speed).toBe(speeds.supportGunner);
    expect(everyone.filter((c) => c.role === 'rifleman').every((c) => c.gun === 'rifle')).toBe(
      true,
    );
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
      expect(distance(c.start, bases[c.team].normalSpawn)).toBeLessThan(7);
      // Still in their own flag area, not the far area behind it.
      expect(Math.abs(c.start.x - bases[c.team].normalSpawn.x)).toBeLessThan(5);
      expect(canStand(c.start, 0), c.id).toBe(true);
      expect(distance(c.start, bases[c.team].flagPole)).toBeGreaterThan(flagCircleRadius);
    }
  });

  it('starts everyone about 2 steps apart, so nobody is inside anybody else', () => {
    for (const a of everyone) {
      for (const b of everyone) {
        if (a !== b) expect(distance(a.start, b.start)).toBeGreaterThanOrEqual(2);
      }
    }
    expect(body.radiusSteps * 2).toBeLessThan(2);
  });
});
