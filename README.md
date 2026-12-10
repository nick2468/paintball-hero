# Paintball Hero

Paintball Hero is a 3D, first-person capture-the-flag game that you play in a web
browser. You play on the red team. Your team must capture the blue team's flag 3 times
before they capture yours.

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
| F or left mouse button | Shoot (your rifle fires one shot for each tap) |
| G | Throw a grenade |
| E | Use the mortar: open its map, or shut it (stand beside your mortar) |
| B | Use a brush |
| Space, twice | Ask a teammate for an item |
| O | Switch between Attack and Defend (only as the squad leader) |
| P | Pause |
| M | Sound on or off |

You can change the keys on the controls screen.

### Your team

At the start, each team has 10 players: 1 squad leader, 4 riflemen, 2 medics, 2 support
gunners and 1 mortar soldier. You are a rifleman.

- **Squad leader:** has a pistol and gives the orders: Attack or Defend.
- **Rifleman:** has a rifle.
- **Sub-machine gunner:** has a sub-machine gun.
- **Medic:** has a rifle, gives brushes, and heals frozen teammates.
- **Support gunner:** has a machine gun, and gives paintballs.
- **Mortar soldier:** has a rifle, and fires the paint mortar.

- **Paintballs:** walk to the ammo box at your flag, or ask a support gunner (90
  paintballs, once every 1.5 minutes from each one).
- **Grenades:** walk to the grenade box, 5 steps north of your flag pole. It fills you up
  to 3. Soldiers do not give items any more.
- **Brushes:** ask a medic. Medics also heal you when you are frozen.

The mortar soldier stays beside its mortar. To send the red mortar soldier into the
fight, aim at him and press Space twice. He goes back to the mortar after he is frozen.

### Game options

Press **Game options** on the start screen to choose the teams before you play:

- Press **-** or **+** to change how many of each role a team has. Both teams always
  have the same players. A team has 2 to 10 players. A grey button would break a limit.
- **Your role:** press **<** or **>** to pick your own role. Your team always has at
  least 1 of your role.
  - As the **squad leader**, you give red's orders: press O (or tap Order on an iPad).
  - As a **medic** or **support gunner**, your AI teammates come to you and ask for
    items. A medic also heals frozen teammates.
  - As the **mortar soldier**, when you walk away from the mortar, a red rifleman fires
    it until you come back.
- **Remember these options:** while it is ticked, the game keeps your options and your
  role for next time. Untick it to start with the usual teams each time.
- Press **Back**, then **Play**. "Play again" uses the same options.

### The paint mortar

Each team has a paint mortar, 4 steps behind its flag pole and 6 steps to the south.
Stand beside your mortar and press E (or tap the Mortar button on an iPad). A tall map of
the field opens on the left of the screen, with your end at the bottom. It shows your
team, and the enemies your team can see now. Click or tap a spot, and the mortar fires
there. The game still shows on the right, so you can watch the shot fly:

- A big paint ball flies up in a high arc, and lands 3 seconds later on that spot. There
  is no ring on the grass, so watch the sky.
- Enemies up to 6 steps away lose 100% health and freeze. Enemies up to 10 steps away
  lose 50%.
  It never hurts your own team.
- Then the mortar takes 3 seconds to load again. Your whole team waits. The map stays
  open and counts down, so you can fire again when it has loaded.

Press E again, or Close, to shut the map. You cannot use the mortar while
you are frozen, carrying a flag or using a brush. Blue's mortar soldier fires at groups
of 3 or more red players, so watch for the blue paint ball in the sky!

### Best score

When a game ends, the end screen shows the points red won in that game, and the best
score: the most points red has won in one game. Red wins points by freezing enemies,
capturing the flag, and when enemies paint their own teammates or respawn. Points red
loses are not taken away, so the best score can always be beaten. When red beats it,
the end screen says "New best score!" (not on the very first game, because there is
nothing to beat yet). Each browser keeps its own best score, so the iPad and the
computer each have one.

The full rules are in [docs/GAME-RULES.md](docs/GAME-RULES.md).

## Play it online

The game is at <https://nick2468.github.io/paintball-hero/>. Every merge into `main`
updates it.

### On an iPad

On a touch screen the game has touch controls:

- **Move:** put your left thumb down anywhere on the left half, and drag it.
- **Aim:** drag a finger anywhere on the right half that is not a button.
- **Shoot:** hold the big Shoot button in the lower right.
- **Grenade, Brush, Crouch, Jump:** the small buttons above Shoot.
- **Mortar:** shows beside Grenade while you stand at your mortar.
- **Order:** shows when you are the squad leader. Tap it to switch Attack and Defend.
- **Ask:** tap twice to ask a teammate for items.
- **Pause:** the II button at the top left.

To put the game on the home screen and play it with no internet:

1. Open the game's address in Safari, while online.
2. Tap Share, then "Add to Home Screen", then Add.
3. Open the game once from the new icon while still online. Wait about 10 seconds on
   the start screen while it saves a copy of itself. Opening it in Safari is not
   enough: the icon keeps its own copy.
4. Close the game fully: swipe up from the bottom and hold, then swipe it away.
5. Now it plays offline too. Airplane Mode is the safest way to be sure it is offline.

When you are online again, opening the game gets the newest version.

### Trying the iPad before a merge

GitHub Pages only shows what is on `main`. To try new work on the iPad first, start the
game so other devices on the home Wi-Fi can open it:

```bash
npm run dev -- --host
```

Vite prints a "Network" address, such as `http://192.168.1.20:5180`. Open it in Safari on
the iPad. The Mac and the iPad must be on the same Wi-Fi. If the Mac asks whether to
allow incoming connections for `node`, allow them. Add `?fps` to the end of the address to
see the frame rate.

To try the touch controls on a computer with a mouse, add `?touch` to the address.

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

### The home screen icon

The icon is drawn in `src/offline/home-screen.ts`. After changing it, make the PNG files
again and commit them:

```bash
npm run icons
```

## How it is being built

- [docs/SPEC.md](docs/SPEC.md) describes the whole game in detail.
- [docs/PLAN.md](docs/PLAN.md) is the build plan, in phases.
- [AGENTS.md](AGENTS.md) holds the rules for each Claude session that builds a phase.

## Licence

MIT. See [LICENSE](LICENSE).
