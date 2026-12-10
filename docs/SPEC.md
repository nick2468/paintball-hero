# Paintball Hero - Specification

This document tells the builders exactly what to build for version 1 of Paintball Hero.
Read `AGENTS.md` first.

## 1. How to use this document

- `docs/GAME-RULES.md` is James's own rules file. It decides how the game plays. This
  spec turns those rules into exact numbers and steps. If this spec and
  `docs/GAME-RULES.md` disagree, stop and ask James.
- `docs/paintball-hero-brief.txt` is Dad's brief. It decides the technology, the code
  quality and the process.
- Section 14 ("Tuning values") holds every number that James did not set himself.
  These are **starting values**. Put each one in the single settings file (see 12.4)
  so that James can change it after he plays the game.
- If the spec does not answer a question, do not guess. Ask James about gameplay. Ask
  Dad about technical matters.
- Section 18 holds James's changes after version 1 (phases 13 and 14). It changes some
  earlier sections. Where section 18 and an earlier section disagree, section 18 wins.

### Words used in this document

| Word | Meaning |
| --- | --- |
| Player | The one real person who plays the game. The player is always a soldier on the red team. |
| AI player | A character that the computer controls. ("AI" means artificial intelligence.) |
| Character | Any player or AI player. |
| Teammate | A character on the same team. |
| Enemy | A character on the other team. |
| Giver | A character who gives items: the grenade soldier, the ammo soldier, the medic and the support gunner. From phase 13: only the medics and the support gunners (see 18.2). |
| Frozen | The state of a character whose health is 0%. |
| Load | What a character carries: paintballs, grenades and brushes. |
| Full load | 150 paintballs, 3 grenades and 3 brushes. |
| Step | 1 metre in the game world. |
| Spawn | To appear on the field at the start of a game or after a respawn. |
| HUD | Heads-up display: the information drawn on top of the 3D view. |

## 2. The game in one paragraph

Paintball Hero is a 3D, first-person capture-the-flag game in a web browser. Nobody
dies and nothing is violent: paint hits make characters freeze, and brushes clean the
paint off. Two teams of 6 play on one field. The player is a soldier on the red team,
with 5 AI teammates. The blue team is 6 AI players. The first team to capture the
enemy flag 3 times wins. If no team does this in 1 hour, the team with the most points
wins.

From phase 13, each team has 10 players instead of 6 (see 18).

## 3. Teams and characters

### 3.1 Teams

| Team | Colour | Members |
| --- | --- | --- |
| Red | Red (`#C0392B`) | The player (soldier) and 5 AI players |
| Blue | Blue (`#2F6FD0`) | 6 AI players |

Each team has the same 6 roles:

| Role | Count | Gun | Gives | Speed rank |
| --- | --- | --- | --- | --- |
| Squad leader | 1 | Semi-automatic pistol | Nothing. Gives orders. | 3rd |
| Soldier | 3 | Sub-machine gun | See below | 1st (fastest) |
| Medic | 1 | Rifle | Brushes. Heals frozen teammates. | 2nd |
| Support gunner | 1 | Machine gun | 90 paintballs | 4th (slowest) |

The 3 soldiers on each team are:
- **Grenade soldier**: gives grenades.
- **Ammo soldier**: gives 45 paintballs.
- **Third soldier**: gives nothing. On the red team, the player is the third soldier.

There is no character selection. The player is always the red third soldier.

### 3.2 Movement speeds

| Role | Speed (steps per second) |
| --- | --- |
| Soldier | 5.0 |
| Medic | 4.5 |
| Squad leader | 4.0 |
| Support gunner | 3.5 |

Carrying a flag does not change a character's speed.

### 3.3 Health

- Every character starts with 100% health.
- One paintball hit takes 10% health from an AI player and 2% from the player (James's
  ruling while play-testing phase 9). This is the same for every gun.
- Grenades take 35% or 25% (see 5.4).
- Health never goes below 0%. At 0%, the character is frozen (see 6).

### 3.4 Load

- Every character starts with a full load: 150 paintballs, 3 grenades, 3 brushes.
- The most a character can carry is 150 paintballs, 3 grenades and 3 brushes.
- James made every paintball amount 3 times bigger in the play test (phase 11): the
  load, the ammo box and the givers.
- A character gets a full load again when they respawn.

## 4. The field

The field is one fixed map. Use the drawing in `docs/field-map.jpeg` and the picture
in `docs/mockups/field.svg` as the guide.

### 4.1 Size and areas

The field is 120 steps long (west to east) and 70 steps wide (north to south). It is
flat grass. Trees stand along the north and south edges. A low fence (1 step high)
goes around the whole field. Characters cannot leave the field.

From west to east, the field has 5 areas:

| Area | From (step) | To (step) | Length |
| --- | --- | --- | --- |
| Far red | 0 | 13 | 13 |
| Red flag | 13 | 35 | 22 |
| No Man's Land | 35 | 85 | 50 |
| Blue flag | 85 | 107 | 22 |
| Far blue | 107 | 120 | 13 |

Draw a white dashed line on the grass at each border between areas. Tint the far red
area light red and the far blue area light blue.

### 4.2 The river and the bridge

- The river runs north to south across the centre of the field, at step 60. It is 5
  steps wide. It curves gently, as in `docs/mockups/field.svg`.
- Characters cannot enter the river. There is no swimming.
- One wooden bridge crosses the river at the centre (north-south position 35). The
  bridge is 4 steps wide and 9 steps long, with a rail on each side. The bridge is the
  only way across.

### 4.3 Flags and flag circles

- Each team has 1 flag on a flag pole (3 steps high).
- The red flag pole is at (24, 35). The blue flag pole is at (96, 35). Positions are
  (west-east step, north-south step).
- Around each flag pole there is a **flag circle**, 4 steps in radius, painted on the
  grass in the team colour.
- An ammo box stands in each flag area, 5 steps from the flag pole, towards No Man's
  Land.

### 4.4 Spawn points

