#!/usr/bin/env python3
"""Beats file -> TTS per scene (cached) -> public/<name>.json + .wav for the Doodle composition.

  python scripts/export_doodle.py plans/2026-10-23-001.beats.json --name 2026-10-23-001

2026-12 update (clean sentence endings + continuous BGM):
  * Every scene is generated with a short dummy word appended (" 네."). The TTS stops abruptly on
    its last sound, which used to clip the final "-니다/-요"; now the real ending decays naturally
    into silence and the scene is cut inside that silence, dropping the dummy.
  * Scenes are joined one after another (no overlapping fade), so no ending is ever faded away.
  * A bright synthesized BGM bed (make_bgm.py) runs continuously under the whole video (fades only
    at the very start/end), so there is no "gap" feeling at sentence ends.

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
import time
from pathlib import Path

import numpy as np

SKILL = Path.home() / ".claude" / "skills" / "youtube-to-reels"
sys.path.insert(0, str(SKILL / "scripts"))
import make_reel as mr  # noqa: E402
sys.path.insert(0, str(Path(__file__).resolve().parent))

REPO = Path(__file__).resolve().parent.parent
FPS = mr.FPS
SR = mr.SR
LEAD, TAIL = 0.3, 1.2
GAP = 0.65  # silence between scenes (was 0.10; user asked for longer pauses between sentences, 2026-12-21). Write one sentence per scene.
DUMMY = " 네."
BGM_DB = -21  # BGM level relative to the narration RMS
MIN_GAP_MS = 200  # pause between the sentence and the dummy word; shorter means the cut is not trustworthy
RETAKES = 3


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


def cut_at_ending(w):
    """Drop the dummy word: cut inside the silence between the real ending and the dummy."""
    win = int(0.01 * SR)
    n = len(w) // win
    e = np.array([np.sqrt(np.mean(w[i * win:(i + 1) * win] ** 2)) for i in range(n)])
    e = np.convolve(e, [1 / 3] * 3, mode="same")   # the voice clone carries a noise floor up to ~0.015
    TH = 0.03
    i = n - 1
    while i >= 0 and e[i] <= TH:         # silence at the very end of the file
        i -= 1
    k = i
    while k >= 0 and e[k] > TH:          # voiced run = the dummy word
        k -= 1
    run = i - k
    j = k
    while j >= 0 and e[j] <= TH:         # silence between the real ending and the dummy
        j -= 1
    gap = k - j                           # windows of silence
    if 8 <= run <= 130 and gap >= 12:
        cut = (j + 1) * win + min(int(0.28 * SR), int(gap * win * 0.7))
        out = w[:cut].copy()
        fo = min(len(out), int(0.05 * SR))
        out[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
        return out, f"clean cut, gap {gap * 10} ms, dummy {run * 10} ms"
    # fallback: keep everything, long soft tail
    end = np.where(np.abs(w) > 0.012)[0]
    out = w[: min(len(w), (end[-1] if len(end) else len(w)) + int(0.40 * SR))].copy()
    fo = min(len(out), int(0.18 * SR))
    out[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
    return out, "FALLBACK (no dummy gap found)"


def load_voice(path):
    """One cached take, with leading silence and the dummy word removed."""
    w = mr.read_wav(path)[0]
    idx = np.where(np.abs(w) > 0.012)[0]
    w = w[max(0, idx[0] - int(0.03 * SR)):] if len(idx) else w
    return cut_at_ending(w)


def bad_take(path):
    """True when the dummy word was not cleanly separated: either it stays in (a stray "네"), or a
    very short pause inside the sentence was mistaken for it and the real ending got cut."""
    how = load_voice(path)[1]
    m = re.search(r"gap (\d+) ms", how)
    return m is None or int(m[1]) < MIN_GAP_MS


def run_tts_checked(items, cache):
    """run_tts, then redo freshly generated takes that bad_take rejects (older takes are kept as is)."""
    new = [i for i, _ in items if not (cache / (i + ".wav")).exists()]
    for attempt in range(RETAKES + 1):
        mr.run_tts(items, str(cache), str(SKILL / "assets" / "ref_voice.wav"), str(SKILL / "assets" / "ref_voice.txt"))
        bad = [i for i in new if bad_take(str(cache / (i + ".wav")))]
        if not bad or attempt == RETAKES:
            break
        (cache / "rejected").mkdir(exist_ok=True)
        for i in bad:
            print(f"  retake {i} (attempt {attempt + 1})", flush=True)
            (cache / (i + ".wav")).replace(cache / "rejected" / f"{i}.{int(time.time())}.wav")
    for i in bad:
        print(f"!! {i} still bad after {RETAKES} retakes: reword this scene")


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
        text = " ".join(mr.tts_text(say_of(b)) for b in sc["beats"]) + DUMMY
        sc["_say"] = text
        sc["_id"] = mr.sent_id("dd", si, 0, text)
        items.append((sc["_id"], text))
    run_tts_checked(items, cache)

    track = np.zeros(int(LEAD * SR), dtype=np.float32)
    beats = []
    for sc in plan["scenes"]:
        w, how = load_voice(str(cache / (sc["_id"] + ".wav")))
        print(f"  scene {sc['_id']}: {len(w) / SR:.2f}s ({how})")
        t0 = len(track) / SR
        track = np.concatenate([track, w, np.zeros(int(GAP * SR), dtype=np.float32)])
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
    voice = cache / f"{a.name}_voice.wav"
    subprocess.run([mr.ffmpeg_exe(), "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "48000", "-ac", "1", str(voice)], check=True)
    # continuous BGM under the whole video
    import make_bgm
    v48 = np.frombuffer(subprocess.run([mr.ffmpeg_exe(), "-loglevel", "error", "-i", str(voice), "-f", "f32le", "-ac", "1", "-ar", "48000", "-"],
                                       capture_output=True, check=True).stdout, dtype=np.float32)
    speech = v48[np.abs(v48) > 0.02]
    vrms = float(np.sqrt(np.mean(speech ** 2))) if len(speech) else 0.1
    bgm = make_bgm.build(len(v48) / 48000 + 1)[: len(v48)]
    bgm = bgm / max(1e-6, float(np.sqrt(np.mean(bgm ** 2)))) * vrms * 10 ** (BGM_DB / 20)
    fi, fo = int(0.8 * 48000), int(1.6 * 48000)
    bgm[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)
    bgm[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
    mix = v48 + bgm
    pk = float(np.abs(mix).max())
    if pk > 0.95:
        mix *= 0.95 / pk
    make_bgm.write(str(pub / f"{a.name}.wav"), mix)
    data = {"fps": FPS, "total": round(total, 3), "frames": n, "title": plan["title"], "audio": f"{a.name}.wav",
            "amp": [round(float(x), 2) for x in env], "beats": beats}
    (pub / f"{a.name}.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    print(f"{a.name}: {total:.1f}s, {len(beats)} beats")


if __name__ == "__main__":
    main()
