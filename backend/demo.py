"""The demo kit: a voice-over with expression tags, a thumbnail prompt and a
motion graphics scene list, drafted from the repo's own README and .kiro.

The draft is plain code so it always works offline. The Crypt Keeper agent then
rewrites it with real judgement (skill step 4) and saves it back with
`cli.py demo <repo> --save kit.json`. A saved kit always wins over the draft.

Voice-over tags:
  angle  <warm> text          tags the way most prompt-style TTS reads them
  square [warm] text          tags in the bracket style some voice models use
  plain  text                 no tags, for captions or a voice that reads tags aloud
"""
from __future__ import annotations

import re
from pathlib import Path

WORDS_PER_SECOND = 2.4          # calm narration
MAX_SECONDS = 170               # stay under the 3 minute judging limit with room to spare
FEATURE_SECONDS = 14
MAX_FEATURES = 7

# Expression per scene kind, picked so the read has a shape: intrigue, empathy,
# delight on the features, confidence on the build, warmth on the close.
EXPRESSIONS = {
    "hook": ["intrigued", "soft"],
    "problem": ["empathetic"],
    "reveal": ["warm", "smiling"],
    "feature": ["curious", "delighted", "playful", "calm", "excited"],
    "kiro": ["confident"],
    "close": ["warm", "inviting"],
}

TRANSITIONS = ["fade through black", "fog wipe", "glitch cut", "match cut", "slide up", "light leak"]


def _strip_md(s: str) -> str:
    s = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", s)
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = s.replace("**", "").replace("`", "").replace("__", "")
    return re.sub(r"\s+", " ", s).strip()


def _sentences(text: str) -> list[str]:
    return [p.strip() for p in re.split(r"(?<=[.!?])\s+", text) if p.strip()]


def _fit(text: str, seconds: float) -> str:
    """Keep whole sentences until the line would run past its time slot."""
    budget = int(seconds * WORDS_PER_SECOND)
    out, used = [], 0
    for s in _sentences(text):
        n = len(s.split())
        # A short label like "Spooky Pomo." never stands alone: take its first sentence too.
        if out and used + n > budget and used >= 5:
            break
        out.append(s)
        used += n
    return " ".join(out) if out else text


def read_readme(repo: Path) -> dict:
    files = [p for p in repo.iterdir() if p.is_file() and p.name.lower().startswith("readme")]
    text = files[0].read_text(encoding="utf-8", errors="replace") if files else ""
    lines = text.splitlines()
    title = next((_strip_md(l[2:]) for l in lines if l.startswith("# ")), repo.name)
    pitch, para = "", []
    seen_title = False
    for l in lines:
        if l.startswith("# "):
            seen_title = True
            continue
        if not seen_title:
            continue
        if l.startswith("#"):
            break
        if l.strip():
            para.append(l.strip())
        elif para:
            break
    pitch = _strip_md(" ".join(para))
    features = []
    for m in re.finditer(r"^\s*[-*]\s+\*\*(.+?)\*\*\s*(.*)$", text, re.M):
        name = _strip_md(m.group(1)).rstrip(".:")
        body = _strip_md(m.group(2))
        if name and body and len(features) < MAX_FEATURES * 2:
            features.append({"name": name, "body": body})
    return {"title": title, "pitch": pitch, "features": features}


def _tag(expr: str, style: str) -> str:
    if style == "plain":
        return ""
    return f"<{expr}> " if style == "angle" else f"[{expr}] "


