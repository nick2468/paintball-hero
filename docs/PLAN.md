# Paintball Hero - Build plan

Each phase is one builder session and one pull request. Do the phases in order. Read
`AGENTS.md` first. All section numbers point to `docs/SPEC.md`.

Every phase ends with the same 3 tasks:
- All checks pass: `npm run lint`, `npm test`, `npm run test:e2e`.
- Reuse and duplication review done, and fixes made (see `AGENTS.md`, section 6).
- Pull request opened. The orchestrator reviews it before Dad merges it.

---

## Phase 1 - Project set-up

Goal: an empty game page that runs, with all the tools in place.

- [x] Set up Vite, TypeScript (strict), Three.js, Vitest, Playwright, ESLint and
      Prettier. Add every command from `AGENTS.md` section 4.
- [x] Make `src/settings.ts` with every value from SPEC section 14, the keys from
      12.1 and the team colours from 3.1.
- [x] Show a sky-blue page with the text "Paintball Hero".
- [x] Check that `.gitignore` covers `node_modules/` and `dist/` (it already does),
      and add anything new that the tools make, such as Playwright test reports.
- [x] Set `"engines": { "node": ">=24" }` in `package.json`.

Test: a unit test reads one value from `src/settings.ts`. A browser test opens the page
and finds "Paintball Hero".

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 2 - The field

Goal: the whole field in 3D, seen from above, with shadows.

- [x] Build the grass, areas, border lines and tints (SPEC 4.1).
- [x] Build the river and the bridge (4.2).
- [x] Build the flag poles, flags, flag circles and ammo boxes (4.3).
- [x] Build the spawn point marks (4.4) and the 4 towers (4.5).
- [x] Build the 6 obstacle types and place them as in `docs/mockups/field.svg` (4.6).
- [x] Add the trees, the fence, sunlight and shadows (13.1).
- [x] Add a temporary camera that looks down at the whole field.

Test: a unit test checks that no obstacle is inside a flag circle, a spawn point or the
bridge. A browser test opens the page and checks that the 3D view draws with no errors.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 3 - Moving around

Goal: the player walks around the field in first person.

- [x] First-person camera with mouse aim and mouse lock (12.1).
- [x] Move with W, X, A and D at soldier speed (3.2). Jump with S (12.3).
- [x] One collision module: obstacles, fence, river, bridge rails (4.2, 4.6).
- [x] Climb tower ladders (4.5).
- [x] Spawn the player at the red normal spawn point (4.4).

Test: unit tests for collision (cannot walk into a wall, cannot enter the river,
can jump over a crate, cannot jump over a bush). A browser test presses W and checks
that the player moved.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 4 - Characters and the player's gun

Goal: all 12 characters stand on the field, and the player sees their arm and gun.

- [x] Build the 4 character models from simple shapes, in both team colours (13.1).
- [x] Place both teams at their spawn points.
- [x] Build the 4 guns, each with its see-through paintball tube (5.1).
- [x] Show the player's arm and sub-machine gun in the lower right of the view.
- [x] The tube shows the player's paintball count.

Test: a unit test checks each team has 1 squad leader, 3 soldiers, 1 medic and 1
support gunner. A browser test checks that 12 characters draw.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 5 - Shooting, health and freezing

Goal: paintballs fly, hit and freeze characters.

