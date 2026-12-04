import { describe, expect, it } from 'vitest';
import { bases } from '../../src/field/layout';
import {
  carriedFlag,
  type FlagEvent,
  type FlagRound,
  type FlagRunner,
  flagsAtHome,
  spawnPointFor,
  updateFlags,
} from '../../src/flags';
import { noPointsWon, startingScore } from '../../src/points';

const frame = 1 / 10;
const startRound: FlagRound = {
  flags: flagsAtHome,
  pickUpSeconds: {},
  score: startingScore,
  won: noPointsWon,
  captures: { red: 0, blue: 0 },
};

const redPole = bases.red.flagPole;
const bluePole = bases.blue.flagPole;
const far = { x: 60, z: 10 };

function runner(
  id: string,
  team: 'red' | 'blue',
  at: { x: number; z: number },
  frozen = false,
): FlagRunner {
  return { id, team, position: at, frozen };
}

/** Runs the flag rules for a while, with the same runners. */
function run(round: FlagRound, runners: FlagRunner[], seconds: number) {
  let r = round;
  const events: FlagEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += frame) {
    const out = updateFlags(r, runners, frame);
    r = out.round;
    events.push(...out.events);
  }
  return { round: r, events };
}

/** A red runner takes the blue flag from its pole. */
function redTakesBlueFlag() {
  return run(startRound, [runner('r', 'red', bluePole)], 10);
}

describe('taking a flag from its pole (SPEC 9.1)', () => {
  it('takes 10 seconds in a row in the enemy flag circle', () => {
    const early = run(startRound, [runner('r', 'red', bluePole)], 9.5);
    expect(early.round.flags.blue.where).toBe('pole');
    const done = redTakesBlueFlag();
    expect(done.round.flags.blue).toEqual({ where: 'carried', carrierId: 'r', pointsMoved: 15 });
    expect(done.events).toContainEqual({ kind: 'flagTaken', flag: 'blue', by: 'r' });
  });

  it('moves 15 points when the flag leaves its pole (SPEC 8)', () => {
    expect(redTakesBlueFlag().round.score).toEqual({ red: 40, blue: 10 });
  });

  it('starts the 10 seconds again after leaving the circle', () => {
    const part = run(startRound, [runner('r', 'red', bluePole)], 6);
    const left = run(part.round, [runner('r', 'red', far)], 1);
    const back = run(left.round, [runner('r', 'red', bluePole)], 6);
    expect(back.round.flags.blue.where).toBe('pole');
  });

  it('starts the 10 seconds again after freezing', () => {
    const part = run(startRound, [runner('r', 'red', bluePole)], 6);
    const frozen = run(part.round, [runner('r', 'red', bluePole, true)], 1);
    const again = run(frozen.round, [runner('r', 'red', bluePole)], 6);
    expect(again.round.flags.blue.where).toBe('pole');
  });

  it('does not let a team take its own flag', () => {
    const r = run(startRound, [runner('b', 'blue', bluePole)], 12);
    expect(r.round.flags.blue.where).toBe('pole');
  });
});

describe('spawning when an enemy is in your flag area (SPEC 9.2)', () => {
  it('spawns at the normal spawn point when the flag area is clear', () => {
    expect(spawnPointFor('red', [runner('b', 'blue', far)])).toEqual(bases.red.normalSpawn);
  });
  it('spawns at the far spawn point while an enemy is in the flag area', () => {
    expect(spawnPointFor('red', [runner('b', 'blue', { x: 30, z: 20 })])).toEqual(
      bases.red.farSpawn,
    );
  });
  it('goes back to normal when that enemy is frozen', () => {
    expect(spawnPointFor('red', [runner('b', 'blue', { x: 30, z: 20 }, true)])).toEqual(
      bases.red.normalSpawn,
    );
  });
  it('is not changed by teammates in the flag area', () => {
    expect(spawnPointFor('red', [runner('r', 'red', { x: 30, z: 20 })])).toEqual(
      bases.red.normalSpawn,
    );
  });
});

