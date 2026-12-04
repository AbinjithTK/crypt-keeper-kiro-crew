"""The rites: checks the Crypt Keeper runs over one git repository.

Pure functions over a repo path. Every git call has a timeout and runs with no
shell, so a path or a branch name can never be read as a command. Nothing here
writes to the repository; `write_epitaph` in server.py is the only writer and it
only runs when the person presses the button.
"""
from __future__ import annotations

import datetime as dt
import os
import re
import subprocess
from pathlib import Path

GIT_TIMEOUT = 20

# Patterns for credentials that should never be committed. Each match is masked
# before it leaves this module, so the report itself can never leak a key.
SECRET_PATTERNS: list[tuple[str, str]] = [
    ("Google API key", r"AIza[0-9A-Za-z_\-]{35}"),
    ("AWS access key", r"AKIA[0-9A-Z]{16}"),
    ("GitHub token", r"gh[pousr]_[A-Za-z0-9]{36}"),
    ("GitHub fine-grained token", r"github_pat_[A-Za-z0-9_]{40,}"),
    ("OpenAI style key", r"sk-[A-Za-z0-9_\-]{32,}"),
    ("Slack token", r"xox[baprs]-[A-Za-z0-9\-]{10,}"),
    ("Private key block", r"-----BEGIN (RSA |EC |OPENSSH |DSA |)PRIVATE KEY-----"),
]

# Files that usually hold secrets or machine config and are rarely meant to be public.
RISKY_FILES = re.compile(
    r"(^|/)(local\.properties|\.env(\.[a-z]+)?|google-services\.json|GoogleService-Info\.plist"
    r"|[^/]+\.(jks|keystore|p12|pem))$",
    re.IGNORECASE,
)

LICENSE_HINTS = [
    ("Apache-2.0", "Apache License"),
    ("MIT", "MIT License"),
    ("GPL-3.0", "GNU GENERAL PUBLIC LICENSE"),
    ("BSD", "Redistribution and use in source and binary forms"),
    ("MPL-2.0", "Mozilla Public License"),
]


class RiteError(Exception):
    """The path is not something the rites can run on."""


def git(repo: Path, *args: str) -> tuple[int, str]:
    try:
        p = subprocess.run(
            ["git", "-C", str(repo), *args],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=GIT_TIMEOUT,
        )
    except FileNotFoundError as e:
        raise RiteError("git is not installed on this computer") from e
    except subprocess.TimeoutExpired:
        return 124, ""
    return p.returncode, p.stdout


def resolve_repo(raw: str) -> Path:
    if not raw or not raw.strip():
        raise RiteError("Give the path of a git repository.")
    path = Path(raw.strip().strip('"')).expanduser()
    if not path.is_dir():
        raise RiteError(f"No folder at {path}")
    code, top = git(path, "rev-parse", "--show-toplevel")
    if code != 0 or not top.strip():
        raise RiteError(f"{path} is not inside a git repository")
    return Path(top.strip())


def mask(secret: str) -> str:
    if len(secret) <= 8:
        return "*" * len(secret)
    return secret[:4] + "*" * (len(secret) - 8) + secret[-4:]


def _result(rid: str, title: str, status: str, summary: str, details: list[str] | None = None,
            fix: str = "") -> dict:
    return {"id": rid, "title": title, "status": status, "summary": summary,
            "details": details or [], "fix": fix}


def tracked_files(repo: Path) -> list[str]:
    code, out = git(repo, "ls-files", "-z")
    if code != 0:
        return []
    return [f for f in out.split("\0") if f]


def rite_license(repo: Path, files: list[str]) -> dict:
    lic = [f for f in files if "/" not in f and re.match(r"(LICEN[CS]E|COPYING)(\.|$)", f, re.I)]
    if not lic:
        return _result("license", "Open source license", "fail", "No license file at the repo root.",
                       fix="Add a LICENSE file (for example Apache-2.0 or MIT) at the root.")
    try:
        text = (repo / lic[0]).read_text(encoding="utf-8", errors="replace")[:4000]
    except OSError:
        text = ""
    kind = next((name for name, hint in LICENSE_HINTS if hint.lower() in text.lower()), None)
    if kind:
        return _result("license", "Open source license", "pass", f"{lic[0]} reads as {kind}.")
    return _result("license", "Open source license", "warn",
                   f"{lic[0]} exists but its text is not a license GitHub will recognise.",
                   fix="Use the unmodified text of a standard license so GitHub shows it in About.")


