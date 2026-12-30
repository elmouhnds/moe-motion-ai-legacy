"""The sound of the 3D films, made here from sines and noise (nothing sampled). sound.py <film> <seconds> <out.wav>"""
import sys, wave, numpy as np
SR = 48000; R = np.random.default_rng(5); f, L, dst = sys.argv[1], float(sys.argv[2]), sys.argv[3]; N = int((L + 2) * SR); y = np.zeros((N, 2))
def add(t, s, g=1, pan=0):
    i = int(t * SR); s = s[:max(0, N - i)]; y[i:i + len(s), 0] += g * s * np.cos((pan + 1) * np.pi / 4) * 1.3; y[i:i + len(s), 1] += g * s * np.sin((pan + 1) * np.pi / 4) * 1.3
ti = lambda d: np.arange(int(d * SR)) / SR
def noise(d, lo, hi): n = int(d * SR); X = np.fft.rfft(R.normal(size=n)); q = np.fft.rfftfreq(n, 1 / SR); X *= np.exp(-np.clip(lo - q, 0, None) / lo * 6) * np.exp(-np.clip(q - hi, 0, None) / hi * 4); v = np.fft.irfft(X, n); return v / np.abs(v).max()
def pluck(h, d=.9): t = ti(d); return (np.sin(2 * np.pi * h * t) + .35 * np.sin(4 * np.pi * h * t) * np.exp(-t * 9) + .12 * np.sin(2 * np.pi * h * 3.98 * t) * np.exp(-t * 26)) * np.exp(-t * 5.2) * np.minimum(1, t / .003)
def press(deep=1): t = ti(.16); fr = 90 + 170 * np.exp(-t / .012); return .8 * deep * np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .035) + .25 * noise(.16, 1400, 6500) * np.exp(-t / .006)
def tick(): t = ti(.05); return .5 * noise(.05, 3000, 9000) * np.exp(-t / .004) + .3 * np.sin(2 * np.pi * 2100 * t) * np.exp(-t / .009)
def air(d=.7): t = np.linspace(0, 1, int(d * SR)); return noise(d, 300, 2600) * np.sin(np.pi * t ** .6) ** 2
def rise(a, b, d): n = int(d * SR); k = np.linspace(0, 1, n); return np.sin(2 * np.pi * np.cumsum(a + (b - a) * k) / SR) * np.sin(np.pi * k) ** .7
# the bed: four soft chords, a plucked line over them, a low heart
CH = [(110, [220, 277.18, 329.63, 415.3]), (92.5, [220, 277.18, 329.63, 369.99]), (73.42, [220, 293.66, 369.99, 440]), (82.41, [207.65, 246.94, 329.63, 493.88])]; BAR = 2.0
for b in range(int(L / BAR) + 1):
    lo, c = CH[b % 4]; t = ti(BAR + .9); e = np.minimum(1, t / .35) * np.minimum(1, (BAR + .9 - t) / .9)
    for i, h in enumerate(c):
        for dt, p in ((.998, -.6), (1.002, .6)): add(b * BAR, np.sin(2 * np.pi * h * dt * t + i) * e, .028, p)
    add(b * BAR, np.sin(2 * np.pi * lo * t) * e, .085)
    for q in range(8):
        if (q, b % 2) in ((3, 0), (6, 1)): continue
        add(b * BAR + q * BAR / 8, pluck(c[(q * 3 + b) % 4] * (2 if q % 3 else 1)), .05 if q % 2 else .075, (-1) ** q * .4)
    for q in (0, 1.0): t2 = ti(.3); add(b * BAR + q, np.sin(2 * np.pi * np.cumsum(46 + 60 * np.exp(-t2 / .02)) / SR) * np.exp(-t2 / .09), .26)
P, T, A = [], [], []
if f == 'open': P = [1.07, 1.12, 1.17, 3.42, 4.62, 5.72]; T = [1.72 + i * .055 for i in range(8)] + [2.9, 4.1, 5.2] + [6.55 + i * .06 for i in range(8)]; A = [1.35, 6.6]
if f == 'pull': P = [5.0]; T = [.7] + [1.75 + i * 1.35 / 20 for i in range(20)] + [3.12 + i * .068 for i in range(10)] + [3.85 + i * .075 for i in range(10)]; A = [.1, 5.0]; add(1.7, rise(260, 620, 1.4), .05); add(3.1, rise(620, 380, .7), .04); add(3.8, rise(380, 580, .8), .05)
if f == 'type': P = [.98, 2.2, 2.42, 2.64, 2.86, 3.25, 3.45, 5.5, 5.68, 5.86, 6.04]; T = [7.75 + i * .05 for i in range(8)]; A = [1.15, 4.95, 6.85]
if f == 'knows': P = [.8, 2.3]; T = [1.15 + i * .06 for i in range(8)] + [5.35, 6.1, 6.2, 6.3]; A = [3.55]; [add(4.3 + i * .09, press(.5), .5) for i in range(8)]
if f == 'pro': P = [1.45, 5.35]; T = [1.0, 5.0] + [7.75 + i * .06 for i in range(8)]; A = [1.6, 4.4]; [add(5.55 + i * .07, press(.4), .6) for i in range(4)]
if f == 'yours': T = [a + i * .07 for a in (1.25, 3.45, 5.55) for i in range(8)]; A = [2.35, 4.45, 6.4]; P = [3.1, 5.2]
for t in P: add(t, press(), .42)
for i, t in enumerate(T): add(t, tick(), .1, (-1) ** i * .3)
for t in A: add(t, air(), .11)
# a small room
ir = np.exp(-ti(1.1) * 5) ; W = []
for c in (0, 1): n = R.normal(size=len(ir)) * ir; X = np.fft.irfft(np.fft.rfft(y[:, c], N * 2) * np.fft.rfft(n, N * 2))[:N]; W.append(X)
W = np.array(W).T; y += W * (.16 * np.abs(y).max() / np.abs(W).max()) ; y = np.tanh(y[:int(L * SR)] * 1.6); y[:2400] *= np.linspace(0, 1, 2400)[:, None]; y[-24000:] *= np.linspace(1, 0, 24000)[:, None] ** 1.5; y *= .8 / np.abs(y).max()
w = wave.open(dst, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
