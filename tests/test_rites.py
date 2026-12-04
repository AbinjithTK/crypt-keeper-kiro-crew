"""Run with: python -m unittest discover tests"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

import demo  # noqa: E402
import judge  # noqa: E402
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


class DemoKit(unittest.TestCase):
    README = ("# Ghost Notes: haunted edition\n\nA notes app that forgets what you never read. "
              "Old notes fade like ghosts.\n\n## Features\n\n"
              "- **Fading notes.** Notes you never open fade a little each week.\n"
              "- **Seance search.** Search finds faded notes and brings them back.\n")

    def setUp(self):
        self.repo = make_repo({"README.md": self.README, ".kiro/specs/a/tasks.md": "- [x] a\n"})
        self.ledger = rites.build_ledger(str(self.repo))

    def test_draft_has_tags_scenes_and_fits_three_minutes(self):
        kit = demo.draft_kit(self.repo, self.ledger, "angle")
        self.assertLessEqual(kit["total_seconds"], 180)
        self.assertIn("<intrigued>", kit["voiceover"])
        self.assertEqual([s["onscreen_text"] for s in kit["scenes"] if s["kind"] == "feature"],
                         ["Fading notes", "Seance search"])
        self.assertTrue(all(s["motion"] for s in kit["scenes"]))
        self.assertIn("16:9", kit["thumbnail_prompt"])

    def test_styles(self):
        self.assertIn("[intrigued]", demo.draft_kit(self.repo, self.ledger, "square")["voiceover"])
        plain = demo.draft_kit(self.repo, self.ledger, "plain")["voiceover"]
        self.assertNotIn("<", plain)

    def test_scene_slot_is_never_shorter_than_its_read(self):
        for s in demo.draft_kit(self.repo, self.ledger)["scenes"]:
            self.assertGreaterEqual(s["seconds"] * demo.WORDS_PER_SECOND + 1, len(s["voiceover"].split()))

    def test_clean_kit_rejects_missing_parts_and_restarts_timing(self):
        with self.assertRaises(ValueError):
            demo.clean_kit({"voiceover": "x"})
        kit = demo.clean_kit({"voiceover": "<warm> Hi", "thumbnail_prompt": "p",
                              "scenes": [{"seconds": 5}, {"seconds": 999}]})
        self.assertEqual([s["start"] for s in kit["scenes"]], [0, 5])
        self.assertEqual(kit["total_seconds"], 65)
        self.assertEqual(kit["voiceover_plain"], "Hi")


class Tribunal(unittest.TestCase):
    CRIT = {"hackathon": "T", "scale": 10, "criteria": [
        {"name": "Potential Impact", "description": "real problem for a real audience"},
        {"name": "Presentation", "description": "Does the video demonstrate it"}]}

    def test_criteria_groups_and_even_weights(self):
        c = judge.clean_criteria(self.CRIT)
        self.assertEqual([x["group"] for x in c["criteria"]], ["impact", "presentation"])
        self.assertEqual([x["weight"] for x in c["criteria"]], [0.5, 0.5])

    def _score(self, name, passes, ev=("README"), gaps=("no video")):
        return {"criterion": name, "passes": passes, "evidence": [ev] if ev else [], "gaps": [gaps] if gaps else []}

    def test_verdict_uses_median_and_weights(self):
        c = judge.clean_criteria(self.CRIT)
        v = judge.clean_verdict({"scores": [self._score("Potential Impact", [6, 8, 10]),
                                            self._score("Presentation", [2, 2, 3])]}, c)
        self.assertEqual([r["score"] for r in v["rows"]], [8, 2])
        self.assertEqual(v["overall"], 50.0)

    def test_verdict_refuses_unbacked_scores(self):
        c = judge.clean_criteria(self.CRIT)
        bad = [
            [self._score("Potential Impact", [8, 8])],                          # two passes
            [self._score("Potential Impact", [8, 8, 11])],                      # off scale
            [self._score("Potential Impact", [8, 8, 8], ev=None)],              # no evidence
            [self._score("Potential Impact", [8, 8, 8], gaps=None)],            # no gap
        ]
        for scores in bad:
            scores.append(self._score("Presentation", [5, 5, 5]))
            with self.assertRaises(ValueError):
                judge.clean_verdict({"scores": scores}, c)
        with self.assertRaises(ValueError):
            judge.clean_verdict({"scores": [self._score("Presentation", [5, 5, 5])]}, c)  # criterion missing

    def test_missing_video_is_a_failed_fact(self):
        repo = make_repo({"README.md": "# X\n\nInstall it.\n"})
        ev = judge.evidence(repo, rites.build_ledger(str(repo)), None, None)
        self.assertFalse(ev["presentation"][0]["ok"])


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