- Each team has a **normal spawn point** in its flag area, 6 steps behind its flag pole
  (away from No Man's Land).
- Each team has a **far spawn point** in the centre of its far area. Mark it with a
  white circle and cross on the grass.
- See 9.2 for when each spawn point is used.

### 4.5 Towers

There are 4 wooden towers. Each tower is 4 by 4 steps, with a platform 4 steps high,
a rail around the platform and a ladder on one side.

| Tower | Position |
| --- | --- |
| Red bridge tower | On the red side of the river, right next to the west end of the bridge, north side |
| Blue bridge tower | On the blue side of the river, right next to the east end of the bridge, south side |
| Red base tower | On the line between far red and red flag, north of the far spawn point |
| Blue base tower | On the line between blue flag and far blue, south of the far spawn point |

Characters climb a ladder by walking into it while pressing move forward. Climbing
takes 2 seconds. AI players can climb towers too.

### 4.6 Obstacles

Obstacles are scattered all around the map, in all 5 areas. Use
`docs/mockups/field.svg` for the positions. Keep obstacles out of the flag circles, the
spawn points and the bridge.

| Obstacle | Size (steps) | Notes |
| --- | --- | --- |
| Brick wall | 4 long, 0.4 thick, 1 high | Red brick |
| Log | 3.5 long, 0.6 across | Lies on the ground |
| Crate | 1 by 1 by 1 | Wood with an X on each side |
| Barrel | 0.6 across, 0.9 high | Blue, in pairs |
| Rock | About 1.5 across, 1 high | Grey |
| Bush | 2 across, 2.2 high | Green. Taller than a character. See 7.6 |

- Walls and logs lie along the north-south direction (from the top of the map to the
  bottom, looking down). They do not stand on end.
- Paint cannot go through any obstacle, except bushes. Paint goes through bushes, like
  leaves (James, 30 November 2026). No obstacle can break.
- Characters can jump over every obstacle except bushes.
- James added 8 bushes in the play test (phase 11): 2 near each end of the bridge and
  2 in front of each flag, either side of the flag circle.

### 4.7 Characters are solid (James, play test)

- Characters cannot walk through each other: teammates, enemies and frozen
  characters all block. Two characters who bump push each other back.
- A frozen character, or one on a ladder, cannot be pushed.
- Nobody is pushed into a wall. A character high up (on a tower) does not bump one
  below.
- An AI player stuck behind someone steps sideways to get round them.
- AI paths keep away from the foot of each ladder, so they do not climb by accident.
  An AI player that ends up on a tower climbs back down.

## 5. Guns and grenades

### 5.1 Guns

Every gun has a see-through tube that shows the paintballs inside. The number of
paintballs in the tube matches the character's paintball count. The rifle has no
scope. Use `docs/mockups/guns.svg` as the guide.

| Gun | Used by | Fire modes | Shots per second (most) | Spread |
| --- | --- | --- | --- | --- |
| Semi-automatic pistol | Squad leader | Single only | 3 | 1.5 degrees |
| Sub-machine gun | Soldier | Single and automatic | 8 | 3 degrees |
| Rifle | Medic | Single only | 1.5 | 0.5 degrees |
| Machine gun | Support gunner | Single and automatic | 10 | 4 degrees |

"Spread" is how far a shot can stray from the aiming dot, in a random direction.

### 5.2 Firing

- Tap the shoot button: fire 1 shot.
- Sub-machine gun and machine gun only: tap the shoot button, then press it again
  within 0.3 seconds and hold it. The gun fires automatically until you let go.
- Each shot uses 1 paintball. With 0 paintballs, the gun clicks and does not fire.
- A character cannot shoot while they carry a flag or use a brush.

### 5.3 Paintballs

- A paintball flies at 40 steps per second and drops slightly with gravity
  (9.8 steps per second per second).
- A paintball stops at the first thing it hits.
- If it hits an enemy, the enemy loses 10% health (2% for the player). Paint stays on that character (see
  7.5).
- If it hits a teammate, the teammate's health does not change, but the shooter's
  team loses 5 points (see 8).
- A hit makes a splat sound and a small paint splash. Paint does not stay on the
  ground, walls or obstacles.

### 5.4 Grenades

- A character can carry up to 3 grenades.
- Press the grenade key to throw a grenade where you aim. It flies in an arc and lands
  up to 15 steps away.
- It bursts in a splash of paint as soon as it lands (James, play test: it was 3
  seconds after it lands).
- Enemies 0 to 3 steps away lose 35% health. Enemies more than 3 and up to 5 steps
  away lose 25% health. Enemies more than 5 steps away are not hurt.
- A grenade never hurts teammates, and never costs points.
- A character cannot throw a grenade while they carry a flag or use a brush.

## 6. Freezing and coming back

- When a character's health reaches 0%, they freeze. They cannot move, shoot or throw.
- When the player freezes, show the frozen screen (see 10.4) with two choices:
  1. **Respawn at the flag**: the character respawns at once. Their team loses 5
     points (see 8).
  2. **Wait for a medic**: the character stays frozen. They can wait as long as they
     like. They can still choose to respawn at any time.
- A medic heals a frozen teammate by standing within 2 steps of them for 3 seconds.
  The frozen character then has 100% health and the paint is cleaned off. They keep
  their load.
- A respawned character appears at their team's current spawn point (see 9.2) with
  100% health and a full load, and clean of paint.
- An enemy who freezes a character earns points (see 8).
- A frozen character drops any flag they carry (see 9.4).
- A frozen giver cannot give items.

## 7. Items and healing

### 7.1 Brushes

- A brush cleans paint off and heals 10% health.
- Press the brush key to use a brush. Using a brush takes 5 seconds. During that time,
  the character can move but cannot shoot or throw grenades.
- A character cannot use a brush at 100% health.
- AI players use brushes too (see 11.5).

### 7.2 Asking a giver for items

- To ask, aim the aiming dot at a teammate giver within 3 steps, and press the ask key
  twice within 0.4 seconds.
- The giver gives their item at once:

| Giver | Gives |
| --- | --- |
| Grenade soldier | Grenades, up to 3 |
| Ammo soldier | 45 paintballs |
| Support gunner | 90 paintballs |
| Medic | Brushes, up to 3 |

- A load never goes over its most (150 paintballs, 3 grenades, 3 brushes).
- Each character can get items from the same giver only once every 1.5 minutes. Keep
  a separate timer for each pair of character and giver.
- If the giver cannot give (frozen, or the 1.5 minutes have not passed), show a short
  message instead (see 10.3).
- The squad leader and the third soldier give nothing.

### 7.3 The ammo box

- A character who walks within 2 steps of their own team's ammo box gets a full
  load of paintballs (150) at once. There is no wait time.
- The ammo box gives paintballs only.

### 7.4 The flag carrier

- A character carrying a flag moves at normal speed.
- They cannot shoot, throw grenades or use brushes.

### 7.5 Paint on characters

- Paint splashes stay on a character until they use a brush, respawn, or a medic heals
  them while frozen.
- Show the splashes in the colour of the team that shot them.

### 7.6 Bushes

- A character inside a bush is hidden. Enemies (and enemy AI) cannot see them.
- When a hidden character fires a shot or throws a grenade, they become visible. They
  stay visible until they leave the bush and enter a different bush.
- Characters cannot jump over bushes. They can walk into them.
- Paint goes through bushes. A hidden character can shoot out of a bush, and a
  character inside a bush can be hit. Hiding only stops enemies from seeing them.
- A bush is 2.2 steps high, taller than a character, so a character standing inside it
  is hidden from head to foot.

## 8. Points

- Each team starts each game with 25 points.
- Points move from one team to the other. When a team loses points, the other team
  gets the same number. A team's points never go below 0. If a team must lose more
  points than it has, it loses only what it has, and the other team gets only that.

| Event | Team that loses points | Points |
| --- | --- | --- |
| A character freezes an enemy | The frozen character's team | 10 |
| An enemy takes your flag from its flag pole | Your team | 15 |
| A character paints a teammate | The shooter's team | 5 |
| A character respawns at the flag | The respawned character's team | 5 |

- The 15 points for a flag move once, when the flag leaves its pole. If the flag is
  dropped and an enemy picks it up from the ground, no more points move.
- If a dropped flag goes back home (it respawns at its pole, or its own team carries it
  back), the points that moved when it left its pole go back to the flag's team. (This
  can be fewer than 15, because of the zero limit above.)
- A capture moves no more points. The captured flag goes back to its pole, and the
  15 points stay with the capturing team.
- Points cannot buy anything. Points only decide the winner when time runs out.

## 9. Capture the flag

### 9.1 Picking up the enemy flag at its pole

- To pick up the enemy flag from its pole, a character must stay inside the enemy flag
  circle for 10 seconds in a row.
- Show a progress ring on the HUD while the player waits (see 10.2).
- If the character leaves the circle or freezes, the 10 seconds start again.
- When the flag is picked up, points move (see 8).

### 9.2 Spawning when an enemy is in your flag area

- Normally, a team spawns at its normal spawn point.
- While at least one enemy who is not frozen stands in a team's flag area, that team
  spawns at its far spawn point instead.
- This goes back to normal when no such enemy is left in the flag area (they left, or
  they froze).

### 9.3 Capturing

- A capture happens when a character carries the enemy flag into their own flag
  circle.
- Your own flag does not need to be at home for you to capture.
- After a capture, the captured flag goes back to its own pole.
- Play the cheer sound and show a capture message.
- The first team to make 3 captures wins at once.

### 9.4 Dropped flags

- If a flag carrier freezes, they drop the flag where they stand.
- Any character can pick up a dropped flag just by touching it. There is no wait.
- If an enemy picks it up, they carry it on towards their flag circle.
- If a character picks up their own team's dropped flag, they must carry it back to
  their own flag circle. Then it goes back on its pole.
- If nobody picks up a dropped flag for 10 seconds, it goes back to its own pole.

## 10. The screen

Use `docs/mockups/game-screen.svg` as the guide. The view is first person: the player
sees through the soldier's eyes, with the sub-machine gun in the lower right, held by
a red-sleeved arm.

### 10.1 HUD during play

| Item | Position | Content |
| --- | --- | --- |
| Score and timer | Top centre, in a dark see-through pill | "Red 25", time left as mm:ss (starts at 60:00), "Blue 25" |
| Captures | Under the score | Red and blue capture counts, as 3 small flag icons per team that fill in |
| Load circle | Bottom left | A circle split into 4 parts by a cross: grenades (top left), ammo (top right), health (bottom left), brushes (bottom right). Each part shows its number and a small label. |
| Aiming dot | Centre | A small white dot with a dark edge |
| Order | Top left | The squad leader's latest order: "Squad leader: Attack!" or "Squad leader: Defend!" |
| Flag sign | Top right | A flag picture: grey and empty, or filled in the flag's colour while the player carries a flag (James, play test) |
| Messages | Centre, above the aiming dot | Short messages for 2 seconds, such as "Flag picked up!" |

### 10.2 Progress rings

Show a ring around the aiming dot that fills up while:
- the player waits 10 seconds in the enemy flag circle, or
- the player uses a brush (5 seconds), or
- the player climbs a ladder (2 seconds).

### 10.3 Messages

| When | Message |
| --- | --- |
| A giver is frozen | "[Role] is frozen" |
| The 1.5 minutes have not passed | "Wait [seconds]s" |
| The player's load is already full of that item | "You are full" |
| A flag is picked up from its pole | "Red flag taken!" or "Blue flag taken!" |
| A flag is dropped | "Red flag dropped!" or "Blue flag dropped!" |
| A capture | "Red captures!" or "Blue captures!" |
| A flag goes back home | "Red flag is home" or "Blue flag is home" |

