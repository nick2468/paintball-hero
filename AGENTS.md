# AGENTS.md - Read this first

This file is for every Claude session that builds Paintball Hero (a **builder**). Read
all of it before you write any code.

## 1. The goal

Paintball Hero is a 3D, first-person capture-the-flag game that runs in a web browser.
You build and test it on Dad's Windows PC or James's Mac. GitHub Pages also serves the
built game, so it plays on James's iPad too (SPEC 17). It is for young players. Nobody dies and nothing is violent: paint
makes characters freeze, and brushes clean the paint off.

James (age 12) designed the game. Dad checks the work.

## 2. The documents

| Document | What it is | Who decides |
| --- | --- | --- |
| `docs/GAME-RULES.md` | James's rules | How the game plays |
| `docs/SPEC.md` | The full specification, with exact numbers | Built from the rules and the brief |
| `docs/PLAN.md` | The build plan, in phases | What you build in each session |
| `docs/paintball-hero-brief.txt` | Dad's brief | Technology, code quality, process |
| `docs/mockups/*.svg`, `docs/field-map.jpeg`, `docs/paintball-hero.pdf` | Pictures | How the game looks |

If the rules and the brief disagree about gameplay, the rules win.

## 3. Ground rules

1. **Do one phase per pull request.** Open `docs/PLAN.md`, find the first phase that is
   not done, and do only that phase. You may stay in the same session for the next
   phase (Dad's decision). Before you start it, switch to `main` and get the latest
   copy, so you build on what was merged.
2. **Work on a branch.** Name it `build/phase-N-short-name`. Never work on `main`.
3. **Open a pull request. Never merge.** `main` is protected. Dad merges.
4. **Never put personal details about James or the family in any file.** No full
   names, emails, school or address. Call James "James" only. The one exception is
   the copyright holder in `LICENSE`, which Dad chose.
5. **Do not guess.** If the spec does not answer a question, stop and ask. Ask James
   about gameplay. Ask Dad about technical matters. Add each answer to the spec in the
   same pull request.
6. **Do not change the gameplay** in `docs/GAME-RULES.md`. Only James changes it.
7. **Tick the boxes** in `docs/PLAN.md` for the tasks you finish, in the same pull
   request.
8. **Write clearly.** Code comments and documents use short sentences and everyday
   words. Use Australian spelling (colour, behaviour). Do not use em dashes.

## 4. Technology

Dad approved this stack on 30 November 2026. Use Node.js 24 (the current long-term
support version) or later. Node.js 20 is past its end of life. Set `"engines": {
"node": ">=24" }` in `package.json`.

Other decisions Dad approved:
- Save changed keys in the browser's local storage.
- No Tauri work in version 1. Avoid browser-only shortcuts where it is easy, so that
  a Tauri app can come later.
- Builder branches are named `build/phase-N-short-name`, one phase per pull request.

| Part | Use | Why |
| --- | --- | --- |
| Language | TypeScript (strict mode) | Types catch mistakes early and make the code easier to read. |
| 3D | Three.js | A widely used, well-documented library for 3D in the browser. |
| Build tool | Vite | Fast local server. Works with Tauri later. |
| Unit tests | Vitest | Fast, and works with Vite and TypeScript. |
| Browser tests | Playwright | Starts a real browser to check that the game loads and plays. |
| Code style | ESLint and Prettier | One style for all code, checked by a tool. |
| Package manager | npm | Comes with Node.js. Nothing extra to install. |

Do not use these, unless Dad agrees:
- A game engine such as Unity, Unreal or Godot. They are large, and they are hard to
  review as plain code.
- A physics engine. Version 1 needs only simple collisions: boxes, circles and rays.
  Write these once, in one module.
- A user-interface framework such as React. The menus are simple. Use plain HTML and
  CSS on top of the 3D view.
- Model files from the internet. Build every model from simple Three.js shapes in
  code, so that the look stays the same and nothing has an unknown licence.

### Commands

These commands must work at the end of phase 1 and after every later phase:

| Command | What it does |
| --- | --- |
| `npm install` | Installs the packages. |
| `npm run dev` | Starts the game at `http://localhost:5180`. |
| `npm run build` | Makes the finished files in `dist/`. |
| `npm test` | Runs the unit tests. |
| `npm run test:e2e` | Runs the browser tests. The first time on a computer, run `npx playwright install chromium` to download the test browser (Dad's decision: a README step, not a `postinstall` script). |
| `npm run lint` | Checks the code style. |

## 5. Code quality

These rules come from Dad's brief. They apply from the first line of code.

- **Good practice from the start.** Do not leave clean-up for later.
- **One implementation per algorithm.** For example, there is one collision module,
  one path-finding module and one timer module.
- **Never fork a second copy of a technique.** If you need it again, use the first one.
- **Give a repeated snippet one home the moment it appears twice.** Move it into a
  shared function at once.
- **One settings file.** Every tuning number, key and colour from `docs/SPEC.md`
  sections 12 and 14 lives in `src/settings.ts`. No other file has these numbers.
- **Keep game logic apart from drawing.** Rules (points, flags, health, timers) live
  in plain TypeScript with no Three.js. This makes them easy to test.
- **Test as you build.** Every rule gets a unit test. Every phase ends with all tests
  passing.
- **Small files.** Aim for files under 300 lines, with one clear job each.
- **Name things after the spec.** Use the same words as `docs/SPEC.md` (giver, frozen,
  flag circle, load).

## 6. Ending a phase

Before you open the pull request:

1. Run `npm run lint`, `npm test` and `npm run test:e2e`. All must pass.
2. Do a **reuse and duplication review** of the new code:
   - Look for code that does the same job twice. Merge it into one place.
   - Look for numbers outside `src/settings.ts`. Move them in.
   - Look for code that could use an existing shared module. Change it to use it.
3. Fix what you find before you commit. Say what you found and fixed in the pull
   request.
4. Tick the finished tasks in `docs/PLAN.md`.
5. Open the pull request. Name it "Phase N: short name". List what you built, the
   test results, the review findings, and any questions for James or Dad.

After that, the orchestrator session reviews the pull request and may ask for changes.
