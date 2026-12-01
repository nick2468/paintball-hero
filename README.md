# Paintball Hero

Paintball Hero is a 3D, first-person capture-the-flag game that you play in a web
browser. You are a soldier on the red team. Your squad of 6 must capture the blue
team's flag 3 times before they capture yours.

Nobody gets hurt. When paint hits you, you lose health. At 0% you freeze, until a medic
heals you or you respawn. Brushes clean the paint off.

![The game screen](docs/mockups/game-screen.svg)

## Who made it

James designed the game: the rules, the field, the characters and the guns. He built it
with his dad and with Claude.

## How to play

| Key | What it does |
| --- | --- |
| W, A, X, D | Move forward, left, back and right |
| S | Jump |
| C | Crouch (tap again to stand up) |
| Mouse | Aim |
| F or left mouse button | Shoot (tap, or double-tap and hold for automatic fire) |
| G | Throw a grenade |
| B | Use a brush |
| Space, twice | Ask a teammate for an item |
| P | Pause |
| M | Sound on or off |

You can change the keys on the controls screen.

The full rules are in [docs/GAME-RULES.md](docs/GAME-RULES.md).

## Play it online

Once Dad turns on GitHub Pages, the game is at
<https://nick2468.github.io/paintball-hero/>. Every merge into `main` updates it.
Touch controls for an iPad come in phase 12.

## How to run it

You need [Node.js](https://nodejs.org/) version 24 or
later. Then:

```bash
npm install
npm run dev
```

Open `http://localhost:5180` in your web browser.

### Running the tests

```bash
npm run lint
npm test
npm run test:e2e
```

The browser tests (`npm run test:e2e`) use a test copy of Chromium. Download it once on
each computer, before the first run:

```bash
npx playwright install chromium
```

Run it again if a test says the browser is missing, for example after a Playwright
update.

## How it is being built

- [docs/SPEC.md](docs/SPEC.md) describes the whole game in detail.
- [docs/PLAN.md](docs/PLAN.md) is the build plan, in phases.
- [AGENTS.md](AGENTS.md) holds the rules for each Claude session that builds a phase.

## Licence

MIT. See [LICENSE](LICENSE).