describe('capturing (SPEC 9.3)', () => {
  it('captures when the carrier reaches their own flag circle, and the flag goes home', () => {
    const taken = redTakesBlueFlag();
    const home = run(taken.round, [runner('r', 'red', redPole)], frame);
    expect(home.events).toContainEqual({ kind: 'capture', team: 'red' });
    expect(home.round.captures).toEqual({ red: 1, blue: 0 });
    expect(home.round.flags.blue).toEqual({ where: 'pole' });
    // The 15 points stay with the capturing team.
    expect(home.round.score).toEqual({ red: 40, blue: 10 });
    // They count as points red won only now, at the capture (SPEC 18.11).
    expect(taken.round.won).toEqual(noPointsWon);
    expect(home.round.won).toEqual({ red: 15, blue: 0 });
  });

  it('captures even when your own flag is not at home', () => {
    const round = { ...redTakesBlueFlag().round };
    const redGone: FlagRound = {
      ...round,
      flags: { ...round.flags, red: { where: 'carried', carrierId: 'b', pointsMoved: 15 } },
    };
    const home = run(redGone, [runner('r', 'red', redPole), runner('b', 'blue', far)], frame);
    expect(home.round.captures.red).toBe(1);
  });

  it('wins at once on the third capture', () => {
    let round: FlagRound = { ...startRound, captures: { red: 2, blue: 0 } };
    round = run(round, [runner('r', 'red', bluePole)], 10).round;
    const home = run(round, [runner('r', 'red', redPole)], frame);
    expect(home.events).toContainEqual({ kind: 'won', team: 'red' });
  });
});

describe('dropped flags (SPEC 9.4)', () => {
  const taken = redTakesBlueFlag().round;
  const dropAt = { x: 70, z: 30 };
  const dropped = run(taken, [runner('r', 'red', dropAt, true)], frame);

  it('drops the flag where a carrier freezes', () => {
    expect(dropped.events).toContainEqual({ kind: 'flagDropped', flag: 'blue' });
    expect(dropped.round.flags.blue).toMatchObject({ where: 'ground', at: dropAt });
    expect(carriedFlag(dropped.round.flags, 'r')).toBeNull();
  });

  it('lets an enemy pick it up just by touching it, with no more points', () => {
    const r = run(dropped.round, [runner('r2', 'red', dropAt)], frame);
    expect(r.round.flags.blue).toMatchObject({ where: 'carried', carrierId: 'r2' });
    expect(r.round.score).toEqual({ red: 40, blue: 10 });
  });

  it('lets the flag team carry it back home, and then the points go back (SPEC 8)', () => {
    const picked = run(dropped.round, [runner('b', 'blue', dropAt)], frame);
    expect(picked.round.flags.blue).toMatchObject({ where: 'carried', carrierId: 'b' });
    const home = run(picked.round, [runner('b', 'blue', bluePole)], frame);
    expect(home.events).toContainEqual({ kind: 'flagHome', flag: 'blue' });
    expect(home.round.flags.blue).toEqual({ where: 'pole' });
    expect(home.round.score).toEqual(startingScore);
    expect(home.round.captures).toEqual({ red: 0, blue: 0 });
    // No capture, so no points won, for either team (SPEC 18.11).
    expect(home.round.won).toEqual(noPointsWon);
  });

  it('goes home after 10 seconds on the ground, and the points go back', () => {
    const early = run(dropped.round, [runner('r', 'red', dropAt, true)], 9.5);
    expect(early.round.flags.blue.where).toBe('ground');
    const late = run(early.round, [runner('r', 'red', dropAt, true)], 0.6);
    expect(late.round.flags.blue).toEqual({ where: 'pole' });
    expect(late.round.score).toEqual(startingScore);
  });

  it('gives back only the points that really moved, when the zero limit cut them', () => {
    const poor: FlagRound = { ...startRound, score: { red: 30, blue: 6 } };
    const t = run(poor, [runner('r', 'red', bluePole)], 10).round;
    expect(t.score).toEqual({ red: 36, blue: 0 });
    const d = run(t, [runner('r', 'red', dropAt, true)], frame).round;
    const back = run(d, [runner('r', 'red', dropAt, true)], 10.5).round;
    expect(back.score).toEqual({ red: 30, blue: 6 });
  });

  it('counts a capture as 15 points won, even when the zero limit cut what moved', () => {
    // Blue had only 6 points, so only 6 moved. Points won count in full (James, question 23).
    const poor: FlagRound = { ...startRound, score: { red: 30, blue: 6 } };
    const taken = run(poor, [runner('r', 'red', bluePole)], 10).round;
    const home = run(taken, [runner('r', 'red', redPole)], frame).round;
    expect(home.score).toEqual({ red: 36, blue: 0 });
    expect(home.won).toEqual({ red: 15, blue: 0 });
  });

  it('is not picked up by a frozen character', () => {
    const r = run(dropped.round, [runner('r', 'red', dropAt, true)], 1);
    expect(r.round.flags.blue.where).toBe('ground');
  });
});
