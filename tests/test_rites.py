"""Run with: python -m unittest discover tests"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

import rites  # noqa: E402
from server import clean_sessions, route_of  # noqa: E402


def make_repo(files: dict[str, str], ignore: str = "") -> Path:
    root = Path(tempfile.mkdtemp(prefix="ck-"))
    for name, text in files.items():
        p = root / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")
    if ignore:
        (root / ".gitignore").write_text(ignore, encoding="utf-8")
    run = lambda *a: subprocess.run(["git", "-C", str(root), *a], check=True, capture_output=True)  # noqa: E731
    run("init", "-q")
    run("add", "-A")
    run("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "init")
    return root


def by_id(report):
    return {r["id"]: r for r in report["rites"]}


class Rites(unittest.TestCase):
    def test_clean_repo_passes_core_rites(self):
        repo = make_repo({
            "LICENSE": "Apache License\nVersion 2.0",
            "README.md": "install build run " + "word " * 100,
            ".kiro/steering/product.md": "# Product rules",
            ".kiro/specs/feature/tasks.md": "- [x] one\n- [ ] two\n",
        })
        r = by_id(rites.run_rites(str(repo)))
        for rid in ("secrets", "kiro", "license", "readme", "large"):
            self.assertEqual(r[rid]["status"], "pass", rid)

    def test_secret_is_found_and_masked(self):
        key = "AIza" + "Q" * 35
        repo = make_repo({"a.kt": f'val k = "{key}"'})
        r = by_id(rites.run_rites(str(repo)))["secrets"]
        self.assertEqual(r["status"], "fail")
        text = json.dumps(r)
        self.assertNotIn(key, text)
        self.assertIn("a.kt", text)

    def test_sensitive_file_is_flagged(self):
        repo = make_repo({"android/local.properties": "sdk.dir=x"})
        self.assertEqual(by_id(rites.run_rites(str(repo)))["secrets"]["status"], "fail")

    def test_ignored_kiro_fails(self):
        repo = make_repo({"README.md": "x"}, ignore=".kiro/\n")
        (repo / ".kiro").mkdir()
        (repo / ".kiro" / "a.md").write_text("x")
        self.assertEqual(by_id(rites.run_rites(str(repo)))["kiro"]["status"], "fail")

    def test_commit_outside_window_warns(self):
        repo = make_repo({"x.txt": "x"})
        r = by_id(rites.run_rites(str(repo), "2000-01-01T00:00Z", "2000-01-02T00:00Z"))["window"]
        self.assertEqual(r["status"], "warn")
        self.assertEqual(len(r["details"]), 1)

    def test_not_a_repo_is_a_clear_error(self):
        with self.assertRaises(rites.RiteError):
            rites.run_rites(tempfile.mkdtemp())

    def test_ledger_counts_tasks(self):
        repo = make_repo({".kiro/specs/feature/tasks.md": "- [x] a\n- [X] b\n- [ ] c\n"})
        spec = rites.build_ledger(str(repo))["inventory"]["specs"][0]
        self.assertEqual((spec["tasks_done"], spec["tasks_total"]), (2, 3))

    def test_mask_keeps_ends_only(self):
        self.assertEqual(rites.mask("abcd1234wxyz"), "abcd****wxyz")


class Server(unittest.TestCase):
    def test_route_prefix_is_stripped(self):
        self.assertEqual(route_of("/api/apps/crypt-keeper/graves?repo=a")[0], "/graves")
        self.assertEqual(route_of("/api/graves")[0], "/graves")
        self.assertEqual(route_of("/api/apps/crypt-keeper/ledger?repo=F%3A%5Cx")[1]["repo"], "F:\\x")

    def test_sessions_are_trimmed_and_titled(self):
        out = clean_sessions([{"title": " T ", "date": "2026-12-01", "chat": "secret"}, {"title": ""}, "x"])
        self.assertEqual(out, [{"title": "T", "date": "2026-12-01", "note": ""}])


if __name__ == "__main__":
    unittest.main()
