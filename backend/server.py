"""Crypt Keeper backend, run by Kiro Crew on a loopback port.

Routes (the gateway forwards /api/apps/crypt-keeper/<route>):
  GET    /health
  GET    /graves                       every watched repo and its last check
  POST   /graves   {path, since, until} watch a repo (runs the rites once)
  DELETE /graves?repo=...              stop watching (nothing on disk is touched)
  POST   /rite     {repo}              run the rites again
  GET    /ledger?repo=...              the Kiro evidence read from .kiro and git
  POST   /sessions {repo, sessions}    the Kiro Crew sessions the owner lists as proof
  GET    /epitaph?repo=...             the proof markdown, preview only
  POST   /epitaph  {repo}              write it to docs/kiro/KIRO_PROOF.md in the repo
  GET    /demo?repo=&style=&draft=1    demo kit: tagged voice-over, thumbnail prompt, scenes
  POST   /demo     {repo, kit}         save a kit the Keeper wrote
  POST   /demo/write {repo, style}     write the kit to docs/demo/ in the repo

Standard library only. Binds 127.0.0.1.
"""
from __future__ import annotations

import json
import os
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))

import demo  # noqa: E402
import judge  # noqa: E402
import rites  # noqa: E402
import store  # noqa: E402

PORT = int(os.environ.get("PORT", 9177))
APP = "crypt-keeper"
PREFIXES = (f"/api/apps/{APP}", f"/apps/{APP}", "/api")
MAX_BODY = 256 * 1024
EPITAPH_PATH = Path("docs") / "kiro" / "KIRO_PROOF.md"


def route_of(raw: str) -> tuple[str, dict]:
    parts = urlsplit(raw)
    path = parts.path
    for p in PREFIXES:
        if path == p or path.startswith(p + "/"):
            path = path[len(p):]
            break
    return (path.rstrip("/") or "/"), {k: v[0] for k, v in parse_qs(parts.query).items()}


def clean_sessions(raw) -> list[dict]:
    out = []
    if not isinstance(raw, list):
        return out
    for s in raw[:200]:
        if not isinstance(s, dict):
            continue
        title = str(s.get("title", "")).strip()[:140]
        if not title:
            continue
        out.append({"title": title, "date": str(s.get("date", "")).strip()[:32],
                    "note": str(s.get("note", "")).strip()[:200]})
    return out


def write_epitaph(repo: str, text: str) -> str:
    root = rites.resolve_repo(repo)
    target = root / EPITAPH_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text, encoding="utf-8")
    return str(target)


def get_kit(g: dict, style: str, force_draft: bool) -> dict:
    style = style if style in ("angle", "square", "plain") else "angle"
    if g.get("demo") and not force_draft:
        return g["demo"]
    root = rites.resolve_repo(g["repo"])
    return demo.draft_kit(root, rites.build_ledger(g["repo"]), style)


def write_kit(repo: str, kit: dict) -> list[str]:
    root = rites.resolve_repo(repo)
    d = root / "docs" / "demo"
    d.mkdir(parents=True, exist_ok=True)
    files = {
        "DEMO_KIT.md": demo.kit_markdown(kit),
        "voiceover.txt": kit["voiceover"],
        "voiceover-plain.txt": kit.get("voiceover_plain", ""),
        "thumbnail-prompt.txt": kit["thumbnail_prompt"] + "\n\nNegative: " + kit.get("thumbnail_negative", ""),
        "scenes.json": json.dumps(kit["scenes"], indent=2),
    }
    for name, text in files.items():
        (d / name).write_text(text, encoding="utf-8")
    return [str(d / n) for n in files]


def tribunal_state(g: dict) -> dict:
    root = rites.resolve_repo(g["repo"])
    ev = judge.evidence(root, rites.build_ledger(g["repo"]), g.get("last"), g.get("demo"))
    return {"criteria": g.get("criteria"), "evidence": ev, "verdict": g.get("verdict")}


