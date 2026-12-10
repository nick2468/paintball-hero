import { describe, expect, it } from 'vitest';
import { attacks, goalFor, type Member, mortarGuardSpot } from '../../src/ai/jobs';
import { inMortarReach } from '../../src/combat/mortar';
import { isSoldier, type Role, teamPlaces } from '../../src/characters/roster';
import { meetingSpot } from '../../src/ai/waves';
import { bases } from '../../src/field/layout';
import { flagsAtHome } from '../../src/flags';
import { distance } from '../../src/geometry';

/** A blue team member. "number" is their number within their role, from 1. */
function member(role: Role, number = 1, extra: Partial<Member> = {}, team = 'blue' as const) {
  return {
    id: `${team}-${role}-${number}`,
    team,
    place: { role, number },
    position: bases[team].normalSpawn,
    frozen: false,
    upTower: false,
    takingFlag: false,
    mortarJob: role === 'mortarSoldier',
    paintballs: 50,
    grenades: 3,
    brushes: 3,
    ...extra,
  } satisfies Member;
}

const team: Member[] = teamPlaces().map((p) => member(p.role, p.number));
const soldiers = teamPlaces().filter((p) => isSoldier(p.role));

describe('AI jobs (SPEC 11.2 and 18.2)', () => {
  it('sends 4 soldiers for the enemy flag on Attack. The fifth is the mortar soldier', () => {
    expect(soldiers).toHaveLength(5);
    expect(soldiers.filter((p) => attacks(p, 'attack'))).toHaveLength(4);
    expect(attacks({ role: 'mortarSoldier', number: 1 }, 'attack')).toBe(false);
  });
  it('keeps the soldiers defending on Defend (James)', () => {
    expect(soldiers.filter((p) => attacks(p, 'defend'))).toHaveLength(0);
    const g = goalFor(member('rifleman', 4), 'defend', flagsAtHome, team);
    expect(g.reason).toBe('guardArea');
  });
  it('keeps the mortar soldier beside its mortar under both orders (James, SPEC 18.13)', () => {
    for (const order of ['attack', 'defend'] as const) {
      const g = goalFor(member('mortarSoldier', 1), order, flagsAtHome, team);
      expect(g.reason).toBe('mortar');
      expect(g.to).toEqual(mortarGuardSpot('blue'));
      expect(inMortarReach('blue', g.to)).toBe(true);
    }
  });
  it('sends both support gunners on Attack, and none on Defend', () => {
    const gunners = teamPlaces().filter((p) => p.role === 'supportGunner');
    expect(gunners).toHaveLength(2);
    expect(gunners.every((p) => attacks(p, 'attack'))).toBe(true);
    expect(gunners.some((p) => attacks(p, 'defend'))).toBe(false);
  });
  it('spreads the defenders out, so no 2 guard the same spot', () => {
    const spots = team
      .filter((m) => m.place.role !== 'medic')
      .map((m) => goalFor(m, 'defend', flagsAtHome, team).to);
    for (const a of spots)
      for (const b of spots) if (a !== b) expect(distance(a, b)).toBeGreaterThan(0.4);
  });
  it('sends the squad leader for the enemy flag on Attack', () => {
    const g = goalFor(member('squadLeader'), 'attack', flagsAtHome, team);
    expect(g.reason).toBe('attack');
    expect(distance(g.to, bases.red.flagPole)).toBeLessThan(2);
  });
  it('keeps the squad leader guarding the flag circle on Defend', () => {
    const g = goalFor(member('squadLeader'), 'defend', flagsAtHome, team);
    expect(g.reason).toBe('guardCircle');
    expect(distance(g.to, bases.blue.flagPole)).toBeLessThanOrEqual(4);
  });
  it('sends an attacking soldier to the enemy flag', () => {
    const g = goalFor(member('rifleman', 2), 'attack', flagsAtHome, team);
    expect(g.reason).toBe('attack');
    expect(distance(g.to, bases.red.flagPole)).toBeLessThan(2);
  });
  it('sends attackers to the meeting spot while the team gathers to attack together', () => {
    const g = goalFor(member('rifleman', 2), 'attack', flagsAtHome, team, true);
    expect(g.reason).toBe('gather');
    expect(distance(g.to, meetingSpot('blue'))).toBeLessThan(2);
  });
  it('keeps taking the enemy flag once started, even on Defend', () => {
    const me = member('rifleman', 2, { takingFlag: true, position: { x: 25, z: 35 } });
    expect(goalFor(me, 'defend', flagsAtHome, team)).toEqual({ to: me.position, reason: 'attack' });
  });
  it('sends the support gunner for the enemy flag on Attack, and home on Defend', () => {
    expect(goalFor(member('supportGunner'), 'attack', flagsAtHome, team).reason).toBe('attack');
    expect(goalFor(member('supportGunner'), 'defend', flagsAtHome, team).reason).toBe('guardArea');
  });
  it('has medic 1 follow the attackers on Attack, and medic 2 stay home (James)', () => {
    expect(goalFor(member('medic', 1), 'attack', flagsAtHome, team).reason).toBe('followAttackers');
    expect(goalFor(member('medic', 2), 'attack', flagsAtHome, team).reason).toBe('guardArea');
  });
  it('keeps both medics home on Defend', () => {
    expect(goalFor(member('medic', 1), 'defend', flagsAtHome, team).reason).toBe('guardArea');
    expect(goalFor(member('medic', 2), 'defend', flagsAtHome, team).reason).toBe('guardArea');
  });
  it('has the medic skip an attacker up a tower, and follow the next one on the ground', () => {
    const medic = member('medic', 1, { position: { x: 80, z: 35 } });
    const upTower = member('rifleman', 2, { position: { x: 70, z: 35 }, upTower: true });
    const onGround = member('rifleman', 3, { position: { x: 60, z: 20 } });
    const g = goalFor(medic, 'attack', flagsAtHome, [medic, upTower, onGround]);
    expect(g.reason).toBe('followAttackers');
    // 3 steps behind the soldier on the ground (blue's own side is east).
    expect(g.to).toEqual({ x: 63, z: 20 });
  });
  it('sends the medic to a frozen teammate, however far away', () => {
    const frozen = member('rifleman', 3, { frozen: true, position: { x: 60, z: 10 } });
    const g = goalFor(member('medic', 2), 'defend', flagsAtHome, [
      ...team.filter((m) => m.id !== frozen.id),
      frozen,
    ]);
    expect(g).toEqual({ to: frozen.position, reason: 'heal' });
  });
  it('carries a flag home to its own flag circle', () => {
    const flags = {
      ...flagsAtHome,
      red: { where: 'carried' as const, carrierId: 'blue-rifleman-2', pointsMoved: 15 },
    };
    expect(goalFor(member('rifleman', 2), 'attack', flags, team)).toEqual({
      to: bases.blue.flagPole,
      reason: 'carryFlagHome',
    });
  });
  it('goes for a dropped flag within 10 steps', () => {
    const near = { x: bases.blue.normalSpawn.x - 5, z: bases.blue.normalSpawn.z };
    const flags = {
      ...flagsAtHome,
      red: { where: 'ground' as const, at: near, groundSeconds: 0, pointsMoved: 15 },
    };
    expect(goalFor(member('squadLeader'), 'attack', flags, team)).toEqual({
      to: near,
      reason: 'droppedFlag',
    });
  });
  it('goes to the ammo box with fewer than 10 paintballs (SPEC 11.5)', () => {
    const g = goalFor(member('squadLeader', 1, { paintballs: 4 }), 'attack', flagsAtHome, team);
    expect(g).toEqual({ to: bases.blue.ammoBox, reason: 'getPaintballs' });
  });
  it('goes to the grenade box with 0 grenades (James, SPEC 18.3)', () => {
    const g = goalFor(member('rifleman', 4, { grenades: 0 }), 'attack', flagsAtHome, team);
    expect(g).toEqual({ to: bases.blue.grenadeBox, reason: 'getGrenades' });
  });
  it('does not go to the grenade box with 1 grenade left', () => {
    const g = goalFor(member('rifleman', 4, { grenades: 1 }), 'attack', flagsAtHome, team);
    expect(g.reason).toBe('attack');
  });
  it('goes to the medic for brushes with none left, and asks her (SPEC 11.5)', () => {
    const g = goalFor(member('squadLeader', 1, { brushes: 0 }), 'attack', flagsAtHome, team);
    expect(g.reason).toBe('getBrushes');
    expect(g.askId).toBe('blue-medic-1');
  });
});
