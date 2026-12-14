#!/usr/bin/env python3
"""Beats file -> TTS per scene (cached) -> public/<name>.json + .wav for the Doodle composition.

  python scripts/export_doodle.py plans/2026-10-23-001.beats.json --name 2026-10-23-001

Differences from the old export_remotion.py (which made the narration sound choppy):
  * TTS runs once per *scene* (1-3 sentences together), so intonation flows across sentences.
  * Scenes are cross-faded; no digital silence is inserted, so the ambience the voice clone
    carries never gets hard-cut at sentence ends.
  * Subtitle "beats" (short phrases) are timed inside the scene audio by syllable weight and
    snapped to the quietest nearby moment.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SKILL = Path.home() / ".claude" / "skills" / "youtube-to-reels"
sys.path.insert(0, str(SKILL / "scripts"))
import make_reel as mr  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
FPS = mr.FPS
SR = mr.SR
LEAD, TAIL, XFADE = 0.3, 0.7, 0.22


def say_of(b):
    return b.get("say", b["text"]).replace(chr(10), " ")


def weight(say):
    syl = len(re.sub(r"[^0-9A-Za-z가-힣]", "", say))
    pause = 3.0 if re.search(r"[.!?]$", say) else 1.5 if re.search(r"[,]$", say) else 0
    return max(1.0, syl + pause)


def snap(a, t, rad=0.28):
    """move boundary t (s) to the quietest 20 ms window within +-rad."""
    win = int(0.02 * SR)
    lo, hi = max(0, int((t - rad) * SR)), min(len(a) - win, int((t + rad) * SR))
    if hi <= lo:
        return t
    best, bt = 9, t
    for i in range(lo, hi, win // 2):
        e = float(np.sqrt(np.mean(a[i:i + win] ** 2))) + 0.002 * abs(i / SR - t)
        if e < best:
            best, bt = e, i / SR
    return bt


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("beats")
    ap.add_argument("--name", required=True)
    ap.add_argument("--cache", default=str(REPO.parent / "media" / "cache" / "tts-doodle"))
    a = ap.parse_args()

    plan = json.loads(Path(a.beats).read_text(encoding="utf-8"))
    cache = Path(a.cache)
    items = []
    for si, sc in enumerate(plan["scenes"]):
        text = " ".join(mr.tts_text(say_of(b)) for b in sc["beats"])
        sc["_say"] = text
        sc["_id"] = mr.sent_id("dd", si, 0, text)
        items.append((sc["_id"], text))
    mr.run_tts(items, str(cache), str(SKILL / "assets" / "ref_voice.wav"), str(SKILL / "assets" / "ref_voice.txt"))

    xf = int(XFADE * SR)
    track = np.zeros(int(LEAD * SR), dtype=np.float32)
    beats = []
    for sc in plan["scenes"]:
        w = mr.read_wav(str(cache / (sc["_id"] + ".wav")))[0]
        idx = np.where(np.abs(w) > 0.012)[0]
        w = w[max(0, idx[0] - int(0.03 * SR)):] if len(idx) else w
        # soft tail: keep the natural decay, fade it instead of chopping to silence
        end = np.where(np.abs(w) > 0.03)[0]
        w = w[: min(len(w), (end[-1] if len(end) else len(w)) + int(0.25 * SR))]
        fo = min(len(w), xf)
        w[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
        t0 = len(track) / SR
        if len(track) > xf:
            # overlap: previous tail (already faded) + this scene's head (faded in)
            head = min(len(w), xf)
            w[:head] *= np.linspace(0, 1, head, dtype=np.float32)
            t0 = (len(track) - xf) / SR
            track = np.concatenate([track, np.zeros(len(w) - xf, dtype=np.float32)])
            track[len(track) - len(w):] += w
        else:
            track = np.concatenate([track, w])
        dur = len(w) / SR
        ws = np.array([weight(say_of(b)) for b in sc["beats"]])
        edges = np.concatenate([[0], np.cumsum(ws)]) / ws.sum() * (dur - 0.1)
        ab = [t0 + e for e in edges]
        for k in range(1, len(ab) - 1):
            ab[k] = snap(track, ab[k])
        ab[0] = t0 if not beats else beats[-1]["b"]
        ab[-1] = t0 + dur
        for k, b in enumerate(sc["beats"]):
            beats.append({**{x: b[x] for x in b if x != "say"}, "a": round(ab[k], 3), "b": round(ab[k + 1], 3)})
    track = np.concatenate([track, np.zeros(int(TAIL * SR), dtype=np.float32)])
    total = len(track) / SR
    if total > mr.MAX_SECONDS:
        print(f"!! {total:.1f}s exceeds {mr.MAX_SECONDS}s")
    # beats are contiguous: each lasts until the next starts
    for i, b in enumerate(beats):
        b["b"] = beats[i + 1]["a"] if i + 1 < len(beats) else round(total, 3)
    beats[0]["a"] = 0.0

    n = int(np.ceil(total * FPS))
    win = int(SR / FPS)
    env = np.array([np.sqrt(np.mean(track[i * win:(i + 1) * win] ** 2)) if i * win < len(track) else 0 for i in range(n)])
    p = np.percentile(env[env > 0.003], 90) if (env > 0.003).any() else 1
    env = np.convolve(np.clip(env / (p * 1.1), 0, 1), [0.25, 0.5, 0.25], mode="same")

    pub = REPO / "public"
    raw = cache / f"{a.name}_raw.wav"
    mr.write_wav(str(raw), track)
    subprocess.run([mr.ffmpeg_exe(), "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "48000", "-ac", "1", str(pub / f"{a.name}.wav")], check=True)
    data = {"fps": FPS, "total": round(total, 3), "frames": n, "title": plan["title"], "audio": f"{a.name}.wav",
            "amp": [round(float(x), 2) for x in env], "beats": beats}
    (pub / f"{a.name}.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    print(f"{a.name}: {total:.1f}s, {len(beats)} beats")


if __name__ == "__main__":
    main()
