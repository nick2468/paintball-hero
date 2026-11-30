# Setting up the Mac for Paintball Hero

This guide sets up James's account on the Mac so he can work on Paintball Hero with
Claude, and send his changes to GitHub for Dad to check.

It takes about 30 minutes. Do it together. James's account is an admin account, so
when an installer asks for a password, James types his own Mac password.

## How the work flows

Nick works on the Windows PC. James works on the Mac. GitHub holds the shared copy.

1. Before James starts a task, he gets the latest copy from GitHub ("pull").
2. James makes a **branch**. A branch is a separate line of work, so his changes do
   not mix with Dad's until Dad checks them.
3. James saves his work as **commits** and sends the branch to GitHub ("push").
4. James opens a **pull request**. This asks Dad to check the work and add it to
   `main`, the main copy.
5. Dad reads it on GitHub and merges it.

Claude can do each of these steps for James when he asks. The aim is that James
knows what each step does.

---

## Part A - On GitHub (Dad, about 5 minutes)

James is under 13, so he cannot have his own GitHub account yet. He works through
Dad's account, with a **token**. A token is a password for programs. This token can
only reach the paintball-hero repo, not Dad's other repos.

1. Sign in to github.com as `nick2468`.
2. Go to **Settings > Developer settings > Personal access tokens > Fine-grained
   tokens**, then click **Generate new token**.
3. Set these values:
   - **Token name:** `paintball-hero - James's Mac`
   - **Expiration:** up to one year. Put a reminder in your calendar.
   - **Resource owner:** `nick2468`
   - **Repository access:** **Only select repositories**, then choose
     `paintball-hero`
   - **Permissions > Repository permissions:**
     - **Contents:** Read and write
     - **Pull requests:** Read and write
     - **Metadata:** Read-only (GitHub sets this for you)
4. Click **Generate token**. Copy the token and keep it ready for Part B, step 5.
   GitHub shows it only once. Do not save it in a file or send it in a message.

If the token is lost or expires, delete it on the same page and make a new one.

---

## Part B - On the Mac, signed in as James

Open **Terminal**: press Cmd + Space, type `Terminal`, then press Return. Type or
paste each command, then press Return.

### 1. Install the Apple developer tools (this gives you git)

```sh
xcode-select --install
```

A window opens. Click **Install** and wait for it to finish. If it asks for a
password, James types his Mac password.

Check that it worked:

```sh
git --version
```

### 2. Install the GitHub command-line tool (`gh`)

1. In Safari, go to https://cli.github.com and click **Download for Mac**.
2. Open the downloaded `.pkg` file and follow the installer. James types his Mac
   password.
3. Close Terminal and open it again, then check:

   ```sh
   gh --version
   ```

If Screen Time blocks the download, Dad allows it for this one file.

### 3. Install Node.js

The game is built with tools that run on Node.js.

1. In Safari, go to https://nodejs.org and download the **LTS** version for macOS
   (the `.pkg` file).
2. Open it and follow the installer. James types his Mac password.
3. Close Terminal and open it again, then check:

   ```sh
   node --version
   ```

### 4. Tell git who James is

Every commit records a name and an email. The repo is public, so anybody can see
them. Do **not** use James's real email address. This address is a placeholder that
goes nowhere:

```sh
git config --global user.name "James"
git config --global user.email "james@paintball-hero.invalid"
git config --global init.defaultBranch main
```

When James turns 13 and gets his own GitHub account, change the email to the
private "noreply" address GitHub gives him.

### 5. Sign in to GitHub with the token

```sh
gh auth login
```

Answer the questions like this:

- **Where do you use GitHub?** GitHub.com
- **Preferred protocol for Git operations?** HTTPS
- **Authenticate Git with your GitHub credentials?** Yes
- **How would you like to authenticate?** Paste an authentication token

Then paste the token from Part A and press Return.

Check that it worked:

```sh
gh auth status
```

### 6. Get the project

```sh
mkdir -p ~/Code
cd ~/Code
gh repo clone nick2468/paintball-hero
```

The project is now in the `Code/paintball-hero` folder in James's home folder.

### 7. Give Claude some ground rules for James

This file tells Claude, on James's account only, how to help him. Paste the whole
block into Terminal in one go:

```sh
mkdir -p ~/.claude
cat > ~/.claude/CLAUDE.md <<'EOF'
# Working with James

You are helping James, who is 12. He is learning to build a game with his dad.

- Explain simply, one step at a time. Use short sentences and everyday words.
- Teach the git steps instead of hiding them. Before you run a git command, say in
  one line what it does.
- The ideas are James's. Help him write them down, but do not invent game rules
  for him. Ask him instead.
- Always work on a branch, never directly on main. When the work is ready, open a
  pull request for Dad to check. Never merge a pull request.
- Before starting new work, switch to main and pull the latest copy.
- Never put personal details (full name, email, school, address) in any file.
EOF
```

### 8. Open the project in Claude

1. Open the **Claude** app and choose the **Code** tab.
2. Choose the folder `Code/paintball-hero` in James's home folder.
3. Keep the permission mode on the setting that **asks before it acts**. James
   should see and approve each step.

---

## Part C - James's first mission

Type these requests to Claude, one at a time.

1. "Get the latest copy from GitHub, then make a branch called
   `james/game-rules`."
2. "Help me answer the questions in `docs/GAME-RULES.md`. Ask me one section at a
   time and write down my answers."
3. "Commit my answers and open a pull request for Dad."

Then Dad reads the pull request on GitHub and merges it. After that:

4. "Switch back to main and get the latest copy."

## Every time after that

- **Start:** "Get the latest copy of main, then make a new branch for
  <what I am doing>."
- **Finish:** "Commit my work and open a pull request for Dad."
- One branch for each task. Keep tasks small, so Dad can check them quickly.