class Handler(BaseHTTPRequestHandler):
    def _json(self, code: int, data) -> None:
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _body(self) -> dict:
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0:
            return {}
        if n > MAX_BODY:
            raise rites.RiteError("Request is too large")
        try:
            data = json.loads(self.rfile.read(n) or b"{}")
        except ValueError as e:
            raise rites.RiteError("Body is not JSON") from e
        return data if isinstance(data, dict) else {}

    def _dispatch(self, method: str) -> None:
        path, q = route_of(self.path)
        try:
            self._json(200, self._handle(method, path, q))
        except rites.RiteError as e:
            self._json(400, {"code": "bad_request", "error": str(e)})
        except KeyError:
            self._json(404, {"code": "not_found", "error": "That repo is not in the crypt"})
        except LookupError:
            self._json(404, {"code": "not_found", "error": f"No route {method} {path}"})
        except Exception as e:  # last resort: say what broke instead of hanging up
            self._json(500, {"code": "internal", "error": f"{type(e).__name__}: {e}"})

    def _handle(self, method: str, path: str, q: dict):
        if method == "GET" and path == "/health":
            return {"status": "ok", "app": APP}
        data = store.load()
        if method == "GET" and path == "/graves":
            return {"graves": list(data["graves"].values())}
        if method == "POST" and path == "/graves":
            b = self._body()
            report = rites.run_rites(b.get("path", ""), b.get("since") or None, b.get("until") or None)
            g = store.grave(data, report["repo"])
            g.update({"since": report["since"], "until": report["until"], "last": report})
            store.save(data)
            return g
        if method == "DELETE" and path == "/graves":
            data["graves"].pop(q.get("repo", ""))
            store.save(data)
            return {"ok": True}
        if method == "POST" and path == "/rite":
            b = self._body()
            g = data["graves"][b.get("repo", "")]
            g["last"] = rites.run_rites(g["repo"], g.get("since"), g.get("until"))
            store.save(data)
            return g
        if method == "GET" and path == "/ledger":
            g = data["graves"][q.get("repo", "")]
            return rites.build_ledger(g["repo"])
        if method == "POST" and path == "/sessions":
            b = self._body()
            g = data["graves"][b.get("repo", "")]
            g["sessions"] = clean_sessions(b.get("sessions"))
            store.save(data)
            return g
        if method == "GET" and path == "/demo":
            g = data["graves"][q.get("repo", "")]
            return get_kit(g, q.get("style", "angle"), q.get("draft") == "1")
        if method == "POST" and path == "/demo":
            b = self._body()
            g = data["graves"][b.get("repo", "")]
            try:
                g["demo"] = demo.clean_kit(b.get("kit"))
            except ValueError as e:
                raise rites.RiteError(str(e)) from e
            store.save(data)
            return g["demo"]
        if method == "POST" and path == "/demo/write":
            b = self._body()
            g = data["graves"][b.get("repo", "")]
            return {"written": write_kit(g["repo"], get_kit(g, b.get("style", "angle"), False))}
        if method == "GET" and path == "/tribunal":
            g = data["graves"][q.get("repo", "")]
            return tribunal_state(g)
        if method == "POST" and path == "/tribunal/criteria":
            b = self._body()
            g = data["graves"][b.get("repo", "")]
            try:
                g["criteria"] = judge.clean_criteria(b.get("criteria"))
            except ValueError as e:
                raise rites.RiteError(str(e)) from e
            g.pop("verdict", None)
            store.save(data)
            return tribunal_state(g)
        if method == "POST" and path == "/tribunal/verdict":
            b = self._body()
            g = data["graves"][b.get("repo", "")]
            if not g.get("criteria"):
                raise rites.RiteError("Load the criteria first")
            try:
                g["verdict"] = judge.clean_verdict(b.get("verdict"), g["criteria"])
            except ValueError as e:
                raise rites.RiteError(str(e)) from e
            store.save(data)
            return tribunal_state(g)
        if path == "/epitaph" and method in ("GET", "POST"):
            repo = q.get("repo", "") if method == "GET" else self._body().get("repo", "")
            g = data["graves"][repo]
            text = rites.epitaph_markdown(g.get("last"), rites.build_ledger(g["repo"]), g.get("sessions", []))
            if method == "GET":
                return {"markdown": text, "target": str(Path(g["repo"]) / EPITAPH_PATH)}
            return {"written": write_epitaph(g["repo"], text)}
        raise LookupError(path)

    def do_GET(self):
        self._dispatch("GET")

    def do_POST(self):
        self._dispatch("POST")

    def do_DELETE(self):
        self._dispatch("DELETE")

    def log_message(self, *args):
        pass


class Server(HTTPServer):
    # On Windows SO_REUSEADDR lets a second copy bind a live port; Kiro Crew
    # detects a port clash by the child dying on bind, so let that bind fail.
    allow_reuse_address = not sys.platform.startswith("win")


if __name__ == "__main__":
    print(f"{APP} backend on 127.0.0.1:{PORT}")
    Server(("127.0.0.1", PORT), Handler).serve_forever()
