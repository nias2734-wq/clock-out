<p align="center">
  <img src="app/resources/icon.png" width="128" height="128" alt="clock-out icon">
</p>

<h1 align="center">clock-out</h1>

<p align="center"><b>Clock out. Your Claude Code schedules keep working — and your usage resets when you choose.</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://github.com/nias2734-wq/clock-out/releases/latest"><img src="https://img.shields.io/github/v/release/nias2734-wq/clock-out?sort=semver&label=release" alt="Latest release"></a>
  <a href="#requirements"><img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D6?logo=windows" alt="Platform: Windows"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Claude%20Code-plugin%20%2B%20desktop%20app-7c3aed" alt="Claude Code plugin + desktop app"></a>
</p>

<p align="center"><b>English</b> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

<p align="center"><a href="https://github.com/nias2734-wq/clock-out/releases/latest">Download</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="CONTRIBUTING.md">Contributing</a></p>

<p align="center"><img src="docs/demo.gif" width="800" alt="clock-out demo: jobs of every session, revived sessions, choosing the usage reset time, remote monitoring"></p>

Using Claude Code in a terminal, VS Code, JetBrains or Cursor? A job you schedule there ("build every night at 9")
lives only inside that session: close the window and it silently stops, and the Claude app never shows it.

clock-out does two things for you:

- **Your jobs run after you leave.** It gathers every session's jobs in one place and wakes a stopped session just before its job is due.
- **Your 5-hour usage resets when you choose.** Claude's 5-hour usage window starts whenever your first message happens to land, so the reset falls at a random time — often mid-afternoon, right when you need it. You pick the reset times (for example 13:00 after lunch and 18:00 when you leave), and clock-out makes them happen: you start the afternoon at 0 %, and the nightly jobs get a fresh 5 hours of their own.

![status bar](docs/screenshots/statusbar.png)

![jobs panel](docs/screenshots/schedule.png)

## Choose when your usage resets

Claude's usage adds up in 5-hour windows. A window opens on the hour of the first call and resets 5 hours later. Without a plan, the reset lands wherever your day happened to start:

| Your day | Window opened by | Reset |
| --- | --- | --- |
| First message at 09:20 | 09:20 | **14:00** — limit hit late morning, then wait until mid-afternoon |
| clock-out, default work hours | ping at 08:05 | **13:00** (end of lunch) and **18:00** (end of work) |

**How it works.** For each reset time you want, the app sends one tiny call — `claude -p ok --model haiku`, the *align ping* — 5 hours before it, at 5 past the hour. That call opens the window on that hour, so the window ends exactly at your reset time. The ping uses almost no usage.

**You choose the times.** In **Settings → Work hours and token resets**:

- **Auto** — the end of lunch and 5 hours later (13:00 and 18:00 with 09:00–18:00 and lunch 12:00–13:00; pings at 08:05 and 13:05).
- **Choose** — pick any whole hours yourself. A reset less than 5 hours after the one before cannot happen and is shown struck through.

**It guards the plan.** A 24-hour timeline draws the windows, resets, pings (⚡) and your jobs. Hours where a job would move your reset are red — a job at 04:10 opens 04:00–09:00, so the 08:05 ping cannot open a new window and the 13:00 reset slides to 14:00. The jobs panel marks such jobs, and the plugin refuses a new job in those hours once, telling you why and which hours are safe (asking again within 30 minutes goes through).

![work hours and token resets](docs/screenshots/settings-timeline.png)

