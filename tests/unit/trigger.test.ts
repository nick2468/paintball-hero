import { describe, expect, it } from 'vitest';
import { pullTrigger, restingTrigger, type TriggerState } from '../../src/combat/trigger';
import { autoFireDoublePressSeconds, type GunSettings, guns } from '../../src/settings';

const frame = 1 / 60;

/** Holds or lets go of the button for a while, and counts the shots and clicks. */
function press(
  start: { state: TriggerState; now: number },
  held: boolean,
  seconds: number,
  gun: GunSettings = guns.subMachineGun,
  paintballs = 50,
) {
  let { state, now } = start;
  let shots = 0;
  let clicks = 0;
  for (let t = 0; t < seconds - 1e-9; t += frame) {
    const r = pullTrigger(state, now, held, gun, paintballs, true);
    state = r.state;
    if (r.fires) shots++;
    if (r.clicks) clicks++;
    now += frame;
  }
  return { state, now, shots, clicks };
}

const begin = { state: restingTrigger, now: 10 };

describe('the trigger', () => {
  it('fires 1 shot for a tap', () => {
    expect(press(begin, true, 0.1).shots).toBe(1);
  });

  it('fires only 1 shot while held, after a single press', () => {
    expect(press(begin, true, 2).shots).toBe(1);
  });

  it('fires automatically after tap, then press again quickly and hold', () => {
    const tap = press(begin, true, 0.05);
    const gap = press(tap, false, autoFireDoublePressSeconds / 2);
    const hold = press(gap, true, 1);
    // 1 shot for the tap, then about 8 shots each second for the sub-machine gun.
    expect(tap.shots + hold.shots).toBeGreaterThanOrEqual(guns.subMachineGun.shotsPerSecond);
  });

  it('does not fire automatically if the second press comes too late', () => {
    const tap = press(begin, true, 0.05);
    const gap = press(tap, false, autoFireDoublePressSeconds * 2);
    expect(press(gap, true, 1).shots).toBe(1);
  });

  it.each([
    ['pistol', 0],
    ['rifle', 0],
    ['subMachineGun', 1],
    ['machineGun', 1],
  ] as const)('only the 2 automatic guns fire automatically: %s', (name, automatic) => {
    const gun = guns[name];
    const tap = press(begin, true, 0.05, gun);
    const gap = press(tap, false, 0.1, gun);
    const hold = press(gap, true, 1, gun);
    expect(hold.shots > 1 ? 1 : 0).toBe(automatic);
  });

  it('stops automatic fire when the button is let go', () => {
    const tap = press(begin, true, 0.05);
    const gap = press(tap, false, 0.1);
    const hold = press(gap, true, 0.5);
    const after = press(hold, false, 1);
    expect(after.shots).toBe(0);
  });

  it('never fires faster than the gun allows', () => {
    // Tap the rifle 10 times in 1 second.
    let s = { ...begin, shots: 0 };
    for (let i = 0; i < 10; i++) {
      const down = press(s, true, 0.05, guns.rifle);
      const up = press(down, false, 0.05, guns.rifle);
      s = { ...up, shots: s.shots + down.shots };
    }
    expect(s.shots).toBeLessThanOrEqual(Math.ceil(guns.rifle.shotsPerSecond));
  });

  it('clicks once and does not fire with 0 paintballs', () => {
    const r = press(begin, true, 1, guns.subMachineGun, 0);
    expect(r.shots).toBe(0);
    expect(r.clicks).toBe(1);
  });

  it('does not fire when not allowed', () => {
    const r = pullTrigger(restingTrigger, 10, true, guns.pistol, 50, false);
    expect(r.fires).toBe(false);
    expect(r.clicks).toBe(false);
  });
});
