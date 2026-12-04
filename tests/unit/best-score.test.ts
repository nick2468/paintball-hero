import { describe, expect, it } from 'vitest';
import { bestScoreName, clearBest, loadBest, recordGame } from '../../src/best-score';
import { refusingStore, store } from './pretend-store';

describe('the best score (SPEC 18.8 and 18.11)', () => {
  it('has no best score before any game ends', () => {
    expect(loadBest(store())).toBeNull();
  });
  it('makes the first game the first best score, and saves it, but does not call it new', () => {
    const s = store();
    expect(recordGame(s, 40)).toEqual({ best: 40, isNew: false });
    expect(loadBest(s)).toBe(40);
  });
  it('saves a new best score when red beats it', () => {
    const s = store();
    recordGame(s, 40);
    expect(recordGame(s, 55)).toEqual({ best: 55, isNew: true });
    expect(loadBest(s)).toBe(55);
  });
  it('keeps the best score when red does not beat it, even on the same points', () => {
    const s = store();
    recordGame(s, 40);
    expect(recordGame(s, 40)).toEqual({ best: 40, isNew: false });
    expect(recordGame(s, 30)).toEqual({ best: 40, isNew: false });
    expect(loadBest(s)).toBe(40);
  });
  it('ignores a broken saved value', () => {
    expect(loadBest(store({ [bestScoreName]: 'not a number' }))).toBeNull();
    expect(loadBest(store({ [bestScoreName]: '"40"' }))).toBeNull();
  });
  it('ignores a best score saved the old way, in phase 14 (SPEC 18.11)', () => {
    expect(bestScoreName).not.toBe('paintball-hero-best-score');
    expect(loadBest(store({ 'paintball-hero-best-score': '50' }))).toBeNull();
  });
  it('can go past 50, the most points red can have at the end', () => {
    const s = store();
    recordGame(s, 50);
    expect(recordGame(s, 150)).toEqual({ best: 150, isNew: true });
  });
  it('can be cleared, for the browser tests', () => {
    const s = store();
    recordGame(s, 40);
    clearBest(s);
    expect(loadBest(s)).toBeNull();
  });
  it('keeps working when the browser refuses storage', () => {
    expect(loadBest(refusingStore)).toBeNull();
    expect(recordGame(refusingStore, 40)).toEqual({ best: 40, isNew: false });
  });
});
