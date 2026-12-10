# Paintball Hero - Game Rules

**Written by James.** This file is yours. Answer each question in your own words,
under the question. Short answers are fine. If you do not know yet, write "not sure"
and move on. If you think of a rule that no question asks about, add it in the last
section.

Your drawings are in `paintball-hero.pdf` in this folder. Some questions point to them.

Tip: ask Claude to help you write your answers down, but the ideas must be yours.

---

## 1. The big idea

1. In one or two sentences, what is Paintball Hero?

   > Paintball Hero is an FPS game where you are a rifleman trying to capture the
   > opposite team's flag while being under fire by paintballs from the opposite team,
   > who are trying to stop you. They are also trying to capture your flag. This means
   > that your squad leader will tell you to defend or attack, depending on whether
   > your team has the advantage or not. There are six members in a squad, and each
   > member can give you a useful item in battle (e.g. medics can give you brushes).
   > They are brushes because when you get hit by paint in the real world, paint
   > can't hurt you.

2. What is the most fun part of the game?

   > The funnest part is bringing the other team's flag back to your side and winning.

---

## 2. Getting hit

3. What happens when paint hits you? Do you lose health, or are you out straight away?

   > When you spawn on the map you start with 100% health. When you get hit, it goes
   > down 10%.
   >
   > Change while play-testing phase 9: the player loses only 2% per hit, because they
   > got frozen too easily. The AI players still lose 10%.
   >
   > Change after version 1 (2 December 2026): the AI players on both teams now lose
   > only 2% per hit too, the same as the player.

4. How many hits can you take before you are out?

   > Once you are down to 0% (10 hits), you are out. (The player: 50 hits.)
   >
   > Change after version 1: everyone takes 50 hits, the player and all AI players.

5. When you are out, what happens? (For example: go back to your base, wait a few
   seconds, or lose a life.)

   > You will freeze, and there will be options to respawn at the flag or wait for a
   > medic to heal you. If you respawn at the flag, your team loses 5 points. You
   > can wait for a medic for as long as you like.

6. On your drawing, the circle in the corner has a "3". Is that lives, grenades or
   something else?

   > It is grenades.

7. Can you get your health back? How? (For example: a medic, food, or a health box.)

   > You can use the brushes that the medic gave you to heal yourself in the battle.
   > While you do that, you can't shoot your weapon, and it takes 5 seconds to heal.
   > One brush heals you up 10%. You can carry up to 3 brushes, and you can refill
   > them at the medic every minute and a half. The AI players use brushes to heal
   > too.

8. Can paint hit your own team? What happens if it does?

   > If it hits your own team, your teammate's health does not go down, but your team
   > loses 5 points.

---

## 3. Capture the flag

9. How do you capture the enemy flag? Do you carry it back to your own base?

   > To pick it up, you need to stay in the circle around it in the enemy base for 10
   > seconds. Then you carry it back to your own base.

10. Must your own flag be at your base before you can score?

    > No, it does not. But if your flag is taken, your team will lose 15 points.
    > This happens as soon as an enemy picks up your flag.

11. What happens to the flag if paint hits the player who carries it?

    > The flag drops on the ground, and any team can pick it up. But if nobody picks
    > it up for 10 seconds, it respawns at its own team's flag pole.
    >
    > To pick up a dropped flag, you just touch it. You do not have to wait. If you
    > pick up your own team's dropped flag, you have to carry it back to your base.
    >
    > When a dropped flag goes back home (because it respawns, or because its own
    > team carries it back), the 15 points go back too.

12. How does a game end? (For example: first to 3 captures, a time limit, or both.)

    > The first team to capture the flag 3 times wins.

13. How long should one game last?

    > The time limit is 1 hour. If no team has 3 captures when the time runs out, the
    > team with the most points wins. If both teams have the same points, it is a
    > tie and nobody wins.
    >
    > Points: when your team loses points, the other team gets that many points. For
    > example, if your flag is taken, your team loses 15 points and the team that
    > captured it gets 15 points.

---

## 4. Teams

14. How many teams are in a game? What colours are they?

    > There are 2 teams: red and blue. The red team has the players and some AI
    > players. The blue team is only AI.