### 10.4 Other screens

| Screen | Content |
| --- | --- |
| Start screen | Game name, "Play" button, "Controls" button, sound on/off |
| Controls screen | The key table from 12.1, with a way to change each key (see 12.2), "Back" |
| Pause screen | "Paused", "Resume", "Controls", "Quit to start screen". The game time stops. |
| Frozen screen | "You are frozen!", "Respawn at the flag (-5 points)", "Wait for a medic". Shown over the 3D view. |
| End screen | "Red wins!", "Blue wins!" or "It's a tie!", the final points and captures, "Play again", "Quit to start screen" |

### 10.5 Winning

- When the red team wins, the end screen shows a victory banner, the red team does a
  victory dance, and the victory music plays.
- When the red team loses or it is a tie, nothing special happens. Show the end screen.
- James's choices (phase 10):
  - Banner: a big red banner across the top of the end screen that says "VICTORY!".
  - Dance: every red character waves their paintball gun up in the air.
  - The red team gathers in a group around the red flag pole and dances there.
  - The camera flies out of the player's head and looks at the whole red team dancing,
    the player too.
  - Victory music: a happy, bouncy tune that loops while the end screen shows.

## 11. AI players

### 11.1 Orders

- Each squad leader checks the score every 5 seconds.
- If their team has fewer points than the other team, the order is **Defend**.
- Otherwise (same points or more), the order is **Attack**.
- The red squad leader's order shows on the HUD. It does not control the player.
- AI teammates follow their squad leader's order.

### 11.2 Jobs under each order

