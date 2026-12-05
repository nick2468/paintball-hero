// The "Game options" panel on the start screen (SPEC 18.14): a row for each role with a
// minus and a plus button, the team total, the player's role, and "Remember these
// options". The rules, and the saving, are in src/team-options.ts.

import { type Role, roleNames, roles } from '../characters/roster';
import type { GameOptions } from '../characters/roster';
import { teamMakeup } from '../settings';
import type { Store } from '../storage';
import {
  canAdd,
  canRemove,
  changeCount,
  loadOptions,
  nextRole,
  type OptionsChoice,
  saveOptions,
  teamTotal,
} from '../team-options';
import { byId, onClick, type Overlay, overlay } from './page';

export interface OptionsPanel extends Overlay {
  /** The options chosen now. The next game uses them. */
  options(): GameOptions;
  /** Puts options in the panel, as the test hooks do. */
  setOptions(options: GameOptions): void;
}

/** One role's row: its name, minus, the number, plus. */
function roleRow(role: Role): HTMLElement {
  const row = document.createElement('div');
  row.className = 'option-row';
  row.innerHTML =
    `<span>${roleNames[role]}</span>` +
    `<button type="button" data-role="${role}" data-by="-1" aria-label="One less">-</button>` +
    `<output data-count="${role}"></output>` +
    `<button type="button" data-role="${role}" data-by="1" aria-label="One more">+</button>`;
  return row;
}

/** The panel starts with the options saved last time, if "Remember" was ticked. */
export function makeOptionsPanel(store: Store | null, back: () => void): OptionsPanel {
  const rows = byId('options-rows');
  const remember = byId<HTMLInputElement>('options-remember');
  for (const role of roles) rows.append(roleRow(role));
  let choice = loadOptions(store);

  const show = () => {
    const { options } = choice;
    for (const role of roles) {
      const count = rows.querySelector(`[data-count="${role}"]`);
      if (count) count.textContent = String(options.makeup[role]);
      for (const button of rows.querySelectorAll<HTMLButtonElement>(`[data-role="${role}"]`)) {
        const allowed = button.dataset.by === '1' ? canAdd : canRemove;
        button.disabled = !allowed(options, role);
      }
    }
    const total = teamTotal(options.makeup);
    byId('options-total').textContent =
      `Each team: ${total} (${teamMakeup.smallestTeam} to ${teamMakeup.biggestTeam})`;
    byId('options-role').textContent = roleNames[options.playerRole];
    remember.checked = choice.remember;
  };
  const use = (next: OptionsChoice) => {
    choice = next;
    show();
    saveOptions(store, choice);
  };

  rows.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-role]');
    const role = roles.find((r) => r === button?.dataset.role);
    if (!button || !role) return;
    const by = button.dataset.by === '1' ? 1 : -1;
    use({ ...choice, options: changeCount(choice.options, role, by) });
  });
  onClick('options-role-before', () => use({ ...choice, options: nextRole(choice.options, -1) }));
  onClick('options-role-after', () => use({ ...choice, options: nextRole(choice.options, 1) }));
  remember.addEventListener('change', () => use({ ...choice, remember: remember.checked }));
  onClick('options-back', back);
  show();

  return {
    ...overlay('options'),
    options: () => choice.options,
    setOptions: (options) => use({ ...choice, options }),
  };
}
