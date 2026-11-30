# Mission 2 - Write the spec

**For James and Claude on the Mac.** James starts this mission by telling Claude:
"Follow `docs/missions/02-write-the-spec.md`."

The rest of this file is written for Claude.

---

## Your role

You are the **orchestrator** for Paintball Hero. The orchestrator plans the game and
checks each part as it is built. It does not write game code. Other Claude sessions
(the **builders**) will write the code later, one phase at a time, from the documents
you write in this mission.

James is driving this session. Dad (Nick) checks the result in a pull request.

## Read these first

1. `docs/paintball-hero-brief.txt` - Dad's brief: the idea, the user experience, the
   technology and the code-quality rules.
2. `docs/GAME-RULES.md` - James's answers to 49 questions, plus his own rules.
3. `docs/paintball-hero.pdf` - James's first sketches: obstacles, base, characters and
   the screen.
4. `docs/field-map.jpeg` and `docs/mockups/*.svg` - the field drawing and the example
   pictures.

## Which document wins

- **`docs/GAME-RULES.md` decides how the game plays.** Where it disagrees with the
  brief, the rules win.
- **The brief decides the technology, the code quality, the process and the
  documents.**

James cut several features from the brief for version 1:
- only one level (normal), not easy, medium and hard
- daytime only, so no flashlight and no night vision
- two teams only (red: James plus 5 AI players; blue: 6 AI players), so no allies or
  independent teams
- no points to spend and no upgrades
- no food, because brushes heal instead
- no character selection, because the player is always a soldier

Do not build these. List them in the spec under "Ideas for later versions".

## Step 1 - Make a branch

Switch to `main`, pull the latest copy, then make a branch called `james/spec`.

## Step 2 - Ask the open questions

Ask the questions BEFORE you write the spec. There are two kinds.

**Questions for James** are about how the game plays. Ask James. Ask 2 or 3 at a time,
in short, easy sentences. Never invent a rule for him. These are known to be open:

1. When does a team lose 15 points: when its flag is **picked up**, or when the flag
   is **carried back** to the other team's base? (Questions 10 and 32 could count it
   twice.)
2. Can a team's points go below zero?
3. A dropped flag: must a player still wait 10 seconds in a circle to pick it up? If
   a player touches their **own** dropped flag, does it go straight back home?
4. A bush hides you until you fire. How many seconds after you fire do you stay
   visible?
5. A grenade takes 35% health "right next to it" and 25% "close to it". About how
   many steps away is each?
6. How often can you ask the same character for ammo or grenades? (Brushes are every
   1.5 minutes.)
7. Do the AI players use brushes too?
8. Controls: you aim with the mouse, right? Can the left mouse button shoot too? The
   brief asked for the mouse as another way to play. Should players be able to change
   the keys?
9. Is 1 hour the right time limit, or should a game be shorter?
10. The field has a river with one bridge and 4 towers. Can players swim or cross the
    river anywhere else? Can AI players climb the towers?

Add any other gameplay gap you find while you read.

**Questions for Dad** are technical: the technology stack, the tests, the code
rules, and the later Tauri app (an app version for iPad, macOS, Windows and Ubuntu).
Do not ask James these. If Dad is nearby, James can fetch him. If not, list them in
the pull request under **Questions for Dad** and use your recommended answer in the
documents until Dad replies.

## Step 3 - Recommend a technology stack

The game runs in a web browser, served from this computer. A Tauri app may come
later. Recommend one stack, with a short reason, and say what you would not use and
why. This is a Question for Dad.

## Step 4 - Write the documents

Write these four files:

1. **`AGENTS.md`** (at the top of the repo). Every builder session reads it first. It
   gives the goal, the ground rules and the code-quality rules from the brief. It
   must include these rules:
   - Work on a branch and open a pull request. Never merge. `main` is protected.
   - Never put personal details in any file: no full names, emails, school or
     address.
   - Ask James (gameplay) or Dad (technical) when the spec does not answer a
     question. Do not guess.
2. **`docs/SPEC.md`** - the full specification. The builders will be a less powerful
   model, so give exact detail: numbers, sizes, timings, keys, colours and screen
   layout. Leave few decisions to the builder. End with "Open questions" (anything
   not yet answered) and "Ideas for later versions".
3. **`docs/PLAN.md`** - the build plan in phases. Each phase is small enough for one
   builder session. It has a checkbox for each task, a test to prove it works, and
   it ends with the reuse and duplication review that the brief asks for.
4. **`README.md`** (at the top of the repo) - the front page: what the game is, who
   made it, how to run it, and the licence (MIT). Use "James" only, never his full
   name.

## Writing style

The brief asks for Simplified Technical English with no jargon:
- Lead with the point. Use short sentences, one idea each.
- Use the active voice and everyday words.
- Use one name for one thing.
- Explain each technical term the first time you use it.
- Use Australian spelling (colour, behaviour).
- Do not use em dashes. Use a plain hyphen or a new sentence.

## Step 5 - Open the pull request

1. Commit the work in small steps, with clear messages.
2. Push the branch.
3. Open a pull request called "Spec, plan and AGENTS.md". In the description, list
   the **Questions for Dad**, and which recommended answer you used for each.
4. Do not merge it. Dad reads it and merges it.

## Done means

- The four documents are on the pull request.
- Every open question is answered, or listed under "Open questions" in the spec.
- The pull request lists the Questions for Dad.
- No game code is written.
