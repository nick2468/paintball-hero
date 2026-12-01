import { describe, expect, it } from 'vitest';
import { bases } from '../../src/field/layout';
import {
  askGiver,
  canStartBrush,
  giftFrom,
  healedByBrush,
  medicsHeal,
  type Patient,
  refillAtAmmoBox,
  startBrush,
} from '../../src/items';
import { givers, load } from '../../src/settings';

const empty = { paintballs: 0, grenades: 0, brushes: 0 };
const full = {
  paintballs: load.mostPaintballs,
  grenades: load.mostGrenades,
  brushes: load.mostBrushes,
};
const giver = (job: Parameters<typeof giftFrom>[0], frozen = false) => ({
  id: `red-${job}`,
  job,
  frozen,
});

describe('givers (SPEC 7.2)', () => {
  it('the grenade soldier fills grenades up to 3', () => {
    expect(giftFrom('grenadeSoldier', { ...empty, grenades: 1 })?.grenades).toBe(3);
  });
  it('the ammo soldier gives 45 paintballs', () => {
    expect(giftFrom('ammoSoldier', { ...empty, paintballs: 10 })?.paintballs).toBe(55);
  });
  it('the support gunner gives 90 paintballs', () => {
    expect(giftFrom('supportGunner', { ...empty, paintballs: 10 })?.paintballs).toBe(100);
  });
  it('the medic fills brushes up to 3', () => {
    expect(giftFrom('medic', empty)?.brushes).toBe(3);
  });
  it('the squad leader and the third soldier give nothing', () => {
    expect(giftFrom('squadLeader', empty)).toBeNull();
    expect(giftFrom('thirdSoldier', empty)).toBeNull();
  });
  it('never goes over the most a character can carry', () => {
    const nearlyFull = load.mostPaintballs - 10;
    expect(giftFrom('supportGunner', { ...empty, paintballs: nearlyFull })?.paintballs).toBe(
      load.mostPaintballs,
    );
  });

  it('gives at once when asked', () => {
    const r = askGiver(empty, giver('ammoSoldier'), undefined, 100);
    expect(r).toEqual({
      kind: 'given',
      load: { ...empty, paintballs: givers.ammoSoldierPaintballs },
    });
  });
  it('does not give again before 1.5 minutes, and says how long to wait', () => {
    expect(askGiver(empty, giver('ammoSoldier'), 100, 130)).toEqual({ kind: 'wait', seconds: 60 });
  });
  it('gives again after 1.5 minutes', () => {
    expect(askGiver(empty, giver('ammoSoldier'), 100, 100 + givers.waitSeconds).kind).toBe('given');
  });
  it('says "full" when the load is already full of that item, and gives nothing', () => {
    expect(askGiver(full, giver('medic'), undefined, 100)).toEqual({ kind: 'full' });
  });
  it('cannot give while frozen', () => {
    expect(askGiver(empty, giver('medic', true), undefined, 100)).toEqual({ kind: 'frozen' });
  });
  it('reports a character who gives nothing', () => {
    expect(askGiver(empty, giver('squadLeader'), undefined, 100)).toEqual({ kind: 'givesNothing' });
  });
});

describe('the ammo box (SPEC 7.3)', () => {
  it('fills paintballs within 2 steps of your own ammo box', () => {
    const box = bases.red.ammoBox;
    expect(refillAtAmmoBox('red', { x: box.x + 1.5, z: box.z }, empty)).toEqual({
      ...empty,
      paintballs: load.mostPaintballs,
    });
  });
  it('does nothing further away, or at the other team’s box', () => {
    const red = bases.red.ammoBox;
    expect(refillAtAmmoBox('red', { x: red.x + 3, z: red.z }, empty)).toEqual(empty);
    expect(refillAtAmmoBox('red', bases.blue.ammoBox, empty)).toEqual(empty);
  });
});

describe('brushes (SPEC 7.1)', () => {
  it('can start a brush when hurt, with a brush, not frozen, not carrying a flag', () => {
    expect(canStartBrush(full, 60, false, false, false)).toBe(true);
  });
  it('cannot start a brush at 100%, with none left, frozen, carrying a flag, or already brushing', () => {
    expect(canStartBrush(full, 100, false, false, false)).toBe(false);
    expect(canStartBrush(empty, 60, false, false, false)).toBe(false);
    expect(canStartBrush(full, 60, true, false, false)).toBe(false);
    expect(canStartBrush(full, 60, false, true, false)).toBe(false);
    expect(canStartBrush(full, 60, false, false, true)).toBe(false);
  });
  it('uses up a brush and takes 5 seconds', () => {
    const r = startBrush(full);
    expect(r.load.brushes).toBe(2);
    expect(r.brushing.secondsLeft).toBe(5);
  });
  it('heals 10%, never over 100%', () => {
    expect(healedByBrush(60)).toBe(70);
    expect(healedByBrush(95)).toBe(100);
  });
});

describe('the medic heals frozen teammates (SPEC 6)', () => {
  const frozen: Patient = {
    id: 'red-me',
    team: 'red',
    position: { x: 10, z: 10 },
    frozen: true,
    isMedic: false,
  };
  const medic: Patient = {
    id: 'red-medic',
    team: 'red',
    position: { x: 11.5, z: 10 },
    frozen: false,
    isMedic: true,
  };

  function run(everyone: Patient[], seconds: number) {
    let heal: Record<string, number> = {};
    const healed: string[] = [];
    for (let t = 0; t < seconds - 1e-9; t += 0.1) {
      const r = medicsHeal(heal, everyone, 0.1);
      heal = r.healSeconds;
      healed.push(...r.healed);
    }
    return healed;
  }

  it('heals after 3 seconds within 2 steps', () => {
    expect(run([frozen, medic], 2.9)).toEqual([]);
    expect(run([frozen, medic], 3)).toEqual(['red-me']);
  });
  it('does not heal from further than 2 steps', () => {
    expect(run([frozen, { ...medic, position: { x: 13, z: 10 } }], 5)).toEqual([]);
  });
  it('does not heal the other team, and a frozen medic cannot heal', () => {
    expect(run([frozen, { ...medic, team: 'blue', id: 'blue-medic' }], 5)).toEqual([]);
    expect(run([frozen, { ...medic, frozen: true }], 5)).toEqual([]);
  });
});