- [x] Fire modes, shots per second and spread for each gun (5.1, 5.2).
- [x] Paintball flight, gravity and hits (5.3).
- [x] Health, paint on characters, freezing (3.3, 6, 7.5).
- [x] The frozen screen with respawn and wait (6, 10.4).
- [x] Splat, shot and click sounds (13.2).
- [x] Speed check (Dad's decision after phase 4: measure before tuning).
  - [x] Move the shadow detail (now `shadowMapSize = 4096` in `src/view.ts`) and the
        most screen sharpness (now the full `window.devicePixelRatio`) into
        `src/settings.ts`, with today's values. Use them from there.
  - [x] Add a frame-rate counter: frames per second and milliseconds per frame,
        averaged over 1 second, in a small box in the top right. Show it only when
        the address ends in `?fps`. It must cost nothing when it is hidden.
  - [x] Ask James to open `http://localhost:5180/?fps` on the Mac in Safari, with no
        other copy of the game open, and read the numbers at the red spawn point and
        at the bridge. Write them in the pull request. Do not change the two
        settings in this phase.

Test: unit tests for health loss, freezing at 0%, friendly paint (no health loss),
automatic fire only on 2 guns, and a gun with 0 paintballs. A browser test shoots a
target and checks that its health went down.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 6 - Points and the HUD

Goal: the score works and the player sees it.

- [x] Points rules, with no points below 0 (8).
- [x] The 60-minute timer.
- [x] The HUD: score and timer, captures, load circle, aiming dot, messages (10.1,
      10.3).
- [x] Remove the "Paintball Hero" title from the top left of the play view. The
      squad leader's order goes there (10.1). Keep the title on the start screen.

Test: unit tests for every row of the points table in SPEC 8, and for points that would
go below 0. A browser test checks that the HUD shows "Red 25" and "60:00".

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 7 - Capture the flag

Goal: flags can be taken, dropped, returned and captured.

- [x] Pick up at the pole after 10 seconds in the circle, with the progress ring (9.1,
      10.2).
- [x] Spawn rules when an enemy is in the flag area (9.2).
- [x] Capture, and win after 3 captures (9.3).
- [x] Dropped flags: touch to pick up, carry own flag home, go home after 10 seconds,
      points go back (8, 9.4).
- [x] Flag carrier cannot shoot, throw or brush (7.4).
- [x] Cheer sound (13.2).

Test: unit tests for every rule in SPEC 9 and the points that go back in SPEC 8.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 8 - Items, brushes and grenades

Goal: givers, the ammo box, brushes and grenades work.

- [x] Brushes: heal 10% over 5 seconds, clean paint (7.1).
- [x] Ask a giver with Space twice, with the 1.5-minute wait per giver (7.2).
- [x] The ammo box (7.3).
- [x] Grenades: throw, 3-second fuse, 35% and 25% zones, no harm to teammates (5.4).
- [x] Medic heals frozen teammates (6).
- [x] Bushes hide characters until they fire (7.6).
- [x] Progress rings around the aiming dot (10.2) for using a brush (5 seconds) and
      climbing a ladder (2 seconds). Use the same ring as the flag pick-up in phase 7.
- [x] Burst sound (13.2).

Test: unit tests for each giver, the wait timer, a full load, a frozen giver, grenade
distances, and bush hiding.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 9 - AI players

Goal: the 11 AI players play the game.

- [x] One path-finding module that goes around obstacles, over the bridge and up
      ladders (11.4).
- [x] Seeing and shooting (11.3).
- [x] Squad leader orders and jobs (11.1, 11.2). Show the red order on the HUD.
- [x] Looking after themselves: brushes, medic, ammo box, waiting when frozen (11.5).
- [x] AI players pick up, carry and capture flags (11.2).

Test: unit tests for the order rule, AI sight (range, view, bushes, obstacles) and
paths (never through the river). A browser test lets the AI play for 60 seconds with
no errors.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 10 - Screens, keys and sound

Goal: the game is complete from start to end.

- [x] Start, controls, pause and end screens (10.4).
- [x] When the timer reaches 0:00, the game ends. The team with the most points wins.
      With the same points, it is a tie (SPEC 2, 9.3 and 10.4).
- [x] Change keys, reset keys and save keys in the browser (12.2).
- [x] Make the "Click to play" hint in `index.html` show the current keys from the key
      table, not fixed text, so it stays right after a key change.
- [x] P and Esc pause. M turns sound on and off (12.1, 13.2).
- [x] Winning: victory banner, victory dance and victory music (10.5).

Test: unit tests for key changes (swap, reset, save). A browser test plays from the
start screen to the end screen with a short time limit.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 11 - Play test and polish

Goal: James plays the game and the team fixes what he finds.

- [x] James plays at least 3 full games.
- [x] Write down what James wants changed. Change tuning values in
      `src/settings.ts` only.
- [x] Fix any bugs found.
- [x] Update `README.md` with any new steps.

Test: all earlier tests still pass.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 12 - Playing on an iPad

Goal: James can play the game on his iPad, with no keyboard, from the GitHub Pages
address (SPEC 17). Before you start, ask James where he wants the touch buttons (SPEC
15, questions 5 to 7), and write his answers in the spec.

- [x] Touch controls: the move stick, aiming by dragging, and the buttons (17.2).
- [x] Taps work on every screen. The start hint suits a touch screen (17.2).
- [x] Light graphics on a touch screen, with the numbers in `src/settings.ts` (17.3).
- [x] The manifest, the home screen icon and the service worker (17.4).
- [x] Before the pull request, James plays on the iPad over the home Wi-Fi (SPEC 17.5):
      run `npm run dev -- --host` on the Mac, and open the Mac's address on the iPad.
      He checks the touch controls and the frame rate with `?fps`. Write down what he
      finds, and tune the light graphics if needed.
- [x] After Dad merges, James checks the home screen icon and offline play from the
      GitHub Pages address. These need the real web address (SPEC 17.5).
- [x] Update `README.md`: how to add the game to the iPad home screen, open it once
      from the icon while online, and play it offline (Airplane Mode is safest).

Test: unit tests for the move stick (a drag to keys) and for choosing touch controls.
A browser test with a touch screen (Playwright `hasTouch`) moves, aims and shoots with
the touch controls. All earlier tests still pass. The pull request also needs James's
check on the real iPad, because no test browser is an old iPad.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 13 - Bigger teams and the grenade box

Goal: 10 players on each side (James first chose 16), and the grenade box, with the
game still fast enough on the iPad (SPEC 18.1 to 18.3). Before you start, ask James questions 9, 10, 12, 13 and
14 in SPEC section 15, and write his answers in the spec.

- [x] Speed test first (18.1): put the new teams on the field, with the AI playing.
      Measure with `?fps` on the Mac and on the iPad over the home Wi-Fi. Write the
      numbers in the pull request.
- [x] If the iPad is below 30 frames a second, make it faster without changing how the
      game plays (18.1). If it is still below 30, stop and ask Dad.
- [x] The new teams: 1 squad leader, 5 soldiers, 2 medics, 2 support gunners. Soldiers
      give nothing. Start positions around the spawn point (18.2).
- [x] AI jobs for more players: soldiers who attack under Defend (James: none), and
      the 2 medics (18.2).
- [x] The grenade box: the model, filling up to 3 grenades, and AI players using it
      (18.3).
- [x] The victory dance fits 10 red characters (18.2).
- [x] Update `README.md`: the team size, and where grenades come from.

Test: unit tests for the team counts (1, 5, 2, 2 on each team), no soldier giving items,
the grenade box (fills up to 3, only within reach, never over 3) and the Defend jobs. A
browser test checks that 20 characters draw. The 60-second AI browser test passes with
20 characters. All earlier tests still pass.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 14 - James's tuning and the best score

Goal: the rest of James's changes after version 1 (SPEC 18.4 to 18.8), then a play test.
Before you start, ask James questions 8, 11 and 15 in SPEC section 15, and write his
answers in the spec. Check that Dad has answered his question 5.

- [x] Every character loses 2% per paintball hit (18.4).
- [x] AI sight of 25 steps (18.5).
- [x] Half gravity, and the jump height as its own value (18.6).
- [x] Blue attacks more (18.7).
- [x] The best score: saved, shown on the end screen, and "New best score!"
      (18.8).
- [x] James plays at least 2 full games on the Mac and 1 on the iPad. He tunes the
      gravity and the jump height in `src/settings.ts`. Write down what he finds in
      `docs/PLAYTEST.md`.
- [x] Update `README.md`: the best score.

Test: unit tests for the hit loss (50 hits freeze any character), AI sight at 25 steps,
the jump height at the new gravity (and no jump over a bush), blue's order rule, and
saving and loading the best score. A browser test plays to the end screen and checks the
best score. All earlier tests still pass.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 15 - Fair points and clean-up

Goal: points that come from good play, not from AI players painting their own team, and
a best score that can always be beaten (SPEC 18.10 to 18.12). Before you start, ask James
questions 20, 21 and 22 in SPEC section 15, and write his answers in the spec.

- [x] Count the teammate hits in 2 minutes of seeded AI play, before any change (18.10).
- [x] AI players do not shoot while a teammate is in the way (18.10). Count again.
- [x] The best score counts the points red won during the game, with the end screen
      line "Points won this game" (18.11).
- [x] Move the paintball flight limits and the grenade lob into `src/settings.ts`
      (18.12).
- [x] Remove the sub-machine gun (18.12).
      Not done, on purpose: Dad kept it for James's weapons box (SPEC 18.12, 5 December
      2026).
