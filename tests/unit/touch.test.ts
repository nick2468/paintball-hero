import { describe, expect, it } from 'vitest';
import { wantsTouch } from '../../src/touch/choose';
import { knobAt, stickKeys } from '../../src/touch/stick';
import { touch } from '../../src/settings';

const reach = touch.stickReachPoints;
const none = { forward: false, back: false, left: false, right: false };

describe('the touch move stick (SPEC 17.2)', () => {
  it('a drag up the screen walks forward, and down walks back', () => {
    expect(stickKeys({ x: 0, y: -reach })).toEqual({ ...none, forward: true });
    expect(stickKeys({ x: 0, y: reach })).toEqual({ ...none, back: true });
  });
  it('a drag sideways steps left or right', () => {
    expect(stickKeys({ x: -reach, y: 0 })).toEqual({ ...none, left: true });
    expect(stickKeys({ x: reach, y: 0 })).toEqual({ ...none, right: true });
  });
  it('a drag up and to the right presses forward and right together', () => {
    expect(stickKeys({ x: reach, y: -reach })).toEqual({ ...none, forward: true, right: true });
  });
  it('a short drag presses nothing, so a resting thumb stands still', () => {
    expect(stickKeys({ x: 0, y: -reach * touch.stickDeadZone * 0.9 })).toEqual(none);
    expect(stickKeys({ x: 0, y: 0 })).toEqual(none);
  });
  it('the knob follows the thumb, but no further than the reach', () => {
    expect(knobAt({ x: 10, y: 5 })).toEqual({ x: 10, y: 5 });
    const far = knobAt({ x: reach * 3, y: 0 });
    expect(far.x).toBeCloseTo(reach);
    expect(far.y).toBeCloseTo(0);
  });
});

describe('choosing touch controls (SPEC 17.2)', () => {
  const screen = (coarse: boolean, fine: boolean) => (query: string) =>
    query === '(pointer: coarse)' ? coarse : query === '(any-pointer: fine)' ? fine : false;

  it('an iPad (a touch screen with no mouse) gets touch controls', () => {
    expect(wantsTouch(screen(true, false), '')).toBe(true);
  });
  it('a computer with a mouse keeps the keys and mouse', () => {
    expect(wantsTouch(screen(false, true), '')).toBe(false);
  });
  it('a touch screen with a mouse or trackpad too keeps the keys and mouse', () => {
    expect(wantsTouch(screen(true, true), '')).toBe(false);
  });
  it('?touch in the address forces touch controls on a computer', () => {
    expect(wantsTouch(screen(false, true), '?touch')).toBe(true);
    expect(wantsTouch(screen(false, true), '?fps&touch')).toBe(true);
  });
});
