// The game options' rules (SPEC 18.14): how many of each role a team has, the player's
// role, and what "Remember these options" saves. The numbers and limits are in
// src/settings.ts. It holds no drawing and no page code, so tests can check it.

import {
  asRole,
  type GameOptions,
  type Role,
  roles,
  startingOptions,
  type TeamMakeup,
} from './characters/roster';
import { teamMakeup } from './settings';
import { readSaved, type Store, writeSaved } from './storage';

/** How many characters a team has. */
export function teamTotal(makeup: TeamMakeup): number {
  return roles.reduce((total, role) => total + makeup[role], 0);
}

/** True if the plus button for a role works: under its most, and the team under 10. */
export function canAdd(options: GameOptions, role: Role): boolean {
  const { makeup } = options;
  return makeup[role] < teamMakeup.most[role] && teamTotal(makeup) < teamMakeup.biggestTeam;
}

/** The fewest of a role a team can have. Always at least 1 of the player's role. */
function fewest(role: Role, playerRole: Role): number {
  const limit = teamMakeup.fewest[role];
  return role === playerRole ? Math.max(1, limit) : limit;
}

/** True if the minus button for a role works: over its fewest, and the team over 2. */
export function canRemove(options: GameOptions, role: Role): boolean {
  const { makeup } = options;
  return (
    makeup[role] > fewest(role, options.playerRole) && teamTotal(makeup) > teamMakeup.smallestTeam
  );
}

/** One more or one less of a role, if the limits allow it. */
export function changeCount(options: GameOptions, role: Role, by: 1 | -1): GameOptions {
  const allowed = by > 0 ? canAdd(options, role) : canRemove(options, role);
  if (!allowed) return options;
  return { ...options, makeup: { ...options.makeup, [role]: options.makeup[role] + by } };
}

/** True if the player can play a role: the team has one, or room for one more. */
export function canPlayAs(options: GameOptions, role: Role): boolean {
  return options.makeup[role] >= 1 || canAdd(options, role);
}

/**
 * The player's role, one step before or after in the list, skipping roles the player
 * cannot play. Picking a role the team has none of adds one (James, question 28).
 */
export function nextRole(options: GameOptions, step: 1 | -1): GameOptions {
  const at = roles.indexOf(options.playerRole);
  for (let i = 1; i < roles.length; i++) {
    const role = roles[(at + step * i + roles.length) % roles.length];
    if (role === undefined || !canPlayAs(options, role)) continue;
    const makeup = { ...options.makeup, [role]: Math.max(1, options.makeup[role]) };
    return { makeup, playerRole: role };
  }
  return options;
}

/** True if a whole number is within the limits. */
function within(value: unknown, fewest: number, most: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= fewest && value <= most;
}

/** Saved options, if they are whole and inside every limit, or null (SPEC 18.14). */
export function checkedOptions(saved: unknown): GameOptions | null {
  if (typeof saved !== 'object' || saved === null) return null;
  const { makeup, playerRole } = saved as { makeup?: unknown; playerRole?: unknown };
  if (typeof makeup !== 'object' || makeup === null) return null;
  const role = asRole(playerRole);
  if (role === undefined) return null;
  const counts = makeup as Record<string, unknown>;
  const checked = {} as Record<Role, number>;
  for (const r of roles) {
    const count = counts[r];
    if (!within(count, fewest(r, role), teamMakeup.most[r])) return null;
    checked[r] = count;
  }
  if (!within(teamTotal(checked), teamMakeup.smallestTeam, teamMakeup.biggestTeam)) return null;
  return { makeup: checked, playerRole: role };
}

/** What is saved: the tick box, and the options if it is ticked. */
export interface OptionsChoice {
  readonly remember: boolean;
  readonly options: GameOptions;
}

const savedName = 'paintball-hero-game-options';

/**
 * The options when the game opens. Ticked: the saved options, if they are good. Not
 * ticked, nothing saved, or broken: the starting options (SPEC 18.14).
 */
export function loadOptions(store: Store | null): OptionsChoice {
  const saved = readSaved(store, savedName) as { remember?: unknown; options?: unknown } | null;
  const remember = typeof saved?.remember === 'boolean' ? saved.remember : teamMakeup.remember;
  const options = (remember && checkedOptions(saved?.options)) || startingOptions;
  return { remember, options };
}

/** Saves the tick box, and the options too if it is ticked. */
export function saveOptions(store: Store | null, choice: OptionsChoice): void {
  writeSaved(store, savedName, choice.remember ? choice : { remember: false });
}