def draft_kit(repo: Path, ledger: dict, style: str = "angle") -> dict:
    info = read_readme(repo)
    product = info["title"].split(":")[0].strip() or info["title"]
    kiro_words = {"steering", "specs", "hooks", "kiro crew", "crypt keeper", "kiro"}
    feats = [f for f in info["features"] if f["name"].lower() not in kiro_words][:MAX_FEATURES]
    inv = ledger["inventory"]

    scenes: list[dict] = []

    def add(kind: str, secs: float, line: str, visual: str, onscreen: str, i: int = 0):
        exprs = EXPRESSIONS[kind]
        text = _fit(line, secs)
        # A slot is never shorter than its own read plus a breath.
        secs = max(secs, len(text.split()) / WORDS_PER_SECOND + 1)
        scenes.append({
            "kind": kind,
            "seconds": round(secs),
            "expression": exprs[i % len(exprs)],
            "voiceover": text,
            "visual": visual,
            "onscreen_text": onscreen,
            "motion": "",
            "transition": TRANSITIONS[len(scenes) % len(TRANSITIONS)],
        })

    first = _sentences(info["pitch"])
    add("hook", 7, first[0] if first else f"Meet {product}.",
        f"Phone screen in darkness. One element of {product} lights up, then the whole screen.",
        product)
    add("problem", 10,
        "Most of us open apps we did not mean to open, many times a day, and nothing on the screen helps us notice.",
        "Fast montage of an ordinary home screen, thumb scrolling, time ticking in the corner.",
        "Sound familiar?")
    add("reveal", 10, " ".join(first[1:3]) if len(first) > 1 else info["pitch"],
        f"Hero shot of {product} on a real phone, slow push in.", info["title"])
    for i, f in enumerate(feats):
        add("feature", FEATURE_SECONDS, f"{f['name']}. {f['body']}",
            f"Screen recording on the phone: {f['name'].lower()} in use. Zoom on the moment it reacts.",
            f["name"], i)
    add("kiro", 16,
        f"It was built with Kiro. {len(inv['specs'])} specs, {len(inv['steering'])} steering files and "
        f"{len(inv['hooks'])} hooks kept every change honest, and Kiro Crew ran the workers that built, "
        "reviewed and tested it on a real phone.",
        "Kiro Crew dashboard: a spec, the steering file, a hook firing, then the Crypt Keeper rites all at rest.",
        "Built with Kiro")
    add("close", 8, f"{product}. Download it, set it as your home screen, and see what it tells you.",
        "Logo lockup on the dark background, repo link and release link fade in.", "Link in the description")

    # Trim features until the whole read fits the limit.
    while sum(s["seconds"] for s in scenes) > MAX_SECONDS:
        idx = max((i for i, s in enumerate(scenes) if s["kind"] == "feature"), default=None)
        if idx is None:
            break
        scenes.pop(idx)

    t = 0
    for s in scenes:
        s["start"] = t
        t += s["seconds"]
        s["motion"] = motion_for(s)

    return {
        "source": "draft",
        "style": style,
        "product": product,
        "total_seconds": t,
        "scenes": scenes,
        "voiceover": voiceover_text(scenes, style),
        "voiceover_plain": voiceover_text(scenes, "plain"),
        "voice_direction": (
            "One narrator, warm and unhurried, close to the mic. Slight smile on the features, "
            "lower and slower on the hook. Leave half a second between scenes."
        ),
        "thumbnail_prompt": thumbnail_prompt(product, info, feats),
        "thumbnail_negative": "text artifacts, extra fingers, third party logos, brand names, watermark, blurry, cluttered",
        "thumbnail_text": product.upper()[:24],
    }


def motion_for(s: dict) -> str:
    k = s["kind"]
    if k == "hook":
        return "Black frame. Element fades in with a soft glow, 0.6 s ease out, slow 3 percent scale up for the whole shot."
    if k == "problem":
        return "Quick cuts on the beat, slight shake, a ticking counter in the corner counts up."
    if k == "reveal":
        return "Phone rises from the bottom with a spring, title types on letter by letter, 40 ms stagger."
    if k == "feature":
        return (f"Label '{s['onscreen_text']}' slides in from the left with a 6 px blur that clears, "
                "screen recording inside a phone frame, a ring highlights the key moment.")
    if k == "kiro":
        return "Split screen: code and spec on the left, the phone on the right. Checkmarks pop in one by one."
    return "Logo scales from 90 to 100 percent with a soft glow pulse, links fade in 0.3 s apart."


