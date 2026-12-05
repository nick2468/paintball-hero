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

- Result: red won. The blue team never got the red flag.
- What James wants changed:
  - Blue should attack together: AI attackers meet at their end of the bridge and go
    for the flag as a group.
- Bugs found:
  - An AI player 7 seconds into taking the flag walked away when the order changed to
    Defend. Fixed: once it starts counting, it stays.
- Notes: in test games, blue reached the red flag circle often, but red defenders froze
  them before 10 seconds in a row. Other ideas, if blue still never gets the flag: 2
  attackers on Defend, attack when behind, or a shorter pick-up time.

## Game 3

- Result: red won by capturing the flag. Blue attacked the red flag as a group, but
  never took it.
- What James wants changed: nothing. James says the play test is done.
- Bugs found: none.

## Still open

- The 6 saved questions at the top were not answered in this play test. They keep
  their current values.
- Blue never took the red flag in 3 games. James chose to leave it for now. The other
  ideas from game 2 are still there if it needs more help later.

## Phase 12: the iPad over the home Wi-Fi

- James played on his iPad (SPEC 17.5), from `npm run dev -- --host` on the Mac.
- The touch controls work. James says they feel good: no changes.
- The frame rate was about 35 frames a second, with the light graphics. The goal is at
  least 30, so the light graphics stay as they are.
- After Dad merged, James checked from the GitHub Pages address. The home screen icon
  works. Offline play failed at first, because the icon had never been opened while
  online: Safari's saved copy is not shared with the icon. After opening the icon
  online, waiting, and closing it fully, the game plays in Airplane Mode. The README
  steps now say this.

## Phase 13: the speed test, and James's changes

- James played the new teams on the Mac and on his iPad, with the AI playing.
- With 16 a side there was too much paint flying, and everyone froze too quickly. James
  chose 10 a side (1 squad leader, 5 soldiers, 2 medics, 2 support gunners), rifles for
  every soldier, and grenades that take 20% and 10%.
- Freezing too quickly is mostly the AI's 10% per hit. "Everyone takes 50 hits" is in
  phase 14. James tried it for a while on the Mac only (not saved), and wants it.
- iPad with 20 characters: 15 to 25 frames a second at first. After joining the shapes
  that move together (the field went from 634 shapes to 36), about 30.
- Mac: the test browser draws about 85 frames a second with no frame limit.
- James added a paint mortar to his rules, to build in a later phase.

## Phase 14: James's tuning and the best score

- James played 2 full games on the Mac and 1 on the iPad, and red won all 3.
- Everyone freezing after 50 hits feels better than before. Keep it.
- Blue attacking more (defending only when more than 15 points behind) is about right.
- Half gravity (4.9) was too floaty for jumps. James chose two thirds (6.5) for jumps.
- James wants paintballs to drop almost not at all: 0.5 for paintballs.
- Grenades tried 0.5 too, which made them float slowly (about 8 seconds in the air).
  James liked them better as they were before phase 14, so grenades use 9.8 again.
- The first game ever said "New best score!". James does not want that, because there
  was nothing to beat. Now the first game only sets the best score.
- James tried the new gravities in one more game.

## Phase 15: fair points

- Before the change, AI players painted their own teammates about 850 times in 2 minutes
  of seeded AI play (856 and 843 with two seeds). Now they wait while a teammate is in
  the way: 9 and 12.
- James played 1 full game on the Mac and won. The points feel fair now.
- The best score now counts the points red won in the game, so it can always be beaten.

## Phase 16: the paint mortar

- James played on the Mac. The iPad was not at home, so the iPad game and the speed
  check with both mortars firing are still to do.
- The map shut after each shot. James wants it to stay open, counting down the load.
- James wants to send the red AI mortar soldier into the fight: Space twice at him.
  He attacks with the team, and goes back to the mortar after he is frozen. While he
  is away, only James fires the red mortar.
- The mortar loads in 3 seconds (was 10).
- The mortar should look real: now it has a round base plate, a long tube, two legs,
  a sight and a stripe in the team colour.
- No warning ring on the grass where the shot lands. The shot in the sky, the thump
  and the "Blue mortar!" message stay.
- The map stands up tall on the left of the screen, with red at the bottom, so James
  can watch the shot fly on the right.
- The mortar does more damage: 100% within 6 steps (a close hit freezes) and 50% within
  10 steps (was 30% and 15%).
