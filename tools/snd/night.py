# 🦗 ليل صيفي — صراصير ليل (چيرپ بنبضات نقية ~4.5kHz)، صرصار شجر بتريل ناعم، وبومة بعيدة أحياناً — بدون أي ضوضاء
#   دورة 64 ثانية
import numpy as np
from lib import *
L, X = 64, 3.0
rng = np.random.default_rng(2207)

def pulse(fc, dur, amp, h2=.08):
    n = int(dur * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * fc * t * (1 - .015 * t / dur)              # تنزل شوية بكل نبضة (مثل الحقيقي)
    y = np.sin(ph) + h2 * np.sin(2 * ph)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return (y * e * amp).astype(np.float32)
tl = Timeline(L, X, P=6); far = Timeline(L, X, P=6)
# 1) صراصير الحقل: كل واحد إله تردده وسرعته ومكانه
for c in range(5):
    fc = rng.uniform(4300, 5100); per = rng.uniform(.42, .62); npl = rng.integers(3, 5)
    pd = rng.uniform(.014, .019); pp = pd * rng.uniform(1.6, 1.9)
    amp = rng.uniform(.18, .34) * (1 if c < 3 else .55); pan = rng.uniform(-.85, .85)
    tgt = tl if c < 3 else far
    t = rng.uniform(0, per); k = 0
    # يشتغل ويسكت بموجات (حتى ما يكون ثابت ممل)
    on_ph = rng.random() * 6.28; on_k = rng.integers(2, 5)
    while t < L:
        act = .5 + .5 * np.sin(2 * np.pi * on_k * t / L + on_ph)
        if act > .22:
            for j in range(npl): tgt.add(pulse(fc, pd, amp * (.55 + .45 * act) * (.85 + .15 * (j == 1))), (t + j * pp) % L, pan=pan)
        t += per * rng.uniform(.96, 1.04); k += 1
# 2) صرصار شجر: تريل مستمر ناعم ~2.9kHz ينبض 46 مرة بالثانية، يكبر ويصغر
fc = 2900; rate = 46
n = int(L * SR); tt = np.arange(n) / SR
car = np.sin(2 * np.pi * fc * tt) + .05 * np.sin(4 * np.pi * fc * tt)
am = (np.sin(np.pi * ((tt * rate) % 1.0)) ** 2)                        # نبضات ناعمة
sw = .5 + .5 * np.sin(2 * np.pi * 3 * tt / L + 1.2) ** 2                # يتنفس ببطء (دوري على L)
tree = (car * am * sw * .05).astype(np.float32)
far.add(tree, 0.0, pan=-.2)
# 3) بومة بعيدة: «هوو… هو-هوو» مرتين بالدورة
def hoot(f, d, a):
    n = int(d * SR); t = np.arange(n) / SR; u = t / d
    ff = f * (1 + .03 * np.sin(np.pi * u))
    y = np.sin(2 * np.pi * np.cumsum(ff) / SR) + .1 * np.sin(4 * np.pi * np.cumsum(ff) / SR)
    e = np.sin(np.pi * u) ** 1.2
    return (y * e * a).astype(np.float32)
for t0 in (17.0, 49.5):
    for dt, d, a in ((0, .45, .5), (.85, .22, .35), (1.2, .55, .45)):
        far.add(hoot(400, d, a), t0 + dt, pan=.55 if t0 < 30 else -.5)
ir = reverb_ir(1.4, .025, 6000, seed=13, width=1.0)
tl.buf = reverb(tl.buf, ir, .2) + reverb(filt(far.buf, "low", 5200, 2), ir, .42) * .9
x = finish(tl, -24, lp=9000, name="night")
report("night", x, L, X); save("night-v1", x)
