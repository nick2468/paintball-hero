import { describe, expect, it } from 'vitest';
import {
  clock,
  flagPointsBack,
  losePoints,
  losePointsFor,
  orderFor,
  secondsLeft,
  noPointsWon,
  startingScore,
  timeUpWinner,
} from '../../src/points';
import { scored } from '../../src/game-steps';
import { game, points } from '../../src/settings';

describe('points', () => {
  it('starts each team on 25', () => {
    expect(startingScore).toEqual({ red: 25, blue: 25 });
  });

  // Every row of the points table in SPEC 8.
  it.each([
    ['freeze', 10],
    ['flagTaken', 15],
    ['friendlyPaint', 5],
    ['respawn', 5],
  ] as const)('moves %s points from the losing team to the other team', (reason, amount) => {
    const r = losePointsFor(startingScore, 'red', reason);
    expect(r.moved).toBe(amount);
    expect(r.score).toEqual({ red: 25 - amount, blue: 25 + amount });
  });

  it('works the other way round too', () => {
    expect(losePointsFor(startingScore, 'blue', 'freeze').score).toEqual({ red: 35, blue: 15 });
  });

  it('never takes a team below 0, and moves only what the team has', () => {
    const r = losePoints({ red: 3, blue: 47 }, 'red', 10);
    expect(r.score).toEqual({ red: 0, blue: 50 });
    expect(r.moved).toBe(3);
  });

  it('moves nothing from a team with 0 points', () => {
    const r = losePoints({ red: 0, blue: 50 }, 'red', 5);
    expect(r.score).toEqual({ red: 0, blue: 50 });
    expect(r.moved).toBe(0);
  });

  it('keeps the total the same', () => {
    const r = losePoints({ red: 12, blue: 38 }, 'blue', 15);
    expect(r.score.red + r.score.blue).toBe(50);
  });

  it('gives flag points back when a dropped flag goes home', () => {
    const taken = losePointsFor(startingScore, 'red', 'flagTaken');
    expect(flagPointsBack(taken.score, 'red', taken.moved)).toEqual(startingScore);
  });

  it('gives back only the points that moved, when the zero limit cut them', () => {
    const taken = losePointsFor({ red: 6, blue: 44 }, 'red', 'flagTaken');
    expect(taken.moved).toBe(6);
    expect(flagPointsBack(taken.score, 'red', taken.moved)).toEqual({ red: 6, blue: 44 });
  });
});

describe('the squad leader order', () => {
  it('has red defend when behind at all', () => {
    expect(orderFor('red', { red: 24, blue: 25 })).toBe('defend');
  });
  it('says attack when the team has the same points or more', () => {
    expect(orderFor('red', { red: 25, blue: 25 })).toBe('attack');
    expect(orderFor('blue', { red: 20, blue: 30 })).toBe('attack');
  });
  it('has blue keep attacking until it is more than 15 points behind (James, SPEC 18.7)', () => {
    expect(orderFor('blue', { red: 35, blue: 25 })).toBe('attack');
    expect(orderFor('blue', { red: 40, blue: 25 })).toBe('attack');
    expect(orderFor('blue', { red: 41, blue: 25 })).toBe('defend');
  });
});

describe('the timer', () => {
  it('starts at 60:00', () => {
    expect(clock(secondsLeft(0))).toBe('60:00');
    expect(clock(secondsLeft(0.4))).toBe('60:00');
  });
  it('counts down', () => {
    expect(clock(secondsLeft(1))).toBe('59:59');
    expect(clock(secondsLeft(55 * 60 + 55))).toBe('4:05');
  });
  it('stops at 0:00', () => {
    expect(clock(secondsLeft(99999))).toBe('0:00');
  });
});

describe('when the time runs out (SPEC 2 and 9.3)', () => {
  it('the team with more points wins', () => {
    expect(timeUpWinner({ red: 30, blue: 20 })).toBe('red');
    expect(timeUpWinner({ red: 5, blue: 45 })).toBe('blue');
  });
  it('the same points is a tie', () => {
    expect(timeUpWinner({ red: 25, blue: 25 })).toBe('tie');
  });
});

describe('the points won in a game (SPEC 18.11)', () => {
  const start = { score: startingScore, won: noPointsWon };
  it('adds up freezes, enemy paint on their own teammates and enemy respawns', () => {
    const t = scored(start, [
      { kind: 'froze', characterId: 'blue-rifleman-1', team: 'blue', byTeam: 'red' },
      { kind: 'friendlyPaint', shooterTeam: 'blue' },
      { kind: 'respawned', characterId: 'blue-rifleman-1', team: 'blue' },
    ]);
    expect(t.won.red).toBe(points.freeze + points.friendlyPaint + points.respawn);
    expect(t.won.blue).toBe(0);
  });
  it('does not take away points the team loses', () => {
    const t = scored(start, [
      { kind: 'froze', characterId: 'blue-rifleman-1', team: 'blue', byTeam: 'red' },
      { kind: 'froze', characterId: 'red-rifleman-2', team: 'red', byTeam: 'blue' },
      { kind: 'froze', characterId: 'red-rifleman-3', team: 'red', byTeam: 'blue' },
    ]);
    expect(t.score.red).toBe(game.startingPoints + points.freeze - 2 * points.freeze);
    expect(t.won.red).toBe(points.freeze);
    expect(t.won.blue).toBe(2 * points.freeze);
  });
  it('counts the full points, even when the zero limit cut what moved (James, question 23)', () => {
    const t = scored({ score: { red: 20, blue: 3 }, won: noPointsWon }, [
      { kind: 'froze', characterId: 'blue-rifleman-1', team: 'blue', byTeam: 'red' },
    ]);
    expect(t.score).toEqual({ red: 23, blue: 0 });
    expect(t.won.red).toBe(points.freeze);
  });
  it('can go past 50, so the best score can always be beaten', () => {
    let t = start;
    for (let i = 0; i < 4; i++) {
      t = scored(t, [
        { kind: 'froze', characterId: 'blue-rifleman-1', team: 'blue', byTeam: 'red' },
      ]);
      t = scored(t, [
        { kind: 'froze', characterId: 'red-rifleman-2', team: 'red', byTeam: 'blue' },
      ]);
    }
    expect(t.won.red).toBe(4 * points.freeze);
    t = scored(t, [{ kind: 'froze', characterId: 'blue-rifleman-1', team: 'blue', byTeam: 'red' }]);
    t = scored(t, [{ kind: 'froze', characterId: 'blue-rifleman-2', team: 'blue', byTeam: 'red' }]);
    t = scored(t, [{ kind: 'froze', characterId: 'blue-rifleman-3', team: 'blue', byTeam: 'red' }]);
    // Red can never have more than 50 points, but it can win more than 50.
    expect(t.won.red).toBeGreaterThan(50);
  });
});
