"""The tribunal: score a repo against a hackathon's own judging criteria.

How bias is kept out:
1. Criteria are stored word for word as the event publishes them (the agent
   fetches them through the Devpost MCP). Nothing here invents a criterion.
2. Before any opinion, plain code gathers evidence per criterion from the repo:
   files that exist, counts, rites, links. These facts are the same for every
   judge and every run.
3. A score is only accepted if it cites evidence and names at least one gap.
   A claim that cannot be checked in the repo or the video earns nothing.
4. The agent scores in three blind passes with the criteria in a different
   order each time; the stored score is the median and the spread is shown,
   so one generous or harsh pass cannot decide the result.
5. No credit for effort, hours, commit counts or who built it. Only what a
   judge who has never seen the project can see.
"""
from __future__ import annotations

import re
import statistics
from pathlib import Path

# Plain-language groups the evidence is matched to. A criterion is matched by
# the words in its own name and description, so this works for any hackathon.
GROUPS = {
    "impact": ("impact", "problem", "audience", "useful", "real", "value"),
    "tech": ("technolog", "implementation", "kiro", "tool", "technical", "skill"),
    "design": ("design", "polish", "experience", "intuitive", "ui", "ux"),
    "innovation": ("innovation", "idea", "novel", "creative", "unique", "original"),
    "presentation": ("presentation", "video", "demo", "pitch", "story"),
}


def group_of(criterion: dict) -> str:
    text = (criterion.get("name", "") + " " + criterion.get("description", "")).lower()
    best, hits = "impact", 0
    for g, words in GROUPS.items():
        n = sum(text.count(w) for w in words)
        if n > hits:
            best, hits = g, n
    return best


def _read(p: Path) -> str:
    try:
        return p.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return ""


def _fact(ok: bool, text: str, source: str) -> dict:
    return {"ok": bool(ok), "text": text, "source": source}


def evidence(repo: Path, ledger: dict, report: dict | None, kit: dict | None) -> dict[str, list[dict]]:
    readme = next((p for p in repo.iterdir() if p.is_file() and p.name.lower().startswith("readme")), None)
    rd = _read(readme) if readme else ""
    rdl = rd.lower()
    inv = ledger["inventory"]
    rites = {r["id"]: r for r in (report or {}).get("rites", [])}
    video = re.search(r"https?://(www\.)?(youtube\.com|youtu\.be)/\S+", rd)
    imgs = len(re.findall(r"!\[[^\]]*\]\([^)]+\)", rd)) + len(re.findall(r"<img\s", rd, re.I))
    tests = sum(1 for p in repo.rglob("*") if p.is_file() and re.search(r"(test|spec)[^/\\]*\.(kt|py|ts|tsx|js|java)$", p.name, re.I)
                and "node_modules" not in p.parts)
    specs_done = sum(s["tasks_done"] for s in inv["specs"])
    specs_total = sum(s["tasks_total"] for s in inv["specs"])
    proof = (repo / "docs" / "kiro" / "KIRO_PROOF.md").is_file()
    m = re.search(r"## Kiro Crew sessions \((\d+)\)", _read(repo / "docs" / "kiro" / "KIRO_PROOF.md"))
    sessions = int(m.group(1)) if m else 0
    installs = any(k in rdl for k in ("install", "download", "releases"))

    return {
        "impact": [
            _fact(bool(re.search(r"\b(problem|why|so that|helps|for people|you )", rdl)), "README says what problem it solves and for whom", "README"),
            _fact(installs, "A judge can install or open it from the README", "README"),
            _fact("testing" in rdl or "how to test" in rdl, "README has testing steps for judges", "README"),
            _fact(rites.get("readme", {}).get("status") == "pass", "Readme rite passes", "rites"),
        ],
        "tech": [
            _fact(len(inv["specs"]) > 0, f"{len(inv['specs'])} specs, {specs_done} of {specs_total} tasks ticked", ".kiro/specs"),
            _fact(len(inv["steering"]) > 0, f"{len(inv['steering'])} steering files", ".kiro/steering"),
            _fact(len(inv["hooks"]) > 0, f"{len(inv['hooks'])} hooks", ".kiro/hooks"),
            _fact(len(inv["agents"]) + len(inv["skills"]) > 0, f"{len(inv['agents'])} agents, {len(inv['skills'])} skills", ".kiro"),
            _fact(proof, f"Kiro proof file with {sessions} Kiro Crew sessions", "docs/kiro/KIRO_PROOF.md"),
            _fact("mcp" in rdl, "README names MCP use", "README"),
            _fact(tests > 0, f"{tests} test files", "repo"),
            _fact(rites.get("secrets", {}).get("status") == "pass", "No secrets in committed code", "rites"),
        ],
        "design": [
            _fact(imgs >= 3, f"{imgs} images in the README", "README"),
            _fact(rites.get("clean", {}).get("status") == "pass", "What is on GitHub matches the disk", "rites"),
            _fact(bool(re.search(r"\b(accessib|talkback|reduced motion|contrast)", rdl)), "README mentions accessibility", "README"),
        ],
        "innovation": [
            _fact(len(re.findall(r"^\s*[-*]\s+\*\*", rd, re.M)) >= 4, "README lists distinct named features", "README"),
            _fact(bool(re.search(r"\b(unlike|instead of|first|new way|no other)", rdl)), "README says how it differs from what exists", "README"),
        ],
        "presentation": [
            _fact(bool(video), "README links a YouTube video" if video else "No YouTube video linked in the README", "README"),
            _fact(bool(kit), f"Demo kit ready, {kit['total_seconds']} s" if kit else "No demo kit yet", "Crypt Keeper"),
            _fact(bool(kit) and kit["total_seconds"] <= 180, "Demo plan fits under 3 minutes", "Crypt Keeper"),
            _fact(bool(kit) and any("kiro" in s.get("onscreen_text", "").lower() for s in kit.get("scenes", [])),
                  "Demo plan has a scene that shows Kiro", "Crypt Keeper"),
        ],
    }


