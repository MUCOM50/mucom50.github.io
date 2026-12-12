# 🔔 أوعية تأمل (singing bowls) — ضربات ناعمة على 3 أوعية + همهمة خفيفة من فرك الحافة، صدى قاعة — بدون ضوضاء
#   كل وعاء: نغمات غير متناسقة (1 : 2.76 : 5.40 : 8.93 : 13.3) وكل نغمة زوج قريب = «واو-واو» ناعم، دورة 64 ثانية
import numpy as np
from lib import *
L, X = 64, 3.0
rng = np.random.default_rng(108)
RAT = [1.0, 2.76, 5.40, 8.93, 13.34]
AMP = [1.0, .55, .32, .16, .07]
DEC = [22.0, 11.0, 6.0, 3.5, 2.0]                       # ثواني لحد ~ −60dB
def strike(f0, vel, dur=24.0):
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for r, a, d in zip(RAT, AMP, DEC):
        f = f0 * r
        if f > 12000: continue
        beat = rng.uniform(.6, 2.2) * (1 + r / 6)        # فرق الزوج (عدم التماثل)
        p = rng.random() * 6.28
        y += a * (np.sin(2 * np.pi * (f - beat / 2) * t + p) * .55 + np.sin(2 * np.pi * (f + beat / 2) * t + p * .3) * .45) * np.exp(-6.91 * t / d)
    att = .5 - .5 * np.cos(np.pi * np.minimum(1, t / .004))
    return (y * att * vel).astype(np.float32)
BOWLS = [174.0, 220.5, 293.0]
tl = Timeline(L, X, P=26)
seq = [(0.0, 0, .9), (8.0, 1, .7), (16.0, 2, .6), (24.5, 0, .8), (32.0, 1, .7), (40.0, 2, .55), (48.0, 0, .85), (56.0, 1, .6)]
for t0, b, v in seq:
    tl.add(strike(BOWLS[b] * (1 + rng.normal(0, .0008)), v * .5), t0 + rng.normal(0, .05), pan=[-.35, .1, .4][b])
# همهمة فرك الحافة: الوعاء الواطي يغني بهدوء طول الوقت (النغمة الأولى والثانية)، تكبر وتصغر ببطء
n = int(L * SR); tt = np.arange(n) / SR
sw = .55 + .45 * np.sin(2 * np.pi * 2 * tt / L - 1.0)
f2 = round(174 * 2.76 * L) / L                     # ترددات الهمهمة مضبوطة على الدورة (بلا قفزة بنقطة الدوران)
hum = (np.sin(2 * np.pi * 174 * tt) * .7 + np.sin(2 * np.pi * f2 * tt + .4) * .18) * sw * (1 + .25 * np.sin(2 * np.pi * 1.25 * tt))
tl.add((hum * .06).astype(np.float32), 0.0, pan=-.15)
tl.buf = reverb(tl.buf, reverb_ir(3.6, .03, 5200, seed=17, width=1.0), wet=.32)
x = finish(tl, -23, lp=11000, name="bowls")
report("bowls", x, L, X); save("bowls-v1", x)
