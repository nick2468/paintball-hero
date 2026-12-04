// The best score (SPEC 18.8 and 18.11, James's choices in phases 14 and 15): the most
// points red has won in one game. Only a game that reaches the end screen counts. It is saved in the
// browser's local storage, so each browser (the iPad, the Mac) keeps its own (Dad, SPEC
// 15 question 5). It holds no drawing, so tests can check it.

import { readSaved, type Store, writeSaved } from './storage';

/**
 * The name the best score is saved under in local storage. It was
 * 'paintball-hero-best-score' in phase 14, when it counted red's points at the end. The
 * new name means a best score saved the old way is ignored (SPEC 18.11).
 */
export const bestScoreName = 'paintball-hero-best-points-won';

/** The best score after a game, and whether this game beat the one before. */
export interface BestScore {
  readonly best: number;
  readonly isNew: boolean;
}

/** The saved best score, or null if no game has ended yet in this browser. */
export function loadBest(store: Store | null): number | null {
  const saved = readSaved(store, bestScoreName);
  return typeof saved === 'number' && Number.isFinite(saved) ? saved : null;
}

/**
 * A game reached the end screen, and red won these points: compare them with the best
 * score, and save them if they beat it. The first game ever sets the first best score,
 * but it is not called new, because there was nothing to beat (James, phase 14).
 */
export function recordGame(store: Store | null, redPointsWon: number): BestScore {
  const before = loadBest(store);
  if (before !== null && redPointsWon <= before) return { best: before, isNew: false };
  writeSaved(store, bestScoreName, redPointsWon);
  return { best: redPointsWon, isNew: before !== null };
}

/** Forgets the best score. The browser tests use it, so each test starts the same. */
export function clearBest(store: Store | null): void {
  writeSaved(store, bestScoreName, null);
}
