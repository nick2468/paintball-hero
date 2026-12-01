import { describe, expect, it } from 'vitest';
import { defaultKeys, game, load, points, teamColours } from '../../src/settings';

describe('settings', () => {
  it('has the game rules James set', () => {
    expect(game.timeLimitSeconds).toBe(60 * 60);
    expect(game.capturesToWin).toBe(3);
    expect(game.startingPoints).toBe(25);
  });

  it('has the full load James set', () => {
    expect(load).toEqual({ mostPaintballs: 150, mostGrenades: 3, mostBrushes: 3 });
  });

  it('has the points James set', () => {
    expect(points).toEqual({ freeze: 10, flagTaken: 15, friendlyPaint: 5, respawn: 5 });
  });

  it('has the team colours', () => {
    expect(teamColours.red).toBe('#C0392B');
    expect(teamColours.blue).toBe('#2F6FD0');
  });

  it('gives every action its own key', () => {
    const keys = Object.values(defaultKeys);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
