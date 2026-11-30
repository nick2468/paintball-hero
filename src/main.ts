// The entry point of the game.

import './style.css';
import { startView } from './view';

const container = document.querySelector<HTMLElement>('#view');
if (!container) throw new Error('The page has no #view element.');
startView(container);
