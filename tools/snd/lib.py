# 🎧 مكتبة صوت مشتركة لأصوات الدراسة HD (snd/*.mp3 ← js/soundhq.js) — تركيب نظيف بدون ضوضاء خلفية، وحلقات تدور بدون فاصل
#  التوليد: cd tools/snd && python3 piano.py (أو guitar / strings / lofi / brook / birds / night / bowls) → out/<اسم>.mp3
#  كل ملف = دورة L=64 ثانية + X=3 ثواني تكملة (soundhq.js يعتمد على هالرقمين). أي تغيير بصوت = اسم جديد بـ snd/ (-v2) لأن sw.js يخزنها أول مرة.
#  يحتاج numpy و scipy و ffmpeg (libmp3lame). spec.py يرسم طيف للتأكد بالعين.
import numpy as np, subprocess, os, wave
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR = 48000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out"); os.makedirs(OUT, exist_ok=True)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def sos(kind, f, order=2):
    if kind == "bp": return butter(order, [f[0] / (SR / 2), f[1] / (SR / 2)], "band", output="sos")
    return butter(order, min(.999, f / (SR / 2)), kind, output="sos")
def filt(x, kind, f, order=2, axis=0): return sosfilt(sos(kind, f, order), x, axis=axis).astype(np.float32)

class Timeline:
    """خط زمني ستيريو من −P لحد L+X. الأحداث تتكرر كل L حتى النهاية تتصل بالبداية بالضبط"""
    def __init__(self, L, X=3.0, P=12.0):
        self.L, self.X, self.P = L, X, P
        self.n = int(round((P + L + X) * SR))
        self.buf = np.zeros((self.n, 2), np.float32)
    def add(self, sig, t, pan=0.0, gain=1.0):
        """sig: مصفوفة أحادية أو (n,2). t: وقت بالثواني داخل الدورة (0..L) — ينضاف ثلاث مرات (الدورة اللي قبل، الحالية، اللي بعد)"""
        s = sig.astype(np.float32) * gain
        if s.ndim == 1:
            gl, gr = np.sqrt((1 - pan) / 2) * 1.4142, np.sqrt((1 + pan) / 2) * 1.4142
            s = np.stack([s * gl, s * gr], 1)
        for k in (-1, 0, 1):
            i = int(round((t + k * self.L + self.P) * SR))
            if i >= self.n or i + len(s) <= 0: continue
            a, b = max(0, i), min(self.n, i + len(s))
            self.buf[a:b] += s[a - i:b - i]
    def render(self):
        return self.buf[int(round(self.P * SR)):]

def reverb_ir(rt60=1.8, pre=.018, hf=6500, lo_mult=1.15, hi_mult=.5, seed=1, er=True, width=1.0):
    """صدى طبيعي: ذيل يخفت بسرعة مختلفة لكل نطاق (العالي أسرع) + انعكاسات مبكرة"""
    r = np.random.default_rng(seed); n = int((rt60 * 1.25 + pre) * SR); t = np.arange(n) / SR
    ir = np.zeros((n, 2), np.float32)
    for ch in range(2):
        w = r.standard_normal(n).astype(np.float32)
        low = filt(w, "low", 500) * np.exp(-6.91 * t / (rt60 * lo_mult))
        mid = filt(w, "bp", (500, 4000)) * np.exp(-6.91 * t / rt60)
        high = filt(w, "bp", (4000, hf)) * np.exp(-6.91 * t / (rt60 * hi_mult))
        ir[:, ch] = (low * 1.1 + mid + high * .7)
    p = int(pre * SR); ir[:p] = 0; ir[p:p + int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))[:, None]
    if er:
        for d, g in ((.011, .5), (.017, .38), (.023, .3), (.031, .22), (.043, .16)):
            i = int((pre * .4 + d) * SR); ir[i, 0] += g * r.uniform(.6, 1); ir[i + int(r.uniform(1, 9) * SR / 1000), 1] += g * r.uniform(.6, 1)
    m = (ir[:, 0] + ir[:, 1]) / 2; s = (ir[:, 0] - ir[:, 1]) / 2 * width; ir = np.stack([m + s, m - s], 1)
    return ir / np.sqrt((ir ** 2).sum() / 2)

def reverb(x, ir, wet=.25):
    """x: (n,2). الصدى يلف على الدورة (الذيل اللي يطلع بعد النهاية يرجع للبداية) — نستعمله على الخط الزمني الكامل قبل القص"""
    y = np.stack([fftconvolve(x[:, 0], ir[:, 0])[:len(x)], fftconvolve(x[:, 1], ir[:, 1])[:len(x)]], 1).astype(np.float32)
    return x * (1 - wet * .35) + y * wet