15. How many players are on each team?

    > Each team has 6 players. The red team has 1 real player and 5 AI players. The
    > blue team has 6 AI players.
    >
    > Each team has: 1 squad leader, 3 soldiers, 1 medic and 1 support gunner. The
    > support gunner can give you twice as much ammo as a soldier can: a soldier
    > gives you 15 paintballs, and a support gunner gives you 30.
    >
    > Change after version 1 (2 December 2026): each team has 16 players. Red has 1
    > real player and 15 AI players. Blue has 16 AI players.
    >
    > Each team has: 1 squad leader, 9 soldiers, 2 medics and 4 support gunners. You
    > are one of the 9 soldiers.
    >
    > Change in phase 13 (3 December 2026): 16 was too many. Each team has 10 players:
    > 1 squad leader, 5 soldiers, 2 medics and 2 support gunners. Red has 1 real player
    > and 9 AI players. Blue has 10 AI players. You are one of the 5 soldiers.

16. Some teams can be your **allies** (they help you), **independent** (they play for
    themselves) or **against you**. How does each kind of team act?

    > There are no allies or independent teams. There are just two teams, red and
    > blue, playing against each other.

17. Does every team have its own flag and base?

    > Yes. Red and blue each have their own flag and base.

---

## 5. Characters

Your drawing shows a **squad leader**, a **soldier** and a **medic**.

18. What can the squad leader do that the others cannot?

    > The squad leader can tell you to defend or to attack. You cannot get items from
    > the squad leader.

19. What can the soldier do that the others cannot?

    > There are 3 soldiers, and you are one of them. One of the other soldiers can
    > give you grenades, and the other one can give you ammo.
    >
    > Change after version 1: there are 5 soldiers (see question 15). Soldiers do not give items any
    > more. You get grenades from the grenade box at your flag, and ammo from a
    > support gunner or the ammo box.

20. What can the medic do that the others cannot?

    > The medic can heal you when you are frozen. The medic can also give you
    > brushes.

21. Are some characters faster, stronger, or able to carry more paint?

    > From fastest to slowest: soldiers are the fastest, then medics, then squad
    > leaders. Support gunners are the slowest.

22. You pick your character at the base (your drawing shows a selection rack). Can you
    change your character during a game?

    > There is no character selection. You are always a soldier.

23. Do computer players on your team use the other characters?

    > Yes. On the red team, the squad leader, the medic, the support gunner and the
    > other 2 soldiers are all AI.

---

## 6. Paintball guns and grenades

24. What kinds of paintball gun are there?

    > Each character has their own gun:
    >
    > - Squad leader: semi-automatic pistol
    > - Soldier: sub-machine gun
    > - Medic: rifle
    > - Support gunner: machine gun
    >
    > Change in phase 13 (3 December 2026): soldiers carry a rifle instead of a
    > sub-machine gun, me too. With 16 players on each team, there was too much paint
    > flying.

25. A gun can fire one shot at a time, or keep firing while you hold the button. Can
    every gun do both?

    > No. Only the sub-machine gun and the machine gun can do both: press the button
    > once to fire 1 shot, or double-tap the button and hold it to keep firing. It
    > stops when you let go. The pistol and
    > the rifle can only fire one shot at a time.

26. How do paint grenades work? How many can you carry?

    > You can carry only 3 grenades. When you have 0 left, you can go to the soldier
    > who gives grenades to refill.
    >
    > Change after version 1: there is 1 grenade box next to each team's flag. It
    > fills you up to 3 grenades, any time, like the ammo box. Soldiers do not give
    > grenades any more.
    >
    > When a grenade lands, it goes off 3 seconds later. When it goes off:
    >
    > - If you are standing on top of it or right next to it (0 to 3 steps away),
    >   you lose 35% health.
    > - If you are standing close to it (4 to 5 steps away), you lose 25% health.
    > - If you are more than 5 steps away, it does not hurt you.
    >
    > If your grenade hits your own team, it does no damage and your team does not
    > lose any points.
    >
    > Change in phase 13 (3 December 2026): grenades take less health. 0 to 3 steps
    > away: 20%. 4 to 5 steps away: 10%.

