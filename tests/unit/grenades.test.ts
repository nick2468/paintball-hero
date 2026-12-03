import { describe, expect, it } from 'vitest';
import { burstDamage, type Grenade, moveGrenades, throwGrenade } from '../../src/combat/grenades';
import { grenade } from '../../src/settings';

const east = -Math.PI / 2;
const burst = { at: { x: 50, y: 0, z: 30 }, team: 'red' as const };

function flyUntilBurst(g: Grenade) {
  let live = [g];
  let t = 0;
  let landedAt = null as null | number;
  // Grenades float slowly at James's tiny gravity: a steep throw stays up about 10 seconds.
  while (t < 20) {
    t += 1 / 60;
    const r = moveGrenades(live, 1 / 60);
    // A grenade that bursts as it lands (no fuse) landed at that moment.
    if (r.bursts[0]) return { burst: r.bursts[0], landedAt: landedAt ?? t, burstAt: t };
    live = r.live;
    if (landedAt === null && live[0]?.fuseLeft !== null) landedAt = t;
  }
  return null;
}

describe('grenades (SPEC 5.4)', () => {
  it('flies in an arc, lands, and bursts as soon as it lands (James, play test)', () => {
    const r = flyUntilBurst(throwGrenade('red', 'me', { x: 20, y: 1.6, z: 20 }, east, 0));
    expect(r).not.toBeNull();
    expect(r?.burst.at.y).toBe(0);
    expect((r?.burstAt ?? 0) - (r?.landedAt ?? 0)).toBeCloseTo(grenade.fuseSeconds, 1);
    expect(r?.burst.team).toBe('red');
  });

  it('lands no more than about 15 steps away, even aimed up', () => {
    // Thrown from 1.6 steps up at the best angle (45 degrees), a throw that would go 15
    // steps on flat ground goes a little further: 15/2 x (1 + root(1 + 4 x 1.6 / 15)).
    // This does not depend on gravity, because the throw speed comes from gravity.
    const d = grenade.throwDistanceSteps;
    const furthest = (d / 2) * (1 + Math.sqrt(1 + (4 * 1.6) / d));
    for (const pitch of [0, 0.3, 0.6, 1.2]) {
      const r = flyUntilBurst(throwGrenade('red', 'me', { x: 20, y: 1.6, z: 20 }, east, pitch));
      const away = (r?.burst.at.x ?? 0) - 20;
      expect(away).toBeGreaterThan(3);
      // A little room for the game counting time in 1/60 second steps.
      expect(away).toBeLessThanOrEqual(furthest + 0.2);
    }
  });

  it('takes 20% from 0 to 3 steps away (James, phase 13)', () => {
    expect(burstDamage(burst, 'blue', { x: 50, z: 30 })).toBe(20);
    expect(burstDamage(burst, 'blue', { x: 53, z: 30 })).toBe(20);
  });
  it('takes 10% from over 3 to 5 steps away (James, phase 13)', () => {
    expect(burstDamage(burst, 'blue', { x: 53.5, z: 30 })).toBe(10);
    expect(burstDamage(burst, 'blue', { x: 50, z: 35 })).toBe(10);
  });
  it('does not hurt anyone more than 5 steps away', () => {
    expect(burstDamage(burst, 'blue', { x: 55.5, z: 30 })).toBe(0);
  });
  it('never hurts teammates', () => {
    expect(burstDamage(burst, 'red', { x: 50, z: 30 })).toBe(0);
  });
});