The PC must be on at ping time (the setup check's **Turn sleep off** helps). Details: [Settings](#settings) · [Known limits](#known-limits).

## Quick start

1. Download `clock-out-setup-x.y.z.exe` from [Releases](https://github.com/nias2734-wq/clock-out/releases) and run it.
2. In the **setup check** that opens, press the button of any red item — usually just **Install plugin**.
3. Open a new Claude Code session and schedule as usual, e.g. `"pull develop every day at 21:03"`. Click **Jobs** on the status bar to see it. Close the session — the app wakes it before the job is due.

4. Open **Settings → Work hours and token resets**, enter your work hours, and keep **Auto** or **Choose** your own reset times. From the next day your usage resets at those times.

## Why clock-out

Claude Code already has schedules that run with no session open, but none of them edit a repository on your machine *and* continue yesterday's work with that session's context.

| Option | Your files & DB | Same session's context | Session closed |
| --- | --- | --- | --- |
| Routines (`/schedule`) | no — runs in the cloud | no | runs |
| Desktop app scheduled tasks | yes | no — a new session each run | runs while the Desktop app is open |
| `CronCreate` / `/loop` | yes | yes | stops; recurring jobs expire after 7 days |
| `CronCreate` + **clock-out** | yes | yes | stopped session is woken; jobs renewed before expiry |

So when you say "schedule this", Claude picks `CronCreate`, and the job silently dies with the session window. clock-out takes over the chores of keeping sessions open before you leave and finding out next morning why a job never ran.

## Features

- **You choose when the 5-hour usage resets** — Auto (end of lunch and 5 hours later) or your own whole hours. The app sends a tiny call (`claude -p ok --model haiku`, the "align ping") 5 hours before each reset so the window ends right then: the afternoon starts at 0 % and the nightly jobs get a fresh 5 hours. A timeline in Settings shows the day. See [Choose when your usage resets](#choose-when-your-usage-resets).
- **Warns about jobs in hours that would move your reset** — such jobs are red in the jobs panel and on the timeline. The plugin refuses a new job in those hours once, with the reason and the hours that have no effect; asking again within 30 minutes goes through.
- **Every session's jobs in one window** — the jobs each session created with `CronCreate` (Claude Code's in-session scheduling tool), grouped by session, with the real next run, days to the 7-day expiry, and the last result (✓/✗, duration, first line of the answer).
- **Wakes stopped sessions** — 10 minutes before a job, a stopped session is started in the background (`claude --bg --resume <session id>`) and restores its jobs from its transcript. On work days, every stopped session that still has jobs is woken once, 5 minutes before work end (not for jobs set to No auto-wake, not a blocked session).
- **Renews before the 7-day expiry** — recurring jobs expire 7 days after they are created. 24 hours before, the session deletes and re-creates them itself; a stopped session is woken a day before for it.
- **How a job runs: Quiet · Notify · Open on screen** — Quiet runs in the background with no notice; Notify (the default) shows a Windows notification when the job starts and when it waits for your answer (click it to open the session); Open on screen shows the session in a terminal window at the job time. Claude picks the mode when it creates the job (reminders and questions open on screen) and tells you in one line; you can also set it per session or change the default.
- **Done · last 7 days** — fired one-shot jobs and the runs of the last 7 days stay in the panel, one line each. Sessions with nothing left are grouped at the bottom of the list.
- **Clean up the list** — remove a session's done entries now instead of waiting 7 days; a finished background session (about 0.5 GB of memory) is stopped first. **Clean up done** does it for every finished session at once, and finished background sessions can be stopped automatically after 30 idle minutes.
- **Click a session id to copy the command that reopens it** — `claude attach <id>` while it runs, else `claude --resume <id>` in its folder (PowerShell and cmd).
- **Status bar you can drag, hide or right-click** — usage and the next job in one always-on-top line. Drag it anywhere but its buttons, double-click it to fold it into a small badge (status, 5-hour usage, job count), hide it to the tray icon, and find refresh, remote monitoring, settings, setup check and the guide on its right-click menu.
- **New-version notice** — once a day the app checks GitHub for a newer release and tells you; nothing is downloaded or installed.
- **Remote jobs session** — after work, see every job and give its session instructions from the Claude mobile app or claude.ai/code. Turn it on and off from the same button.
- **Delete a job** — from its card; the session that owns the job deletes it.

## Requirements

- **Windows 10 · 11**
- **Claude Code CLI, installed and signed in** — the native install (`claude.exe`, e.g. `~\.local\bin\claude.exe`). A claude installed with npm (`claude.cmd`) may not be found by the app (unverified).
- **For the remote features**, a Claude subscription that can use Remote Control on claude.ai.

### Supported Claude Code versions

| Claude Code | Checked by | What was checked |
| --- | --- | --- |
| 2.1.351 | developer, 2026-12-17 (0.16.1) | `claude plugin validate .` passes, `claude plugin test .` 92 pass, app tests 147 pass |
| 2.1.325 | developer, 2026-11-16 (0.16.0) | `claude plugin validate .` passes, `claude plugin test .` 76 pass, app tests 122 pass |
| 2.1.306 | developer, 2026-10-21 (0.14.0) | `claude plugin validate .` passes, `claude plugin test .` 69 pass, app tests 108 pass |
| 2.1.304 | developer, 2026-10-20 | `claude plugin validate .` passes, `claude plugin test .` 40 pass, plugin API types + `tsc -p .` pass on a fresh clone |
| 2.1.304 | external review, 2026-10-20 (commit `1ec1b94`) | `claude plugin validate .` passes, `claude plugin test .` 40 pass, app tests 64 pass |
| 2.1.303 | developer | the plugin loaded from this repository in the developer's own sessions |

These are tests and load checks, not a measured success rate of unattended overnight runs. Other versions are not verified: the plugin API of Claude Code is marked early access and may change between releases. If something breaks, put your `claude --version` in the bug report.

## Install

Pick **one** of the two ways. Mixing them makes the install fail (see [Do not mix the two ways](#do-not-mix-the-two-ways)).

### Way 1 (recommended): the desktop app

1. Download `clock-out-setup-x.y.z.exe` from [Releases](https://github.com/nias2734-wq/clock-out/releases) and run it. The installer is not code-signed, so Windows SmartScreen warns once — choose **More info → Run anyway**.
2. On the first run a notice explains what the app does. Read it and start.

   ![first-run notice](docs/screenshots/onboarding.png)

3. **Get started · setup check** opens next. Each red item is fixed with the button on its right. If the plugin is missing, press **Install plugin**; it installs the copy bundled with the app:

   ```
   claude plugin install clock-out --marketplace <app folder>\resources\plugin --scope user -y
   ```

4. Sessions opened **after** the plugin is installed record their jobs. Reopen sessions that were already running.

Setup check items: Claude Code installed · signed in to Claude · clock-out plugin · sessions reporting · sleep turned off · Windows Terminal · overlapping programs.

![setup check](docs/screenshots/setup.png)

With the app, **do not install `/clock-out:install` (the Windows background service).** The service is a PowerShell program that wakes sessions without the app; the app does the same job. With both, a session could be woken twice, and the setup check lists the service under "Overlapping programs".

The plugin installed by the app **loads from the app's install folder**. Uninstalling the app or reinstalling it to another folder stops the plugin; the setup check then shows the plugin in red, and you install it again (see [Do not mix the two ways](#do-not-mix-the-two-ways)).

### Way 2: the plugin only, without the app

At the prompt of a Claude Code session:

```
/plugin marketplace add nias2734-wq/clock-out
/plugin install clock-out@clock-out
```

The plugin alone records jobs, lists them with `/clock-out`, and renews them before expiry. To wake stopped sessions, add the Windows background service:

```
/clock-out:install
```

Its options are in `/config` → clock-out (revive lead 10 min, re-register lead 24 h, daily revive 17:55, weekdays only on, legacy transcript scan off). With the app, the app's settings are used instead. The status bar, the jobs panel, run modes (Notify / Open on screen), cleanup and the remote jobs session need the app. Until the app has run on the PC, `/clock-out` ends with one line linking to its download.

### Do not mix the two ways

Both add a marketplace (where Claude Code finds the plugin) named `clock-out`, from different sources. Installing the other way afterwards fails with `already added from a different source`. To switch, remove it first and install again:

```
claude plugin marketplace remove clock-out
```

This also clears the plugin's options (values changed in `/config`).

## Usage

### Status bar

Always on top; drag it anywhere but its buttons (or by the grip ⋮⋮ at its left end) to move it. Double-click it (not on a button) to fold it into a small badge of the status dot, the 5-hour usage and the job count; double-click the badge to open it again (it stays folded after a restart). While the remote jobs session is on, the bar says so in words (Remote on / starting / address pending / error); click it to open the session.

![status bar, dark](docs/screenshots/statusbar-dark.png)

- **5-hour, weekly and per-model weekly usage** (e.g. Fable) with bars and the time left to each reset; the reset date and time show on hover (e.g. 10/24(Sat) 05:00). Red above 80 %, orange above 50 %. The 5-hour countdown turns orange when its reset is off your work rhythm.
- **next** — the nearest job and its session.
- A red **bypass** pill when revived sessions run with no permission prompts (turn it off in Settings).
- Buttons on the right: **Jobs** (opens the jobs panel) and quit.
- **Right-click** the bar for the menu: refresh usage · open the jobs panel · monitor jobs remotely (open / turn off while it runs) · settings · setup check · user guide · hide the status bar · quit.
- **Hide** it from that menu; click the clock-out tray icon (under ^ at the right of the taskbar if not shown) to bring it back. The tray icon's own menu has refresh, show / hide the status bar, settings, setup check, guide, data folder, log and quit.

### Jobs panel

Opens under the status bar. Sessions on the left, the chosen session's job cards on the right.

| State | Meaning | How to stop it |
| --- | --- | --- |
| running in the background | No window. Keeps running after its window is closed or `/exit`, and its jobs still fire | **Stop session** (`claude stop`) |
| running in a terminal | Runs in a terminal window | `/exit` in that window |
| running | Running, but where is unknown | — |
| stopped | Not running. clock-out wakes it before its job | — |

A stopped background session with jobs left is woken again before the next job; **Hide** the job to keep it off.

Each card shows the next run (large), the schedule in words (e.g. daily 21:03), recurring/one-shot, days to expiry, the run mode badge and where it comes from, and the last result. A **red card** runs in hours that affect work, with one sentence on what it moves and which hours have no effect.

Buttons: **Revive** (start a stopped session in the background now), **Open session** (open a running session in a terminal window to see what it does; closing that window leaves the background session running), **Hide** (do not wake the session for that job), **Delete**. ⚠ sessions have a broken record (no working folder, bad id) and are never revived automatically.

The footer has **Clean up done**, **Monitor jobs remotely**, **Setup check**, **Settings** and **Guide**.

![jobs panel, dark](docs/screenshots/schedule-dark.png)

### Run mode

A job that fires in a background session shows nothing on screen, so each job has a run mode:

- **Quiet** — runs in the background, no notice (remote notices still follow their setting).
- **Notify** (default) — runs in the background with a Windows notification when it starts and when it waits for your answer; click it to open the session in a terminal.
- **Open on screen** — opens the session in a terminal window at the job time. Waking it beforehand still happens in the background.

Order: the job's own mode → the mode chosen for the session in the jobs panel (the **Run mode** row under the session name) → the default in Settings. Claude sets the job's short title and mode with the plugin's `job_mode` tool right after `CronCreate` and tells you in one line; say "make this job quiet" to change it. The title is what notifications, `/clock-out` and the remote notices show. A job renewed before its 7-day expiry keeps its title and mode.

![job run mode in Settings](docs/screenshots/settings-runmode.png)

### Done jobs and cleaning up

**Done · last 7 days** lists fired one-shot jobs and the runs of the last 7 days — one line each (time, ✓/✗, duration, the answer on hover), the newest 3 first with "n more", folded while the session still has jobs. Sessions with only done jobs gather in **Sessions with only done jobs** at the bottom of the list. **Open session** attaches while the session runs, else opens it with `claude --resume`.

![done jobs](docs/screenshots/schedule-done.png)

- **Clean up the list** (at the head of the done list) — done entries drop off by themselves after 7 days; this removes them now. The conversation stays, so the command under the session id still reopens it. A background session with no job left holds about 0.5 GB of memory, so the button stops it first; a stopped or terminal session is only cleaned off the list. It is off while a job runs. It asks once, naming the session and id, what it will do (clean up / stop and clean up), and any warning (waits for your answer, an attach window is open).

  ![clean up confirmation](docs/screenshots/clear-confirm.png)

- **Clean up done n** (panel footer) — lists every background session with no job left and every stopped session with only done jobs, and cleans them all up at once. Sessions linked by Remote Control are left out.

  ![clean up done](docs/screenshots/tidy.png)

- **Automatic cleanup** — with *Clean up finished background sessions* on in Settings (30 idle minutes by default), a background session with no job left is stopped by itself. It is skipped while it waits for an answer or an attach window is open; sessions with jobs left, terminal sessions and the remote jobs session are never stopped automatically.

### Reopen a session from its id

Click a session id (in the list or under the session name) for the command that opens it again: `claude attach <id>` while it runs, else `cd` to its folder and `claude --resume <id>` (PowerShell and cmd). Press **Copy** and paste it into a terminal.

![reopen command](docs/screenshots/reopen-command.png)

### Delete a job

1. **Delete** on a card opens a confirmation naming the job (id, time, what it does).
2. The session that owns the job deletes it with `CronDelete`; a stopped one is woken for it. It can take up to 2 minutes.
3. When the job has left the list you see "Deleted the job: [id] …", and for a background session "Stop the session too?" (Keep it running / Stop session).

A terminal session without the plugin cannot be reached; you are told to delete it there.

![delete confirm](docs/screenshots/delete-confirm.png)

### Remote jobs session

Manage your jobs from your phone after work. A remote session is a Claude Code session running on your PC that you continue from the Claude mobile app or claude.ai/code (Claude Code's Remote Control).

Press **Monitor jobs remotely** in the jobs panel footer (or on the status bar's right-click menu): one remote session that oversees every job starts and shows up as **"Remote jobs"** in the Claude mobile app or claude.ai/code. Manage the jobs there by chat.

- **Status** — "show the jobs": every session's jobs, what runs now, the last result (✓/✗).
- **Instructions** — "move the tools job to 22:00": forwarded to the session that owns the job; its answer comes back as `[clock-out 응답]`. A stopped session is woken for it. Jobs stay in their own sessions.
- **Attach another session** — "attach the tools session to remote" to talk to it directly. While a job runs you are told it may be cancelled or run twice, and choose after the job or now. Other sessions get remote only when asked like this.
- **Notices** — finished jobs are reported to the remote session, which pushes them to your phone: off / failures only (default) / every run.

**Turning it off**: while the remote jobs session runs, the button shows a green dot, and pressing it again asks **Open on phone / web** or **Turn remote off** (the right-click menu shows "Open remote monitoring" and "Turn remote monitoring off"). Turning it off stops the session and turns it off in Settings too, so the app does not start it again; the conversation stays, and the next press resumes the same session.

![remote on: open or turn off](docs/screenshots/remote-toggle.png)

What you type on the phone **runs on this PC**, so the remote session uses work mode by default, and the PC must stay on.

### Settings

Open it from the status bar's right-click menu or the jobs panel footer.

- **Work hours and token resets** — start · lunch · end · work days (default 09:00–18:00, lunch 12:00–13:00, Mon–Fri). A 24-hour timeline draws the 5-hour windows, the resets, the pings (⚡) and your jobs, and colours the hours "no effect / affects work / shares the limit".
- **Reset times** — **Auto** (lunch end and 5 hours later: 13:00 and 18:00 by default, pings 08:05 and 13:05) or **Choose** whole hours. A reset less than 5 hours after the previous one cannot happen and is struck through.
- **Reviving** — minutes before a job (10), hours before a recurring job expires (24), wake stopped sessions that still have jobs 5 minutes before work end (on; not jobs with No auto-wake, not blocked sessions), confirm before waking, dry run (log only).
- **Job run mode** — the default (Quiet · Notify · Open on screen) and *Clean up finished background sessions* after N idle minutes (on, 30).
- **Permissions of a revived session** — see [Permissions and security](#permissions-and-security).
- **Remote jobs session** — on/off, job result notices (off / failures only / every run), the session's permission.
- **Display** — theme (follow Windows · light · dark), language (한국어 · English), start with Windows, new-version notice, read transcripts of sessions that ran without the plugin.

![settings timeline](docs/screenshots/settings-timeline.png)

![settings remote](docs/screenshots/settings-remote.png)

### User guide

On the status bar's right-click menu, or **Guide** in the jobs panel footer: the setup check, quick start, every feature and troubleshooting inside the app.

![guide](docs/screenshots/guide.png)

## Permissions and security

- **Revived sessions** run unattended, so permissions matter. The default is **work mode**: edits (`acceptEdits`) and an allowed-tools list (default `Bash(git *)`, `Bash(npm *)`, `Read`, `Edit`, `Write`, `Glob`, `Grep`) run without asking. **bypass** (`--dangerously-skip-permissions`, never asks) is turned on only through a warning ("I understand the risk, enable"), and shows a red pill on the status bar.
- **Permissions are set on a session's first background start** and kept after that; a changed setting applies to sessions woken for the first time afterwards.
- **Blocked tools** (Settings) are refused only while a scheduled job runs; what you type yourself in the same session is not blocked. A `git push` during a scheduled run is sent to the remote session as an approval request when remote is on (approve it there and the session pushes), and refused otherwise.
- **The remote session** runs what you type on the phone on this PC. With bypass, every command from the phone runs without asking.
- **The installer is not code-signed**, hence the SmartScreen warning (More info → Run anyway).
- **Login token** — the app reads Claude Code's OAuth token from `.credentials.json` **only for the usage query** (`api.anthropic.com/api/oauth/usage`). It never stores it elsewhere or writes it to `app.log`. The sign-in check only looks at whether a token exists.
- **Network** — the app makes two requests itself: the usage query and the new-version check below; pings, revivals and the remote session run the `claude` command, and Claude Code does the talking. No port, no auto-update, no telemetry. The new-version notice (Settings, on by default) reads the latest release number from GitHub once a day; nothing is downloaded or installed. The plugin calls no network API.
- **The first message sent to a revived session** is a fixed sentence in the app (check with CronList and re-create only the missing jobs); nothing from the record files is put into it.

## Where data lives

Everything is under `~/.claude/clock-out/`, or `<CLAUDE_CONFIG_DIR>/clock-out/` when `CLAUDE_CONFIG_DIR` (the variable that moves Claude Code's config folder) is set.

| Path | Contents | Written by |
| --- | --- | --- |
| `sessions/<session id>.json` | each session's jobs, heartbeat, run results | the plugin (each session only its own file); the app deletes it once the session has ended with no job left and nothing done or written for 8 days |
| `inbox/<session id>/` | messages between sessions (instructions, answers, notices) | the plugin, the app |
| `requests/` | the plugin's requests to the app (wake, reopen with remote) | the plugin |
| `remote/` | the remote jobs session's working folder (a CLAUDE.md with its role) | the app |
| `remote.json` | the remote jobs session's state | the app |
| `overview.json` | the list the app shows (read by the remote session) | the app |
| `app-settings.json` | app settings | the app |
| `app.log` | app log, one event per line | the app |
| `config.json` | background service settings (copied from the plugin options) | the plugin |

The usage answer is cached in the temp folder as `claude-usage-cache.json` (the usage server blocks for a while after too many calls; observed at about 5 in 10 minutes, not a published rule).

## Known limits

- **The PC must be awake.** A sleeping or hibernating PC cannot wake a session at the job time. The setup check's **Turn sleep off** sets sleep and hibernate to *never* when plugged in (the screen still turns off). A ping before work also needs the PC on.
- **Messages between sessions are files**: each session's plugin reads its inbox every 15 seconds (after its running job, if any), so instructions and answers take seconds to tens of seconds.
- **A terminal session without the plugin cannot receive instructions**; type them there.
- **A session that already ran in the background without remote cannot get remote** (passing the option again would start a copy with another id); instructions still reach it.
- **Usage windows** start on the hour of the first call and last 5 hours. With 09–18 and lunch 12–13, jobs at 04:00–09:00 affect work: a 04:10 job opens 04:00–09:00, so the 08:05 ping does nothing, work opens 09–14, and the 13:00 reset moves to 14:00; a job at 08–09 means work does not start at 0 %. The timeline in Settings shows your exact hours.
- **Claude Code runs recurring jobs up to 30 minutes late**; the panel shows the real next run.
- **A session is never woken twice within 30 minutes.**
- **Cleaning a terminal or remote session off the list only hides it**; clock-out does not stop it.
- **Sessions opened before the plugin was installed** have no record. Reopen them, or turn on reading transcripts of sessions without the plugin in Settings (less accurate: results, renewal and liveness).

## Uninstall

1. **Plugin** — in a terminal:

   ```
   claude plugin uninstall clock-out@clock-out
   claude plugin marketplace remove clock-out
   ```

2. **Background service** — only if you installed it with `/clock-out:install`: run `/clock-out:uninstall` in a session before removing the plugin.
3. **App** — Windows Settings → Apps → Installed apps → clock-out → Uninstall.
4. **Data** — delete `~/.claude/clock-out/`. Whether the app's uninstaller removes it is unverified.

## Development

### Repository layout

```
.claude-plugin/   plugin manifest (plugin.json) and marketplace.json
hooks/            the plugin — records jobs inside each session, renews before expiry, inbox, remote session tools, job_mode
commands/         /clock-out:install · /clock-out:uninstall
service/          background service (windows: PowerShell, posix: cron outline — not measured)
tests/            plugin tests (*.test.ts)
app/              desktop app (Electron + React + TypeScript)
  electron/main/  main process — revive, setup check, usage, remote session, delete, cleanup
  src/            windows (status bar, jobs panel, settings, user guide)
  shared/         pure code shared by main and windows, app tests (*.spec.ts)
scripts/version.js  keeps the version in sync
docs/dev-notes/PROGRESS.md  development notes
```

**`app/shared/timeline.ts` and `hooks/timeline.ts` must be the same file, byte for byte**, because the app and the plugin judge "hours that affect work" with the same calculation. Copy one onto the other after a change; an app test fails when they differ.

### Build and test

Repository root (the plugin):

```
npm ci                      # TypeScript for type checks
npm run types               # plugin API types → .claude-plugin/types/ (once per clone, again after a Claude Code update)
npx tsc -p .                # type check
claude plugin validate .    # manifest, hooks, marketplace
claude plugin test .        # tests/*.test.ts
npm run check               # all of the above in a row, plus the version check
claude --plugin-dir .       # run a session with the plugin from this folder
```

**Type preparation.** The types `tsc -p .` checks against (`claude-code`, `claude-code/testing`) are written by Claude Code itself into `.claude-plugin/types/` whenever it loads a plugin from a folder, and that folder is git-ignored. On a fresh clone `tsc -p .` therefore fails with *Cannot find module 'claude-code'* until `npm run types` has run. `scripts/types.js` starts `claude --plugin-dir . -p` once with an empty, signed-out config folder: no login is needed, nothing in your real `~/.claude` is touched, and no prompt goes to the model.

CI (`.github/workflows/ci.yml`) runs these steps and the `app/` steps below on `windows-latest`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the rules and [SECURITY.md](SECURITY.md) for reporting a security problem.

`app/` (the desktop app):

```
npm ci
npx tsc --noEmit -p .       # type check
npx vitest run              # app tests
npm run dev                 # development run
npm run dist                # installer → app/dist/clock-out-setup-<version>.exe
python scripts/installer-art.py  # installer art → app/build/ (needs Pillow; only when the art changes)
```

### Capture mode

Run `npm run capture` in `app\` (options: `-- --out shots --theme dark --lang en --usage stale --remote on`): it builds the app, writes demo sessions into a fresh fake folder under `%TEMP%\clock-out-capture`, and the app saves its windows (status bar, jobs panel and its dialogs, settings, user guide, setup check) as PNG and quits. In this capture mode the app sends no usage request, runs no `claude`, leaves the Windows autostart entry alone, and refuses to start without a fake `CLAUDE_CONFIG_DIR`.

### Version

The plugin and the app share one version.

```
node scripts/version.js x.y.z     # sets it in every file
node scripts/version.js --check   # fails if files differ or CHANGELOG.md has no section for it
```

Changes are in [CHANGELOG.md](CHANGELOG.md), development notes in [docs/dev-notes/PROGRESS.md](docs/dev-notes/PROGRESS.md).

## License

MIT — [LICENSE](LICENSE)