27. How do you get more paint? (Your drawing shows an ammo box at the base.)

    > You can go back to the ammo box at your base at any time. It fills your paint
    > right up. You can carry up to 50 paintballs. Or you can go to the
    > soldier who gives ammo, if he is available.
    >
    > Change after version 1: soldiers do not give ammo any more. The 2 support
    > gunners give ammo, and the ammo box at your base still fills you up.
    >
    > If a character who gives items is frozen, you cannot get items from them while
    > they are frozen. This is the same for every character who gives items.
    >
    > You can get items from the same character once every 1.5 minutes. This is the
    > same for every character who gives items: the medic, the soldiers and the
    > support gunner.

28. Should paint stay on walls, floors and players after it hits them?

    > Paint does not stay on floors or walls. It stays on players until:
    >
    > - they brush it off, or
    > - they respawn at the flag, or
    > - the medic heals them when they are frozen.

---

## 7. Food

29. Your drawing shows food next to ammo and health. What does food do?

    > There is no food in the game. That spot shows your brushes instead.

30. Where do you find food?

    > There is no food. (Brushes come from the medic. See question 7.)

31. What happens if you run out of food?

    > There is no food.

---

## 8. Points and upgrades

32. How do you earn points? List everything that gives points.

    > - You freeze an enemy player: your team gets 10 points (and they lose 10).
    > - You capture the enemy flag: your team gets 15 points (and they lose 15).
    > - An enemy paints their own teammate: your team gets 5 points (and they lose 5).
    > - An enemy respawns at their flag: your team gets 5 points (and they lose 5).

33. What can you buy with points? (For example: better guns, more health, faster
    running, new colours.)

    > Nothing. Points are only for winning.

34. Where and when can you buy upgrades? (For example: only at your base.)

    > There are no upgrades to buy.

35. Do upgrades stay for the next game, or does every game start fresh?

    > There are no upgrades, so every game starts fresh. At the start of every game,
    > each team has 25 points. A team's points can never go below 0.

36. Are there special items to find on the field? What do they do?

    > No, there are no special items on the field.

---

## 9. The field

37. Is there one field or more than one? Describe each one.

    > There is only one field. See my drawing: [field-map.jpeg](field-map.jpeg).
    > (Question 38 describes it.)

38. Where are the bases? (For example: at each end, or in the corners.)

    > The bases are at each end of the field. See my drawing:
    > [field-map.jpeg](field-map.jpeg).
    >
    > From left to right the field is: far-red, red flag, No Man's Land (with
    > defense and obstacles in the middle), blue flag, far-blue.
    >
    > Each base has 2 sections. The flag section (red flag or blue flag) is where
    > the team normally spawns. But once an enemy player enters it, the team has to
    > spawn in the far section (far-red or far-blue) instead. That way they won't
    > interfere too much when the enemy team tries to capture the flag.
    >
    > Spawning goes back to normal when the enemy player leaves the flag section or
    > gets frozen.

39. Your drawing shows rocks, logs, brick walls, barrels, crates and bushes. Can paint
    go through any of them? Can any of them break?

    > No. Paint cannot go through any of them, and none of them can break.
    >
    > Except bushes: paint goes through bushes, like leaves. You can shoot out of a
    > bush, and you can be hit when you are in one. The bushes are taller than a
    > player, so you are hidden from head to foot. (James, 30 November 2026.)

40. Can you climb on things, jump over them, or hide inside them?

    > You can jump over everything except the bushes.
    >
    > You can hide in the bushes. The enemy can't see you until you fire. Once you
    > fire, the enemy can see you all the time, until you go into a different bush.

41. Are there any other things on the field? (For example: towers, tunnels, water, or
    a river.)

    > - 4 towers that players (and AI players) can climb up into: 2 right next to the bridge (1 on
    >   each side of the river), and 1 between each far area and its flag area.
    > - Obstacles are scattered all around the map. Looking down at the map, the
    >   walls and logs run up and down (from the top of the map to the bottom).
    >   They do not point up at the sky.
    > - A river across the center of the map, with a bridge over it. The bridge is
    >   the only way to get from one side to the other.

---

## 10. Easy, medium and hard

42. What changes between easy, medium and hard? (For example: smarter enemies, more
    enemies, less paint, or less health.)

    > There is no easy, medium or hard. There is only one level: normal.

