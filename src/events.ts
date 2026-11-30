// Things that happen in a game. Sounds, pictures, the HUD and points all react to them.

import type { Point3 } from './combat/rays';
import type { TeamName } from './field/layout';
import type { FlagEvent } from './flags';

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
  | FlagEvent;
