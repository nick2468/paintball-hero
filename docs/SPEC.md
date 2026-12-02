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

### Words used in this document

| Word | Meaning |
| --- | --- |
| Player | The one real person who plays the game. The player is always a soldier on the red team. |
| AI player | A character that the computer controls. ("AI" means artificial intelligence.) |
| Character | Any player or AI player. |
| Teammate | A character on the same team. |
| Enemy | A character on the other team. |
| Giver | A character who gives items: the grenade soldier, the ammo soldier, the medic and the support gunner. |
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