---

## 11. Day and night

43. What is different at night?

    > There is no night. The game is always in the day.

44. Does your flashlight let enemies see where you are?

    > There is no night, so there is no flashlight.

45. How do you get night-vision goggles? Do they run out?

    > There is no night, so there are no night-vision goggles.

---

## 12. Winning and fun extras

46. What happens when you win? What happens when you lose?

    > When you win, there is a victory dance (see question 47). Otherwise nothing
    > special happens. After the game, you can choose whether to play another game
    > or not.

47. Is there a celebration, a victory dance or a trophy?

    > Yes. When you win, there is a victory dance and a banner that shows you won.

48. Should the game have music? What kind?

    > Yes. There is victory music when you win. There is no music during the game.

49. What sounds do you want? (For example: the splat of paint, or a cheer when you
    capture a flag.)

    > - A splat when paint hits something.
    > - A cheer when you capture a flag.

---

## 13. My other rules and ideas

Add anything here that the questions did not ask about.

**Carrying the flag**

> You cannot shoot while you carry the flag. You move at your normal speed.

**Starting a game**

> At the start of a game, every player has a full load: 50 paintballs, 3 grenades,
> 3 brushes and 100% health.
>
> When the medic heals you while you are frozen, you get back to 100% health. When
> you respawn at the flag, you get a full load again.
>
> Change in the play test (phase 11): James made every paintball amount 3 times
> bigger. A full load is 150 paintballs, the ammo box fills you up to 150, the ammo
> soldier gives 45 and the support gunner gives 90.

**The squad leader's orders**

> The AI players follow the squad leader's orders to attack or defend.
>
> If your team has fewer points than the other team, the squad leader says
> "Defend!". Your team defends until it gets enough points back by freezing enemy
> players. When your team does not have fewer points, he says "Attack!".

**The screen**

> - At the top of the screen you can see the score and the timer.
> - In the bottom-left corner there is a cross-hair (the one in the top-right
>   corner of my drawing). It shows your grenades, ammo, health and brushes.
> - There is a small aiming dot in the middle of the screen.

**Controls**

> | Key | What it does |
> | --- | --- |
> | W | Move forward |
> | X | Move back |
> | A | Move left |
> | D | Move right |
> | S | Jump |
> | F | Shoot (tap or hold) |
> | G | Throw a grenade |
> | Space, twice | Ask a character for an item |
> | Mouse | Aim |
> | Left mouse button | Shoot (tap or hold), the same as F |
> | P | Pause the game |
> | M | Turn the sound on or off |
>
> Players can change the keys to different ones if they want. You move with the
> keys only, not with the mouse.
>
> To ask a character for an item, point your mouse at them and press the Space
> bar twice.

**Changes from the play test (phase 11)**

> - Characters cannot walk through each other. Everyone blocks, frozen characters
>   too.
> - There are 2 more bushes near each end of the bridge, and 2 more near each flag.
> - C crouches. Tap C to crouch and tap it again to stand up. You move at half speed,
>   you can hide behind low things, and you are harder to hit. AI players crouch
>   behind cover when they are shot at.
> - Characters look like they are running when they move.
> - A flag sign in the top right corner: a grey flag, which turns blue when you have
>   the flag.
> - A frozen medic respawns straight away, because nobody else can heal them.
> - A grenade bursts as soon as it hits the ground, not 3 seconds later.
> - The AI players attack together: they meet at their end of the bridge and go for
>   the flag as a group.

**Changes after version 1 (2 December 2026)**

> - Bigger teams: 10 players on each side (see question 15). It was 16 at first, but
>   that was too many.
> - Soldiers do not give items. Grenades come from a grenade box at each flag (see
>   question 26). Ammo comes from the support gunners and the ammo box (see
>   question 27).
> - Everyone, the player and all AI players, freezes after 50 hits (see question 4).
> - Soldiers carry a rifle instead of a sub-machine gun, me too (see question 24).
> - Grenades take less health: 20% close up, 10% a bit further (see question 26).
> - The AI players can see 25 steps away (it was 15).
> - Things fall slower: paintballs drop less, and jumps go higher. Start at half
>   the gravity, and James tunes it in a play test.
>   After the play test (3 December 2026): half was too floaty for jumps, so jumps
>   use two thirds of normal gravity. Paintballs get almost no gravity. Grenades
>   stay the same as before.
> - The blue team attacks more. It goes for the red flag more often, so red has to
>   defend too.
> - A best-score record: the game remembers the most points red has had at the end
>   of a game, and shows it. The very first game does not say "New best score!",
>   because there is nothing to beat yet.

