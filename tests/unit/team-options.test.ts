import { describe, expect, it } from 'vitest';
import {
  type GameOptions,
  makeTeams,
  playerIdFor,
  startingOptions,
} from '../../src/characters/roster';
import { inMortarReach } from '../../src/combat/mortar';
import { bases } from '../../src/field/layout';
import { fighter, type GameEvent, type GameState, newGame, update } from '../../src/game';
import { standStill } from '../../src/ai/steering';
import { mortarTarget } from '../../src/ai/mortar-soldier';
import { teamMakeup } from '../../src/settings';
import type { Store } from '../../src/storage';
import {
  canAdd,
  canRemove,
  changeCount,
  checkedOptions,
  loadOptions,
  nextRole,
  saveOptions,
  teamTotal,
} from '../../src/team-options';
import { change, place } from './game-helpers';

const frame = 1 / 30;
const east = -Math.PI / 2;
const idle = { ...standStill, yaw: east, pitch: 0 };

/** A pretend local storage. */
function pretendStore(): Store & { saved: Map<string, string> } {
  const saved = new Map<string, string>();
  return {
    saved,
    getItem: (name) => saved.get(name) ?? null,
    setItem: (name, value) => void saved.set(name, value),
  };
}

const small: GameOptions = {
  makeup: {
    squadLeader: 1,
    rifleman: 1,
    subMachineGunner: 0,
    medic: 0,
    supportGunner: 0,
    mortarSoldier: 0,
  },
  playerRole: 'rifleman',
};

describe('the team makeup (SPEC 18.14)', () => {
  it('starts with 10 a side, as before (James, question 26)', () => {
    expect(startingOptions.makeup).toEqual({
      squadLeader: 1,
      rifleman: 4,
      subMachineGunner: 0,
      medic: 2,
      supportGunner: 2,
      mortarSoldier: 1,
    });
    expect(teamTotal(startingOptions.makeup)).toBe(10);
    expect(startingOptions.playerRole).toBe('rifleman');
  });
  it('never goes over 10 in a team', () => {
    expect(canAdd(startingOptions, 'subMachineGunner')).toBe(false);
    expect(changeCount(startingOptions, 'subMachineGunner', 1)).toBe(startingOptions);
    const nine = changeCount(startingOptions, 'medic', -1);
    expect(canAdd(nine, 'subMachineGunner')).toBe(true);
  });
  it('never goes under 2 in a team', () => {
    expect(teamTotal(small.makeup)).toBe(2);
    expect(canRemove({ ...small, playerRole: 'squadLeader' }, 'rifleman')).toBe(false);
  });
  it('keeps each role inside its own limits', () => {
    expect(canAdd(startingOptions, 'squadLeader')).toBe(false);
    expect(canRemove(startingOptions, 'squadLeader')).toBe(false);
    expect(canAdd({ ...small }, 'mortarSoldier')).toBe(true);
    const withMortar = changeCount(small, 'mortarSoldier', 1);
    expect(canAdd(withMortar, 'mortarSoldier')).toBe(false);
    expect(canRemove(startingOptions, 'medic')).toBe(true);
  });
  it("always keeps 1 of the player's role (James, question 28)", () => {
    const twoRiflemen = changeCount(small, 'rifleman', 1);
    expect(canRemove(twoRiflemen, 'rifleman')).toBe(true);
    const asMedic: GameOptions = {
      makeup: { ...startingOptions.makeup, medic: 1 },
      playerRole: 'medic',
    };
    expect(canRemove(asMedic, 'medic')).toBe(false);
  });
  it('picks the next role the player can play, adding one if the team has none', () => {
    // 10 already: no room for a sub-machine gunner, so it skips to the medic.
    expect(nextRole(startingOptions, 1).playerRole).toBe('medic');
    expect(nextRole(startingOptions, -1).playerRole).toBe('squadLeader');
    const asGunner = nextRole(small, 1);
    expect(asGunner.playerRole).toBe('subMachineGunner');
    expect(asGunner.makeup.subMachineGunner).toBe(1);
    expect(teamTotal(asGunner.makeup)).toBe(3);
  });
  it('makes both teams the same, with the player first on the spawn point', () => {
    const asMedic = { makeup: startingOptions.makeup, playerRole: 'medic' as const };
    const everyone = makeTeams(asMedic);
    const player = everyone.filter((c) => c.isPlayer);
    expect(player.map((c) => c.id)).toEqual(['red-medic-1']);
    expect(player[0]?.start).toEqual(bases.red.normalSpawn);
    expect(everyone.filter((c) => c.team === 'blue')).toHaveLength(10);
    expect(makeTeams(small)).toHaveLength(4);
  });
});

