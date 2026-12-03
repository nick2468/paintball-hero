import { describe, expect, it } from 'vitest';
import { canStand } from '../../src/collision';
import { bases, flagCircleRadius } from '../../src/field/layout';
import { distance } from '../../src/geometry';
import { makeTeams, playerId } from '../../src/characters/roster';
import { body, load, speeds } from '../../src/settings';

const everyone = makeTeams();

describe('teams', () => {
  it('has 32 characters with different ids', () => {
    expect(everyone).toHaveLength(32);
    expect(new Set(everyone.map((c) => c.id)).size).toBe(32);
  });

  it.each(['red', 'blue'] as const)(
    'gives the %s team 1 squad leader, 9 soldiers, 2 medics and 4 support gunners',
    (team) => {
      const roles = everyone.filter((c) => c.team === team).map((c) => c.role);
      const count = (role: string) => roles.filter((r) => r === role).length;
      expect(roles).toHaveLength(16);
      expect(count('squadLeader')).toBe(1);
      expect(count('soldier')).toBe(9);
      expect(count('medic')).toBe(2);
      expect(count('supportGunner')).toBe(4);
    },
  );

  it('numbers each role from 1, and names each character after it', () => {
    const medics = everyone.filter((c) => c.team === 'blue' && c.role === 'medic');
    expect(medics.map((c) => c.number)).toEqual([1, 2]);
    expect(medics.map((c) => c.id)).toEqual(['blue-medic-1', 'blue-medic-2']);
  });

  it('makes the player red soldier 1, on the spawn point, and nobody else', () => {
    const players = everyone.filter((c) => c.isPlayer);
    expect(players).toHaveLength(1);
    expect(players[0]?.id).toBe(playerId);
    expect(playerId).toBe('red-soldier-1');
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
