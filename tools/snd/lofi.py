# 🎧 Lo-fi صافي — بدون خشخشة أسطوانة ولا هسهسة شريط: رودز (FM)، باص دافي، طبول ناعمة بسوينگ، 75 BPM، 20 بار = 64 ثانية
import numpy as np
from scipy.signal import lfilter
from lib import *
L, X = 64, 3.0
BPM = 75; BEAT = 60 / BPM; BAR = 4 * BEAT; S16 = BEAT / 4
rng = np.random.default_rng(75)

def rhodes(m, vel, dur):
    f = hz(m); n = int((dur + 1.2) * SR); t = np.arange(n) / SR
    idx = (1.2 + 2.6 * vel) * np.exp(-t * 5.5) + .35
    body = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    tine = np.sin(2 * np.pi * f * 14.1 * t) * np.exp(-t * 45) * .22 * vel        # «تِن» لمعة البداية
    bark = np.sin(2 * np.pi * f * 2 * t + 1.5 * np.exp(-t * 9) * np.sin(2 * np.pi * f * t)) * .12 * np.exp(-t * 3)
    e = np.exp(-t / (2.2 * (262 / f) ** .3)) * np.minimum(1, t / .003)
    e *= np.where(t < dur, 1, np.exp(-(t - dur) / .12))
    return ((body + bark) * e + tine).astype(np.float32) * vel
def bass(m, vel, dur):
    f = hz(m); n = int((dur + .3) * SR); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t + .4) + .08 * np.sin(6 * np.pi * f * t)
    e = np.minimum(1, t / .01) * np.where(t < dur, np.exp(-t * .9), np.exp(-dur * .9) * np.exp(-(t - dur) / .06))
    return np.tanh(1.3 * y * e).astype(np.float32) * vel
def kick(vel):
    t = np.arange(int(.45 * SR)) / SR; f = 46 + 70 * np.exp(-t * 32)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5)
    click = np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 400) * .15
    return np.tanh(1.4 * (y + click)).astype(np.float32) * vel
NZ = np.random.default_rng(5).standard_normal(SR).astype(np.float32)
def snare(vel):
    t = np.arange(int(.32 * SR)) / SR
    body = (np.sin(2 * np.pi * 185 * t) * .6 + np.sin(2 * np.pi * 330 * t) * .3) * np.exp(-t * 22)
    nz = filt(NZ[:len(t)], "bp", (1500, 6500)) * np.exp(-t * 28) * .5                # نقرة قصيرة (مو هسهسة مستمرة)
    return filt((body + nz).astype(np.float32), "low", 7000).astype(np.float32) * vel
def hat(vel, open_=False):
    t = np.arange(int((.16 if open_ else .05) * SR)) / SR
    y = filt(NZ[1000:1000 + len(t)], "bp", (6500, 11000)) * np.exp(-t * (30 if open_ else 110))
    return y.astype(np.float32) * vel

V = {"Dm9": [50, 53, 57, 60, 64], "G13": [43, 53, 59, 64, 69], "Cmaj9": [48, 52, 55, 59, 62], "Am9": [45, 55, 59, 60, 64]}
ROOT = {"Dm9": 38, "G13": 31, "Cmaj9": 36, "Am9": 33}
PROG = ["Dm9", "G13", "Cmaj9", "Am9"] * 5
MOT = [[(0, 76, 1), (1.5, 74, .5), (2, 72, 1)], [(0, 74, 1.5), (2, 71, 1)], [(0, 72, 1), (1, 76, 1), (2, 79, 1.5)], [(.5, 76, 1), (2, 72, 1.5)]]
tl_ep, tl_b, tl_d = Timeline(L, X, P=10), Timeline(L, X, P=10), Timeline(L, X, P=10)
sw = lambda s: S16 * (s + (.16 if s % 2 else 0))          # سوينگ ~58%
for b, ch in enumerate(PROG):
    t0 = b * BAR; v = V[ch]
    # كوردات: على 1 (طويلة) و«و» 2 (قصيرة)
    for m in v[1:]: tl_ep.add(rhodes(m + 12, .42 + .05 * rng.random(), BAR * .62), t0 + rng.normal(0, .006), pan=(m - 57) / 30)
    for m in v[1:]: tl_ep.add(rhodes(m + 12, .3, BEAT * .4), t0 + sw(6) + rng.normal(0, .006), pan=(m - 57) / 30)
    if b % 4 in (1, 3) and b >= 4:                                                   # لحن صغير بالأوكتاف الفوق
        for bt, m, d in MOT[(b // 4 + b) % 4]: tl_ep.add(rhodes(m, .36, d * BEAT), t0 + bt * BEAT + rng.normal(0, .008), pan=.2)
    r = ROOT[ch] + 12
    tl_b.add(bass(r, .55, BEAT * 1.4), t0); tl_b.add(bass(r + 7 if ch != "G13" else r + 7, .42, BEAT * .45), t0 + sw(10)); tl_b.add(bass(r, .45, BEAT * .8), t0 + sw(14))
    for s in range(16):
        tt = t0 + sw(s)
        if s in (0, 7, 10) and not (s == 7 and b % 2 == 0): tl_d.add(kick(.8 if s == 0 else .62), tt)
        if s in (4, 12): tl_d.add(snare(.5), tt + .012, pan=.05)
        if s % 2 == 0: tl_d.add(hat(.16 if s % 4 else .2), tt, pan=-.25)
        elif rng.random() < .35: tl_d.add(hat(.07), tt, pan=-.25)
        if s == 14 and b % 4 == 3: tl_d.add(hat(.12, True), tt, pan=-.25)
# دفا: تشبّع خفيف للرودز، صدى ناعم، ضغطة خفيفة من الكيك (sidechain)
ep = np.tanh(tl_ep.buf * 1.4) / 1.4
ir = reverb_ir(1.5, .02, 5500, seed=21, width=1.0)
ep = reverb(ep, ir, wet=.28)
n = tl_ep.n; duck = np.ones(n, np.float32)
for b in range(-2, 22):
    for s in (0, 10):
        i = int((b * BAR + sw(s) + tl_ep.P) * SR)
        if 0 <= i < n:
            k = np.arange(min(n - i, int(.35 * SR))) / SR; duck[i:i + len(k)] = np.minimum(duck[i:i + len(k)], 1 - .28 * np.exp(-k / .09))
mix = ep * duck[:, None] * .9 + tl_b.buf * .85 * duck[:, None] + reverb(tl_d.buf, ir, wet=.12) * .8
tl_ep.buf = filt(mix, "low", 9500, 2)
x = finish(tl_ep, -21, name="lofi")
report("lofi", x, L, X); save("lofi-clean-v1", x)