- [x] James plays 1 full game on the Mac. Do the points feel fair now? Write down what
      he finds in `docs/PLAYTEST.md`.
- [x] Update `README.md`: the best score.

Test: a unit test puts a teammate between an AI player and an enemy, and checks that it
does not shoot, then moves the teammate and checks that it shoots. A unit test checks
fewer than 50 teammate hits in 2 minutes of seeded AI play. Unit tests for the points won
(freezes, captures, enemy friendly paint and enemy respawns add up, and lost points are
not taken away) and the best score saved under its new name. The browser test for the
end screen checks "Points won this game". All earlier tests still pass.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 16 - The paint mortar

Goal: James's paint mortar (SPEC 18.13), plus two small leftovers from phase 15. Before
you start, ask James questions 16 to 19 and 23 to 25 in SPEC section 15, and write his
answers in the spec. If an answer changes 18.13, change 18.13 to match.

- [x] Leftovers: move `aimHeight` from `src/ai/brain.ts` into `src/settings.ts` (Dad,
      18.12), and count points won as James answers question 23 (18.11). Fix the old
      comments at the top of `src/combat/grenades.ts` (the grenade bursts as it lands,
      and the losses are now 20% and 10%).
- [x] The mortar model at each flag, solid, with nothing else in its reach (18.13).
      James asked for a real-looking one in the play test.
