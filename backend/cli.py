"""Command line door to the crypt, for the Crypt Keeper agent and for people.

  python cli.py rite <repo> [--since ISO] [--until ISO]   check a repo and record it
  python cli.py ledger <repo>                             print the Kiro evidence as JSON
  python cli.py sessions <repo> <file.json>               record the Kiro Crew sessions list
  python cli.py epitaph <repo> [--write]                  print, or write, docs/kiro/KIRO_PROOF.md
  python cli.py demo <repo> [--style angle|square|plain] [--draft] [--save kit.json] [--write] [--markdown]
                                                          demo kit: voice-over, thumbnail prompt, scenes

Output is JSON (or markdown for epitaph) on stdout. Exit code 2 means a rite failed.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import demo  # noqa: E402
import judge  # noqa: E402
import rites  # noqa: E402
import store  # noqa: E402
from server import clean_sessions, get_kit, tribunal_state, write_epitaph, write_kit  # noqa: E402


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="crypt-keeper")
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("rite")
    r.add_argument("repo")
    r.add_argument("--since")
    r.add_argument("--until")
    sub.add_parser("ledger").add_argument("repo")
    s = sub.add_parser("sessions")
    s.add_argument("repo")
    s.add_argument("file")
    k = sub.add_parser("demo")
    k.add_argument("repo")
    k.add_argument("--style", choices=["angle", "square", "plain"], default="angle")
    k.add_argument("--draft", action="store_true", help="ignore a saved kit and print a fresh draft")
    k.add_argument("--save", metavar="KIT_JSON", help="store a kit the Keeper wrote")
    k.add_argument("--write", action="store_true", help="write the kit to docs/demo/ in the repo")
    k.add_argument("--markdown", action="store_true")
    t = sub.add_parser("judge")
    t.add_argument("repo")
    t.add_argument("--criteria", metavar="CRITERIA_JSON", help="store the event's criteria")
    t.add_argument("--verdict", metavar="VERDICT_JSON", help="store a verdict (checked before saving)")
    e = sub.add_parser("epitaph")
    e.add_argument("repo")
    e.add_argument("--write", action="store_true")
    a = ap.parse_args(argv)

    try:
        data = store.load()
        if a.cmd == "rite":
            known = data["graves"].get(str(rites.resolve_repo(a.repo)), {})
            report = rites.run_rites(a.repo, a.since or known.get("since"), a.until or known.get("until"))
            g = store.grave(data, report["repo"])
            g.update({"since": report["since"], "until": report["until"], "last": report})
            store.save(data)
            print(json.dumps(report, indent=2))
            return 2 if report["counts"]["fail"] else 0
        if a.cmd == "ledger":
            print(json.dumps(rites.build_ledger(a.repo), indent=2))
            return 0
        repo = str(rites.resolve_repo(a.repo))
        g = store.grave(data, repo)
        if a.cmd == "sessions":
            raw = json.loads(Path(a.file).read_text(encoding="utf-8-sig"))
            g["sessions"] = clean_sessions(raw)
            store.save(data)
            print(json.dumps({"recorded": len(g["sessions"])}))
            return 0
        if a.cmd == "judge":
            if a.criteria:
                g["criteria"] = judge.clean_criteria(json.loads(Path(a.criteria).read_text(encoding="utf-8-sig")))
                g.pop("verdict", None)
            if a.verdict:
                if not g.get("criteria"):
                    raise ValueError("Store the criteria first")
                g["verdict"] = judge.clean_verdict(json.loads(Path(a.verdict).read_text(encoding="utf-8-sig")), g["criteria"])
            store.save(data)
            print(json.dumps(tribunal_state(g), indent=2))
            return 0
        if a.cmd == "demo":
            if a.save:
                g["demo"] = demo.clean_kit(json.loads(Path(a.save).read_text(encoding="utf-8-sig")))
                store.save(data)
            kit = get_kit(g, a.style, a.draft)
            if a.write:
                print(json.dumps({"written": write_kit(repo, kit)}, indent=2))
            elif a.markdown:
                print(demo.kit_markdown(kit))
            else:
                print(json.dumps(kit, indent=2))
            return 0
        text = rites.epitaph_markdown(g.get("last"), rites.build_ledger(repo), g.get("sessions", []))
        if a.write:
            print(json.dumps({"written": write_epitaph(repo, text)}))
        else:
            print(text)
        return 0
    except (rites.RiteError, ValueError) as err:
        print(json.dumps({"error": str(err)}), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
