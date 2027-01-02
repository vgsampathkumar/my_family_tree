#!/usr/bin/env python3
"""Generate the demo video's background music — 100% original synthesis.

No samples, no copyrighted track: every note is computed here, so the
result is royalty-free by construction and safe to ship in the repo.

Composition ("big family" feel):
  - Tanpura-style drone: Sa–Pa–Sa'–Sa cycle, slowly plucked, warm.
  - Veena/sitar-ish plucked melody (Karplus-Strong string) in Raga
    Mohanam/Bhupali pentatonic (Sa Ri Ga Pa Dha), gentle phrases with
    space between them, like elders telling a story.
  - Soft manjira-like shimmer (filtered noise ticks) on phrase starts.
  - Slow fade in/out; stereo widening via slight detune/delay.

Usage: python3 scripts/generate-demo-music.py [seconds] [out.wav]
Then mux under the video, e.g.:
  ffmpeg -i demo/paramparai-demo.mp4 -i demo-music.wav \
    -map 0:v -map 1:a -c:v copy -c:a aac -b:a 96k -shortest out.mp4
"""
import sys
import wave

import numpy as np

SR = 48000
DURATION = float(sys.argv[1]) if len(sys.argv) > 1 else 77.5
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/demo-music.wav"

rng = np.random.default_rng(20270101)
n = int(SR * DURATION)
mix = np.zeros((n, 2))

SA = 146.83  # D3
# Mohanam / Bhupali pentatonic ratios (just intonation-ish)
RAGA = {"Sa": 1.0, "Ri": 9 / 8, "Ga": 5 / 4, "Pa": 3 / 2, "Dha": 5 / 3, "Sa2": 2.0, "Ri2": 9 / 4}


def add(buf: np.ndarray, start: float, pan: float = 0.0) -> None:
    i = int(start * SR)
    if i >= n:
        return
    seg = buf[: n - i]
    left = np.sqrt((1 - pan) / 2)
    right = np.sqrt((1 + pan) / 2)
    mix[i : i + len(seg), 0] += seg * left
    mix[i : i + len(seg), 1] += seg * right


def tanpura_pluck(freq: float, dur: float = 3.2) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    tone = np.zeros_like(t)
    for harmonic, amp in [(1, 1.0), (2, 0.55), (3, 0.32), (4, 0.18), (5, 0.1), (6, 0.06)]:
        # slow beating "jawari" shimmer
        tone += amp * np.sin(2 * np.pi * freq * harmonic * t) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.7 * t + harmonic))
    env = (1 - np.exp(-t * 30)) * np.exp(-t * 1.1)
    return tone * env * 0.16


def veena_pluck(freq: float, dur: float = 2.4) -> np.ndarray:
    """Karplus-Strong plucked string with a soft attack."""
    size = int(SR / freq)
    buf = rng.uniform(-1, 1, size)
    # soften the excitation so it reads as veena, not harpsichord
    buf = np.convolve(buf, np.ones(6) / 6, mode="same")
    out = np.zeros(int(SR * dur))
    idx = 0
    decay = 0.996
    for i in range(len(out)):
        cur = buf[idx]
        nxt = buf[(idx + 1) % size]
        buf[idx] = decay * 0.5 * (cur + nxt)
        out[i] = cur
        idx = (idx + 1) % size
    t = np.arange(len(out)) / SR
    out *= (1 - np.exp(-t * 90)) * np.exp(-t * 0.55)
    return out * 0.5


def manjira(dur: float = 0.7) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    tone = sum(np.sin(2 * np.pi * f * t) for f in (5230, 6710, 8120)) / 3
    return tone * np.exp(-t * 9) * 0.05


# --- Tanpura drone: Sa Pa Sa' Sa, one pluck every 1.6s -------------------
cycle = [SA, SA * 1.5, SA * 2, SA]
t = 0.0
i = 0
while t < DURATION:
    add(tanpura_pluck(cycle[i % 4]), t, pan=-0.25 if i % 2 == 0 else 0.25)
    t += 1.6
    i += 1

# --- Melody: gentle Mohanam phrases, lots of air -------------------------
# (start_offset_in_phrase, note, octave_multiplier)
PHRASES = [
    [(0.0, "Ga", 2), (0.9, "Pa", 2), (1.8, "Dha", 2), (2.9, "Pa", 2), (3.8, "Ga", 2)],
    [(0.0, "Sa", 2), (0.9, "Ri", 2), (1.8, "Ga", 2), (3.0, "Ri", 2), (3.9, "Sa", 2)],
    [(0.0, "Pa", 2), (0.8, "Dha", 2), (1.7, "Sa2", 1), (2.8, "Dha", 2), (3.7, "Pa", 2), (4.6, "Ga", 2)],
    [(0.0, "Ga", 2), (1.0, "Ri", 2), (2.0, "Sa", 2), (3.2, "Ri", 2), (4.1, "Ga", 2), (5.0, "Pa", 2)],
    [(0.0, "Dha", 2), (0.9, "Pa", 2), (1.9, "Ga", 2), (2.8, "Ri", 2), (3.9, "Sa", 2)],
    [(0.0, "Sa", 2), (0.8, "Ga", 2), (1.7, "Pa", 2), (2.7, "Dha", 2), (3.8, "Sa2", 1), (4.9, "Dha", 2), (5.8, "Pa", 2)],
]
phrase_starts = [2.0, 14.0, 26.0, 38.0, 50.0, 62.0]
for start, phrase in zip(phrase_starts, PHRASES):
    if start >= DURATION - 4:
        break
    add(manjira(), start, pan=0.35)
    for offset, note, octave in phrase:
        freq = SA * RAGA[note] * (octave if note != "Sa2" else 2)
        add(veena_pluck(freq), start + offset, pan=0.12)
        # faint echo an octave's fifth below, like a second family member answering
        add(veena_pluck(freq / 2) * 0.35, start + offset + 0.45, pan=-0.3)

# --- Final resolving Sa ---------------------------------------------------
if DURATION > 12:
    add(veena_pluck(SA * 2, dur=4.0), DURATION - 6.5, pan=0.0)
    add(manjira(1.2), DURATION - 6.5, pan=0.3)

# --- Fades + gentle limiting ---------------------------------------------
fade_in = int(SR * 2.5)
fade_out = int(SR * 4.0)
mix[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
mix[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
peak = np.max(np.abs(mix))
if peak > 0:
    mix *= 0.62 / peak  # background level: present, never fighting captions

pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"wrote {OUT}: {DURATION}s stereo {SR}Hz")
