// Plays sounds and shows pictures and messages for the things that happened in the game
// (SPEC 10.3 and 13.2). The game rules make the events (src/game.ts); this file reacts.

import type { Role } from './characters/roster';
import { burstSizes, type Splashes } from './combat/paint-view';
import { bases, type TeamName } from './field/layout';
import type { Point3 } from './combat/rays';
import type { GameEvent } from './game';
import type { AskResult } from './items';
import { teamNames as teamName } from './points';
import type { Hud } from './screens/hud';
import {
  loudnessAt,
  playBurst,
  playCheer,
  playClick,
  playMortarThump,
  playShot,
  playSplat,
} from './sound';
import { mortar } from './settings';

/** Each giver's name, for messages. */
const giverName: Readonly<Record<Role, string>> = {
  squadLeader: 'Squad leader',
  soldier: 'Soldier',
  medic: 'Medic',
  supportGunner: 'Support gunner',
};

/** The message for asking a giver (SPEC 10.3). Getting the item needs no message. */
function askMessage(giver: Role, result: AskResult): string | null {
  switch (result.kind) {
    case 'frozen':
      return `${giverName[giver]} is frozen`;
    case 'wait':
      return `Wait ${result.seconds}s`;
    case 'full':
      return 'You are full';
    case 'given':
    case 'givesNothing':
      return null;
  }
}

export interface EventShowing {
  readonly playerId: string;
  readonly playerTeam: TeamName;
  readonly hud: Hud;
  readonly splashes: Splashes;
  /** How far a spot is from the player's eyes, for how loud a sound is. */
  distanceToPlayer(at: Point3): number;
  /** The player froze, or came back. */
  playerFrozen(frozen: boolean): void;
}

/** Plays sounds and shows pictures for the things that happened. */
export function showEvents(events: readonly GameEvent[], to: EventShowing): void {
  for (const e of events) {
    switch (e.kind) {
      case 'shot':
        playShot(loudnessAt(to.distanceToPlayer(e.at)));
        break;
      case 'click':
        if (e.characterId === to.playerId) playClick();
        break;
      case 'splat':
        playSplat(loudnessAt(to.distanceToPlayer(e.at)));
        to.splashes.add(e.at, e.team);
        break;
      case 'froze':
        if (e.characterId === to.playerId) to.playerFrozen(true);
        break;
      case 'respawned':
      case 'healed':
        if (e.characterId === to.playerId) to.playerFrozen(false);
        break;
      case 'flagTaken':
        to.hud.message(`${teamName[e.flag]} flag taken!`);
        break;
      case 'flagDropped':
        to.hud.message(`${teamName[e.flag]} flag dropped!`);
        break;
      case 'flagHome':
        to.hud.message(`${teamName[e.flag]} flag is home`);
        break;
      case 'capture':
        to.hud.message(`${teamName[e.team]} captures!`);
        playCheer();
        break;
      case 'burst':
        playBurst(loudnessAt(to.distanceToPlayer(e.at)), e.weapon);
        to.splashes.add(e.at, e.team, burstSizes[e.weapon]);
        break;
      case 'mortarFired': {
        const at = bases[e.team].mortar;
        playMortarThump(loudnessAt(to.distanceToPlayer({ ...at, y: mortar.heightSteps })));
        if (e.team !== to.playerTeam) to.hud.message(`${teamName[e.team]} mortar!`);
        break;
      }
      case 'mortarSoldierSent':
        to.hud.message('Mortar soldier joins the fight!');
        break;
      case 'asked': {
        const text = askMessage(e.giverRole, e.result);
        if (text) to.hud.message(text);
        break;
      }
      case 'won': // The end screen shows the result (src/main.ts).
      case 'tie':
      case 'friendlyPaint':
      case 'flagPickedUp':
      case 'threw':
      case 'brushed':
        break;
    }
  }
}
