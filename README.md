# Crypt Keeper

A Kiro Crew app that checks a repo before you hand it in, and writes the proof of how Kiro built it.

Built for Kiroween 2026 (Best Kiro Crew App). It was made for the PomoDeck Launcher Kiroween entry and works on any git repo.

## The problem

At a hackathon deadline the things that disqualify you are boring and easy to miss:

- a key sitting in a committed file
- the `.kiro` folder in `.gitignore`, or never committed
- a license GitHub cannot read
- commits from before the event window that nobody disclosed
- work that is on your disk but not on GitHub

And "show how you used Kiro" is hard, because the Kiro Crew chats that built the project live on your machine, not in the repo.

## What it does

**The rites.** Eight checks on one repo, each marked At rest (pass), Restless (look at it) or Risen (fix it):

| Rite | What it checks |
|---|---|
| No secrets in the code | Committed files against 7 key patterns, plus files like `local.properties`, `.env`, keystores. Every match is masked. |
| .kiro folder | Present at the root, committed, not ignored, nothing left uncommitted |
| Open source license | A LICENSE file whose text GitHub will recognise |
| Built inside the window | Every commit against the event start and end, outliers listed |
| Readme with instructions | A README with install or run steps |
| What judges will see | Uncommitted changes, unpushed commits, missing upstream |
| Who wrote it | Every commit author |
| No huge files | Nothing over 50 MB |

**What .kiro says.** Reads specs (with task progress from `tasks.md`), steering, hooks, agents and skills, and draws commits by day.

**Kiro Crew sessions.** The Crypt Keeper agent reads your own session history with `list_sessions` and `search_chat_history` and writes a dated list of the sessions that built the repo. Titles, dates and one short line each. No chat text.

**The proof.** One markdown file, `docs/kiro/KIRO_PROOF.md`, made from the facts above. You preview it first; it is only written when you press Write the proof.

**The demo kit.** Everything to record the demo video, from the repo's own README and `.kiro`:
- a voice-over with one expression tag per line (`<warm>`, `[warm]` or none, your choice) ready for a voice model, plus a tag-free copy for captions
- a thumbnail prompt, what to leave out, and the title text
- a motion graphics scene list with timing, what is filmed, what moves and how, on-screen words and the transition out, kept under 3 minutes

The page makes a draft at once. Write with the Keeper opens a chat where the agent rewrites it to sound like you and saves it. Save to docs/demo writes `DEMO_KIT.md`, `voiceover.txt`, `voiceover-plain.txt`, `thumbnail-prompt.txt` and `scenes.json`.

**The tribunal.** Scores the repo against the hackathon's own judging criteria. The agent fetches the criteria, rules, stages and what is known about the judges through the Devpost MCP, word for word. To keep bias out:
- facts come first, gathered by plain code from the repo (files, counts, rites, video link), the same every run
- the agent scores as a stranger who sees only the public repo, README, video and Devpost text, with no credit for effort or for features that are not shown
- three blind passes in different criterion orders; the stored score is the median, and a spread over 2 is flagged
- a score is refused unless it cites evidence and names a gap with the one fix worth most

Each criterion shows as a headstone with its score, passes, facts, gaps and the fix to make first.

**Night watch.** A daily cron runs the rites on every repo in the crypt and speaks up only when something got worse.

It never commits, pushes, or edits anything else in your repo.

## Kiroween 2026: Best Kiro Crew App

How this repo meets each rule for the bonus prize:

| Rule | Where it is met |
|---|---|
| A Kiro Crew app | `app.json` manifest installed with `kirocrew app install`: a dashboard page, a backend the gateway runs, a custom agent, a skill and a cron |
| Its own public GitHub repo | This repo, public, Apache-2.0 detected in About |
| Same GitHub account as the main entry | AbinjithTK, same as [pomodeck-launcher-kiroween](https://github.com/AbinjithTK/pomodeck-launcher-kiroween) |
| Newly created during the Submission Period | First commit `e081ab7` on 2026-12-05 01:22 IST (2026-12-04 11:52 PT), before the 2:00 PM PT close |
| Features and functionality described | This README and the Devpost Kiro Crew App field |
| Used for real | It checked the main entry and wrote its [KIRO_PROOF.md](https://github.com/AbinjithTK/pomodeck-launcher-kiroween/blob/main/docs/kiro/KIRO_PROOF.md), its demo kit and its tribunal score |

## How it is built

- **Manifest** (`app.json`, schema 2): page at `/apps/crypt-keeper`, `backend.entryPoint` with `port: auto` and a `/health` check, permissions scoped to `/api/apps/crypt-keeper/*`, `storage` and `cron`, declared dependencies `git` and `python`.
- **Backend** (`backend/`): Python standard library only. The gateway starts it on a loopback port and proxies signed requests to it. Every git call runs with no shell and a 20 s timeout. State is one JSON file written atomically.
- **Page** (`ui/src/App.tsx`): React, built with Vite as one ES module. It uses the Kiro Crew app SDK: `useAppApi` for scoped calls, `useChatLauncher` to open a chat with the Keeper agent, `useNotify`, and the SDK's Card, Btn, Badge, StatCard and EmptyState so it follows the dashboard theme.
- **Agent** (`agents/crypt-keeper.json`): reads the owner's own Kiro Crew history with `list_sessions` and `search_chat_history`, and the event's rules and criteria with the Devpost MCP.
- **Skill** (`skills/crypt-keeper/SKILL.md`): the exact steps for rites, sessions, proof, demo kit and tribunal, so the agent's output is checkable.
- **Guards in code, not prompts**: secrets are masked before they leave `rites.py`; a demo kit or verdict is validated before it is stored; a verdict without 3 passes, evidence and a gap is refused.
- **Tests**: 18 unit tests (`python -m unittest discover tests`).

## Parts

```
app.json                  manifest: page, backend, agent, skill, cron
backend/rites.py          the checks and the ledger (stdlib only)
backend/server.py         HTTP backend Kiro Crew runs on a loopback port
backend/demo.py           the demo kit: tagged voice-over, thumbnail prompt, scenes
backend/cli.py            the same checks from a terminal, used by the agent
agents/crypt-keeper.json  the agent
skills/crypt-keeper/      the procedure the agent follows
ui/src/App.tsx            the page, built with the Kiro Crew app SDK
tests/                    unit tests
```

## Install

Needs Kiro Crew, git, Python 3.10+ and Node 18+.

```
git clone https://github.com/AbinjithTK/crypt-keeper-kiro-crew
cd crypt-keeper-kiro-crew/ui && npm install && npm run build && cd ..
kirocrew app install .
```

Then open **Apps** in the dashboard, enable Crypt Keeper and trust it when asked (it runs a Python backend). It appears in the sidebar.

From a terminal, without the dashboard:

```
python backend/cli.py rite <repo> --since 2026-10-30T09:00-07:00 --until 2026-12-04T14:00-08:00
python backend/cli.py epitaph <repo>
python backend/cli.py demo <repo> --style angle --markdown
```

## Tests

```
python -m unittest discover tests
```

## License

Apache-2.0