**The mortar (James, phase 13: to build in a later phase)**

> - Each team has a paint mortar, a few steps behind its flag pole.
> - Anyone on the team can use it: the player and the AI players.
> - To aim, a small map of the field opens, and you pick the spot where the shot
>   lands. It can reach anywhere on the field, even the enemy's flag.
> - It fires one shot, then takes 10 seconds to load again.
>   Changed (James, 5 December 2026): the mortar loads every 3 seconds.
> - No warning ring on the grass where the shot lands. You still see the shot in the
>   sky, hear the thump, and see the "Blue mortar!" message. (James, 5 December 2026)
> - The map is on the left side of the screen, standing up tall, with red at the
>   bottom. I watch the mortar shooting on the right. (James, 5 December 2026)
> - The mortar does more damage: 0 to 6 steps away you lose 100% health, and over 6
>   to 10 steps away you lose 50%. (James, 5 December 2026)
> - The shot lands with a big paint splash, twice the size of a grenade's:
>   - 0 to 6 steps away: you lose 30% health.
>   - Over 6 to 10 steps away: you lose 15% health.
>   - More than 10 steps away: it does not hurt you.
> - AI players fire it at groups of enemies.
> - One AI soldier stays at the mortar. If I want him to get into the fight, I press
>   Space two times in his direction. (James, 5 December 2026)
>   - He attacks with the team.
>   - He goes back to the mortar after he's frozen.
>   - While he's away, only I fire the red mortar.
>   - Only red, and only me, can send him.

**The weapons box (James, 4 December 2026: to build in a later phase)**

> - Each team has a weapons box at its flag, like the grenade box.
> - It holds every weapon in the game: the pistol, the sub-machine gun, the rifle,
>   the machine gun and the mortar.
> - Only I can use it, and only the red box. The AI players do not use it.
> - When I use it, the weapon I pick takes the place of the one I carry.
> - Each press at the box gives me the next weapon in the list.
> - When I am frozen and come back, I have my soldier's rifle again.
> - The mortar behind the flag stays too. I can also carry a mortar from the box.

**The mounted machine gun (James, 5 December 2026: to build in a later phase)**

> - Each team has a machine gun on a stand, just outside its flag circle, about 6 steps
>   in front of the flag pole (towards No Man's Land).
> - Anyone on the team can use it: me and the AI players.
> - To use it, stand next to it and press E. Press E again to get off. (E also uses the
>   mortar, but the two are far apart.)
> - It shoots like the support gunner's machine gun: 10 shots a second, and the hits
>   are the same as any paintball.
> - It never runs out of paintballs, but it gets too hot. After 15 seconds of
>   shooting, it has to cool down for 5 seconds.
> - It only turns a little: a small arc straight ahead, towards the enemy.
> - It has no shield. You can be hit like normal while you use it.
> - The AI players only use it when the order is Defend.

**Profiles (James, 5 December 2026: to build in a later phase)**

> - A profile is a favourite setup with a name, like "Big battle" or "Small fight".
> - It remembers the game options (the team numbers and my role) and the settings.
> - To make one, I type a name and press Save. To use one, I pick it from a list, and
>   all its options and settings come back. A Delete button removes one.
> - I can save as many as I like.

**The look**

> The game is 3D and cartoony.
>
> A frozen player has a blue icy look, with icicles hanging down from their face.

**The guns**

> Every gun has a see-through tube that shows the paintballs inside it. The rifle
> has no scope.

**Example pictures**

These are examples that Claude drew from my rules and drawings. They show the idea,
not the final game.

- [The field from above](mockups/field.svg)
- [The game screen](mockups/game-screen.svg)
- [The red team characters](mockups/characters.svg)
- [The guns](mockups/guns.svg)
