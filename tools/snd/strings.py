# 🎻 وتريات — تسلسل «كانون» باخلبل (ملكية عامة) ببطء: كل كورد 4 ثواني، دورتين (الثانية بيها لحن الكمان الأول)، 64 ثانية
#   أوركسترا وترية مركّبة: منشار محدود النطاق (PolyBLEP) لكل عازف، فيبراتو يدخل متأخر، فرق نغمي بسيط بين العازفين، ورنين جسم الآلة
import numpy as np
from scipy.signal import lfilter
from lib import *
L, X = 64, 3.0
rng = np.random.default_rng(1680)

def peq(x, f, gain_db, q):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0).astype(np.float32)

def saw_blep(freq):
    """منشار محدود النطاق: freq مصفوفة بالـ Hz لكل عيّنة"""
    dt = freq / SR; ph = np.cumsum(dt) % 1.0
    y = 2 * ph - 1
    m1 = ph < dt; tt = ph[m1] / dt[m1]; y[m1] -= tt + tt - tt * tt - 1
    m2 = ph > 1 - dt; tt = (ph[m2] - 1) / dt[m2]; y[m2] -= tt * tt + tt + tt + 1
    return y.astype(np.float32)

def bow(m, dur, vel, att=.45, rel=.9, vib=12, cents=0.0):
    n = int((dur + rel) * SR); t = np.arange(n) / SR
    f0 = hz(m) * 2 ** (cents / 1200)
    vr = rng.uniform(5.0, 5.9); vd = vib * np.clip((t - .25) / .6, 0, 1)
    f = f0 * 2 ** (vd * np.sin(2 * np.pi * vr * t + rng.random() * 6.28) / 1200) * (1 + .0008 * np.sin(2 * np.pi * rng.uniform(.2, .5) * t))
    y = saw_blep(f)
    e = np.minimum(1, t / att) ** 1.6
    e *= np.where(t < dur, 1.0, np.cos(np.clip((t - dur) / rel, 0, 1) * np.pi / 2) ** 2)
    e *= 1 + .06 * np.sin(2 * np.pi * rng.uniform(.15, .35) * t + rng.random() * 6.28)    # قوس حي
    return y * e * vel

PROG = ["D", "A", "Bm", "F#m", "G", "D", "G", "A"]
BASS = {"D": 50, "A": 45, "Bm": 47, "F#m": 42, "G": 43}
BASS_SEQ = [50, 45, 47, 42, 43, 38, 43, 45]          # D3 A2 B2 F#2 G2 D2 G2 A2
UP = [(57, 62, 66), (57, 61, 64), (59, 62, 66), (57, 61, 66), (59, 62, 67), (57, 62, 66), (59, 62, 67), (57, 61, 64)]
MEL = [78, 76, 74, 73, 71, 69, 71, 73]               # F#5 E5 D5 C#5 B4 A4 B4 C#5
sec = {k: Timeline(L, X, P=12) for k in ("vc", "va", "v2", "v1")}
for cyc in range(2):
    for i in range(8):
        t0 = cyc * 32 + i * 4.0; dur = 4.0 + .25
        dyn = (.75 if cyc == 0 else .9) * (1 + .08 * np.sin(np.pi * i / 7))
        parts = [("vc", BASS_SEQ[i], 4, .55), ("va", UP[i][0], 4, .4), ("v2", UP[i][1], 5, .38), ("v1", UP[i][2], 5, .36)]
        if cyc == 1: parts = [("vc", BASS_SEQ[i], 4, .58), ("va", UP[i][1], 4, .38), ("v2", UP[i][2], 5, .36), ("v1", MEL[i], 6, .44)]
        for s, m, nv, g in parts:
            for v in range(nv):
                y = bow(m, dur, g * dyn / np.sqrt(nv), att=rng.uniform(.4, .65), cents=rng.normal(0, 4), vib=10 if s != "vc" else 8)
                sec[s].add(y, t0 + rng.normal(0, .03), pan={"vc": .3, "va": .12, "v2": -.12, "v1": -.3}[s] + rng.normal(0, .08))
# لون كل قسم (رنين الجسم + نعومة)
mix = None
for s, tlx in sec.items():
    k = {"vc": .5, "va": .75, "v2": 1, "v1": 1}[s]; B = tlx.buf
    for f, gdb, q in ((280 * k, 4, 2), (520 * k, 3, 2), (1250, -2.5, 1), (2700, 2.0, 1.2)): B = peq(B, f, gdb, q)
    B = peq(B, 4200, -3.5, .7)                                            # نعومة الأعالي (بلا خشونة)
    B = filt(B, "low", {"vc": 3200, "va": 4500, "v2": 5600, "v1": 6000}[s], 2)
    mix = B if mix is None else mix + B
tl = sec["vc"]; tl.buf = reverb(mix, reverb_ir(2.6, .024, 5600, seed=11, width=1.0), wet=.34)
x = finish(tl, -21, name="strings")
report("strings", x, L, X); save("strings-v1", x)
