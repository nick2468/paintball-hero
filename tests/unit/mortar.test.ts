import { describe, expect, it } from 'vitest';
import { standStill } from '../../src/ai/steering';
import { attacks } from '../../src/ai/jobs';
import { mortarTarget } from '../../src/ai/mortar-soldier';
import { seenByTeam } from '../../src/ai/team-sight';
import { playerId } from '../../src/characters/roster';
import { burstDamage } from '../../src/combat/grenades';
import {
  fireMortar,
  inMortarReach,
  isLoaded,
  loadMortars,
  loadSecondsLeft,
  mortarsLoaded,
  moveMortarShots,
  shotPosition,
} from '../../src/combat/mortar';
import { bases } from '../../src/field/layout';
import {
  fighter,
  type GameEvent,
  type GameState,
  newGame,
  type PlayerInput,
  update,
} from '../../src/game';
import { canUseMortar } from '../../src/game-steps';
import { fieldSpotOnMap } from '../../src/screens/map-drawing';
import { health, mortar } from '../../src/settings';
import { change, place } from './game-helpers';

const frame = 1 / 30;
const east = -Math.PI / 2;
const redMortar = bases.red.mortar;
const idle: PlayerInput = { ...standStill, yaw: east, pitch: 0 };

/** Plays the game with the AI players standing still. The first frame uses "first". */
function play(state: GameState, seconds: number, first: PlayerInput = idle) {
  let s = state;
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += frame) {
    const r = update(s, t === 0 ? first : idle, frame, () => 0, { aiPlayers: false });
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

/** The player stands beside the red mortar, in reach. */
function atMortar(): GameState {
  return place(newGame(), playerId, redMortar.x + 1.5, redMortar.z, east);
}

const fireAt = (x: number, z: number): PlayerInput => ({ ...idle, fireMortarAt: { x, z } });

describe('the mortar splash (SPEC 18.13)', () => {
  const shot = { at: { x: 60, y: 0, z: 30 }, team: 'red' as const, weapon: 'mortar' as const };
  it('takes 100% from enemies up to 6 steps away (James, play test)', () => {
    expect(burstDamage(shot, 'blue', { x: 60, z: 30 })).toBe(100);
    expect(burstDamage(shot, 'blue', { x: 66, z: 30 })).toBe(100);
  });
  it('takes 50% from enemies over 6 and up to 10 steps away (James, play test)', () => {
    expect(burstDamage(shot, 'blue', { x: 66.1, z: 30 })).toBe(50);
    expect(burstDamage(shot, 'blue', { x: 70, z: 30 })).toBe(50);
  });
  it('does not hurt enemies more than 10 steps away', () => {
    expect(burstDamage(shot, 'blue', { x: 70.1, z: 30 })).toBe(0);
  });
  it('never hurts teammates (James, question 16)', () => {
    expect(burstDamage(shot, 'red', { x: 60, z: 30 })).toBe(0);
  });
  it('is twice the size of a grenade splash', () => {
    const grenadeBurst = { ...shot, weapon: 'grenade' as const };
    expect(burstDamage(grenadeBurst, 'blue', { x: 66, z: 30 })).toBe(0);
  });
});

describe('the mortar itself (SPEC 18.13)', () => {
  it('stands behind each flag pole and to the south', () => {
    expect(bases.red.mortar).toEqual({ x: 20, z: 41 });
    expect(bases.blue.mortar).toEqual({ x: 100, z: 41 });
  });
  it('can be used only within 2 steps', () => {
    expect(inMortarReach('red', { x: redMortar.x + 2, z: redMortar.z })).toBe(true);
    expect(inMortarReach('red', { x: redMortar.x + 2.1, z: redMortar.z })).toBe(false);
    expect(inMortarReach('blue', redMortar)).toBe(false);
  });
  it('takes 3 seconds to load after it fires (James, play test)', () => {
    const fired = fireMortar(mortarsLoaded, 'red', { x: 60, z: 30 });
    expect(isLoaded(fired.loads, 'red')).toBe(false);
    expect(isLoaded(fired.loads, 'blue')).toBe(true);
    expect(mortar.loadSeconds).toBe(3);
    expect(loadSecondsLeft(fired.loads, 'red')).toBe(3);
    expect(loadSecondsLeft(loadMortars(fired.loads, 1.5), 'red')).toBe(2);
    expect(isLoaded(loadMortars(fired.loads, 2.9), 'red')).toBe(false);
    expect(isLoaded(loadMortars(fired.loads, 3), 'red')).toBe(true);
  });
  it('lands 3 seconds after it is fired, exactly on the spot picked', () => {
    const { shot } = fireMortar(mortarsLoaded, 'red', { x: 60, z: 30 });
    expect(moveMortarShots([shot], 2.9).bursts).toEqual([]);
    const landed = moveMortarShots([shot], 3).bursts;
    expect(landed).toEqual([{ at: { x: 60, y: 0, z: 30 }, team: 'red', weapon: 'mortar' }]);
  });
  it('flies up in a high arc', () => {
    const { shot } = fireMortar(mortarsLoaded, 'red', { x: 60, z: 30 });
    const middle = shotPosition({ ...shot, flownSeconds: mortar.flightSeconds / 2 });
    expect(middle.y).toBeCloseTo(mortar.arcHeightSteps + shot.from.y / 2);
    expect(middle.x).toBeCloseTo((shot.from.x + 60) / 2);
  });
});

describe('firing the mortar in the game (SPEC 18.13)', () => {
  it('fires at the spot picked, and the shot freezes or hurts enemies 3 seconds later', () => {
    let g = atMortar();
    g = place(g, 'blue-rifleman-1', 60, 30);
    g = place(g, 'blue-rifleman-2', 68, 30);
    const r = play(g, mortar.flightSeconds + 0.1, fireAt(60, 30));
    expect(r.events).toContainEqual({ kind: 'mortarFired', team: 'red' });
    expect(r.events).toContainEqual({
      kind: 'burst',
      at: { x: 60, y: 0, z: 30 },
      team: 'red',
      weapon: 'mortar',
    });
    expect(fighter(r.state, 'blue-rifleman-1').status.frozen).toBe(true);
    expect(fighter(r.state, 'blue-rifleman-2').status.health).toBe(health.full - 50);
    expect(fighter(r.state, 'blue-rifleman-2').status.frozen).toBe(false);
  });
  it('does not fire again while it loads, and fires once it has loaded', () => {
    const first = play(atMortar(), 1, fireAt(60, 30));
    const early = play(first.state, frame, fireAt(60, 30));
    expect(early.events.some((e) => e.kind === 'mortarFired')).toBe(false);
    const waited = play(early.state, mortar.loadSeconds - 1 - frame);
    const late = play(waited.state, frame, fireAt(60, 30));
    expect(late.events).toContainEqual({ kind: 'mortarFired', team: 'red' });
  });
  it('makes the whole team wait for the load (James, question 18)', () => {
    let g = play(atMortar(), 1, fireAt(60, 30)).state;
    expect(isLoaded(g.mortars.loads, 'red')).toBe(false);
    expect(isLoaded(g.mortars.loads, 'blue')).toBe(true);
    g = place(g, 'red-medic-1', redMortar.x - 1.5, redMortar.z);
    expect(canUseMortar(fighter(g, 'red-medic-1'), g.flags)).toBe(true);
  });
  it('cannot be fired from out of reach', () => {
    const g = place(newGame(), playerId, redMortar.x + 3, redMortar.z);
    const r = play(g, frame, fireAt(60, 30));
    expect(r.events.some((e) => e.kind === 'mortarFired')).toBe(false);
  });
  it('cannot be used while frozen, carrying a flag or using a brush', () => {
    const g = atMortar();
    const frozen = change(g, playerId, (f) => ({ ...f, status: { ...f.status, frozen: true } }));
    const brushing = change(g, playerId, (f) => ({ ...f, brushing: { secondsLeft: 3 } }));
    const carrying = {
      ...g,
      flags: {
        ...g.flags,
        blue: { where: 'carried' as const, carrierId: playerId, pointsMoved: 15 },
      },
    };
    expect(canUseMortar(fighter(g, playerId), g.flags)).toBe(true);
    for (const s of [frozen, brushing, carrying]) {
      expect(canUseMortar(fighter(s, playerId), s.flags)).toBe(false);
      const r = play(s, frame, fireAt(60, 30));
      expect(r.events.some((e) => e.kind === 'mortarFired')).toBe(false);
    }
  });
});

describe('the enemies a team can see (SPEC 18.13, question 25)', () => {
  it('includes enemies that any teammate sees, and not enemies nobody sees', () => {
    // Red soldier 2 looks east and sees blue soldier 1 in front of it.
    let g = place(newGame(), 'red-rifleman-2', 40, 20, east);
    g = place(g, 'blue-rifleman-1', 50, 20);
    const seen = seenByTeam('red', g.fighters).map((f) => f.info.id);
    expect(seen).toContain('blue-rifleman-1');
    // Blue soldier 2 stays at the blue start, far from every red player.
    expect(seen).not.toContain('blue-rifleman-2');
  });
  it('does not count what a frozen teammate sees', () => {
    let g = place(newGame(), 'red-rifleman-2', 40, 20, east);
    g = place(g, 'blue-rifleman-1', 50, 20);
    g = change(g, 'red-rifleman-2', (f) => ({ ...f, status: { ...f.status, frozen: true } }));
    expect(seenByTeam('red', g.fighters).map((f) => f.info.id)).not.toContain('blue-rifleman-1');
  });
});

describe('the AI mortar soldier (SPEC 18.13, question 24)', () => {
  const soldier = 'red-mortarSoldier-1';
  /** The red mortar soldier at its mortar. A red spotter looks east at 2 or 3 blues. */
  function scene(blues: number): GameState {
    let g = place(newGame(), soldier, redMortar.x + 1.5, redMortar.z, east);
    g = place(g, 'red-rifleman-2', 40, 20, east);
    const ids = ['blue-rifleman-1', 'blue-rifleman-2', 'blue-rifleman-3'].slice(0, blues);
    ids.forEach((id, i) => (g = place(g, id, 50, 18 + i * 2)));
    return g;
  }
  const target = (g: GameState) =>
    mortarTarget(fighter(g, soldier), g.fighters, g.flags, g.mortars);

  it('fires at the middle of a group of 3 enemies its team can see', () => {
    const at = target(scene(3));
    expect(at?.x).toBeCloseTo(50);
    expect(at?.z).toBeCloseTo(20);
  });
  it('does not fire at 2 enemies', () => {
    expect(target(scene(2))).toBeNull();
  });
  it('waits while the mortar loads', () => {
    const g = scene(3);
    const loading = { ...g, mortars: { ...g.mortars, loads: { red: 4, blue: 0 } } };
    expect(target(loading)).toBeNull();
  });
  it('only the mortar soldier fires it', () => {
    let g = scene(3);
    g = place(g, 'red-rifleman-4', redMortar.x - 1.5, redMortar.z, east);
    expect(mortarTarget(fighter(g, 'red-rifleman-4'), g.fighters, g.flags, g.mortars)).toBeNull();
  });
  it('fires in a real game, with the AI players on', () => {
    let g = scene(3);
    g = place(g, soldier, redMortar.x + 1.5, redMortar.z, east);
    const r = (() => {
      let s = g;
      const events: GameEvent[] = [];
      for (let t = 0; t < 1; t += frame) {
        const out = update(s, idle, frame, () => 0);
        s = out.state;
        events.push(...out.events);
      }
      return events;
    })();
    expect(r).toContainEqual({ kind: 'mortarFired', team: 'red' });
  });
});

describe('sending the mortar soldier into the fight (James, play test)', () => {
  const soldier = 'red-mortarSoldier-1';
  /** The player stands 2 steps west of the red mortar soldier and looks at him. */
  function facingSoldier(): GameState {
    let g = place(newGame(), soldier, 40, 30);
    g = place(g, playerId, 38, 30, east);
    return g;
  }
  const ask: PlayerInput = { ...idle, ask: true };

  it('Space twice at him sends him, with a message and no item', () => {
    const r = play(facingSoldier(), frame, ask);
    expect(r.state.mortars.soldiersAway).toEqual({ red: true, blue: false });
    expect(r.events).toContainEqual({ kind: 'mortarSoldierSent', team: 'red' });
    expect(r.events.some((e) => e.kind === 'asked')).toBe(false);
  });
  it('asking another soldier sends nobody', () => {
    let g = place(newGame(), 'red-rifleman-4', 40, 30);
    g = place(g, playerId, 38, 30, east);
    const r = play(g, frame, ask);
    expect(r.state.mortars.soldiersAway.red).toBe(false);
  });
  it('a frozen mortar soldier cannot be sent', () => {
    const g = change(facingSoldier(), soldier, (f) => ({
      ...f,
      status: { ...f.status, frozen: true },
    }));
    expect(play(g, frame, ask).state.mortars.soldiersAway.red).toBe(false);
  });
  it('once sent, he attacks under Attack and guards under Defend, like the other soldiers', () => {
    // Sent away, he has no mortar job.
    const mortarSoldier = { role: 'mortarSoldier' as const, number: 1 };
    expect(attacks(mortarSoldier, 'attack', false)).toBe(true);
    expect(attacks(mortarSoldier, 'defend', false)).toBe(false);
    const g = play(facingSoldier(), frame, ask).state;
    const r = update(g, idle, frame, () => 0);
    expect(r.state.ai.minds[soldier]?.reason).toBeDefined();
    expect(r.state.ai.minds[soldier]?.reason).not.toBe('mortar');
  });
  it('while he is away, the AI does not fire the mortar, but the player can', () => {
    let g = play(facingSoldier(), frame, ask).state;
    g = place(g, soldier, redMortar.x + 1.5, redMortar.z, east);
    g = place(g, 'red-rifleman-2', 40, 20, east);
    ['blue-rifleman-1', 'blue-rifleman-2', 'blue-rifleman-3'].forEach(
      (id, i) => (g = place(g, id, 50, 18 + i * 2)),
    );
    expect(mortarTarget(fighter(g, soldier), g.fighters, g.flags, g.mortars)).toBeNull();
    g = place(g, playerId, redMortar.x - 1.5, redMortar.z, east);
    const r = play(g, frame, fireAt(60, 30));
    expect(r.events).toContainEqual({ kind: 'mortarFired', team: 'red' });
  });
  it('goes back to the mortar once he is frozen', () => {
    let g = play(facingSoldier(), frame, ask).state;
    g = change(g, soldier, (f) => ({ ...f, status: { ...f.status, frozen: true } }));
    expect(play(g, frame).state.mortars.soldiersAway.red).toBe(false);
  });
});

describe('the mortar map stands up tall, red at the bottom (James, play test)', () => {
  it("has red's end at the bottom and blue's at the top", () => {
    expect(fieldSpotOnMap(0.5, 1).x).toBe(0);
    expect(fieldSpotOnMap(0.5, 0).x).toBe(120);
  });
  it('has north on the left and south on the right, as red sees it facing blue', () => {
    expect(fieldSpotOnMap(0, 0.5)).toEqual({ x: 60, z: 0 });
    expect(fieldSpotOnMap(1, 0.5)).toEqual({ x: 60, z: 70 });
  });
});