# ---------- علو الصوت (ITU-R BS.1770 مبسّط) ----------
def lufs(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    y = lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)
    blk, hop = int(.4 * SR), int(.1 * SR); ms = []
    for i in range(0, len(y) - blk, hop): ms.append((y[i:i + blk] ** 2).mean(0).sum())
    ms = np.array(ms); ms = ms[ms > 10 ** ((-70 + .691) / 10)]
    if not len(ms): return -99
    rel = 10 * np.log10(ms.mean()) - .691 - 10
    ms = ms[10 * np.log10(ms) - .691 > rel]
    return 10 * np.log10(ms.mean()) - .691

def finish(tl, target=-21.0, ceiling_db=-1.5, lp=15500, name=""):
    """الفلاتر على الخط الزمني كله (حتى بداية الملف تكون نفس نهايته بالضبط)، وبعدين القص وضبط العلو"""
    tl.buf = filt(filt(tl.buf, "high", 28, 2), "low", lp, 2)
    return master(tl.render(), target, ceiling_db, None, name)

def master(x, target=-21.0, ceiling_db=-1.5, lp=None, name=""):
    if lp: x = filt(filt(x, "high", 28, 2), "low", lp, 2)
    g = 10 ** ((target - lufs(x)) / 20); x = x * g
    pk = np.abs(x).max(); c = 10 ** (ceiling_db / 20)
    if pk > c:                                   # نقلل الكل بدل ما نضغط (حتى ما يصير تشويه)
        x = x * (c / pk); print(f"  {name}: peak limited by gain ({20*np.log10(pk):.1f} dBFS → {ceiling_db})")
    return x.astype(np.float32)

def report(name, x, L, X):
    pk = 20 * np.log10(np.abs(x).max() + 1e-12); lu = lufs(x)
    a = x[int(L * SR):int((L + X) * SR)]; b = x[:len(a)]
    seam = np.abs(a - b).max()
    d = np.abs(np.diff(x, axis=0)).max()
    print(f"{name}: {len(x)/SR:.2f}s  LUFS {lu:.1f}  peak {pk:.1f} dBFS  loop-seam maxdiff {seam:.2e}  max step {d:.3f}")

def save(name, x, kbps=192):
    wav = f"{OUT}/{name}.wav"; mp3 = f"{OUT}/{name}.mp3"
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(wav, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", f"{kbps}k", "-ar", str(SR), mp3], check=True)
    print(f"  → {mp3} ({os.path.getsize(mp3)/1e6:.2f} MB)")
    return mp3

# ---------- ضوضاء دورية (للأصوات الثابتة: عازل الكلام، الوردية، الشلال، المبردة) ----------
def pnoise(L, db_of, seed=1, width=1.0):
    """ضوضاء ستيريو دورية بالضبط على L ثانية (تركيب بالطيف: شكل ثابت + أطوار عشوائية) — db_of(f) = قدرة كل تردد بالـ dB.
    width: 1 = قناتين مستقلات (واسع ومريح بالسماعة)، 0 = نفس الصوت بالأذنين"""
    n = int(round(L * SR)); f = np.fft.rfftfreq(n, 1 / SR); r = np.random.default_rng(seed)
    mag = 10 ** (db_of(np.maximum(f, 1.0)) / 20); mag[0] = 0
    ch = [np.fft.irfft(mag * np.exp(1j * r.uniform(0, 2 * np.pi, len(f))), n).astype(np.float32) for _ in range(2)]
    m, d = (ch[0] + ch[1]) / 2, (ch[0] - ch[1]) / 2 * width
    y = np.stack([m + d, m - d], 1); return y / np.sqrt((y ** 2).mean())
def wrap_into(tl, y, gain=1.0):
    """يحط الضوضاء الدورية على الخط الزمني كله (من −P) — الفلاتر بعدين تشتغل عليها وهي ثابتة، فالنهاية = البداية"""
    n = len(y); idx = (np.arange(tl.n) - int(round(tl.P * SR))) % n; tl.buf += y[idx] * gain
def oct_(f, f0): return np.log2(f / f0)
def bubble(r_mm, amp):
    """فقاعة ماي (رنين Minnaert، تخميد van den Doel) — نفس فقاعة brook.py"""
    f0 = 3000 / r_mm; d = .043 * f0 + .0014 * f0 ** 1.5
    n = int(min(.25, 7.5 / d) * SR); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * np.cumsum(f0 * (1 + .1 * d * t)) / SR) * np.exp(-d * t)
    y *= .5 - .5 * np.cos(np.pi * np.minimum(1, t / .0016)); return (y * amp).astype(np.float32)
def steady(x, win=.5):
    """ثبات الصوت: انحراف علو كل نص ثانية (dB) — الصوت الثابت أقل من ~1 dB"""
    m = x.mean(1); b = int(win * SR); e = [10 * np.log10((m[i:i + b] ** 2).mean() + 1e-12) for i in range(0, len(m) - b, b)]
    return float(np.std(e))
