# 💧 جدول ماي — كله من فقاعات ماي حقيقية الفيزياء (رنين Minnaert): نغمة صغيرة تطلع وتخفت بسرعة — بدون أي ضوضاء
#   طبقتين: خرير قريب (فقاعات صغيرة كثيرة) + گلگلة أبعد (فقاعات أكبر)، دورة 64 ثانية
import numpy as np
from lib import *
L, X = 64, 3.0
rng = np.random.default_rng(7)

def bubble(r_mm, amp):
    f0 = 3000 / r_mm                                   # f ≈ 3/r (r بالمتر)
    d = .043 * f0 + .0014 * f0 ** 1.5                  # تخميد (van den Doel)
    n = int(min(.25, 7.5 / d) * SR); t = np.arange(n) / SR
    f = f0 * (1 + .1 * d * t)                          # النغمة تطلع شوية (شكل الفقاعة يتغيّر)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-d * t)
    y *= .5 - .5 * np.cos(np.pi * np.minimum(1, t / .0016))   # بداية ناعمة (بلا طقّة)
    return (y * amp).astype(np.float32)

def rate(t, base, depth, seeds):                       # كثافة تتنفس ببطء (دورية على L)
    v = sum(np.sin(2 * np.pi * k * t / L + p) * w for k, p, w in seeds)
    return max(0, base * (1 + depth * v))
near, far = Timeline(L, X, P=6), Timeline(L, X, P=6)
sd1 = [(3, rng.random() * 6, .5), (7, rng.random() * 6, .3), (17, rng.random() * 6, .2)]
sd2 = [(2, rng.random() * 6, .5), (5, rng.random() * 6, .35), (11, rng.random() * 6, .2)]
# 1) خرير قريب: فقاعات 0.9–4mm، كثيرة، بعناقيد
t = 0.0
while t < L:
    lam = rate(t, 150, .55, sd1); t += rng.exponential(1 / max(lam, 1))
    if t >= L: break
    n = 1 + (rng.random() < .3) * rng.integers(1, 5)   # عنقود
    for j in range(n):
        u = rng.random(); r = (0.9 ** -1.2 + u * (4.0 ** -1.2 - 0.9 ** -1.2)) ** (-1 / 1.2)   # أكثرها صغيرة
        amp = (r / 2) ** 1.1 * rng.uniform(.35, 1)
        near.add(bubble(r, amp * .55), (t + j * rng.uniform(.004, .02)) % L, pan=rng.uniform(-.75, .75))
# 2) گلگلة أبعد: فقاعات 3–9mm
t = 0.0
while t < L:
    lam = rate(t, 28, .6, sd2); t += rng.exponential(1 / max(lam, .5))
    if t >= L: break
    r = rng.uniform(3, 7); far.add(bubble(r, (r / 4) ** .8 * rng.uniform(.4, 1) * .45), t, pan=rng.uniform(-.5, .5))
B = filt(far.buf, "low", 2500, 2) * .9 + near.buf
near.buf = reverb(B, reverb_ir(.7, .01, 7000, seed=5, width=1.0), wet=.2)
x = finish(near, -22, lp=12000, name="brook")
report("brook", x, L, X); save("brook-v1", x)