def rite_kiro(repo: Path, files: list[str]) -> dict:
    kdir = repo / ".kiro"
    if not kdir.is_dir():
        return _result("kiro", ".kiro folder", "fail", "There is no .kiro folder at the repo root.",
                       fix="Commit your .kiro folder (specs, steering, hooks) at the root.")
    ignored, _ = git(repo, "check-ignore", "-q", ".kiro")
    in_git = [f for f in files if f.startswith(".kiro/")]
    if ignored == 0:
        return _result("kiro", ".kiro folder", "fail", ".kiro is listed in .gitignore.",
                       fix="Remove .kiro from .gitignore and commit it.")
    if not in_git:
        return _result("kiro", ".kiro folder", "fail", ".kiro exists on disk but nothing in it is committed.",
                       fix="git add .kiro and commit.")
    on_disk = sum(1 for p in kdir.rglob("*") if p.is_file())
    status = "pass" if len(in_git) >= on_disk else "warn"
    summary = f"{len(in_git)} files committed under .kiro."
    details = []
    if status == "warn":
        details.append(f"{on_disk - len(in_git)} files under .kiro are on disk but not committed.")
    return _result("kiro", ".kiro folder", status, summary, details,
                   fix="Commit the remaining .kiro files." if status == "warn" else "")


def rite_secrets(repo: Path, files: list[str]) -> dict:
    hits: list[str] = []
    for label, pattern in SECRET_PATTERNS:
        code, out = git(repo, "grep", "-n", "-I", "-E", "-o", pattern, "HEAD", "--")
        if code not in (0, 1):
            continue
        for line in out.splitlines()[:20]:
            # HEAD:path:line:match
            parts = line.split(":", 3)
            if len(parts) == 4:
                hits.append(f"{label} in {parts[1]} line {parts[2]}: {mask(parts[3])}")
    risky = [f for f in files if RISKY_FILES.search(f)]
    for f in risky:
        hits.append(f"Sensitive file is committed: {f}")
    if hits:
        return _result("secrets", "No secrets in the code", "fail",
                       f"{len(hits)} possible secret(s) are in the committed code.", hits[:40],
                       fix="Remove them, rotate the keys, and rewrite history before the repo goes public.")
    return _result("secrets", "No secrets in the code", "pass",
                   f"Scanned {len(files)} committed files with {len(SECRET_PATTERNS)} patterns. Nothing found.")


def _parse_day(s: str | None) -> dt.datetime | None:
    if not s:
        return None
    try:
        d = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)


def commit_log(repo: Path) -> list[dict]:
    code, out = git(repo, "log", "--all", "--no-merges", "--format=%H%x1f%aI%x1f%an%x1f%s")
    if code != 0:
        return []
    rows = []
    for line in out.splitlines():
        parts = line.split("\x1f")
        if len(parts) == 4:
            rows.append({"sha": parts[0], "when": parts[1], "author": parts[2], "subject": parts[3]})
    return rows


def rite_window(repo: Path, commits: list[dict], since: str | None, until: str | None) -> dict:
    if not commits:
        return _result("window", "Built inside the window", "fail", "The repo has no commits.")
    first = min(commits, key=lambda c: c["when"])
    last = max(commits, key=lambda c: c["when"])
    start, end = _parse_day(since), _parse_day(until)
    summary = f"{len(commits)} commits, first {first['when'][:16]}, last {last['when'][:16]}."
    if not start and not end:
        return _result("window", "Built inside the window", "warn", summary,
                       fix="Set the event start and end to check every commit against them.")
    outside = []
    for c in commits:
        when = _parse_day(c["when"])
        if when and ((start and when < start) or (end and when > end)):
            outside.append(f"{c['sha'][:7]} {c['when'][:16]} {c['subject'][:70]}")
    if outside:
        return _result("window", "Built inside the window", "warn",
                       f"{len(outside)} of {len(commits)} commits fall outside the window.", outside[:30],
                       fix="Disclose work made before the start. Commits after the end can break eligibility.")
    return _result("window", "Built inside the window", "pass", summary + " All inside the window.")


def rite_authors(commits: list[dict]) -> dict:
    names = sorted({c["author"] for c in commits})
    status = "pass" if names else "warn"
    return _result("authors", "Who wrote it", status,
                   f"{len(names)} author(s): {', '.join(names[:6])}" if names else "No authors found.",
                   fix="Every author should be on your team." if len(names) > 1 else "")


