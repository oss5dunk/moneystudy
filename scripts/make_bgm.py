#!/usr/bin/env python3
"""Synthesize a bright, seamless background-music bed (no samples, no copyright issues).

  python scripts/make_bgm.py out.wav --seconds 70

C major feel (C - G - Am - F, 104 BPM): soft pad + plucked arpeggio + bell accents.
Everything is synthesized with numpy, mono, 48 kHz. The bed is continuous (no gaps) so it never
seems to cut at sentence ends; export_doodle.py mixes it under the narration.
"""
import argparse
import wave

import numpy as np

SR = 48000
BPM = 104
BEAT = 60.0 / BPM
# chord roots (Hz) and chord tones (semitones above root)
CHORDS = [
    (261.63, [0, 4, 7, 11]),   # Cmaj7
    (196.00, [0, 4, 7, 12]),   # G
    (220.00, [0, 3, 7, 12]),   # Am
    (174.61, [0, 4, 7, 11]),   # Fmaj7
]


def f(root, semi):
    return root * 2 ** (semi / 12)


def pluck(freq, dur, amp):
    n = int(dur * SR)
    t = np.arange(n) / SR
    env = np.exp(-t * 7.0) * np.minimum(1, t / 0.004)
    s = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t * 9) + 0.12 * np.sin(2 * np.pi * 3 * freq * t) * np.exp(-t * 14)
    return amp * env * s


def bell(freq, dur, amp):
    n = int(dur * SR)
    t = np.arange(n) / SR
    env = np.exp(-t * 3.2) * np.minimum(1, t / 0.002)
    s = np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 2) + 0.25 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t * 4)
    return amp * env * s


def pad(freqs, dur, amp):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for fr in freqs:
        s += np.sin(2 * np.pi * fr * t) + 0.5 * np.sin(2 * np.pi * fr * 1.003 * t)
    a = int(0.35 * SR)
    env = np.ones(n)
    env[:a] = np.linspace(0, 1, a)
    env[-a:] = np.linspace(1, 0, a)
    return amp * env * s / len(freqs)


def build(seconds):
    n = int(seconds * SR)
    out = np.zeros(n + 6 * SR)
    bar = 4 * BEAT
    nbars = int(np.ceil(seconds / bar)) + 1
    for b in range(nbars):
        root, tones = CHORDS[b % 4]
        t0 = b * bar
        i0 = int(t0 * SR)
        freqs = [f(root, s) for s in tones]
        # pad: one octave below root + chord tones, overlapped slightly so bars join smoothly
        p = pad([f(root, -12)] + [fr for fr in freqs[:3]], bar + 0.5, 0.30)
        out[i0:i0 + len(p)] += p[: len(out) - i0]
        # 8th-note arpeggio (up and down) in the octave above
        pattern = [0, 1, 2, 3, 2, 1, 2, 3]
        for k, pi in enumerate(pattern):
            ts = t0 + k * BEAT / 2
            fr = freqs[pi] * 2
            p = pluck(fr, 1.0, 0.42 if k % 2 == 0 else 0.30)
            i = int(ts * SR)
            out[i:i + len(p)] += p[: len(out) - i]
        # bell on beats 1 and 3, a bright chord tone two octaves up
        for k, semi in ((0, tones[2]), (2, tones[3])):
            ts = t0 + k * BEAT
            p = bell(f(root, semi) * 4, 1.6, 0.16)
            i = int(ts * SR)
            out[i:i + len(p)] += p[: len(out) - i]
    out = out[:n]
    # gentle low-pass-ish smoothing and normalise
    out = np.convolve(out, [0.25, 0.5, 0.25], mode="same")
    out /= max(1e-6, np.abs(out).max())
    return out.astype(np.float32)


def write(path, a):
    pcm = (np.clip(a, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--seconds", type=float, default=70)
    a = ap.parse_args()
    write(a.out, build(a.seconds))
    print(f"wrote {a.out} ({a.seconds:.0f}s, {BPM} BPM)")