def clean_criteria(raw) -> dict:
    if not isinstance(raw, dict) or not isinstance(raw.get("criteria"), list) or not raw["criteria"]:
        raise ValueError("Criteria need a non-empty list under 'criteria'")
    crit = []
    for c in raw["criteria"][:12]:
        if not isinstance(c, dict) or not str(c.get("name", "")).strip():
            continue
        crit.append({"name": str(c["name"]).strip()[:80], "description": str(c.get("description", ""))[:1200],
                     "weight": float(c.get("weight", 0) or 0)})
    if not crit:
        raise ValueError("No usable criteria")
    if not any(c["weight"] for c in crit):
        for c in crit:
            c["weight"] = round(1 / len(crit), 4)
    for c in crit:
        c["group"] = group_of(c)
    return {
        "hackathon": str(raw.get("hackathon", ""))[:80],
        "scale": max(1, min(100, int(raw.get("scale", 10) or 10))),
        "stages": str(raw.get("stages", ""))[:1200],
        "judges": str(raw.get("judges", ""))[:1200],
        "source": str(raw.get("source", ""))[:200],
        "criteria": crit,
    }


def clean_verdict(raw, criteria: dict) -> dict:
    """Accept a verdict only if every criterion has 3 blind passes, evidence and a gap."""
    if not isinstance(raw, dict) or not isinstance(raw.get("scores"), list):
        raise ValueError("A verdict needs 'scores'")
    scale = criteria["scale"]
    by_name = {str(s.get("criterion", "")).strip().lower(): s for s in raw["scores"] if isinstance(s, dict)}
    rows, total = [], 0.0
    for c in criteria["criteria"]:
        s = by_name.get(c["name"].lower())
        if not s:
            raise ValueError(f"No score for '{c['name']}'")
        passes = [float(p) for p in s.get("passes", []) if isinstance(p, (int, float))]
        if len(passes) < 3:
            raise ValueError(f"'{c['name']}' needs 3 blind passes")
        if any(p < 0 or p > scale for p in passes):
            raise ValueError(f"'{c['name']}' has a score outside 0 to {scale}")
        cites = [str(x)[:300] for x in s.get("evidence", []) if str(x).strip()]
        gaps = [str(x)[:300] for x in s.get("gaps", []) if str(x).strip()]
        if not cites:
            raise ValueError(f"'{c['name']}' cites no evidence")
        if not gaps:
            raise ValueError(f"'{c['name']}' names no gap; every score must say what would raise it")
        med = statistics.median(passes)
        rows.append({"criterion": c["name"], "group": c["group"], "weight": c["weight"], "passes": passes,
                     "score": med, "spread": max(passes) - min(passes), "evidence": cites[:8], "gaps": gaps[:8],
                     "fix_first": str(s.get("fix_first", ""))[:300]})
        total += med / scale * c["weight"]
    return {"scale": scale, "rows": rows, "overall": round(total * 100, 1),
            "stage_one": str(raw.get("stage_one", ""))[:400],
            "summary": str(raw.get("summary", ""))[:1200],
            "judged_at": str(raw.get("judged_at", ""))[:40]}