def rite_clean(repo: Path) -> dict:
    _, status = git(repo, "status", "--porcelain")
    dirty = [l for l in status.splitlines() if l.strip()]
    code, ahead = git(repo, "rev-list", "--count", "@{u}..HEAD")
    details = []
    if dirty:
        details.append(f"{len(dirty)} uncommitted change(s), for example {dirty[0][3:]}")
    if code == 0 and ahead.strip() not in ("", "0"):
        details.append(f"{ahead.strip()} commit(s) not pushed yet")
    if code != 0:
        details.append("This branch has no upstream, so judges cannot see it yet")
    if details:
        return _result("clean", "What judges will see", "warn",
                       "What is on GitHub is not what is on your disk.", details,
                       fix="Commit and push, or leave it and know the difference.")
    return _result("clean", "What judges will see", "pass", "Working tree is clean and fully pushed.")


def rite_readme(repo: Path, files: list[str]) -> dict:
    readme = [f for f in files if "/" not in f and f.lower().startswith("readme")]
    if not readme:
        return _result("readme", "Readme with instructions", "fail", "No README at the root.",
                       fix="Add a README that says what it is and how to install and run it.")
    text = (repo / readme[0]).read_text(encoding="utf-8", errors="replace").lower()
    words = len(text.split())
    has_run = any(k in text for k in ("install", "build", "run", "setup", "getting started"))
    if words < 80 or not has_run:
        return _result("readme", "Readme with instructions", "warn",
                       f"{readme[0]} has {words} words and {'no' if not has_run else 'some'} install steps.",
                       fix="Add how to install and run it, so a judge can test it.")
    return _result("readme", "Readme with instructions", "pass", f"{readme[0]}, {words} words, with install steps.")


def rite_large(repo: Path, files: list[str]) -> dict:
    big = []
    for f in files[:20000]:
        try:
            size = (repo / f).stat().st_size
        except OSError:
            continue
        if size > 50 * 1024 * 1024:
            big.append(f"{f} ({size // (1024 * 1024)} MB)")
    if big:
        return _result("large", "No huge files", "warn", f"{len(big)} file(s) over 50 MB.", big,
                       fix="GitHub rejects files over 100 MB. Use releases or Git LFS.")
    return _result("large", "No huge files", "pass", "No committed file is over 50 MB.")


def run_rites(raw_path: str, since: str | None = None, until: str | None = None) -> dict:
    repo = resolve_repo(raw_path)
    files = tracked_files(repo)
    commits = commit_log(repo)
    rites = [
        rite_secrets(repo, files),
        rite_kiro(repo, files),
        rite_license(repo, files),
        rite_window(repo, commits, since, until),
        rite_readme(repo, files),
        rite_clean(repo),
        rite_authors(commits),
        rite_large(repo, files),
    ]
    counts = {s: sum(1 for r in rites if r["status"] == s) for s in ("pass", "warn", "fail")}
    verdict = "risen" if counts["fail"] else ("restless" if counts["warn"] else "at rest")
    return {
        "repo": str(repo),
        "name": display_name(repo),
        "checked_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "since": since,
        "until": until,
        "verdict": verdict,
        "counts": counts,
        "rites": rites,
    }


# ---------------------------------------------------------------- the ledger

def _front_title(path: Path) -> str:
    try:
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
            line = line.strip()
            if line.startswith("#"):
                return line.lstrip("#").strip()[:90]
    except OSError:
        pass
    return path.stem


def kiro_inventory(repo: Path) -> dict:
    k = repo / ".kiro"
    inv: dict = {"specs": [], "steering": [], "hooks": [], "agents": [], "skills": [], "settings": []}
    if not k.is_dir():
        return inv
    specs = k / "specs"
    if specs.is_dir():
        for d in sorted(p for p in specs.iterdir() if p.is_dir()):
            tasks = d / "tasks.md"
            done = total = 0
            if tasks.is_file():
                t = tasks.read_text(encoding="utf-8", errors="replace")
                done = len(re.findall(r"^\s*[-*] \[[xX]\]", t, re.M))
                total = done + len(re.findall(r"^\s*[-*] \[ \]", t, re.M))
            inv["specs"].append({
                "name": d.name,
                "docs": sorted(p.name for p in d.glob("*.md")),
                "tasks_done": done,
                "tasks_total": total,
            })
    steer = k / "steering"
    if steer.is_dir():
        for p in sorted(steer.glob("*.md")):
            inv["steering"].append({"name": p.stem, "title": _front_title(p)})
    hooks = k / "hooks"
    if hooks.is_dir():
        for p in sorted(hooks.iterdir()):
            if p.is_file():
                inv["hooks"].append({"name": p.stem.replace(".kiro", "")})
    for sub, key in (("agents", "agents"), ("skills", "skills"), ("settings", "settings")):
        d = k / sub
        if d.is_dir():
            for p in sorted(d.iterdir()):
                inv[key].append({"name": p.stem if p.is_file() else p.name})
    return inv