| Role | Attack | Defend |
| --- | --- | --- |
| Squad leader | Go for the enemy flag (James's ruling, phase 9) | Guard own flag circle |
| Soldiers (AI) | Go for the enemy flag | 1 goes for the enemy flag, the others guard own flag area |
| Medic | Follow the nearest attacker on the ground, the player too, but not one up a tower (James's ruling, phase 9). Heal frozen teammates. | Stay in own flag area. Heal frozen teammates. |
| Support gunner | Go for the enemy flag (James's ruling, phase 9) | Guard own flag area |

- Any AI player who picks up a flag carries it to the right flag circle by the
  shortest path.
- Any AI player who sees a dropped flag within 10 steps goes for it.
- Attacking together (James, play test): a team's AI attackers meet 4 steps back from
  their own end of the bridge. They go for the enemy flag as a group when they are all
  within 6 steps of the meeting spot, or after waiting 15 seconds. When everyone in the
  group is frozen or back on their own side, the team gathers again.
- An AI player who has started counting in the enemy flag circle stays there until the
  flag is taken, whatever the order.
- A medic goes to heal the nearest frozen teammate, however far away. Healing comes
  before the medic's other jobs.

### 11.3 Seeing and shooting

- An AI player can see an enemy who is within 15 steps (James's ruling, phase 9), in front of them (in a 120
  degree view), not hidden in a bush, and not behind an obstacle.
- When an AI player sees an enemy, they turn to face them and shoot.
- AI aim is not perfect. Add 2 degrees of extra spread to every AI shot (James, play
  test: it was 4, and the AI was too easy).
- AI players throw a grenade when 3 or more enemies stand within 5 steps of one
  another, 8 to 15 steps away. They wait at least 20 seconds between throws.

### 11.4 Moving

- AI players find paths around obstacles, across the bridge and up tower ladders.
- They do not walk into the river.

### 11.5 Looking after themselves

- An AI player below 50% health uses a brush if they have one and no enemy is in
  sight.
- An AI player with 0 brushes goes to their medic if the medic is not frozen and is
  within 30 steps.
- An AI player with fewer than 10 paintballs goes to their ammo box.
- A frozen AI player waits for a medic for 20 seconds. If no medic is on the way, they
  respawn. A medic is on the way if it is not frozen and this player is the frozen
  teammate it is going to heal.
- A frozen AI medic respawns at once, because nobody else can heal them (James, play
  test).

## 12. Controls

### 12.1 Keys

| Key | What it does |
| --- | --- |
| W | Move forward |
| X | Move back |
| A | Move left |
| D | Move right |
| S | Jump |
| Mouse | Aim (look around) |
| F or left mouse button | Shoot (tap or hold) |
| G | Throw a grenade |
| B | Use a brush |
| Space, twice | Ask a giver for an item |
| P | Pause |
| M | Turn the sound on or off |
| C | Crouch, or stand up (James, play test) |
| E | Use the mortar (James, 18.13) |
| O | Squad leader only: switch red's order between Attack and Defend (James, 18.14) |

- The player moves with the keys only, not the mouse.
- Click on the 3D view to lock the mouse to the game. Press Esc to unlock it. Esc also
  pauses the game.
- B for "brush" is a starting choice. James has not picked this key yet (see 15).

### 12.2 Changing keys

- On the controls screen, the player can click a key and press a new key for it.
- A key can do only one thing. If the new key is already used, swap the two keys.
- A "Reset" button puts all keys back to the table in 12.1.
- Esc cannot be given to an action: it always lets go of the mouse and pauses.
- On the pause screen, P resumes the game too.
- Save the keys in the browser (local storage) so they stay for the next game.

### 12.3 Jumping

- A jump lifts the character up to 1.3 steps off the ground. This is enough to clear
  every obstacle except bushes.

### 12.3a Crouching (James, play test)

- Tap C to crouch. Tap C again to stand up.
- A crouching character walks at half speed.
- A crouching character is 0.95 steps tall, lower than a crate, rock or brick wall, so
  those give cover. Paint can hit less of them in the open too.
- Respawning stands a character up.
- AI players crouch too: an AI player that was hit in the last 3 seconds, standing
  next to something low (not a bush), stops and crouches behind it. When 3 seconds
  pass with no new hit, it stands up to look and shoot again.
- Characters' legs swing while they run, and fold down while they crouch.

### 12.4 The settings file

Put every number in section 14, the key table and the colours in one settings file.
No other file may contain these numbers.

## 13. Look and sound

### 13.1 Look

- 3D and cartoony, but a bit realistic: soft shadows, simple shapes, clear colours.
- Light comes from the sun, high in the north-west sky. Every object casts a shadow.
- It is always day. There is no night.
- Characters wear paintball goggles, a padded vest with pockets, knee pads and boots,
  in their team colour. Use `docs/mockups/characters.svg` as the guide:
  - Squad leader: cap, radio on the vest.
  - Soldier: helmet.
  - Medic: white helmet with a red cross, a white medic bag.
  - Support gunner: wide hat, a belt of paintballs, wider build.
- The player's own arm and gun show in the lower right of the view.
- A frozen character has a blue icy look, with icicles hanging down from their face
  (James, after phase 5). When the player is frozen, their own arm and gun look icy too.

### 13.2 Sound

| Sound | When |
| --- | --- |
| Splat | A paintball hits something |
| Shot | A gun fires |
| Click | A gun with 0 paintballs tries to fire |
| Burst | A grenade bursts |
| Cheer | A capture |
| Victory music | The red team wins |

- There is no music during play.
- M turns all sound on or off. The start screen has the same switch.

## 14. Tuning values

James set the values marked "James". The others are starting values. James can change
them after he plays the game.

| Value | Number | Set by |
| --- | --- | --- |
| Game time limit | 60 minutes | James |
| Captures to win | 3 | James |
| Starting points per team | 25 | James |
| Health lost per paintball hit | 10% (the player: 2%) | James |
| Grenade loss, 0 to 3 steps | 35% | James |
| Grenade loss, over 3 to 5 steps | 25% | James |
| Grenade fuse after landing | 0 seconds: bursts on landing | James (was 3 seconds) |
| Brush heal | 10% | James |
| Brush time | 5 seconds | James |
| Most brushes, grenades, paintballs | 3, 3, 150 | James (was 50) |
| Giver wait time | 1.5 minutes | James |
| Ammo soldier gives | 45 paintballs | James (was 15) |
| Support gunner gives | 90 paintballs | James (was 30) |
| Flag pick-up time at the pole | 10 seconds | James |
| Dropped flag goes home after | 10 seconds | James |
| Points: freeze, flag, friendly paint, respawn | 10, 15, 5, 5 | James |
| Field size | 120 by 70 steps | Starting value |
| Area lengths | 13, 22, 50, 22, 13 steps | Starting value |
| Speeds: soldier, medic, leader, gunner | 5.0, 4.5, 4.0, 3.5 steps per second | Starting value (order set by James) |
| Jump height | 1.3 steps | Starting value |
| Ladder climb time | 2 seconds | Starting value |
| Ladder reach (how close to start a climb) | 0.8 steps | Starting value |
| Character body: radius, height, eye height | 0.35, 1.8, 1.6 steps | Starting value |
| Step up without jumping | 0.4 steps | Starting value |
| Gravity (jumps and paintballs) | 9.8 steps per second per second | Starting value |
| Mouse turn | 0.0025 radians per pixel | Starting value |
| Most look up or down | 85 degrees | Starting value |
| Shadow detail (shadow map size) | 4096 by 4096 pixels | Starting value. Tune only after measuring (PLAN phase 5) |
| Most screen sharpness (pixel ratio) | The screen's own (2 on a Retina Mac) | Starting value. Tune only after measuring (PLAN phase 5) |
| Gun shots per second | See 5.1 | Starting value |
| Gun spread | See 5.1 | Starting value |
| Paintball speed | 40 steps per second | Starting value |
| Grenade throw distance | Up to 15 steps | Starting value |
| Flag circle radius | 4 steps | Starting value |
| Touch reach for a dropped flag | 0.8 steps | Starting value |
| Automatic fire: second press within | 0.3 seconds | Starting value |
| Ask key: second press within | 0.4 seconds | Starting value |
| Ask distance | 3 steps | Starting value |
| Ammo box reach | 2 steps | Starting value |
| Medic heal time and reach | 3 seconds, 2 steps | Starting value |
| AI order check | Every 5 seconds | Starting value |
| AI sight distance and view | 15 steps (James's ruling), 120 degrees | Starting value |
| AI extra spread | 2 degrees | James (was 4) |
| AI frozen wait | 20 seconds | Starting value |
| AI path grid square | 0.5 steps | Starting value |
| AI path refresh | Every 1.5 seconds | Starting value |
| AI arrived at a spot | Within 0.6 steps | Starting value |
| Victory dance ring | 2.5 steps from the flag pole | Starting value |
| Victory camera | 9 steps away, 3.5 steps up, flies out in 2 seconds | Starting value |
| Victory gun wave | 2 waves a second, 15 degrees, 0.08-step bounce | Starting value |
| Light graphics: shadow detail | 1024 pixels across | Starting value (17.3) |
| Light graphics: most screen sharpness | 1.5 times | Starting value (17.3) |
| Touch aim: turn for each point dragged | The same as the mouse, 0.0025 | Starting value (17.2) |
| Touch move stick: how far the thumb drags, at the most | 60 points | Starting value (17.2) |
| Touch move stick: a drag shorter than this part of that does not move | 0.3 | Starting value (17.2) |
| Offline: how long to wait for the network | 3 seconds | Starting value (17.4) |

## 15. Open questions

These questions have no answer yet. Builders: use the answer shown and mark the code
with a comment that points to this list.

**For James (gameplay):**
1. Which key uses a brush? The spec uses B for now.
2. How long does a medic take to heal a frozen teammate? The spec uses 3 seconds.
3. Can a character use the ammo box as often as they like? The spec says yes.
4. How long does a frozen AI player wait for a medic before it respawns? The spec uses
   20 seconds.

**Answered by James in phase 12:**
5. Touch controls (17.2): James chose the starting layout, with medium buttons. He can
   change it after he plays on the iPad.
6. Touch controls: two taps on the Ask button ask a giver, the same as Space twice.
7. Touch controls: hide the Controls button on a touch screen.

**For James, before phases 13 and 14 (see 18):** each has a starting answer. The
builder asks James first and writes his answers here. James answered 9, 10, 12, 13 and
14 before phase 13, and 8, 11 and 15 before phase 14 (3 December 2026).
8. Jumps at half gravity: how high? Today a jump goes 1.3 steps up. The code works out
   the jump speed from the height, so halving gravity alone makes jumps slower and
   floatier, but not higher. Starting answer: 1.9 steps. That clears more, but it stays
   under a bush (2.2 steps), so nobody can jump over a bush.
   **James: keep it at 1.3 steps. Jumps go as high as now, and float more slowly.**
9. Where does each grenade box stand? Starting answer: 5 steps from the flag pole, to
   the north, the same distance as the ammo box.
   **James: yes, 5 steps north of the flag pole.**
10. Do AI players use the grenade box? Starting answer: yes. An AI player with 0
    grenades goes to it, the same as an AI player low on paintballs goes to the ammo
    box.
    **James: yes, when they have 0 grenades.**
11. How does blue attack more? Starting answer: blue's squad leader orders Defend only
    when blue is more than 15 points behind. Red keeps the old rule (Defend when behind
    at all).
    **James: yes.**
12. Under Defend, how many soldiers still go for the enemy flag? With 3 soldiers it was
    1. Starting answer: 3 of the 9 soldiers.
    **James: none. Under Defend, all the soldiers defend.**
13. What do the 2 medics do under Attack? Starting answer: 1 medic follows the
    attackers, as now. The other stays in the flag area to heal defenders.
    **James: yes, 1 goes and 1 stays.**
14. Each support gunner gives 90 paintballs, with the 1.5-minute wait for
    each giver. Is that right? Starting answer: yes.
    **James: yes.**
15. Where does the best score show? Starting answer: on the start screen ("Best score:
    40") and on the end screen. The end screen says "New best score!" when red beats
    it.
    **James: only on the end screen, with "New best score!" when red beats it.**

**For Dad (technical):** none. Dad answered them on 30 November 2026. The answers
are in `AGENTS.md`, section 4 ("Technology").

**Answered by Dad after phase 12 (2 December 2026):**
1. Vite warns that `configLoader: 'native'` will need file extensions on imports. Leave
   it. The warning is about a future Vite version, and the build works today.
2. `src/settings.ts` is over 300 lines. Keep it as one file. The "one settings file" rule
   matters more than the file size rule, and the file holds values, not logic.
3. Do not add `@types/node`. The game and the build scripts share one type setup, and
   Node's types would let code that only runs on a computer slip into the game.
4. Keep the `?touch` switch in the shipped game. It is harmless, and the tests use it.

**For James, before phase 15 (see 18.10 and 18.11):** each has a starting answer. The
builder asks James first and writes his answers here.
20. AI players paint their own teammates a lot. In 2 minutes of AI play, about 800
    paintballs hit a teammate, and each one moves 5 points to the other team. So the
    points swing by up to 40 in one second, and the winner at the time limit is mostly
    luck. Starting answer: an AI player does not shoot while a teammate is in the way.
    It waits until the way is clear. The rule stays the same: a paintball that hits a
    teammate still costs 5 points.
    **James: yes, the starting answer (4 December 2026).**
21. Points only move between the teams, and both start on 25, so red can never end a
    game on more than 50. After one game that ends on 50, the best score can never be
    beaten, and "New best score!" never shows again. Starting answer: the best score
    counts every point red wins during the game, and does not take away points red
    loses. For example, red freezes 12 enemies (120 points) and captures the flag twice
    (30 points): red won 150 points in that game. The end screen says "Points won this
    game: 150" above "Best score".
    **James: yes, the starting answer (4 December 2026).**
22. A small one: your note in `docs/GAME-RULES.md` section 13 still says jumps "go
    higher". After the phase 14 play test, jumps go just as high (1.3 steps) and float
    longer. Do you want to change your note? Only James changes that file.
    **James: leave it as it is (4 December 2026).**

**For James, before phase 16:** the builder asks James first and writes his answer here.
23. Points won (18.11) count only the points that really move. A team never goes below
    0 points, so when blue has 0 points left, freezing a blue player adds nothing to
    red's points won. Starting answer: count the full points every time. A freeze
    always adds 10 to red's points won, a capture 15, and enemy teammate paint and
    enemy respawns 5 each. The points on the scoreboard still move as before (8).
    **James: yes, the starting answer (5 December 2026).**

**For James, about the mortar (phase 16, see 18.13):** James added a paint mortar to
`docs/GAME-RULES.md` (section 13) in phase 13. Each question has a starting answer. The
builder asks James first and writes his answers here.
16. Does a mortar splash hurt your own team? (A grenade does not.) Starting answer: no,
    the same as a grenade. It never hurts teammates and never costs points.
    **James: yes, the starting answer (5 December 2026).**
17. Which key or button opens the mortar's map, and how close must you stand? Starting
    answer: stand within 2 steps of your team's mortar and press E. On a touch screen, a
    Mortar button shows while you stand there. Press E again, or Close, to shut the map
    without firing.
    **James: yes, the starting answer (5 December 2026).**
18. Can both teams' mortars be used by 2 players at once, or 1 at a time per mortar?
    Starting answer: each team has its own mortar, so both can fire at the same time.
    One character uses a mortar at a time. The 10-second load belongs to the mortar, so
    after anyone fires it, the whole team waits.
    **James: yes, the starting answer (5 December 2026).**
19. Does a shot fly through the air where everyone can see it, and how long does it
    take to land? Starting answer: yes. A big paint ball flies up in a high arc that
    everyone can see, and lands 3 seconds after it is fired. While it flies, a ring in
    the team colour, 6 steps across from the middle (the 30% splash), shows on the grass
    where it will land, so players can run.
    **James: yes, the starting answer (5 December 2026).** Changed in the play test the
    same day: no ring on the grass ("no warning"). The shot in the air stays.
24. Which AI player fires the mortar? Starting answer: the fifth soldier on each team
    is the mortar soldier. It stays at its mortar under both orders. When the mortar is
    loaded, it fires at the biggest group of enemies that its team can see: 3 or more
    enemies within 6 steps of one another. When there is no group, it guards its flag
    area from beside the mortar.
    **James: yes, the starting answer (5 December 2026).**
25. What does the mortar's map show? Starting answer: the field from above (the river,
    the bridge, the towers, the obstacles and both flag circles), your own team as dots,
    and only the enemies that you or a teammate can see now. The AI mortar soldier
    knows the same enemies, so both sides play fair.
    **James: yes, the starting answer (5 December 2026).**

**For James, before phase 17 (see 18.14):** Dad asked for game options on the start
screen, and asked James to choose the starting numbers. Each question has a starting
answer. The builder asks James first and writes his answers here.
26. How many of each role does a team have when the game first opens? Starting answer:
    the same as today, 10 a side: 1 squad leader, 4 riflemen, 0 sub-machine gunners,
    2 medics, 2 support gunners and 1 mortar soldier. (Dad's example was 1 squad
    leader, 3 riflemen, 1 sub-machine gunner and 1 medic.)
    **James: the starting answer, 10 a side as today (5 December 2026).**
27. Do both teams always have the same numbers, or can red and blue be set apart (for
    example, a smaller blue team to make it easier)? Starting answer: one set of
    numbers for both teams, so it stays fair.
    **James: yes, the starting answer (5 December 2026).**
28. Which role is the player? Starting answer: always a rifleman, as now. So red needs
    at least 1 rifleman. (The weapons box in phase 20 lets the player change guns.)
    **James: no. He picks his role, in a "Your role" row in the Game options panel
    (5 December 2026).** The role does what that role's AI player does, with these
    answers:
    - Squad leader: the O key switches red's order between Attack and Defend. On a
      touch screen, an Order button does the same.
    - Medic or support gunner: AI teammates come to the player for items and ask, the
      same as with an AI medic or support gunner. A medic player heals frozen
      teammates the same way as an AI medic.
    - Mortar soldier: when the player is away from the red mortar, one red AI rifleman
      goes to the mortar and fires it, the same as the AI mortar soldier. When the
      player comes back in reach, the rifleman goes back to his own job.
    - "Remember these options" saves the role too.
29. When the game first opens, is "Remember these options" ticked? Starting answer:
    no. Then trying a different team does not stick, unless you tick it.
    **James: ticked (5 December 2026).**
33. The mortar is very strong after the phase 16 play test (a 3-second load, and 100%
    within 6 steps). In the phase 16 review, 2 minutes of AI play froze red characters
    about 68 times (about 22 before the mortar) and blue about 35 (about 21). Blue's
    mortar fired about twice as often as red's, and blue made 2 captures to red's 0 in
    all 3 runs. Do you want to soften it? Starting answer: keep it as it is. You can
    change the load time in the settings panel (18.15) after phase 18.
    **James: keep it as it is (5 December 2026).**

**For James, before phase 21 (see 18.16):** Dad asked for an action replay, seen from
above. Each question has a starting answer. The builder asks James first and writes
his answers here.
30. When is the replay offered? Starting answer: when red wins, as Dad asked. The end
    screen gets a "Watch replay" button. Not after a loss or a tie.
31. Where does the camera look? Starting answer: from high above the middle of the
    field, so the whole field shows, and it stays still. Tap or click a character to
    follow it from above; tap or click the field to go back to the whole field.
32. What does the replay show? Starting answer: every character moving, freezing and
    getting paint on them, the flags, the paint splashes where paintballs hit, the
    grenade and mortar bursts, the score and the clock. Not every paintball in flight,
    so the replay stays small and fast.

**Answered by Dad, 5 December 2026 (see 18.14 and 18.15):**
6. "Respawn rate" means two settings: a new wait before anyone may respawn (starting
   value 0 seconds, as now), and how long a frozen AI player waits for a medic (20
   seconds, as now).
7. The settings panel holds: the fire rate of each gun, both respawn waits, the health
   lost per hit, the mortar load time, the game length, the captures to win, and the AI
   sight distance.
8. Game options come in phase 17 and the settings panel in phase 18. The weapons box
   moves to phase 20 (19 before answer 12), because it builds on the new roles.
9. The action replay (18.16) is phase 21, after the weapons box. The replay length is a
   setting in the settings panel (18.15).
10. Phase 16 merged before the iPad game and the iPad speed check, because the iPad was
    away. James does both at the start of phase 17, on the live site (5 December 2026).
11. James's mounted machine gun (his rules, section 13) is phase 22, after the replay.
    Its spot needs a change when it is planned: 6 steps in front of the flag pole is 1
    step from the ammo box (5 December 2026).
12. James asked for profiles (his rules, section 13, "Profiles"): a named favourite
    setup that saves the game options (18.14) and the settings (18.15), to pick again
    later. It needs the settings panel, so it cannot come before phase 18. Which phase
    builds it? (Asked in phase 17, 5 December 2026.)
    **Dad: phase 19, straight after the settings panel (10 December 2026).** The weapons
    box moves to phase 20, the replay to 21 and the mounted machine gun to 22. Phase
    numbers in answers 8, 9 and 11 above were updated to match.

**For Dad, before phase 14:**
5. Where is the best score saved? Starting answer: in the browser's local storage, the
   same way as the keys. Each browser keeps its own best score, so the iPad and the Mac
   have different ones.
   **Dad: yes, the starting answer is fine (3 December 2026).**

## 16. Ideas for later versions

James cut these from version 1. Do not build them now.

- Easy, medium and hard levels.
- Night time, with flashlights and night-vision goggles.
- Allies and independent teams, and more than 2 teams.
- Points to spend on upgrades, and items to find on the field.
- Food.
- Character selection.
- Moving with the mouse.
- More than one field.
- An app version for iPad, macOS, Windows and Ubuntu (Tauri).

## 17. Playing on an iPad (phase 12)

James wants to show the game on his iPad, which has no keyboard or mouse. The iPad is
an iPad Pro 9.7-inch from 2016 with iPadOS 16.7 (Safari 16.7) and 2 GB of memory. This
is still the web game, in Safari. It is not the app version in section 16.

### 17.1 Where the game lives

- GitHub Pages serves the built game at `https://nick2468.github.io/paintball-hero/`
  (Dad's decision, 2 December 2026).
- `.github/workflows/pages.yml` builds and publishes the game each time a pull request
  is merged into `main`. It runs the lint and the unit tests first.
- `vite.config.ts` uses `base: './'`, so the game works in a sub-folder.
- The built game must load in Safari 16.7. If it does not, set `build.target` in
  `vite.config.ts` to suit it.

### 17.2 Touch controls

- Use touch controls when the screen is a touch screen with no mouse, for example when
  `matchMedia('(pointer: coarse)')` is true. Keep the keys and mouse working as before.
- Use Pointer Events for touch, so one set of code handles fingers, and browser tests
  can send them. Several fingers must work at once: move and aim together.
- The layout James chose in phase 12: the starting layout, with medium buttons (see 15):

| Control | Where | What it does |
| --- | --- | --- |
| Move stick | Lower left. It appears where the left thumb touches down. | Drag to move, like W, A, X and D. |
| Aim | Drag anywhere on the right half that is not a button | Turns the view, like the mouse. |
| Shoot | Lower right, the biggest button | Hold to shoot, like F. |
| Grenade, Brush, Crouch, Jump, Ask | Small buttons above and beside Shoot | The same as G, B, C, S and Space twice. Two taps on Ask ask the giver in the aiming dot (James). |
| Pause | Top, next to the order | The same as P. |

- The buttons must not cover the HUD. Move the load circle if the move stick needs its
  place.
- On a touch screen, the start hint says "Tap Play to start" and shows no keys. Hide
  the Controls button (James, see 15).
- Adding `?touch` to the address forces touch controls on a computer, to try them with a
  mouse. A touch screen that also has a mouse or trackpad keeps the keys and mouse.
- The menus, the frozen screen and the end screen already use buttons. Taps must work
  on all of them.
- Stop the page from scrolling, zooming or selecting text while playing.
- Sound starts with the tap on Play, because Safari allows sound only after a tap.

### 17.3 Light graphics

- On a touch screen, use lighter graphics: smaller shadows and less screen sharpness
  (the values are in section 14). The Mac and the PC keep the full values.
- Aim for at least 30 frames a second on the iPad, with the AI playing. Check with
  `?fps` at the end of the address.
- If it is still slow, try turning off antialiasing on the iPad, or fewer shadows.

### 17.4 Home screen and offline

- Add a web app manifest and an icon, so James can add the game to his home screen
  (Share, then "Add to Home Screen"). It then opens full screen, with no Safari bars.
  Draw the icon from simple shapes, like the models.
- Add a small service worker, written by hand (no new package). Once the iPad has
  opened the game, it keeps a copy, so the game plays with no internet.
  - Try the network first, and use the saved copy when there is no network. Then a new
    version shows as soon as the iPad is online.
  - Use the saved copy too when the network is slow or answers with something that is
    not the game, such as a Wi-Fi sign-in page at a school or a cafe:
    - If the network has not answered within 3 seconds, use the saved copy.
    - Use a network answer only if it is a success (status 200), comes from the game's
      own site, and was not sent somewhere else (redirected). Otherwise use the saved
      copy.
  - Save every game file the first time it loads, so one visit online is enough.
  - Register it only in the built game, not on the dev server, so tests are not
    affected.
- The icon is a red flag on the grass with a blue paint splat, drawn in
  `src/offline/home-screen.ts`. `npm run icons` turns it into the PNG files an iPad needs,
  in `public/icons`. Run it after changing the icon, and commit the PNG files.

### 17.5 Testing on the iPad

- GitHub Pages shows only what is on `main`, so it cannot show a phase before Dad
  merges it.
- While building, test on the iPad over the home Wi-Fi. Run `npm run dev -- --host` on
  the Mac. Vite then prints a "Network" address, such as `http://192.168.1.20:5180`.
  Open that address in Safari on the iPad. The Mac and the iPad must be on the same
  Wi-Fi. If the Mac asks whether to allow incoming connections for `node`, allow them.
- The touch controls, the light graphics and the frame rate can all be tested this way.
- The home screen app and offline play need the real web address (`https`), so test
  them on GitHub Pages after the merge.

## 18. Changes after version 1 (phases 13 to 21)

James changed his rules after he played version 1. The changes are in
`docs/GAME-RULES.md`: each old answer has a "Change after version 1" note under it, and
section 13 there lists them all. This section turns them into exact numbers. The
questions are in section 15 (questions 8 to 33 for James, 5 to 11 for Dad).

Four older lines in `docs/GAME-RULES.md` still describe version 1 and have no note:
question 1 ("six members in a squad"), question 23 ("the other 2 soldiers"), the
1.5-minute wait in question 27 (it names the soldiers as givers), and the phase 11 note
("the ammo soldier gives 45"). Follow James's section 13 list, not those lines.

### 18.1 Speed comes first

- 20 characters replace 12 (James first chose 32, then 20; see 18.2). Each one is drawn, and each AI player looks for enemies and
  finds paths. The iPad ran at about 35 frames a second with 12. The goal is still at
  least 30 (17.3).
- Phase 13 starts by putting all the characters on the field and measuring with `?fps`,
  on the Mac and on the iPad, with the AI playing. Write the numbers in the pull request.
- If the iPad is below 30, make the game faster without changing how it plays. For
  example: share shapes and colours (geometry and materials) between characters, join
  each character's parts into fewer pieces, spread the AI players' thinking over
  several frames, or let fewer things cast shadows.
- If it is still below 30, stop and ask Dad. Fewer characters on the iPad would change
  the game, so that is James's decision too.

### 18.2 Bigger teams (phase 13)

| Role | Count on each team | Gives |
| --- | --- | --- |
| Squad leader | 1 | Nothing. Gives orders. |
| Soldier | 5 | Nothing |
| Medic | 2 | Brushes, up to 3. Heals frozen teammates. |
| Support gunner | 2 | 90 paintballs (question 14) |

James first chose 16 a side (1, 9, 2, 4). In the phase 13 speed test there was too much
paint flying, so he chose 10 a side (1, 5, 2, 2) and rifles for the soldiers. He also
made grenades take less health: 20% from 0 to 3 steps away, and 10% from over 3 to 5
steps away. This replaces 35% and 25% in 5.4 and section 14.

- Red has the player and 9 AI players. Blue has 10 AI players. The player is one of
  the 5 red soldiers.
- The grenade soldier, the ammo soldier and the third soldier go away. All 5 soldiers
  are the same, and none gives items. The givers are the medics and the support
  gunners. The giver rules in 7.2 stay the same: the 1.5-minute wait is for each pair
  of character and giver.
- Soldiers carry the rifle instead of the sub-machine gun, the player too (James, phase
  13: there was too much paint flying). This replaces the soldier's gun
  in 3.1, 5.1 and 10. Other guns, speeds and models stay the same for each role.
- At the start, each team stands in a group around its normal spawn point, about 2
  steps apart. Nobody starts inside a flag circle, an obstacle or another character.
  The player stands on the spawn point itself, as now.
- Under each order, the jobs in 11.2 stay the same, with these changes for more
  players: under Defend, all the soldiers defend and none go for the enemy flag (question 12),
  and under Attack, 1 medic follows the attackers and the other stays in the flag area
  (question 13).
- The victory dance (10.5) fits all 10 red characters around the flag pole without
  overlapping. Starting value: a ring 4 steps from the pole.
- Character names in the code and the test hooks change with the jobs. Update the
  browser tests to find the player by the new name.

### 18.3 The grenade box (phase 13)

- Each team has 1 grenade box in its flag area, 5 steps from the flag pole, to the
  north (question 9). It is built from simple shapes, like the ammo box: a crate in the
  team colour with a grenade picture on it.
- A character who walks within 2 steps of their own team's grenade box gets grenades
  up to 3 at once. There is no wait time, the same as the ammo box (7.3).
- The grenade box gives grenades only. The ammo box still gives paintballs only.
- AI players with 0 grenades go to their grenade box (question 10), the same way they
  go to the ammo box with fewer than 10 paintballs (11.5).
- Keep obstacles out of the grenade box's reach, as for the ammo box.

### 18.4 Everyone takes 50 hits (phase 14)

- One paintball hit takes 2% health from every character: the player and every AI
  player on both teams. This replaces 10% for the AI in 3.3 and 5.3.
- Grenades take 20% or 10% (James, phase 13; see 18.2).
- AI players now take 5 times as many hits to freeze, so games may freeze fewer
  characters. James watches this in the play test.

### 18.5 AI sight (phase 14)

- An AI player can see 25 steps (it was 15). The 120-degree view, bushes and obstacles
  work as before (11.3).

### 18.6 Less gravity (phase 14)

- The phase 14 play test started at half gravity (4.9, it was 9.8) for everything.
  James found jumps too floaty, and wanted paintballs to drop almost not at all. So
  there are now two gravities:
  - Jumps: 6.5 steps per second per second (two thirds of 9.8).
  - Paintballs: 0.5 steps per second per second. A paintball shot level from eye
    height flies about 100 steps before it reaches the ground.
  - Grenades: 9.8 steps per second per second, the same as before phase 14. James
    tried a slow float at 0.5 and liked grenades better as they were (3 December 2026).
- A grenade lands up to 15 steps away. The throw speed is worked out from gravity.
- The AI aims a little higher for the drop of a paintball, using the paintball gravity.
- The jump height is its own value (question 8). James: 1.3 steps, the same as now, under
  the height of a bush, so 4.6 and 7.6 stay true: nobody can jump over a bush.
- James tunes gravity and the jump height in the play test. Both are in
  `src/settings.ts`.

### 18.7 Blue attacks more (phase 14)

- Blue's squad leader orders Defend only when blue is more than 15 points behind
  (question 11). Otherwise blue attacks. Red's squad leader keeps the rule in 11.1.
- The order check stays every 5 seconds for both teams.

### 18.8 Best score (phase 14)

- The game remembers the most points red has had at the end of a game. Only a game that
  reaches the end screen counts. Quitting from the pause screen does not.
- Save it in the browser's local storage, like the keys (Dad's question 5).
- Show it only on the end screen (James, question 15). When red beats it, the end screen
  says "New best score!".
- The first game ever sets the first best score, but does not say "New best score!",
  because there was nothing to beat (James, play test, 3 December 2026).
- The test hooks get a way to clear the best score, so browser tests start the same
  each time.

### 18.9 New tuning values

These go in `src/settings.ts`. They replace the matching rows in section 14.

| Value | Number | Set by |
| --- | --- | --- |
| Team size | 10: 1 squad leader, 5 soldiers, 2 medics, 2 support gunners | James |
| Health lost per paintball hit | 2%, for every character | James |
| AI sight distance | 25 steps | James |
| Gravity for jumps | 6.5 steps per second per second (two thirds of 9.8) | James (play test) |
| Gravity for paintballs | 0.5 steps per second per second | James (play test) |
| Gravity for grenades | 9.8 steps per second per second (as before phase 14) | James (play test) |
| Jump height | 1.3 steps | James (question 8) |
| Grenade box: distance from the flag pole, and reach | 5 steps to the north, 2 steps | Starting value (question 9) |
| Soldiers who still attack under Defend | 0 of 5 | James (question 12) |
| Blue defends only when behind by more than | 15 points | James (question 11) |
| Victory dance ring | 4 steps from the flag pole | Starting value |
| Grenade loss, 0 to 3 steps, and over 3 to 5 steps | 20% and 10% | James (phase 13) |

### 18.10 AI players do not paint their teammates (phase 15)

- In the phase 14 review, 2 minutes of AI play (the seeded play in the unit tests) fired
  about 3,800 paintballs. About 800 hit a teammate, and 59 characters froze. Each
  teammate hit moves 5 points to the other team (8), so the points swing by up to 40 in
  one second.
- Starting answer (question 20): an AI player does not shoot while a teammate is in the
  way. "In the way" means a paintball fired now would reach that teammate before the
  target. The AI player waits, and shoots as soon as the way is clear.
- The rule in 5.3 and 8 stays: a paintball that hits a teammate costs 5 points. The
  player can still do it by mistake, and a paintball can still drift into a teammate
  through the gun's spread.
- Goal: fewer than 50 teammate hits in the same 2 minutes of seeded AI play. Write the
  counts before and after in the pull request.

### 18.11 The best score counts points won (phase 15)

- Points only move between the teams (8), so red's points at the end of a game can never
  be more than 50. A best score of 50 can never be beaten.
- Starting answer (question 21): the best score counts every point red wins during the
  game: from freezes, captures, enemy paint on their own teammates, and enemy respawns.
  Points red loses are not taken away.
- Each counts in full (James, question 23, phase 16): a freeze always adds 10, a capture
  15, and enemy teammate paint and enemy respawns 5 each, even when the enemy has fewer
  points left. The points on the scoreboard still move as in 8.
- The end screen shows "Points won this game: 150" above "Best score: 180". The rest of
  18.8 stays: only games that reach the end screen count, and the first game ever does
  not say "New best score!".
- Save the new best score under a new name in local storage, so a best score saved the
  old way is ignored.
- The game state keeps the running total of points red won, in plain TypeScript, apart
  from the drawing (`AGENTS.md`, section 5).

### 18.12 Clean-up (Dad, phase 15)

- Move these numbers into `src/settings.ts`: how long a paintball can fly (4 seconds),
  how far outside the field it can go (10 steps), both in `src/combat/paintballs.ts`,
  and the grenade lob (25 degrees) in `src/combat/grenades.ts`.
- Remove the sub-machine gun. Nobody has carried it since phase 13 (18.2). Remove it
  from `src/settings.ts` and `src/characters/guns.ts`. Change the tests that use it to
  use the machine gun. Fix the comments that still name it, such as the first line of
  `src/characters/viewmodel.ts`. The sub-machine gun rows in 3.1 and 5.1 and the
  mockups describe version 1; leave them.
- **Not done in phase 15 (James, 4 December 2026):** James's new weapons box holds
  every weapon, the sub-machine gun too (his rules, "The weapons box"). He wants to keep
  it for the box. **Dad: keep it for the weapons box (5 December 2026).**
- **Dad (5 December 2026):** `aimHeight` (1.2 steps, where an AI player aims on a
  target's body) in `src/ai/brain.ts` moves into `src/settings.ts` in phase 16.

### 18.13 The paint mortar (phase 16)

James's rules are in `docs/GAME-RULES.md`, section 13 ("The mortar"). The starting
answers to questions 16 to 19, 24 and 25 are below. If James answers differently, the
builder changes this section to match.

**Where it stands and how it looks**

- Each team has 1 mortar, 4 steps behind its flag pole (away from No Man's Land) and 6
  steps to the south: red at (20, 41), blue at (100, 41). That is outside the flag
  circle, and clear of the spawn point, the start group (18.2), the ammo box and the
  grenade box.
- It is built from simple shapes: a short, wide tube in the team colour, tilted up, on a
  dark base plate. It is solid, like an obstacle (4.6). Keep other obstacles out of its
  reach.

**Firing it**

- A character within 2 steps of their own team's mortar can use it (question 17). The
  player presses E (a new key in 12.1, and it can be changed in 12.2). On a touch
  screen, a Mortar button shows while the player is in reach.
- The map opens on the left side of the screen, standing up tall, with red's end at the
  bottom and blue's at the top. The game still shows on the right, so the player can
  watch the shot fly (James, play test, 5 December 2026; question 25 had it over the
  middle of the view). The player clicks or taps a spot on the
  field, and the mortar fires at it. The map stays open after firing, and counts down
  the load, so the player can fire again when it has loaded (James, play test, 5
  December 2026). E again, or the Close button, shuts the map.
- While the map is open, the game keeps running, and the player stands still. The mouse
  is free to click the map. When the map shuts, the player clicks the view to lock the
  mouse again, as after pausing (12.1).
- The mortar reaches anywhere on the field.
- After it fires, it takes 3 seconds to load again (James, play test, 5 December 2026;
  it was 10). Only one character uses a mortar at
  a time (question 18).
- Nobody can use the mortar while frozen, carrying a flag or using a brush, the same as
  grenades (5.4).

**The shot**

- The shot flies in a high arc that everyone can see, and lands 3 seconds after it is
  fired, exactly on the spot that was picked (question 19).
- No ring shows on the grass where it will land (James, play test, 5 December 2026: "no
  warning"). The "Red mortar!" or "Blue mortar!" message, the shot in the air and the
  thump stay.
- It lands with a splash of paint twice the size of a grenade's. Enemies 0 to 6 steps
  away lose 100% health, so they freeze. Enemies over 6 and up to 10 steps away lose
  50%. Enemies more than 10 steps away are not hurt. (James, play test, 5 December
  2026; it was 30% and 15%.)
- It never hurts teammates and never costs points (question 16). Freezes from it move
  points as usual (8).
- Use the grenade's burst code for the splash, with the mortar's ring sizes and health
  losses. Do not write a second copy (`AGENTS.md`, section 5).

**The map**

- The map shows the field from above, drawn from the same layout the 3D field uses
  (`src/field/layout.ts`), so the two always match: the area borders, the river, the
  bridge, the towers, the obstacles and both flag circles.
- It shows your own team as dots in the team colour, with the player's dot larger.
- It shows only the enemies that you or a teammate can see now (11.3). The AI mortar
  soldier knows the same enemies.
- It shows whether the mortar is loaded, or how many seconds are left.
- Draw it with plain HTML and a 2D canvas or SVG, not with Three.js.

**AI players (question 24)**

- The fifth soldier on each team is the mortar soldier. It stays at its mortar under
  both orders. This replaces its job in 11.2 and 18.2.
- When the mortar is loaded, the mortar soldier fires at the middle of the biggest
  group its team can see: 3 or more enemies within 6 steps of one another. Use the same
  group search as the grenade (11.3).
- When there is no group, it guards its flag area from beside the mortar, and shoots
  enemies it sees.
- If the mortar soldier is frozen, nobody else fires the mortar until it comes back.
- **Sending the mortar soldier into the fight (James, play test, 5 December 2026).** The
  player aims at the red mortar soldier and presses Space twice (the same as asking a
  giver, 7.2). The mortar soldier leaves the mortar and does a soldier's job: he
  attacks under Attack and guards the flag area under Defend, like the other soldiers.
  The message "Mortar soldier joins the fight!" shows.
- Only the player can send him, and only the red mortar soldier. The AI players never
  send him, and the blue mortar soldier always stays.
- While he is away, no AI player fires the red mortar. The player still can.
- Once he is frozen, he goes back to his job at the mortar when he comes back.

**Sound and messages**

- A deep thump when the mortar fires. The landing uses the grenade burst sound,
  louder.
- New messages (10.3): "Mortar loading [seconds]s" when the player presses E before it
  has loaded, and "Red mortar!" or "Blue mortar!" when an enemy mortar fires.

**New tuning values**

| Value | Number | Set by |
| --- | --- | --- |
| Mortar: from the flag pole | 4 steps back, 6 steps to the south | Starting value |
| Mortar: reach to use it | 2 steps | Starting value (question 17) |
| Mortar: load time | 3 seconds | James (play test; it was 10) |
| Mortar: flight time | 3 seconds | Starting value (question 19) |
| Mortar: health loss, 0 to 6 steps, and over 6 to 10 steps | 100% and 50% | James (play test; it was 30% and 15%) |
| Mortar: AI group | 3 enemies within 6 steps of one another | Starting value (question 24) |
| Mortar key | E | Starting value (question 17) |

### 18.14 Game options on the start screen (Dad, phase 17)

Dad asked for game options: the makeup of each team, chosen before each game. James
chooses the starting numbers (questions 26 to 29). If James answers differently, the
builder changes this section to match.

**The roles**

- A team is made of these roles. The guns and jobs come from 11.2, 18.2 and 18.13.

| Role | Gun | Gives | Job (11.2) | Starting number (question 26) | Fewest | Most |
| --- | --- | --- | --- | --- | --- | --- |
| Squad leader | Pistol | Nothing. Gives orders. | Squad leader | 1 | 1 | 1 |
| Rifleman | Rifle | Nothing | Soldier | 4 | 1 | 9 |
| Sub-machine gunner | Sub-machine gun | Nothing | Soldier | 0 | 0 | 9 |
| Medic | Rifle | Brushes | Medic | 2 | 0 | 4 |
| Support gunner | Machine gun | 90 paintballs | Support gunner | 2 | 0 | 4 |
| Mortar soldier | Rifle | Nothing | Mortar soldier (18.13) | 1 | 0 | 1 |

- "Soldier" in 11.2 and 18.2 now means riflemen and sub-machine gunners together.
  Their jobs are the same. In phase 16 the mortar soldier was the fifth soldier; now it
  is its own role, and a team with 0 mortar soldiers never fires its mortar.
- A team has 2 to 10 characters. The most is 10, so the game stays fast enough on the
  iPad (18.1). The "Most" column is a starting value; the total limit wins.
- The player picks their role on the red team (question 28, James). The starting role
  is rifleman. The team always has at least 1 of the player's role: the number for
  that role cannot go below 1, and a role that would make the team bigger than 10
  cannot be picked. Red's first character of the player's role is the player, and
  stands on the spawn point.
- The player as squad leader gives red's orders with the O key (a new key in 12.1, and
  it can be changed in 12.2), or an Order button on a touch screen. The game does not
  change red's order by itself then. Blue's squad leader is always the AI.
- The player as mortar soldier: when the player is out of reach of the red mortar,
  red's first AI rifleman goes to the mortar and fires it as the mortar soldier does
  (18.13). When the player is back in reach, the rifleman goes back to his job.
- Both teams use the same numbers (question 27).
- With 0 medics, nobody heals frozen characters, so they wait for the respawn rules
  (6). With 0 support gunners, the ammo box is the only place for paintballs.

**The options panel**

- The start screen gets a "Game options" button. It opens a panel over the start
  screen with one row for each role: the role name, a minus button, the number, and a
  plus button. The panel shows the team total, and greys out a button that would break
  a limit.
- The buttons are big enough to tap on the iPad (17.2), and the panel shows on touch
  screens too.
- A "Your role" row: the player's role, with buttons to pick the one before or after.
- A "Remember these options" tick box (question 29). It starts ticked (James). Ticked:
  the options, and the player's role, are saved in local storage and come back the next
  time the game opens. Not ticked: the next time the game opens, the starting numbers
  and the rifleman role come back. The tick box itself is saved.
- A "Back" button closes the panel. The options apply when Play is pressed. "Play
  again" on the end screen uses the same options.
- The start group (18.2) and the victory dance ring (18.2) work for any team size from
  2 to 10.

**In the code**

- `src/settings.ts` keeps the starting numbers and the limits. It is still the only
  home for them (`AGENTS.md`, section 5).
- The chosen team makeup is passed into the new game (for example `newGame(options)`).
  Game logic never reads local storage. Saving and loading go through `src/storage.ts`.
- A saved value that is broken or outside the limits is ignored, and the starting
  number is used.
- The test hooks can set the team makeup, so browser tests can play small teams.

### 18.15 The settings panel (Dad, phase 18)

Dad asked for a settings panel for the numbers that tune every game (questions 6 and
7). Unlike the game options, the settings are always saved, game to game.

**The settings**

| Setting | Shown as | Starting value (today's) | Fewest | Most |
| --- | --- | --- | --- | --- |
| Pistol fire rate | shots a minute | 180 | 30 | 1200 |
| Sub-machine gun fire rate | shots a minute | 480 | 30 | 1200 |
| Rifle fire rate | shots a minute | 90 | 30 | 1200 |
| Machine gun fire rate | shots a minute | 600 | 30 | 1200 |
| Mortar load time | seconds | 3 | 2 | 60 |
| Respawn wait (new) | seconds | 0 | 0 | 60 |
| AI wait for a medic | seconds | 20 | 0 | 120 |
| Health lost per paintball hit | % | 2 | 1 | 50 |
| Game length | minutes | 60 | 5 | 120 |
| Captures to win | captures | 3 | 1 | 10 |
| AI sight distance | steps | 25 | 10 | 60 |

- The starting values are today's values from `src/settings.ts`. The fewest and most are
  starting values.
- Fire rate is shots a minute: the code's shots a second times 60. For the pistol and
  the rifle, which fire one shot for each tap, it is the fastest they can fire.
- The respawn wait is new. After a character freezes, nobody can respawn them until the
  wait is over. The frozen screen's Respawn button shows "Respawn in 5s" and works when
  it reaches 0. An AI player respawns after its medic wait, but never before the
  respawn wait. A medic can still heal at any time.
- The settings apply to both teams, the player and the AI players.

**The panel**

- The start screen gets a "Settings" button. It opens a panel with one row for each
  setting: the name, a minus button, the number with its unit, and a plus button. The
  steps are sensible for each setting (for example 10 shots a minute, 1 second, 5
  minutes).
- A "Restore defaults" button puts every setting back to its starting value.
- The settings are saved in local storage as soon as they change, and apply from the
  next game that starts. A game in progress does not change.
- A "Back" button closes the panel. It works with taps on the iPad.

**In the code**

- `src/settings.ts` keeps the starting values and the limits. The chosen values are
  passed into the new game with the game options (18.14). Game logic never reads local
  storage.
- A saved value that is broken or outside the limits is ignored, and the starting value
  is used.
- Use one shared way to draw a row with minus and plus buttons, for both panels. Use
  one shared way to load, check and save a set of numbers, for both panels.

### 18.16 The action replay (Dad, phase 21)

Dad asked for an action replay: the last few minutes of the game, played again from
above, offered at victory. James chooses the details (questions 30 to 32). If James
answers differently, the builder changes this section to match.

**When it shows**

- When red wins, the end screen gets a "Watch replay" button (question 30). It plays the
  last part of the game, up to the moment it ended.
- If the game was shorter than the replay length, the replay starts at the beginning.
- The victory music stops while the replay plays. Closing the replay goes back to the
  end screen, and the music plays again.

**Recording**

- While a game is playing, the game saves a snapshot 10 times a second: each
  character's position, height, facing, crouching, health and frozen state, where each
  flag is, the score, the captures and the clock. Time on the pause screen is not
  recorded.
- It also saves what happened, with the time: paint splashes (on the ground and on
  characters), paint cleaned off (brushes, healing, respawning), freezes, grenade and
  mortar bursts, and flags taken, dropped and captured (question 32). The paint on each
  character comes from these, not from the snapshots.
- It keeps only the last part of the game, as long as the replay length setting. Older
  snapshots are dropped as new ones come in, so memory stays the same size however long
  the game is. Keep the snapshot numbers in typed arrays (such as `Float32Array`): with
  20 characters and 10 minutes, that is about 4 MB.
- Do not record paintballs in flight. Do not re-run the game from key presses: each
  frame lasts a different time, so a re-run would drift from what really happened.
- Recording is plain TypeScript with no drawing (`AGENTS.md`, section 5), so it can be
  tested. Nothing in the game rules changes because of it.

**Playing it back**

- The replay uses the same field and character models as the game. Do not build a
  second copy of any model.
- The camera looks down from high above the middle of the field, and the whole field
  shows (question 31). Tap or click a character to follow it from above. Tap or click
  the field to go back to the whole field.
- Characters move smoothly between snapshots: their position and facing are blended
  from the snapshot before to the snapshot after.
- Paint splashes, bursts and the frozen look show at the right times.
- A strip at the top shows "REPLAY", the score and the clock as they were.
- The controls along the bottom: play or pause, the speed (1x, 2x, 4x), a time bar to
  jump to any moment, and Close. They work with taps on the iPad. On a computer, Space
  plays or pauses and Esc closes.
- When the replay reaches the end, it stops on the last moment. Play starts it again
  from the beginning.

**The setting**

- A new row in the settings panel (18.15):

| Setting | Shown as | Starting value | Fewest | Most |
| --- | --- | --- | --- | --- |
| Replay length | minutes | 2 | 1 | 10 |

- The snapshot rate (10 a second) is a value in `src/settings.ts`, not in the panel.

**Speed**

- The replay shows all 20 characters and the whole field at once. It must still draw at
  least 30 frames a second on the iPad (18.1). If it does not, use the light graphics
  (17.3) for the replay first, then stop and ask Dad.