describe('remembering the options (SPEC 18.14, question 29)', () => {
  it('starts ticked, with the starting options', () => {
    expect(loadOptions(pretendStore())).toEqual({ remember: true, options: startingOptions });
    expect(loadOptions(null)).toEqual({ remember: teamMakeup.remember, options: startingOptions });
  });
  it('brings back the options and the role when ticked', () => {
    const store = pretendStore();
    const asMedic = nextRole(startingOptions, 1);
    saveOptions(store, { remember: true, options: asMedic });
    expect(loadOptions(store)).toEqual({ remember: true, options: asMedic });
  });
  it('brings back the starting options when not ticked, and remembers the tick box', () => {
    const store = pretendStore();
    saveOptions(store, { remember: false, options: small });
    expect(loadOptions(store)).toEqual({ remember: false, options: startingOptions });
  });
  it('ignores broken or out-of-range saved options', () => {
    const broken = [
      null,
      'nonsense',
      { makeup: { ...startingOptions.makeup, rifleman: 0 }, playerRole: 'rifleman' },
      { makeup: { ...startingOptions.makeup, medic: 5 }, playerRole: 'rifleman' },
      { makeup: { ...startingOptions.makeup, medic: 1.5 }, playerRole: 'rifleman' },
      { makeup: { ...startingOptions.makeup, subMachineGunner: 3 }, playerRole: 'rifleman' },
      { makeup: startingOptions.makeup, playerRole: 'subMachineGunner' },
      { makeup: startingOptions.makeup, playerRole: 'pilot' },
    ];
    for (const options of broken) expect(checkedOptions(options)).toBeNull();
    const store = pretendStore();
    store.setItem('paintball-hero-game-options', '{not json');
    expect(loadOptions(store).options).toEqual(startingOptions);
    expect(checkedOptions(small)).toEqual(small);
  });
});

/** Plays with the AI on, and gives the events. */
function play(state: GameState, seconds: number, first = idle) {
  let s = state;
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += frame) {
    const r = update(s, t === 0 ? first : idle, frame, () => 0);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

describe('playing as each role (James, question 28)', () => {
  const as = (playerRole: GameOptions['playerRole']) =>
    newGame({ makeup: startingOptions.makeup, playerRole });

  it('as squad leader, O switches red between Attack and Defend, and the game leaves it', () => {
    const g = as('squadLeader');
    expect(fighter(g, playerIdFor('squadLeader')).info.isPlayer).toBe(true);
    const r = play(g, frame, { ...idle, switchOrder: true });
    expect(r.state.ai.orders.order.red).toBe('defend');
    // Red is ahead, so an AI squad leader would say Attack after 5 seconds. Not now.
    const ahead = { ...r.state, score: { red: 40, blue: 10 } };
    expect(play(ahead, 6).state.ai.orders.order.red).toBe('defend');
  });
  it('as a rifleman, O does nothing', () => {
    expect(play(newGame(), frame, { ...idle, switchOrder: true }).state.ai.orders.order.red).toBe(
      'attack',
    );
  });
  it('as a medic, an AI teammate with no brushes comes to the player and asks', () => {
    let g = as('medic');
    const me = playerIdFor('medic');
    g = place(g, me, 30, 30);
    g = place(g, 'red-rifleman-1', 32, 30);
    g = change(g, 'red-rifleman-1', (f) => ({ ...f, load: { ...f.load, brushes: 0 } }));
    const r = play(g, 1);
    expect(r.events).toContainEqual(
      expect.objectContaining({ kind: 'asked', characterId: 'red-rifleman-1', giverRole: 'medic' }),
    );
  });
  it('as a medic, the player heals a frozen teammate nearby', () => {
    let g = as('medic');
    g = place(g, playerIdFor('medic'), 30, 30);
    g = place(g, 'red-rifleman-1', 31, 30);
    g = change(g, 'red-rifleman-1', (f) => ({ ...f, status: { ...f.status, frozen: true } }));
    const r = play(g, 3.5);
    expect(r.events).toContainEqual({ kind: 'healed', characterId: 'red-rifleman-1' });
  });
  it('as mortar soldier away from the mortar, red rifleman 1 fires it, and stops when the player is back', () => {
    let g = as('mortarSoldier');
    const me = playerIdFor('mortarSoldier');
    const mortarAt = bases.red.mortar;
    g = place(g, me, 40, 30);
    g = place(g, 'red-rifleman-1', mortarAt.x + 1.5, mortarAt.z, east);
    g = place(g, 'red-rifleman-2', 40, 20, east);
    ['blue-rifleman-1', 'blue-rifleman-2', 'blue-rifleman-3'].forEach(
      (id, i) => (g = place(g, id, 50, 18 + i * 2)),
    );
    const helper = () => fighter(g, 'red-rifleman-1');
    expect(mortarTarget(helper(), g.fighters, g.flags, g.mortars)).not.toBeNull();
    expect(mortarTarget(fighter(g, 'red-rifleman-2'), g.fighters, g.flags, g.mortars)).toBeNull();
    g = place(g, me, mortarAt.x - 1.5, mortarAt.z, east);
    expect(inMortarReach('red', fighter(g, me).mover.position)).toBe(true);
    expect(mortarTarget(helper(), g.fighters, g.flags, g.mortars)).toBeNull();
  });
  it('plays 60 seconds with the smallest teams, and with no medics or support gunners', () => {
    const tiny = newGame(small);
    expect(tiny.fighters).toHaveLength(4);
    expect(() => play(tiny, 60)).not.toThrow();
    const noGivers = newGame({
      makeup: { ...startingOptions.makeup, medic: 0, supportGunner: 0, subMachineGunner: 4 },
      playerRole: 'rifleman',
    });
    expect(noGivers.fighters).toHaveLength(20);
    expect(() => play(noGivers, 60)).not.toThrow();
  });
});
