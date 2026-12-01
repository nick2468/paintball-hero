// The HUD (heads-up display): the information drawn on top of the 3D view (SPEC 10.1).
// - Top centre: the score and the time left, with each team's captures under them.
// - Top left: the squad leader's order.
// - Centre: the aiming dot, with messages just above it, and a progress ring round it
//   (SPEC 10.2) that fills up while the player waits in the enemy flag circle or climbs.
// - Bottom left: the load circle (James's drawing): grenades, ammo, health and brushes.
// It only changes the page when something changes, so it costs almost nothing each frame.

import type { Load } from '../characters/roster';
import { type TeamName, teams } from '../field/layout';
import { clock, type Order, type Score, teamNames } from '../points';
import { game } from '../settings';
import { byId } from './page';

/** Everything the HUD shows. */
export interface HudInfo {
  readonly score: Score;
  readonly secondsLeft: number;
  readonly captures: Readonly<Record<TeamName, number>>;
  readonly load: Load;
  readonly health: number;
  readonly order: Order;
  /** How full the progress ring is, from 0 to 1, or null to hide it. */
  readonly progress: number | null;
  /** The flag the player carries, or null (James, play test: the flag sign). */
  readonly carrying: TeamName | null;
}

export interface Hud {
  show(info: HudInfo): void;
  /** Shows a short message above the aiming dot for 2 seconds (SPEC 10.3). */
  message(text: string): void;
}

const messageSeconds = 2;

const orderWords: Readonly<Record<Order, string>> = {
  attack: 'Squad leader: Attack!',
  defend: 'Squad leader: Defend!',
};

/** Sets an element's text, but only if it changed. */
function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

/** Fills in the first "count" of a team's capture flags. */
function setCaptures(element: HTMLElement, count: number): void {
  const flags = element.children;
  for (let i = 0; i < flags.length; i++) {
    flags[i]?.classList.toggle('won', i < count);
  }
}

export function makeHud(): Hud {
  const parts = {
    red: byId('hud-red'),
    blue: byId('hud-blue'),
    clock: byId('hud-clock'),
    redCaptures: byId('hud-captures-red'),
    blueCaptures: byId('hud-captures-blue'),
    order: byId('hud-order'),
    grenades: byId('hud-grenades'),
    ammo: byId('hud-ammo'),
    health: byId('hud-health'),
    brushes: byId('hud-brushes'),
    message: byId('hud-message'),
    flag: byId('hud-flag'),
    ring: byId('hud-ring'),
    ringFill: document.querySelector<SVGCircleElement>('#hud-ring-fill'),
  };
  // The ring's circle says its length is 100 (pathLength in index.html).
  const ringLength = 100;
  let ringShown: number | null = null;
  // One flag for each capture needed to win.
  for (const element of [parts.redCaptures, parts.blueCaptures]) {
    for (let i = 0; i < game.capturesToWin; i++) {
      const flag = document.createElement('span');
      flag.className = 'capture-flag';
      element.appendChild(flag);
    }
  }
  let hideMessage: number | undefined;

  return {
    show(info) {
      setText(parts.red, `${teamNames.red} ${info.score.red}`);
      setText(parts.blue, `${teamNames.blue} ${info.score.blue}`);
      setText(parts.clock, clock(info.secondsLeft));
      setCaptures(parts.redCaptures, info.captures.red);
      setCaptures(parts.blueCaptures, info.captures.blue);
      setText(parts.order, orderWords[info.order]);
      setText(parts.grenades, String(info.load.grenades));
      setText(parts.ammo, String(info.load.paintballs));
      setText(parts.health, `${info.health}%`);
      setText(parts.brushes, String(info.load.brushes));
      // The flag sign in the top right: grey, or filled in the flag's colour.
      for (const team of teams) parts.flag.classList.toggle(team, info.carrying === team);
      parts.flag.classList.toggle('won', info.carrying !== null);
      parts.flag.title = info.carrying ? 'You have the flag!' : 'You do not have a flag';
      // Only change the ring when it moves by a visible amount.
      const p = info.progress === null ? null : Math.round(info.progress * 100) / 100;
      if (p !== ringShown) {
        ringShown = p;
        // The ring is an SVG picture, which has no .hidden setting, so set the attribute.
        parts.ring.toggleAttribute('hidden', p === null);
        parts.ringFill?.setAttribute('stroke-dashoffset', String(ringLength * (1 - (p ?? 0))));
      }
    },
    message(text) {
      setText(parts.message, text);
      parts.message.hidden = false;
      window.clearTimeout(hideMessage);
      hideMessage = window.setTimeout(() => (parts.message.hidden = true), messageSeconds * 1000);
    },
  };
}
