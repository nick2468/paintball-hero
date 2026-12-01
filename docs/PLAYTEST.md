# Play test notes (phase 11)

James plays at least 3 full games. After each game, write down what he wants changed.
Tuning numbers change in `src/settings.ts` only. Bugs get fixed, with a test.

## Questions to answer while playing

These were saved from earlier phases.

1. Should a grenade land on the aiming dot? (Phase 8.)
2. Is 15 steps the right distance for the AI to see you? (Phase 9.)
3. Does a medic ever get stuck trying to reach a frozen teammate it cannot reach?
   (Phase 9 review.)
4. Which key should use a brush? It is B for now. (SPEC 15, question 1.)
5. How long should a medic take to heal a frozen teammate? It is 3 seconds. (SPEC 15,
   question 2.)
6. How long should a frozen AI player wait for a medic before it respawns? It is 20
   seconds. (SPEC 15, question 4.)

## Game 1

- Result: red won easily, with 3 captures.
- What James wants changed:
  - Characters went through each other. Now everyone is solid, frozen characters too.
  - More bushes: 2 near each end of the bridge and 2 near each flag.
  - A crouch key: C. Tap to crouch and tap again to stand. Half speed, lower than low
    obstacles. AI players crouch behind cover when they are shot at.
  - 3 times more ammo: load and ammo box 150, ammo soldier 45, support gunner 90.
  - Characters should look like they are running.
  - A sign in the top right: a grey flag, which fills in blue while James carries the
    blue flag.
  - The AI was too easy. Better AI aim: extra spread 2 degrees (was 4).
  - A frozen AI medic respawns at once, because nobody can heal them.
  - Grenades burst as soon as they land (was 3 seconds after).
- Bugs found:
  - AI players sometimes climbed a tower ladder by accident and then got stuck on the
    platform. Fixed: paths keep away from ladder feet, and an AI player on a tower
    climbs back down. (This may be the medic stuck in the tower corner from phase 9.)

## Game 2

- Result:
- What James wants changed:
- Bugs found:

## Game 3

- Result:
- What James wants changed:
- Bugs found:
