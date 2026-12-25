#!/usr/bin/env python3
"""Let Gemini listen to a reel's narration and report stutters, stray words and cut endings.

  python -X utf8 scripts/listen_voice.py <name>      # after export_doodle.py, before render
Writes ../work/review/<name>.listen.json and exits 1 if a scene scores below 5.
One API request per reel (GEMINI_API_KEY); the narration audio is uploaded to Gemini.
A whisper transcript is not enough: it drops repeated words and stray "네".
To redo a flagged scene, move its media/cache/tts-doodle/dd_s<index-1>_0_*.wav aside and export again.
"""
import argparse
import json
import sys
import time

import numpy as np

import export_doodle as ed

OUT = ed.REPO.parent / "work" / "review"
CACHE = ed.REPO.parent / "media" / "cache" / "tts-doodle"

PROMPT = """You are a strict Korean voice-over proofreader. Listen to the attached narration (a cloned TTS voice).
Scenes are separated by about 0.65 s of silence, in the same order as the script lines below.
Report only what you actually HEAR, per scene. Problems to look for:
 stutter or repeated syllables/words; hesitation or unnatural pause inside a phrase; mispronunciation or a
 different word than the script; slurred or swallowed syllables; cut-off endings; rushed or dragged delivery;
 unnatural intonation; glitch, noise, or an extra word such as a stray "네".
Normal Korean liaison and tensification are NOT problems.
Return JSON: a list with one object per scene: {"scene": int, "heard": "<verbatim transcription including any
repetition>", "score": 1-5 (5 = natural), "problems": "<short Korean description, empty if none>"}.

Script:
"""


def scenes_of(name):
    """[(script text, voice samples)] exactly as export_doodle joins them."""
    plan = json.loads((ed.REPO / "plans" / f"{name}.beats.json").read_text(encoding="utf-8"))
    out = []
    for si, sc in enumerate(plan["scenes"]):
        say = " ".join(ed.say_of(b) for b in sc["beats"])
        text = " ".join(ed.mr.tts_text(ed.say_of(b)) for b in sc["beats"]) + ed.DUMMY
        out.append((say, ed.load_voice(str(CACHE / (ed.mr.sent_id("dd", si, 0, text) + ".wav")))[0]))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("name")
    ap.add_argument("--model", default="gemini-3.6-flash")
    a = ap.parse_args()

    scenes = scenes_of(a.name)
    gap = np.zeros(int(ed.GAP * ed.SR), dtype=np.float32)
    OUT.mkdir(parents=True, exist_ok=True)
    wav = OUT / f"{a.name}.voice.wav"
    ed.mr.write_wav(str(wav), np.concatenate([x for _, w in scenes for x in (w, gap)]))

    from google import genai
    from google.genai import types
    client = genai.Client()
    script = "\n".join(f"{i}. {s}" for i, (s, _) in enumerate(scenes, 1))
    audio = types.Part.from_bytes(data=wav.read_bytes(), mime_type="audio/wav")
    for attempt in range(1, 6):
        try:
            r = client.models.generate_content(
                model=a.model, contents=[PROMPT + script, audio],
                config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0))
            break
        except Exception as e:  # retry temporary errors only; never retry a quota error
            msg = str(e)
            if "429" in msg or attempt == 5 or not any(c in msg for c in ("500", "503", "504")):
                raise
            time.sleep(30 * attempt)
    res = json.loads(r.text)
    (OUT / f"{a.name}.listen.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    bad = [x for x in res if x["score"] < 5]
    print(f"===== {a.name}: {len(res) - len(bad)}/{len(scenes)} scenes clean")
    for x in bad:
        print(f"{x['scene']:2d} [{x['score']}] {x.get('problems', '')}\n     heard: {x.get('heard', '')}")
    sys.exit(1 if bad or len(res) != len(scenes) else 0)


if __name__ == "__main__":
    main()
