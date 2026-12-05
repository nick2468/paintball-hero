// The start, pause and end screens (SPEC 10.4 and 10.5). They only show buttons and text.
// src/main.ts decides what each button does.

import type { BestScore } from '../best-score';
import type { TeamName } from '../field/layout';
import { type Score, teamNames, type Winner } from '../points';
import { byId, onClick, type Overlay, overlay } from './page';

export interface StartScreen extends Overlay {
  /** Ticks or unticks the sound switch, after M turns the sound on or off. */
  showSound(on: boolean): void;
}

export function makeStartScreen(on: {
  play: () => void;
  options: () => void;
  controls: () => void;
  sound: (on: boolean) => void;
}): StartScreen {
  onClick('start-play', on.play);
  onClick('start-options', on.options);
  onClick('start-controls', on.controls);
  const sound = byId<HTMLInputElement>('start-sound');
  sound.addEventListener('change', () => on.sound(sound.checked));
  return {
    ...overlay('start'),
    showSound: (soundOn) => {
      sound.checked = soundOn;
    },
  };
}

/** "Paused", "Resume", "Controls", "Quit to start screen". */
export function makePauseScreen(on: {
  resume: () => void;
  controls: () => void;
  quit: () => void;
}): Overlay {
  onClick('pause-resume', on.resume);
  onClick('pause-controls', on.controls);
  onClick('pause-quit', on.quit);
  return overlay('pause');
}

/** The big heading on the end screen. */
export function resultTitle(winner: Winner): string {
  return winner === 'tie' ? "It's a tie!" : `${teamNames[winner]} wins!`;
}

/** Both teams' numbers, such as "Red 35, Blue 15". */
function bothTeams(numbers: Readonly<Record<TeamName, number>>): string {
  return `${teamNames.red} ${numbers.red}, ${teamNames.blue} ${numbers.blue}`;
}

export interface GameResult {
  readonly winner: Winner;
  readonly score: Score;
  readonly captures: Readonly<Record<TeamName, number>>;
  /** The points red won in this game (SPEC 18.11). */
  readonly won: number;
  /** The best score after this game (SPEC 18.8 and 18.11). */
  readonly best: BestScore;
}

export interface EndScreen {
  show(result: GameResult): void;
  hide(): void;
}

/** The result, the final points and captures, "Play again", "Quit to start screen". */
export function makeEndScreen(on: { again: () => void; quit: () => void }): EndScreen {
  onClick('end-again', on.again);
  onClick('end-quit', on.quit);
  const screen = overlay('end');
  return {
    show({ winner, score, captures, won, best }) {
      byId('end-result').textContent = resultTitle(winner);
      byId('end-points').textContent = `Points: ${bothTeams(score)}`;
      byId('end-captures').textContent = `Captures: ${bothTeams(captures)}`;
      byId('end-won').textContent = `Points won this game: ${won}`;
      byId('end-best').textContent = `Best score: ${best.best}`;
      byId('end-new-best').hidden = !best.isNew;
      // The victory banner shows only when the red team (the player's team) wins (SPEC 10.5).
      byId('end-banner').hidden = winner !== 'red';
      screen.show();
    },
    hide: screen.hide,
  };
}
