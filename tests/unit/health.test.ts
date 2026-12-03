import { describe, expect, it } from 'vitest';
import {
  healedStatus,
  healthyStatus,
  hitByPaintball,
  hitsToFreeze,
  loseHealth,
  mostSplashes,
} from '../../src/combat/health';
import { health } from '../../src/settings';

const blueSplash = { team: 'blue' as const, x: 0, y: 1, z: 0 };
const redSplash = { team: 'red' as const, x: 0, y: 1, z: 0 };

describe('health', () => {
  it('starts at 100% with no paint', () => {
    expect(healthyStatus).toEqual({ health: 100, frozen: false, paint: [] });
  });

  it('loses 2% for each enemy paintball, and keeps the paint (SPEC 18.4)', () => {
    const r = hitByPaintball(healthyStatus, 'red', blueSplash);
    expect(r.kind).toBe('hurt');
    expect(r.status.health).toBe(100 - health.lostPerPaintballHit);
    expect(r.status.paint).toEqual([blueSplash]);
  });

  it('takes 2% from every character, so 50 hits freeze anyone (James, SPEC 18.4)', () => {
    expect(hitByPaintball(healthyStatus, 'red', blueSplash).status.health).toBe(98);
    expect(hitsToFreeze()).toBe(50);
  });

  it('freezes at 0% after 50 hits', () => {
    let s = healthyStatus;
    const kinds: string[] = [];
    for (let i = 0; i < 50; i++) {
      const r = hitByPaintball(s, 'red', blueSplash);
      kinds.push(r.kind);
      s = r.status;
    }
    expect(s.health).toBe(0);
    expect(s.frozen).toBe(true);
    expect(kinds.at(-1)).toBe('froze');
    expect(kinds.filter((k) => k === 'froze')).toHaveLength(1);
  });

  it('never goes below 0%', () => {
    expect(loseHealth({ ...healthyStatus, health: 20 }, 35).status.health).toBe(0);
  });

  it('takes no health for friendly paint, but reports it', () => {
    const r = hitByPaintball(healthyStatus, 'red', redSplash);
    expect(r.kind).toBe('friendlyPaint');
    expect(r.status.health).toBe(100);
    expect(r.status.paint).toHaveLength(1);
  });

  it('cannot hurt a frozen character more', () => {
    const frozen = { health: 0, frozen: true, paint: [] };
    const r = hitByPaintball(frozen, 'red', blueSplash);
    expect(r.kind).toBe('none');
    expect(r.status.health).toBe(0);
  });

  it('keeps only the newest splashes', () => {
    let s = healthyStatus;
    for (let i = 0; i < mostSplashes + 5; i++) {
      s = { ...hitByPaintball(s, 'blue', redSplash).status, health: 100, frozen: false };
    }
    expect(s.paint).toHaveLength(mostSplashes);
  });

  it('heals to 100% and cleans the paint', () => {
    expect(healedStatus()).toEqual(healthyStatus);
  });
});
