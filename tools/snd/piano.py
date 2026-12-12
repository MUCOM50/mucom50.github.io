# 🎹 بيانو ناعم — مقطوعة أصلية (16 بار، ♩=60، دورة 64 ثانية) — تركيب جمعي (additive) لوتر بيانو حقيقي:
#   نغمات غير متناسقة شوية (inharmonicity)، مكان ضربة المطرقة، خفوت بمرحلتين، وترين بفرق خفيف (لمعة)، ودواسة تتجدد كل بار
import numpy as np
from lib import *
L, X = 64, 3.0
BEAT = 1.0
rng = np.random.default_rng(60)

def note(m, vel, hold, damp=.11):
    f0 = hz(m); B = 3.5e-4 * 2 ** ((m - 60) / 15); beta = 1 / 7.7
    dur = hold + damp * 7; n = int(dur * SR); t = np.arange(n) / SR
    N = int(min(34, 15500 // f0)); k = np.arange(1, N + 1)
    fk = k * f0 * np.sqrt(1 + B * k ** 2)
    k, fk = k[fk < 15500], fk[fk < 15500]
    p = 1.25 + (1 - vel) * .8; fc = 1200 + 4200 * vel
    a = np.abs(np.sin(np.pi * k * beta)) / k ** p / (1 + (fk / fc) ** 2)
    a /= a.sum()
    tau2 = 4.2 * (fk / 262) ** -.62; tau1 = tau2 / 6.5
    env = .62 * np.exp(-t[None] / tau1[:, None]) + .38 * np.exp(-t[None] / tau2[:, None])
    det = 2 ** (.8 / 1200)
    ph = 2 * np.pi * fk[:, None] * t[None]; ph2 = 2 * np.pi * (fk * det)[:, None] * t[None]
    r = rng.random(len(fk))[:, None] * 6.283
    w = ((np.sin(ph + r) * .6 + np.sin(ph2 + r * .7) * .4) * env * a[:, None]).sum(0)
    on = np.minimum(1, t / .0018); on = .5 - .5 * np.cos(np.pi * on)
    off = np.where(t < hold, 1.0, np.exp(-(t - hold) / damp))
    return (w * on * off * vel).astype(np.float32)

# الهارموني (يسار) والنغم (يمين)
LH = {"Fmaj7": [41, 48, 57, 64], "Em7": [40, 47, 55, 62], "Dm7": [38, 45, 53, 60], "Cmaj9": [36, 43, 52, 62], "Am7": [45, 52, 60, 67],
      "Gsus4": [43, 50, 60, 62], "G": [43, 50, 59, 62], "G6": [43, 50, 59, 64], "Dm9": [38, 45, 53, 64], "G11": [43, 50, 57, 65]}
BARS = ["Fmaj7", "Em7", "Dm7", "Cmaj9", "Fmaj7", "Em7", "Am7", ("Gsus4", "G"), "Fmaj7", "G6", "Em7", "Am7", "Dm9", "G11", "Cmaj9", "Gsus4"]
MEL = [[(0, 81, 1.5), (1.5, 79, .5), (2, 76, 2)], [(0, 79, 1.5), (1.5, 76, .5), (2, 74, 2)], [(0, 77, 1.5), (1.5, 76, .5), (2, 72, 1), (3, 74, 1)], [(0, 76, 3)],
       [(0, 81, 1.5), (1.5, 84, .5), (2, 83, 1), (3, 79, 1)], [(0, 79, 2), (2, 76, 1), (3, 71, 1)], [(0, 72, 1.5), (1.5, 76, .5), (2, 81, 2)], [(0, 79, 2), (2, 77, 1), (3, 74, 1)],
       [(0, 72, 1), (1, 77, 1), (2, 81, 1.5), (3.5, 79, .5)], [(0, 76, 2), (2, 74, 1), (3, 71, 1)], [(0, 74, 1.5), (1.5, 76, .5), (2, 79, 2)], [(0, 76, 3)],
       [(0, 77, 1), (1, 76, 1), (2, 74, 1), (3, 72, 1)], [(0, 74, 2), (2, 72, 1), (3, 69, 1)], [(0, 67, 1), (1, 72, 1), (2, 76, 2)], [(0, 74, 3)]]
PAT = [0, 1, 2, 3, 2, 1, 2, 3]
tl = Timeline(L, X, P=14)
for b, ch in enumerate(BARS):
    t0 = b * 4 * BEAT; end = t0 + 4 * BEAT + .05            # الدواسة تتجدد ببداية البار الجاي
    halves = [(ch, 0, 8)] if isinstance(ch, str) else [(ch[0], 0, 4), (ch[1], 4, 8)]
    for name, s0, s1 in halves:
        v = LH[name]
        for i in range(s0, s1):
            m = v[PAT[i]]; tt = t0 + i * .5 * BEAT + rng.normal(0, .006)
            vel = (.5 if i == 0 else .36 + .04 * rng.random()) * (1.05 if i in (0, 4) else 1)
            tl.add(note(m, vel, end - tt), tt, pan=np.clip((m - 64) / 42, -.5, .5))
    for (bt, m, d) in MEL[b]:
        tt = t0 + bt * BEAT + rng.normal(0, .008); hold = end - tt
        vel = .62 + .08 * rng.random() - (.06 if bt % 1 else 0)
        tl.add(note(m, vel, hold), tt, pan=np.clip((m - 64) / 42, -.5, .5))
tl.buf = reverb(tl.buf, reverb_ir(1.7, .016, 6000, seed=3), wet=.24)
x = finish(tl, -21, name="piano")
report("piano", x, L, X); save("piano-v1", x)
