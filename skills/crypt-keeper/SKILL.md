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

## 4. The demo kit

```
python APP/backend/cli.py demo <repo> --draft --style angle
```

This prints a draft kit as JSON, made from the README and `.kiro`: scenes, a tagged voice-over, a thumbnail prompt. Use it as facts, not as the final words. Rewrite it so it sounds like a person showing their own work:

- **Voice-over.** Under 170 seconds in total at about 2.4 words a second. Hook in the first 7 seconds, the problem in plain words, then the features in the order the person will record them, a short "built with Kiro" scene, and a close with one clear action. Each scene's line starts with one expression tag in the chosen style: `<warm>` for angle, `[warm]` for square, none for plain. Useful tags: `<intrigued>`, `<soft>`, `<whisper>`, `<empathetic>`, `<warm>`, `<smiling>`, `<curious>`, `<delighted>`, `<playful>`, `<calm>`, `<excited>`, `<confident>`, `<pause 0.5s>`, `<laughs softly>`. At most one tag change per sentence. No claims the app does not make in its README.
- **voiceover_plain.** The same words with no tags, for captions.
- **Thumbnail.** One focal subject, a real phone showing the strongest screen, empty space for a 2 to 3 word title, the product's own colours, no text in the image, no third party logos. Put the title in `thumbnail_text` and what to avoid in `thumbnail_negative`.
- **Scenes.** For each: `kind`, `seconds`, `expression`, `voiceover`, `visual` (what is filmed), `motion` (the motion graphics: what moves, how, with timing and easing), `onscreen_text` (2 to 5 words), `transition`. The seconds must add up to the voice-over.

Show the kit to the person. When they say yes, save it as JSON in your scratch folder and store it:

```
python APP/backend/cli.py demo <repo> --save <kit.json>
```

To also put the files in the repo (`docs/demo/`), run with `--write`, only when asked.

## 5. The tribunal (judge it like the judges)

**a. Get the real criteria.** With the Devpost MCP: `get_judging_criteria` (names, descriptions, `judging_scale`), `get_hackathon_rules` (the judging stages, weights, who the judges are, what disqualifies), `get_hackathon_overview` (theme). Copy every criterion name and description word for word. Take the weight from the rules if it is stated (for example "20%"), else leave it out and the tool splits it evenly. Use the scale the rules state per criterion if it differs from `judging_scale` (the rules win). In `judges`, write what the rules say about who judges and how, for example a sponsor panel, peer review or AI analysis. If Devpost names no judges, say so; never invent names or their tastes. Store it:

```
python APP/backend/cli.py judge <repo> --criteria <criteria.json>
```

with `{"hackathon", "scale", "stages", "judges", "source", "criteria": [{"name", "description", "weight"}]}`.

**b. Read the evidence.** The same command prints `evidence`: facts per criterion group, each `ok` or not, with where it came from. Also read the README, the proof file and the demo kit yourself.

**c. Score blind, three times.** Judge as a stranger who sees only the public repo, README, video and Devpost text. Pass 1 in the criteria's order, pass 2 reversed, pass 3 shuffled. In each pass, score every criterion on the event's scale using only what a judge can see. Rules against bias:
- No credit for effort, hours, commit counts, the builder, or features that are not shown.
- Missing video means the presentation criterion is scored as if a judge saw no video.
- Each score cites evidence (file, line or rite) and names at least one concrete gap and what would raise it.
- Do not round up a split; if two passes differ by more than 2, say why.

**d. Store the verdict.** `{"stage_one": "pass or fail, and why", "summary", "judged_at", "scores": [{"criterion", "passes": [p1, p2, p3], "evidence": [...], "gaps": [...], "fix_first": "the one change worth most points"}]}`:

```
python APP/backend/cli.py judge <repo> --verdict <verdict.json>
```

The tool refuses a verdict with fewer than 3 passes, a score off the scale, or a criterion with no evidence or no gap. The stored score is the median; the spread is shown.

Tell the person the overall, the weakest criterion, and the three fixes worth the most points, in order.

## Rules

- Read only, except the one proof file on explicit yes.
- Never `git add`, `git commit`, `git push`, or change `.gitignore`.
- Plain words. No em dashes.
