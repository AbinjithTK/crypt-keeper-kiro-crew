"""The crypt: a small JSON file holding the repos you watch and their last check.

Shared by the HTTP backend and the command line tool the agent uses, so a check
the agent runs at night shows up on the page in the morning.
"""
from __future__ import annotations

import json
import os
import tempfile
import threading
from pathlib import Path

_LOCK = threading.Lock()


def data_dir() -> Path:
    raw = os.environ.get("CRYPT_KEEPER_DATA") or os.environ.get("KIROCREW_APP_DATA_DIR")
    base = Path(raw) if raw else Path.home() / ".kiro" / "crew" / "app-data" / "crypt-keeper"
    base.mkdir(parents=True, exist_ok=True)
    return base


def _file() -> Path:
    return data_dir() / "crypt.json"


def load() -> dict:
    try:
        data = json.loads(_file().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    data.setdefault("graves", {})
    return data


def save(data: dict) -> None:
    with _LOCK:
        target = _file()
        fd, tmp = tempfile.mkstemp(dir=target.parent, prefix=".crypt-", suffix=".json")
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        os.replace(tmp, target)


def grave(data: dict, repo: str) -> dict:
    return data["graves"].setdefault(repo, {"repo": repo, "since": None, "until": None,
                                            "last": None, "sessions": []})
