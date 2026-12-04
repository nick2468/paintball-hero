// Points (SPEC 8). Points move from one team to the other: when a team loses points, the
// other team gets the same number. A team's points never go below 0. If a team must lose
// more than it has, it loses only what it has, and the other team gets only that.
// It holds no 3D drawing, so tests can check it.

import type { TeamName } from './field/layout';
import { ai, game, points } from './settings';

export type Score = Readonly<Record<TeamName, number>>;

export const startingScore: Score = { red: game.startingPoints, blue: game.startingPoints };

export function otherTeam(team: TeamName): TeamName {
  return team === 'red' ? 'blue' : 'red';
}

/** A team loses points, and the other team gets them. "moved" is how many really moved. */
export function losePoints(
  score: Score,
  loser: TeamName,
  amount: number,
): { score: Score; moved: number } {
  const moved = Math.min(amount, score[loser]);
  const winner = otherTeam(loser);
  return {
    score: { ...score, [loser]: score[loser] - moved, [winner]: score[winner] + moved } as Score,
    moved,
  };
}

/**
 * The points each team has won in this game (SPEC 18.11): from freezes, captures, enemy
 * paint on their own teammates and enemy respawns, each in full (James, question 23).
 * Points a team loses are not taken away, so this only goes up. The best score uses
 * red's.
 */
export const noPointsWon: Score = { red: 0, blue: 0 };

/** A team won some points. */
export function addWon(won: Score, team: TeamName, amount: number): Score {
  return { ...won, [team]: won[team] + amount } as Score;
}

/** Why points move (SPEC 8). */
export type PointsReason = 'freeze' | 'flagTaken' | 'friendlyPaint' | 'respawn';

/** How many points each reason moves. All set by James. */
export const pointsFor: Readonly<Record<PointsReason, number>> = {
  freeze: points.freeze,
  flagTaken: points.flagTaken,
  friendlyPaint: points.friendlyPaint,
  respawn: points.respawn,
};

/** A team loses points for a reason. */
export function losePointsFor(
  score: Score,
  loser: TeamName,
  reason: PointsReason,
): { score: Score; moved: number } {
  return losePoints(score, loser, pointsFor[reason]);
}

/**
 * A dropped flag goes back home: the points that moved when it left its pole go back to
 * the flag's team (SPEC 8). This can be fewer than 15, because of the zero limit.
 */
export function flagPointsBack(score: Score, flagTeam: TeamName, movedWhenTaken: number): Score {
  return losePoints(score, otherTeam(flagTeam), movedWhenTaken).score;
}

/**
 * The squad leader's order (SPEC 11.1 and 18.7): defend if the team is too far behind,
 * else attack. Red defends when behind at all; blue only when more than 15 points behind.
 */
export type Order = 'attack' | 'defend';

export function orderFor(team: TeamName, score: Score): Order {
  const behind = score[otherTeam(team)] - score[team];
  return behind > ai.defendWhenBehindBy[team] ? 'defend' : 'attack';
}

/** Time left in the game, in whole seconds, never below 0. Part seconds count up. */
export function secondsLeft(gameSeconds: number): number {
  return Math.max(0, Math.ceil(game.timeLimitSeconds - gameSeconds));
}

/** Each team's name, with a capital letter, for the screen. */
export const teamNames: Readonly<Record<TeamName, string>> = { red: 'Red', blue: 'Blue' };

/** How a game ended: a team won, or the points were the same (SPEC 2 and 9.3). */
export type Winner = TeamName | 'tie';

/** When the time runs out, the team with more points wins. The same points is a tie. */
export function timeUpWinner(score: Score): Winner {
  if (score.red === score.blue) return 'tie';
  return score.red > score.blue ? 'red' : 'blue';
}

/** Shows seconds as minutes and seconds, such as "60:00" or "4:05". */
export function clock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
