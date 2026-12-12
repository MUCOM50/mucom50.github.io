# صورة طيف (spectrogram) للتأكد بالعين: النغمات بمكانها، بلا ضوضاء، بلا طقّات
import sys, wave, numpy as np, cv2
from scipy.signal import stft
def load(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768; return x, w.getframerate()
def img(p, t0=0, t1=16, out=None, fmax=12000):
    x, sr = load(p); m = x[int(t0 * sr):int(t1 * sr)].mean(1)
    f, t, Z = stft(m, sr, nperseg=4096, noverlap=4096 - 480)
    S = 20 * np.log10(np.abs(Z) + 1e-9); S = S[f <= fmax]; fs = f[f <= fmax]
    # محور لوغاريتمي للتردد
    H, W = 420, 1400; ys = np.geomspace(40, fmax, H)[::-1]
    rows = np.interp(ys, fs, np.arange(len(fs))).astype(int)
    A = S[rows]; A = np.clip((A - (S.max() - 90)) / 90, 0, 1)
    im = cv2.resize((A * 255).astype(np.uint8), (W, H), interpolation=cv2.INTER_AREA)
    im = cv2.applyColorMap(im, cv2.COLORMAP_INFERNO)
    env = np.sqrt(cv2.resize((m ** 2)[None], (W, 1), interpolation=cv2.INTER_AREA)[0]); env = env / (env.max() + 1e-9)
    wv = np.zeros((90, W, 3), np.uint8)
    for i, e in enumerate(env): cv2.line(wv, (i, 89), (i, 89 - int(e * 85)), (120, 200, 120), 1)
    for s in range(int(t0), int(t1) + 1):
        xx = int((s - t0) / (t1 - t0) * W); cv2.line(im, (xx, 0), (xx, 8), (255, 255, 255), 1); cv2.putText(im, str(s), (xx + 2, 18), cv2.FONT_HERSHEY_SIMPLEX, .4, (255, 255, 255), 1)
    for fr in (100, 250, 500, 1000, 2000, 4000, 8000):
        yy = int(np.argmin(np.abs(ys - fr))); cv2.putText(im, f"{fr}", (2, yy), cv2.FONT_HERSHEY_SIMPLEX, .35, (200, 255, 255), 1)
    cv2.imwrite(out, np.vstack([im, wv]))
if __name__ == "__main__":
    img(sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4])
