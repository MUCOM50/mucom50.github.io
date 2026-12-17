# 🔇 أصوات «للعزل والتركيز» (حسن 17/12: «تساعد عالعزل خصوصا من تنلبس السماعة… مثبت انها تساعد»):
#   البحث: الصوت الثابت اللي يغطي الحچي يقلل إزعاجه ويحسّن الأداء (أبحاث تغطية الكلام بالمكاتب — Hongisto/Haapakangas)،
#   وأصوات الماي تقلل التوتر وتحسّن المزاج (Buxton 2021 PNAS)، و«ماي جاري» كغطاء حسّن المزاج والأداء (DeLoach/Braasch 2015).
#   كلها ثابتة (بلا تغيّر يشتت — irrelevant sound effect)، دورية بالضبط على 64 ثانية، ومحسوبة بالطيف — بلا تسجيلات.
#   python3 iso.py [mask pink stream falls cooler] → out/<اسم>-v1.mp3
import sys, numpy as np
from lib import *
L, X = 64, 3.0

def mask():   # 🔇 عازل الكلام: طيف أنظمة تغطية الكلام — مستوي (بالأوكتاف) 125–500Hz وينزل −4dB/أوكتاف فوكها، ويخفت تحت 125 وفوك 5k
    db = lambda f: -3 * oct_(f, 125) - 4 * np.maximum(0, oct_(f, 500)) + 12 * np.minimum(0, oct_(f, 125)) - 12 * np.maximum(0, oct_(f, 5000))
    tl = Timeline(L, X, P=4); wrap_into(tl, pnoise(L, db, seed=11, width=.9))
    return finish(tl, -23, lp=9000, name="mask")

def pink():   # 🌸 ضوضاء وردية: −3dB/أوكتاف (كل أوكتاف بنفس القوة)، ناعمة فوك 12k
    db = lambda f: -3 * oct_(f, 1000) + 12 * np.minimum(0, oct_(f, 30)) - 6 * np.maximum(0, oct_(f, 12000))
    tl = Timeline(L, X, P=4); wrap_into(tl, pnoise(L, db, seed=21, width=1.0))
    return finish(tl, -23, lp=16000, name="pink")

def water(tl, rate, rmin, rmax, gain, seed, panw=.9, slow=.3):
    """طبقة فقاعات دورية على L (كثافة تتنفس ببطء وبهدوء)"""
    r = np.random.default_rng(seed); ph = r.random(3) * 6.28; t = 0.0
    while True:
        lam = rate * (1 + slow * (.6 * np.sin(2 * np.pi * 2 * t / L + ph[0]) + .4 * np.sin(2 * np.pi * 5 * t / L + ph[1])))
        t += r.exponential(1 / max(lam, 1))
        if t >= L: break
        u = r.random(); rr = (rmin ** -1.2 + u * (rmax ** -1.2 - rmin ** -1.2)) ** (-1 / 1.2)
        tl.add(bubble(rr, (rr / 2) ** 1.1 * r.uniform(.35, 1) * gain), t, pan=r.uniform(-panw, panw))

def stream():  # 🏔️ نبع جبلي: فقاعات كثيرة قريبة + گلگلة أبعد + خرير خفيف (ماي جاري فوك الصخر) — أملى من «جدول ماي»
    near, far = Timeline(L, X, P=6), Timeline(L, X, P=6)
    water(near, 520, .8, 4.5, .5, 31); water(far, 70, 3, 8, .5, 32, panw=.6)
    bed = pnoise(L, lambda f: -4 * oct_(f, 800) + 12 * np.minimum(0, oct_(f, 350)) - 8 * np.maximum(0, oct_(f, 5000)), seed=33)
    wrap_into(near, bed, .045)
    near.buf = reverb(filt(far.buf, "low", 2200, 2) * .9 + near.buf, reverb_ir(.8, .012, 7000, seed=34), wet=.22)
    return finish(near, -22, lp=13000, name="stream")

def falls():   # 💦 شلال: هدير ماي ثابت (جسم بين 150–800Hz ونازل فوكها) + رذاذ عالي خفيف + فقاعات كثيفة تحته
    tl = Timeline(L, X, P=6)
    wrap_into(tl, pnoise(L, lambda f: -3 * oct_(f, 400) + 6 * np.minimum(0, oct_(f, 160)) - 3 * np.maximum(0, oct_(f, 900)) - 12 * np.maximum(0, oct_(f, 8000)), seed=41), 1.0)
    wrap_into(tl, pnoise(L, lambda f: 12 * np.minimum(0, oct_(f, 3000)) - 9 * np.maximum(0, oct_(f, 7000)), seed=42), .1)
    b = Timeline(L, X, P=6); water(b, 900, 1.2, 6, .35, 43, panw=1.0, slow=.15)
    tl.buf += filt(b.buf, "low", 6000, 2) * .9
    tl.buf = reverb(tl.buf, reverb_ir(1.2, .02, 6000, seed=44), wet=.18)
    return finish(tl, -22, lp=12000, name="falls")

def cooler():  # 🌀 مبردة: هوا المروحة (ضوضاء ثابتة) + لفّة الريش (تعديل خفيف 93.75Hz) + طنين الماطور 100Hz واطي كلش + ماي ينزل على الكارتون
    tl = Timeline(L, X, P=6); n = tl.n; t = (np.arange(n) / SR - tl.P).astype(np.float64)
    air = np.zeros((n, 2), np.float32); tmp = Timeline(L, X, P=6)
    wrap_into(tmp, pnoise(L, lambda f: -3 * oct_(f, 300) + 9 * np.minimum(0, oct_(f, 120)) - 4 * np.maximum(0, oct_(f, 1200)) - 10 * np.maximum(0, oct_(f, 6000)), seed=51)); air = tmp.buf
    bpf = 93.75                                  # 4 ريش × ~1400 لفّة/دقيقة — 93.75×64 = 6000 دورة بالضبط (الحلقة تتصل)
    am = 1 + .07 * np.sin(2 * np.pi * bpf * t) + .025 * np.sin(2 * np.pi * 2 * bpf * t + 1.1)
    tl.buf += air * am[:, None].astype(np.float32)
    hum = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in ((100, .010, 0), (200, .005, .7), (300, .0025, 1.9)))   # 100×64 = 6400 ✓
    tl.buf += np.stack([hum, hum * .96], 1).astype(np.float32)
    w = Timeline(L, X, P=6); water(w, 110, .9, 3.2, .22, 52, panw=.5, slow=.2); tl.buf += filt(w.buf, "high", 900, 2) * .8
    tl.buf = reverb(tl.buf, reverb_ir(.5, .008, 7000, seed=53), wet=.15)
    return finish(tl, -23, lp=11000, name="cooler")

ALL = {"mask": mask, "pink": pink, "stream": stream, "falls": falls, "cooler": cooler}
for k in sys.argv[1:] or ALL:
    x = ALL[k](); report(k, x, L, X); print(f"  ثبات: ±{steady(x):.2f} dB كل نص ثانية"); save(f"{k}-v1", x)
