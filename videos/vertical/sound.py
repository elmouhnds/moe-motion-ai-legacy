"""The sound of the vertical films, made here from sines and noise (nothing sampled, no licence to carry).
python3 sound.py <SOUND+FILMS json> <folder with *.silent.mp4> -> <film>.mp4 with sound"""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np
SR = 48000; R = np.random.default_rng(7)
def env(n, d): return np.exp(-np.arange(n) / SR / d)
def tone(f0, f1, dur, d): n = int(dur * SR); t = np.arange(n) / SR; f = f1 + (f0 - f1) * np.exp(-t / 0.03); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, d)
def noise(dur, lo, hi, shape):
    n = int(dur * SR); X = np.fft.rfft(R.normal(size=n)); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0
    y = np.fft.irfft(X, n); return y / np.abs(y).max() * shape(n)
def make(k):
    if k == 'tick': return 0.22 * noise(0.03, 2500, 9000, lambda n: env(n, 0.004)) + 0.12 * tone(1900, 1500, 0.03, 0.007)
    if k == 'hit': a = 0.75 * tone(190, 62, 0.3, 0.075); a[:1440] += 0.28 * noise(0.03, 900, 6000, lambda n: env(n, 0.006)); return a
    if k == 'cut': a = 0.9 * tone(150, 48, 0.42, 0.12); a[:4800] += 0.3 * noise(0.1, 1500, 9000, lambda n: env(n, 0.022)); return a
    if k == 'turn': return 0.34 * noise(0.5, 350, 3800, lambda n: np.sin(np.pi * np.linspace(0, 1, n) ** 0.6) ** 2)
    if k == 'tap': return 0.5 * tone(320, 170, 0.09, 0.02) + 0.18 * noise(0.09, 1200, 5000, lambda n: env(n, 0.006))
    if k == 'air': return 0.2 * noise(1.6, 200, 1600, lambda n: np.sin(np.pi * np.linspace(0, 1, n) ** 0.55) ** 2)
    if k == 'slide': n = int(0.95 * SR); return 0.1 * np.sin(2 * np.pi * np.cumsum(np.linspace(300, 520, n)) / SR) * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.7
    a = np.zeros(int(1.6 * SR)); b = tone(150, 44, 0.8, 0.22); a[:len(b)] += (0.9 if k == 'end' else 0) * b
    for f in (220, 277.18, 329.63, 440): c = tone(f, f, 1.6, 0.45); c[:480] *= np.linspace(0, 1, 480); a += 0.085 * c
    return a
data, folder = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2])
for name, length in data['films']:
    y = np.zeros(int((length + 2) * SR))
    for t, k in data['sound'][name]: s = make(k); i = int(t * SR); y[i:i + len(s)] += s[:len(y) - i]
    y = np.tanh(y[:int(length * SR)] * 0.95); y[-4800:] *= np.linspace(1, 0, 4800); y *= 0.8 / np.abs(y).max()
    w = folder / f'{name}.wav'
    with wave.open(str(w), 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((y * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(folder / f'{name}.silent.mp4'), '-i', str(w), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-shortest', '-movflags', '+faststart', str(folder / f'{name}.mp4')], check=True)
    print(name)
