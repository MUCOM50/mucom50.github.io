# 🎸 گيتار نايلون — أربيجيو هادي (Em · Cmaj7 · G · D/F# …)، 16 بار، ♩=60، دورة 64 ثانية
#   وتر Karplus–Strong بضبط دقيق (تأخير كسري)، نتفة إصبع (مثلث بمكان النتف — بدون ضوضاء)، وصندوق خشب (رنينات الجسم)
import numpy as np
from scipy.signal import lfilter
from lib import *
L, X = 64, 3.0
rng = np.random.default_rng(64)

def peq(x, f, gain_db, q):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0).astype(np.float32)

def pluck(m, vel, dur, t60, bright=4200, beta=.12):
    f0 = hz(m); P = SR / f0
    D = int(np.floor(P - 1.0)); frac = P - 1.0 - D
    h = np.convolve([.12, .76, .12], [1 - frac, frac])            # تنعيم خفيف + تأخير كسري (المجموع = P بالضبط)
    g = 10 ** (-3 / (t60 * f0))
    a = np.zeros(D + len(h)); a[0] = 1; a[D:D + len(h)] -= g * h
    # نتفة: شكل مثلث (الوتر مسحوب من نقطة) ثم نعومة الإصبع — حتمي، بلا ضوضاء
    n0 = D; k = np.arange(n0); p = max(1, int(beta * n0))
    tri = np.where(k < p, 1.0, -p / (n0 - p)).astype(np.float32)            # نبضة سرعة الإصبع (طيف 1/n — أوضح من المثلث)
    tri = np.convolve(tri, np.hanning(9) / np.hanning(9).sum(), mode="same").astype(np.float32); tri -= tri.mean()
    exc = np.zeros(int(dur * SR), np.float32); exc[:n0] = tri
    exc = filt(exc, "low", bright + 2600 * vel, 1)
    y = lfilter([1.0], a, exc).astype(np.float32)
    t = np.arange(len(y)) / SR
    y *= np.minimum(1, t / .0015)
    return y / (np.abs(y[:int(.2 * SR)]).max() + 1e-9) * vel

CH = {"Em": [40, 52, 55, 59, 64], "Cmaj7": [48, 55, 52, 59, 64], "G": [43, 50, 55, 59, 67], "D/F#": [42, 50, 57, 62, 66],
      "Am7": [45, 52, 55, 60, 64], "B7": [47, 51, 57, 59, 66], "C": [48, 55, 52, 60, 64], "G/B": [47, 50, 55, 62, 67]}
#                [باص, باص بديل, u1, u2, u3]
BARS = ["Em", "Cmaj7", "G", "D/F#", "Em", "Cmaj7", "Am7", "B7", "Em", "Cmaj7", "G", "D/F#", "C", "G/B", "Am7", "B7"]
# 12 نوطة بالبار (ثلاثيات): [وتر] — 0 باص، 1 باص بديل، 2..4 فوق
PAT = [0, 2, 3, 4, 3, 2, 1, 2, 3, 4, 3, 2]
tl = Timeline(L, X, P=12)
mono = Timeline(L, X, P=12)
for b, name in enumerate(BARS):
    v = CH[name]; t0 = b * 4.0; bar_end = t0 + 4.0 + .04
    times = [t0 + i / 3 + rng.normal(0, .005) for i in range(12)]
    for i, s in enumerate(PAT):
        nxt = [times[j] for j in range(i + 1, 12) if PAT[j] == s]
        end = (nxt[0] + .01) if nxt else bar_end
        m = v[s]; vel = (.82 if s == 0 else .62 if s == 1 else .5 + .06 * (s == 4)) * (1 + .06 * rng.normal())
        dur = end - times[i] + .5
        y = pluck(m, vel, dur, t60=4.6 if m < 50 else 3.4 if m < 60 else 2.6)
        tt = np.arange(len(y)) / SR; hold = end - times[i]
        y *= np.where(tt < hold, 1.0, np.exp(-(tt - hold) / .05))
        tl.add(y, times[i], pan=np.clip((m - 55) / 30, -.35, .35))
# صندوق الگيتار (رنين الجسم) + غرفة صغيرة
B = tl.buf
for f, gdb, q in ((102, 5.0, 2.2), (205, 3.0, 2.5), (410, 1.5, 2.0), (820, -2.5, 1.5), (2700, 4.0, 1.0), (5200, 1.5, 1.0)):
    B = peq(B, f, gdb, q)
tl.buf = reverb(B, reverb_ir(1.35, .012, 7000, seed=7, width=.9), wet=.2)
x = finish(tl, -21, name="guitar")
report("guitar", x, L, X); save("guitar-v1", x)
