# 🐦 عصافير الصبح — بلابل (جمل صفير ناعمة)، زرازير/عصافير دوري (زقزقة)، فاختة بعيدة (هديل)، وبلبل مغرّد — بدون أي ضوضاء خلفية
#   كل صوت مركّب من منحنيات تردد ناعمة (glides) + توافقيات خفيفة، بأماكن ومسافات مختلفة، دورة 64 ثانية
import numpy as np
from lib import *
L, X = 64, 3.0
rng = np.random.default_rng(1234)

def syl(f_of_u, dur, amp, h2=.12, h3=.04, att=.012, rel=.03, trem=None):
    n = int(dur * SR); u = np.arange(n) / n; t = np.arange(n) / SR
    f = f_of_u(u)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + h2 * np.sin(2 * ph + .3) + h3 * np.sin(3 * ph + .7)
    e = np.minimum(1, t / att) * np.minimum(1, (dur - t) / rel)
    e = .5 - .5 * np.cos(np.pi * np.clip(e, 0, 1))
    if trem: e *= 1 - trem[1] + trem[1] * (.5 + .5 * np.sin(2 * np.pi * trem[0] * t))
    return (y * e * amp).astype(np.float32)
def glide(a, b, shape=1.0): return lambda u: a + (b - a) * u ** shape
def arch(a, peak, b): return lambda u: np.where(u < .5, a + (peak - a) * np.sin(np.pi * u), b + (peak - b) * np.sin(np.pi * u))
def trill(c, depth, rate, dur): return lambda u: c + depth * np.sin(2 * np.pi * rate * u * dur)

near, mid, far = Timeline(L, X, P=6), Timeline(L, X, P=6), Timeline(L, X, P=6)
# 1) بلبل (white-eared bulbul): جمل صفير مثل الناي «چوك-چوك ويوي»
def bulbul(t0, pan, tl, g=1.0):
    t = t0; notes = rng.integers(3, 6); base = rng.uniform(1600, 2100)
    for i in range(notes):
        a = base * rng.choice([1, 1.12, 1.26, 1.33, 1.5]); b = a * rng.choice([.9, 1.05, 1.18, 1.3])
        d = rng.uniform(.09, .2)
        tl.add(syl(glide(a, b, rng.uniform(.6, 1.6)), d, .5 * g * rng.uniform(.7, 1), h2=.08), t % L, pan=pan)
        t += d + rng.uniform(.03, .09)
# 2) عصفور دوري (house sparrow): «چيپ» قصيرة متكررة
def sparrow(t0, pan, tl, g=1.0):
    t = t0
    for i in range(rng.integers(3, 8)):
        f0 = rng.uniform(3200, 4300); d = rng.uniform(.05, .09)
        tl.add(syl(arch(f0 * .82, f0 * 1.08, f0 * .9), d, .32 * g * rng.uniform(.6, 1), h2=.22, h3=.08, att=.006, rel=.015), t % L, pan=pan)
        t += d + rng.uniform(.06, .22)
# 3) فاختة (laughing dove): هديل ناعم واطي «او-كو-كو-كوو-كو»
def dove(t0, pan, tl, g=1.0):
    t = t0; pat = [(.0, 520, .16), (.24, 560, .14), (.44, 600, .16), (.66, 640, .2), (.94, 590, .15), (1.15, 540, .16)]
    for dt, f, d in pat:
        tl.add(syl(arch(f * .93, f * 1.04, f * .95), d, .55 * g, h2=.06, h3=.0, att=.03, rel=.06, trem=(22, .25)), (t + dt) % L, pan=pan)
# 4) مغرّد (warbler): تريل سريع وبعدين صفرة
def warbler(t0, pan, tl, g=1.0):
    t = t0; c = rng.uniform(3400, 4200)
    for i in range(rng.integers(6, 12)):
        d = .045; tl.add(syl(glide(c * 1.15, c * .85, 1.0), d, .22 * g, h2=.1, att=.004, rel=.01), t % L, pan=pan); t += .065
    tl.add(syl(trill(c * .8, 120, 28, .35), .35, .25 * g, h2=.06), t % L, pan=pan)

t = .3
while t < L:                                            # بلبل قريب
    bulbul(t, rng.uniform(-.5, .5), near, 1.0); t += rng.uniform(3.2, 6.5)
t = 1.1
while t < L:                                            # زقزقة دوري (متوسط)
    sparrow(t, rng.uniform(-.8, .8), mid, rng.uniform(.6, 1)); t += rng.uniform(1.4, 3.6)
for t in np.arange(4.0, L - 1.5, 11.0):                 # فاختة بعيدة كل ~11 ثانية
    dove(t + rng.uniform(-.8, .8), rng.choice([-.55, .6]), far, 1.0)
t = 7.0
while t < L - 2:                                        # مغرّد أحياناً
    warbler(t, rng.uniform(-.7, .7), mid, .9); t += rng.uniform(12, 20)
ir = reverb_ir(1.1, .02, 7000, seed=9, width=1.0)
mix = reverb(near.buf, ir, .16) + reverb(filt(mid.buf, "low", 7500, 2), ir, .26) * .85 + reverb(filt(far.buf, "low", 2200, 2), ir, .45) * .9
near.buf = mix
x = finish(near, -23, lp=11000, name="birds")
report("birds", x, L, X); save("birds-v1", x)
