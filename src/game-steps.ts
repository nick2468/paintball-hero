// The steps of one game update that are not about moving: points, asking for items,
// grenade bursts and medics healing. src/game.ts runs them in order each frame. It holds no
// 3D drawing, so tests can check it.

import { pushApart } from './collision';
import { type Grenade, moveGrenades } from './combat/grenades';
import type { GameEvent } from './events';
import { applyBurst, type Fighter, healedByMedic, runnerOf } from './fighters';
import type { FlagRunner } from './flags';
import { askGiver, giftKey, medicsHeal } from './items';
import { losePointsFor, type Score } from './points';

/** Moves points for the things that happened (SPEC 8). Flag points move in src/flags.ts. */
export function scored(score: Score, events: readonly GameEvent[]): Score {
  let s = score;
  for (const e of events) {
    if (e.kind === 'froze') s = losePointsFor(s, e.team, 'freeze').score;
    if (e.kind === 'friendlyPaint') s = losePointsFor(s, e.shooterTeam, 'friendlyPaint').score;
    if (e.kind === 'respawned') s = losePointsFor(s, e.team, 'respawn').score;
  }
  return s;
}

export function runners(fighters: readonly Fighter[]): FlagRunner[] {
  return fighters.map(runnerOf);
}

export type Gifts = { fighters: readonly Fighter[]; giftTimes: Readonly<Record<string, number>> };

/**
 * A character asks a teammate for items (SPEC 7.2). The player asks the teammate they aim
 * at; an AI player asks the teammate it walked up to.
 */
export function asks(
  gifts: Gifts,
  askerId: string,
  giverId: string | null,
  time: number,
  events: GameEvent[],
): Gifts {
  const { fighters, giftTimes } = gifts;
  const me = fighters.find((f) => f.info.id === askerId);
  const giver = fighters.find((f) => f.info.id === giverId);
  if (!me || !giver || me.status.frozen) return gifts;
  const key = giftKey(me.info.id, giver.info.id);
  const asked = { id: giver.info.id, role: giver.info.role, frozen: giver.status.frozen };
  const result = askGiver(me.load, asked, giftTimes[key], time);
  events.push({ kind: 'asked', characterId: me.info.id, giverRole: giver.info.role, result });
  if (result.kind !== 'given') return { fighters, giftTimes };
  return {
    fighters: fighters.map((f) => (f === me ? { ...f, load: result.load } : f)),
    giftTimes: { ...giftTimes, [key]: time },
  };
}

/** Grenades fly, land and burst. Bursts hurt enemies nearby (SPEC 5.4). */
export function grenadesBurst(
  grenades: readonly Grenade[],
  fighters: readonly Fighter[],
  seconds: number,
  events: GameEvent[],
): { grenades: Grenade[]; fighters: readonly Fighter[] } {
  const { live, bursts } = moveGrenades(grenades, seconds);
  let after = fighters;
  for (const burst of bursts) {
    events.push({ kind: 'burst', at: burst.at, team: burst.team });
    after = after.map((f) => applyBurst(f, burst, events));
  }
  return { grenades: live, fighters: after };
}

/** Medics heal frozen teammates near them (SPEC 6). */
export function medicsAtWork(
  healSeconds: Readonly<Record<string, number>>,
  fighters: readonly Fighter[],
  seconds: number,
  events: GameEvent[],
): { medicHealSeconds: Record<string, number>; fighters: readonly Fighter[] } {
  const patients = runners(fighters).map((r, i) => ({
    ...r,
    isMedic: fighters[i]?.info.role === 'medic',
  }));
  const { healSeconds: medicHealSeconds, healed } = medicsHeal(healSeconds, patients, seconds);
  for (const id of healed) events.push({ kind: 'healed', characterId: id });
  const after = fighters.map((f) => (healed.includes(f.info.id) ? healedByMedic(f) : f));
  return { medicHealSeconds, fighters: after };
}

/** Characters bump into each other instead of walking through (James, play test). */
export function bumped(fighters: readonly Fighter[]): readonly Fighter[] {
  const at = pushApart(
    fighters.map((f) => ({
      position: f.mover.position,
      feetY: f.mover.feetY,
      fixed: f.status.frozen || f.mover.climb !== null,
    })),
  );
  return fighters.map((f, i) => {
    const moved = at[i];
    return moved && moved !== f.mover.position
      ? { ...f, mover: { ...f.mover, position: moved } }
      : f;
  });
}
