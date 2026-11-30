import { describe, expect, it } from 'vitest';
import { obstacles } from '../../src/field/layout';
import { afterFiring, bushAt, isHidden } from '../../src/hiding';

const allBushes = obstacles.filter((o) => o.kind === 'bush');
const [first, second] = allBushes;
if (!first || !second) throw new Error('The field needs 2 bushes');
const open = { x: 60, z: 35 };

describe('hiding in bushes (SPEC 7.6)', () => {
  it('finds the bush a spot is in', () => {
    expect(bushAt(first.centre)).not.toBeNull();
    expect(bushAt(open)).toBeNull();
  });

  it('hides a character inside a bush', () => {
    expect(isHidden(first.centre, null)).toBe(true);
  });

  it('does not hide a character in the open', () => {
    expect(isHidden(open, null)).toBe(false);
  });

  it('shows a hidden character who fires, while they stay in that bush', () => {
    const gaveAway = afterFiring(first.centre);
    expect(isHidden(first.centre, gaveAway)).toBe(false);
  });

  it('keeps them visible if they leave and come back to the same bush', () => {
    const gaveAway = afterFiring(first.centre);
    expect(isHidden(open, gaveAway)).toBe(false);
    expect(isHidden(first.centre, gaveAway)).toBe(false);
  });

  it('hides them again in a different bush', () => {
    const gaveAway = afterFiring(first.centre);
    expect(isHidden(second.centre, gaveAway)).toBe(true);
  });

  it('firing in the open does not stop a bush hiding them', () => {
    expect(isHidden(first.centre, afterFiring(open))).toBe(true);
  });
});