- [x] The splash: the grenade's burst code with the mortar's rings (30% within 6 steps,
      15% within 10), never hurting teammates. One copy of the burst code. James
      changed it to 100% and 50% in the play test.
- [x] The shot: a high arc everyone can see, landing 3 seconds later on the spot picked,
      with the landing ring on the grass while it flies. The 10-second load. James
      took the ring away and made the load 3 seconds in the play test.
- [x] The map: the field from above, drawn from `src/field/layout.ts`, your team as
      dots, only the enemies your team can see, and the load time. E opens and shuts
      it; a click or tap fires. Add E to the keys and the controls screen. James
      moved it to the left, standing up tall, in the play test.
- [x] Touch: the Mortar button shows only in reach. Taps on the map fire, and Close
      shuts it.
- [x] The AI mortar soldier: stays at the mortar, and fires at the biggest group its
      team can see when the mortar is loaded (question 24). James added sending
      him into the fight with Space twice in the play test.
- [x] Sounds and the new messages (18.13).
- [x] Speed check: the iPad still draws at least 30 frames a second with `?fps`, with
      both mortars firing (18.1). Moved to phase 18 (Dad, 10 December 2026).
- [x] James plays 2 full games on the Mac and 1 on the iPad. He tunes the mortar
      numbers in `src/settings.ts`. Write down what he finds in `docs/PLAYTEST.md`.
      Done on the Mac. The iPad game is still to do: the iPad was not at home. Moved to phase 18 (Dad, 10 December 2026).
