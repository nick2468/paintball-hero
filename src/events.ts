// Things that happen in a game. Sounds, pictures, the HUD and points all react to them.

import type { Role } from './characters/roster';
import type { BurstWeapon } from './combat/grenades';
import type { Point3 } from './combat/rays';
import type { TeamName } from './field/layout';
import type { FlagEvent } from './flags';
import type { AskResult } from './items';

export type GameEvent =
  | { readonly kind: 'shot'; readonly characterId: string; readonly at: Point3 }
  | { readonly kind: 'click'; readonly characterId: string }
  | {
      readonly kind: 'splat';
      readonly at: Point3;
      readonly team: TeamName;
      readonly characterId: string | null;
    }
  | {
      readonly kind: 'froze';
      readonly characterId: string;
      readonly team: TeamName;
      readonly byTeam: TeamName;
    }
  | { readonly kind: 'friendlyPaint'; readonly shooterTeam: TeamName }
  | { readonly kind: 'respawned'; readonly characterId: string; readonly team: TeamName }
  | { readonly kind: 'threw'; readonly characterId: string }
  | {
      readonly kind: 'burst';
      readonly at: Point3;
      readonly team: TeamName;
      readonly weapon: BurstWeapon;
    }
  | { readonly kind: 'mortarFired'; readonly team: TeamName }
  | { readonly kind: 'mortarSoldierSent'; readonly team: TeamName }
  | { readonly kind: 'brushed'; readonly characterId: string }
  | { readonly kind: 'healed'; readonly characterId: string }
  | {
      readonly kind: 'asked';
      readonly characterId: string;
      readonly giverRole: Role;
      readonly result: AskResult;
    }
  /** The time ran out with the same points (SPEC 2). A win is the 'won' flag event. */
  | { readonly kind: 'tie' }
  | FlagEvent;