def voiceover_text(scenes: list[dict], style: str) -> str:
    out = []
    for s in scenes:
        mm, ss = divmod(s["start"], 60)
        line = _tag(s["expression"], style) + s["voiceover"]
        if style != "plain":
            line += " " + ("<pause 0.5s>" if style == "angle" else "[pause]")
        out.append(f"[{mm}:{ss:02d}] {line}" if style == "plain" else line)
    return "\n\n".join(out)


def thumbnail_prompt(product: str, info: dict, feats: list[dict]) -> str:
    key = feats[0]["name"].lower() if feats else "the main screen"
    return (
        f"YouTube thumbnail, 16:9, 1280x720. A real smartphone held at a slight angle, its screen showing "
        f"{product} with {key} clearly visible. Dark background with soft green glow and light fog, "
        f"subtle film grain. Strong contrast, one clear focal point, empty space on the left third for a "
        f"short bold title. Mood: {(_sentences(_strip_md(info['pitch'])) or [product])[0].rstrip('.')}. Photographic, sharp, no text in the image."
    )


def kit_markdown(kit: dict) -> str:
    out = [f"# Demo kit: {kit['product']}", "",
           f"Length {kit['total_seconds']} s. Source: {kit['source']}.", "",
           "## Voice direction", "", kit["voice_direction"], "",
           "## Voice-over (with expression tags)", "", kit["voiceover"], "",
           "## Thumbnail", "", f"Prompt: {kit['thumbnail_prompt']}", "",
           f"Negative: {kit['thumbnail_negative']}", "", f"Title text: {kit['thumbnail_text']}", "",
           "## Motion graphics scenes", ""]
    for i, s in enumerate(kit["scenes"], 1):
        mm, ss = divmod(s["start"], 60)
        out += [f"### {i}. {s['onscreen_text']} ({mm}:{ss:02d}, {s['seconds']} s)", "",
                f"- Voice <{s['expression']}>: {s['voiceover']}",
                f"- Visual: {s['visual']}",
                f"- Motion: {s['motion']}",
                f"- On screen: {s['onscreen_text']}",
                f"- Out: {s['transition']}", ""]
    return "\n".join(out)


REQUIRED = ("scenes", "voiceover", "thumbnail_prompt")


def clean_kit(raw) -> dict:
    """Validate a kit the agent wrote before it is stored."""
    if not isinstance(raw, dict) or not all(k in raw for k in REQUIRED):
        raise ValueError(f"A kit needs {', '.join(REQUIRED)}")
    scenes = []
    t = 0
    for s in raw["scenes"][:30]:
        if not isinstance(s, dict):
            continue
        secs = max(1, min(60, int(s.get("seconds", 10))))
        scenes.append({
            "kind": str(s.get("kind", "feature"))[:20],
            "seconds": secs,
            "start": t,
            "expression": str(s.get("expression", "warm"))[:30],
            "voiceover": str(s.get("voiceover", ""))[:800],
            "visual": str(s.get("visual", ""))[:500],
            "onscreen_text": str(s.get("onscreen_text", ""))[:80],
            "motion": str(s.get("motion", ""))[:500],
            "transition": str(s.get("transition", ""))[:60],
        })
        t += secs
    kit = {k: str(raw.get(k, ""))[:6000] for k in
           ("voiceover", "voiceover_plain", "voice_direction", "thumbnail_prompt",
            "thumbnail_negative", "thumbnail_text", "product", "style")}
    kit.update({"source": "keeper", "scenes": scenes, "total_seconds": t})
    if not kit["voiceover_plain"]:
        kit["voiceover_plain"] = re.sub(r"[<\[][^>\]]{1,30}[>\]]\s?", "", kit["voiceover"])
    return kit
