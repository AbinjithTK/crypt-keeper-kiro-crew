---
name: crypt-keeper
description: Check a git repo before a hackathon submission or a public launch (secrets, .kiro folder, license, commit window, unpushed work) and write the proof of how Kiro and Kiro Crew built it. Use when someone asks to check a repo for submission, prove Kiro usage, or list the Kiro Crew sessions that built a project.
---

# Crypt Keeper

The app ships a command line tool next to its backend. Find the app folder first:

```
kirocrew app info crypt-keeper
```

Call the folder it prints `APP`. Every command below prints JSON (or markdown for `epitaph`).

## 1. Run the rites

```
python APP/backend/cli.py rite <repo> --since <ISO start> --until <ISO end>
```

Leave out `--since` and `--until` to reuse the window saved for that repo. Exit code 2 means at least one rite failed.

For each rite with status `fail` or `warn`, tell the person in one sentence what is wrong and the `fix`. Order: secrets first, then `.kiro`, license, window, readme, clean, authors, large. Do not repeat passing rites one by one; say how many passed.

Secret matches are already masked. Never print the unmasked value, and never open the file to show it.

## 2. List the Kiro Crew sessions

1. `list_sessions` with `limit` 100 to see recent sessions.
2. `search_chat_history` with the repo name and two or three feature names from `cli.py ledger <repo>` (spec names are good keywords).
3. Keep sessions that clearly worked on this repo. For each keep: `date` (YYYY-MM-DD), `title`, and a `note` of at most 12 words saying what it built. Write the note yourself from the title and snippet. Do not copy chat text.
4. Show the list to the person and ask if anything should be removed. Private or personal sessions stay out.
5. Save it to a JSON file in your scratch folder as a list of `{date, title, note}` and record it:

```
python APP/backend/cli.py sessions <repo> <file.json>
```

## 3. The proof file

```
python APP/backend/cli.py epitaph <repo>
```

Show the markdown. Only after the person says yes:

```
python APP/backend/cli.py epitaph <repo> --write
```

It writes `docs/kiro/KIRO_PROOF.md` in the repo and nothing else. Do not commit or push it; tell the person the path and that committing is their call.

## Rules

- Read only, except the one proof file on explicit yes.
- Never `git add`, `git commit`, `git push`, or change `.gitignore`.
- Plain words. No em dashes.