- [x] Update `README.md`: the mortar, the E key and the Mortar button.

Test: unit tests for the mortar splash (30% and 15%, the ring edges at 6 and 10 steps,
no loss for teammates), the 10-second load (nobody can fire while it loads), the reach
(within 2 steps only), the flight (lands after 3 seconds on the spot picked), "no
firing while frozen, carrying a flag or using a brush", the enemies the map shows, and
the AI mortar soldier (fires at a group of 3, not at 2, and waits for the load). A
browser test stands the player at the red mortar, opens the map with E, clicks a spot
on the map, and checks that a shot lands there 3 seconds later. A touch browser test
checks the Mortar button. All earlier tests still pass.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 17 - Game options on the start screen

Goal: Dad's game options. Before each game, choose how many of each role a team has,
and whether to remember the choice (SPEC 18.14). Before you start, ask James questions
26 to 29 and 33 in SPEC section 15, and write his answers in the spec. If an answer
changes 18.14, change 18.14 to match.

- [x] Left over from phase 16 (Dad's answer 10): James plays 1 full game on the iPad on
      the live site, and checks it draws at least 30 frames a second with `?fps` while
      both mortars fire. Write the numbers in `docs/PLAYTEST.md`. If it is below 30,
      stop and ask Dad. Moved to phase 18 (Dad, 10 December 2026).
- [x] Make `tests/unit/offline.test.ts` ("uses the saved copy when the network is too
      slow") use a fake clock, so it does not fail when the computer is busy.
- [x] The roles in 18.14: riflemen and sub-machine gunners in place of soldiers, and
      the mortar soldier as its own role. Jobs and guns as in the table.
- [x] The starting numbers and the limits in `src/settings.ts`. Teams of 2 to 10.
- [x] The new game takes the team makeup. The start group and the victory dance work
      for any team size.
- [x] The "Game options" panel: a row with minus and plus for each role, the team
      total, limits greyed out, and Back. It works with taps.
- [x] "Remember these options": saved in local storage through `src/storage.ts`. Broken
      or out-of-range saved values fall back to the starting numbers.
- [x] The test hooks can set the team makeup.
- [x] Speed check: a game of 10 a side with 9 sub-machine gunners each still draws at
      least 30 frames a second on the iPad with `?fps` (18.1). Moved to phase 18 (Dad, 10 December 2026).
- [x] James plays 1 game with his starting teams and 1 with small teams, on the Mac.
      Write down what he finds in `docs/PLAYTEST.md`. Moved to phase 18 (Dad, 10 December 2026).
- [x] Update `README.md`: the game options.

Test: unit tests for the team makeup (the starting numbers, every limit, the total of 2
to 10, at least 1 of the player's role: James, question 28), the roles' guns and jobs,
loading and saving with and without "Remember", and broken saved values. A unit test
plays 60 seconds with the smallest teams and with 0 medics and 0 support gunners. A
browser test opens the panel, changes the numbers, plays, and counts the characters.
Another reloads the page and checks that the options come back only when "Remember" is
ticked. All earlier tests still pass.

- [x] All checks pass.
- [x] Reuse and duplication review done.
- [x] Pull request opened.

## Phase 18 - The settings panel

Goal: Dad's settings panel. Fire rates, respawn waits and other tuning numbers that are
saved game to game, with Restore defaults (SPEC 18.15).

First, the play tests left over from phases 16 and 17 (Dad, 10 December 2026). The
iPad was away, and James chose to move on. Write what he finds in `docs/PLAYTEST.md`.

- [ ] On the iPad, on the live site: James plays 1 full game, and checks with `?fps`
      that it draws at least 30 frames a second while both mortars fire. Then a game of
      10 a side with 9 sub-machine gunners each. If either is below 30, stop and ask
      Dad.
- [ ] On the Mac: James plays 1 game with his starting teams and 1 with small teams.

Then the settings panel:

- [ ] The settings in 18.15, with their starting values and limits in `src/settings.ts`.
- [ ] The new game takes the settings, with the game options. Nothing in the game
      logic reads local storage.
- [ ] The new respawn wait: the frozen screen's countdown, and AI players waiting for
      it too.
- [ ] The "Settings" panel: a row with minus and plus for each setting, with its unit,
      Restore defaults, and Back. It works with taps.
- [ ] Saved at once, used from the next game. Broken or out-of-range saved values fall
      back to the starting values.
- [ ] The two panels share one way to draw a row, and one way to load, check and save
      numbers. No second copy.
- [ ] Update `README.md`: the settings panel.

Test: unit tests for each setting's effect (a gun's fire rate in shots a minute, the
respawn wait for the player and the AI, the medic wait, the health lost per hit, the
game length, the captures to win, the AI sight distance, the mortar load time), the
limits, Restore defaults, and broken saved values. A browser test changes a setting,
reloads the page, and finds it kept. Another presses Restore defaults. A browser test
freezes the player with a 5-second respawn wait and checks the countdown. All earlier
tests still pass.

- [ ] All checks pass.
- [ ] Reuse and duplication review done.
- [ ] Pull request opened.

## Phase 19 - Profiles

Not written yet. The orchestrator writes this phase after phase 18 merges, from James's
profiles rules (`docs/GAME-RULES.md`, section 13, "Profiles"): named favourite setups
that save the game options (SPEC 18.14) and the settings (18.15). Do not start it until
its tasks are here.

## Phase 20 - The weapons box

Not written yet. The orchestrator writes this phase after phase 19 merges, from James's
weapons box rules (`docs/GAME-RULES.md`, section 13). Do not start it until its tasks
are here.

## Phase 21 - The action replay

Goal: Dad's action replay. When red wins, watch the last few minutes again from high
above the field (SPEC 18.16). Before you start, ask James questions 30 to 32 in SPEC
section 15, and write his answers in the spec. If an answer changes 18.16, change 18.16
to match.

- [ ] The recorder: snapshots 10 times a second in typed arrays, and the events with
      their times. It keeps only the replay length, and skips paused time.
- [ ] The replay length row in the settings panel (1 to 10 minutes, starting at 2).
- [ ] "Watch replay" on the end screen when red wins (question 30).
- [ ] Playing back: the same field and models, seen from above, with smooth movement
      between snapshots, paint, bursts and the frozen look at the right times.
- [ ] The camera: the whole field, or following a character after a tap or click
      (question 31).
- [ ] The controls: play or pause, 1x, 2x and 4x, the time bar, and Close. Taps work on
      the iPad. Space and Esc work on a computer.
- [ ] Speed check: the replay draws at least 30 frames a second on the iPad with `?fps`
      (18.1). Write the numbers in the pull request.
- [ ] James watches replays of 2 games he won, on the Mac and on the iPad. Write down
      what he finds in `docs/PLAYTEST.md`.
- [ ] Update `README.md`: the action replay.

Test: unit tests for the recorder (10 snapshots a second, only the replay length kept,
the oldest dropped first, paused time skipped, a game shorter than the replay length),
the blending between snapshots, and the events at the right times (paint on a
character appears with its splash and goes when it is cleaned). A browser test wins a
game, presses "Watch replay", checks that the time bar moves and that 2x moves it
faster, jumps with the time bar, and closes back to the end screen. A browser test
checks there is no "Watch replay" after a loss. All earlier tests still pass.

- [ ] All checks pass.
- [ ] Reuse and duplication review done.
- [ ] Pull request opened.

## Phase 22 - The mounted machine gun

Not written yet. The orchestrator writes this phase after phase 21 merges, from James's
mounted machine gun rules (`docs/GAME-RULES.md`, section 13). Do not start it until its
tasks are here.
