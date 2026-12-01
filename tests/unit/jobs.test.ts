import { describe, expect, it } from 'vitest';
import { attacks, goalFor, type Member } from '../../src/ai/jobs';
import { meetingSpot } from '../../src/ai/waves';
import { bases } from '../../src/field/layout';
import { flagsAtHome } from '../../src/flags';
import { distance } from '../../src/geometry';

function member(
  job: Member['job'],
  team: Member['team'] = 'blue',
  extra: Partial<Member> = {},
): Member {
  return {
    id: `${team}-${job}`,
    team,
    job,
    position: bases[team].normalSpawn,
    frozen: false,
    upTower: false,
    takingFlag: false,
    paintballs: 50,
    brushes: 3,
    ...extra,
  };
}

const team = [
  member('squadLeader'),
  member('grenadeSoldier'),
  member('ammoSoldier'),
  member('thirdSoldier'),
  member('medic'),
  member('supportGunner'),
];

describe('AI jobs (SPEC 11.2)', () => {
  it('sends all soldiers for the enemy flag on Attack', () => {
    for (const job of ['grenadeSoldier', 'ammoSoldier', 'thirdSoldier'] as const) {
      expect(attacks(job, 'attack')).toBe(true);
    }
  });
  it('sends only 1 soldier for the enemy flag on Defend', () => {
    const attackers = (['grenadeSoldier', 'ammoSoldier', 'thirdSoldier'] as const).filter((j) =>
      attacks(j, 'defend'),
    );
    expect(attackers).toHaveLength(1);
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
    const g = goalFor(member('ammoSoldier'), 'attack', flagsAtHome, team);
    expect(g.reason).toBe('attack');
    expect(distance(g.to, bases.red.flagPole)).toBeLessThan(2);
  });
  it('sends attackers to the meeting spot while the team gathers to attack together', () => {
    const g = goalFor(member('ammoSoldier'), 'attack', flagsAtHome, team, true);
    expect(g.reason).toBe('gather');
    expect(distance(g.to, meetingSpot('blue'))).toBeLessThan(2);
  });
  it('keeps taking the enemy flag once started, even on Defend', () => {
    const me = member('ammoSoldier', 'blue', { takingFlag: true, position: { x: 25, z: 35 } });
    expect(goalFor(me, 'defend', flagsAtHome, team)).toEqual({ to: me.position, reason: 'attack' });
  });
  it('sends the support gunner for the enemy flag on Attack, and home on Defend', () => {
    expect(goalFor(member('supportGunner'), 'attack', flagsAtHome, team).reason).toBe('attack');
    expect(goalFor(member('supportGunner'), 'defend', flagsAtHome, team).reason).toBe('guardArea');
  });
  it('has the medic follow the attackers on Attack, and stay home on Defend', () => {
    expect(goalFor(member('medic'), 'attack', flagsAtHome, team).reason).toBe('followAttackers');
    expect(goalFor(member('medic'), 'defend', flagsAtHome, team).reason).toBe('guardArea');
  });
  it('has the medic skip an attacker up a tower, and follow the next one on the ground', () => {
    const medic = member('medic', 'blue', { position: { x: 80, z: 35 } });
    const upTower = member('ammoSoldier', 'blue', { position: { x: 70, z: 35 }, upTower: true });
    const onGround = member('thirdSoldier', 'blue', { position: { x: 60, z: 20 } });
    const g = goalFor(medic, 'attack', flagsAtHome, [medic, upTower, onGround]);
    expect(g.reason).toBe('followAttackers');
    // 3 steps behind the soldier on the ground (blue's own side is east).
    expect(g.to).toEqual({ x: 63, z: 20 });
  });
  it('sends the medic to a frozen teammate, however far away', () => {
    const frozen = member('thirdSoldier', 'blue', { frozen: true, position: { x: 60, z: 10 } });
    const g = goalFor(member('medic'), 'defend', flagsAtHome, [
      ...team.filter((m) => m.job !== 'thirdSoldier'),
      frozen,
    ]);
    expect(g).toEqual({ to: frozen.position, reason: 'heal' });
  });
  it('carries a flag home to its own flag circle', () => {
    const flags = {
      ...flagsAtHome,
      red: { where: 'carried' as const, carrierId: 'blue-ammoSoldier', pointsMoved: 15 },
    };
    expect(goalFor(member('ammoSoldier'), 'attack', flags, team)).toEqual({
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
    const g = goalFor(
      member('squadLeader', 'blue', { paintballs: 4 }),
      'attack',
      flagsAtHome,
      team,
    );
    expect(g).toEqual({ to: bases.blue.ammoBox, reason: 'getPaintballs' });
  });
  it('goes to the medic for brushes with none left, and asks her (SPEC 11.5)', () => {
    const g = goalFor(member('squadLeader', 'blue', { brushes: 0 }), 'attack', flagsAtHome, team);
    expect(g.reason).toBe('getBrushes');
    expect(g.askId).toBe('blue-medic');
  });
});