def kiro_history(repo: Path) -> list[dict]:
    """Commits that touched .kiro, newest first: the paper trail of spec-driven work."""
    code, out = git(repo, "log", "--no-merges", "--format=%h%x1f%aI%x1f%s", "--", ".kiro")
    if code != 0:
        return []
    rows = []
    for line in out.splitlines()[:60]:
        parts = line.split("\x1f")
        if len(parts) == 3:
            rows.append({"sha": parts[0], "when": parts[1][:16], "subject": parts[2][:100]})
    return rows


def commits_by_day(commits: list[dict]) -> list[dict]:
    days: dict[str, int] = {}
    for c in commits:
        days[c["when"][:10]] = days.get(c["when"][:10], 0) + 1
    return [{"day": d, "commits": n} for d, n in sorted(days.items())]


def display_name(repo: Path) -> str:
    """The name people know the repo by: the origin remote's name, else the folder."""
    code, url = git(repo, "remote", "get-url", "origin")
    url = url.strip().rstrip("/")
    if code == 0 and url:
        name = re.split(r"[/:]", url)[-1]
        return name[:-4] if name.endswith(".git") else name
    return repo.name


def build_ledger(raw_path: str) -> dict:
    repo = resolve_repo(raw_path)
    commits = commit_log(repo)
    return {
        "repo": str(repo),
        "name": display_name(repo),
        "inventory": kiro_inventory(repo),
        "kiro_commits": kiro_history(repo),
        "days": commits_by_day(commits),
        "total_commits": len(commits),
    }


def epitaph_markdown(report: dict | None, ledger: dict, sessions: list[dict]) -> str:
    """The proof file: how this repo was built with Kiro, made from facts on disk."""
    inv = ledger["inventory"]
    out = [f"# How {ledger['name']} was built with Kiro", "",
           "Written by the Crypt Keeper, a Kiro Crew app, from the repository itself. "
           "Every line below is read from git and the `.kiro` folder.", ""]
    if report:
        c = report["counts"]
        out += [f"Last check: {report['checked_at']}. {c['pass']} passed, {c['warn']} to look at, {c['fail']} failed.", ""]
    out += [f"## Specs ({len(inv['specs'])})", ""]
    for s in inv["specs"]:
        prog = f", {s['tasks_done']} of {s['tasks_total']} tasks done" if s["tasks_total"] else ""
        out.append(f"- `{s['name']}`: {', '.join(s['docs'])}{prog}")
    out += ["", f"## Steering ({len(inv['steering'])})", ""]
    out += [f"- `{s['name']}`: {s['title']}" for s in inv["steering"]]
    out += ["", f"## Hooks ({len(inv['hooks'])})", ""]
    out += [f"- `{h['name']}`" for h in inv["hooks"]]
    for key, label in (("agents", "Custom agents"), ("skills", "Skills")):
        if inv[key]:
            out += ["", f"## {label} ({len(inv[key])})", ""]
            out += [f"- `{a['name']}`" for a in inv[key]]
    if sessions:
        out += ["", f"## Kiro Crew sessions ({len(sessions)})", "",
                "Sessions the owner chose to list. Titles and dates only, no chat text.", ""]
        for s in sessions:
            note = f": {s['note']}" if s.get("note") else ""
            out.append(f"- {s.get('date', '')} {s.get('title', '')}{note}".rstrip())
    out += ["", f"## Commits by day ({ledger['total_commits']} in total)", ""]
    out += [f"- {d['day']}: {d['commits']}" for d in ledger["days"]]
    if ledger["kiro_commits"]:
        out += ["", "## Changes to .kiro", ""]
        out += [f"- `{c['sha']}` {c['when']} {c['subject']}" for c in ledger["kiro_commits"][:40]]
    out.append("")
    return "\n".join(out)
