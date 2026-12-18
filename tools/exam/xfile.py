#!/usr/bin/env python3
# 📚 ملف من الطلاب بخانة امتحان (حسن 18/12: «ملف مسويه الطلاب… ارفعه لخانة امتحان الامراض»):
#   1) يصغّر صور الـ PDF (الكبيرة المضغوطة بلا فقد ← JPEG 82، وأكبر من 1800px يتصغّر) — الكلام والتأشير مثل ما هم
#   2) يشفّره بمفتاح عشوائي ← __/c/xf/<id>.bin (المستودع عام: بلا المفتاح ما ينقرا)
#   3) المفتاح والعنوان وصفحة كل مختبر تنختم بالمفتاح العام (seal.py) ← qimport يحطها بالحزمة qbank/_px_<px>.xf (يقراها المقبولين بس)
# python3 tools/exam/xfile.py <pdf> --px path1 --id kawakib --t "العنوان" --s "اسم قصير" --by "ملف من عمل طلاب" --pg cell=2,infl=5 [--crc 1] [--keep]
#   --crc 1: نفس الطلب يشغّل «اختار: النظام الحالي لو القفل» بالخانة (js/pathx.js modeView). بعد ما ينجح qimport: commit «🧹» يشيل .github/import/qbank.enc
import argparse, base64, io, json, os, subprocess, sys, tempfile, time
import pikepdf
from PIL import Image
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
a = argparse.ArgumentParser()
a.add_argument("pdf"); a.add_argument("--px", required=True); a.add_argument("--id", required=True); a.add_argument("--t", required=True)
a.add_argument("--s", default=""); a.add_argument("--by", default="ملف من عمل طلاب"); a.add_argument("--pg", default="")
a.add_argument("--crc", type=int, choices=(0, 1)); a.add_argument("--keep", action="store_true")
A = a.parse_args()


def squeeze(src):
    pdf = pikepdf.open(src)
    masks = {o.get("/SMask").objgen for o in pdf.objects if isinstance(o, pikepdf.Stream) and o.get("/SMask") is not None}
    for o in list(pdf.objects):
        if not (isinstance(o, pikepdf.Stream) and o.get("/Subtype") == "/Image") or o.objgen in masks or o.get("/ImageMask"): continue
        raw = len(o.read_raw_bytes())
        if raw < 60000: continue
        try: im = pikepdf.PdfImage(o).as_pil_image()
        except Exception: continue
        if im.mode not in ("RGB", "L"): im = im.convert("RGB")
        W, H = im.size; k = min(1.0, 1800 / max(W, H))
        if k < 1: im = im.resize((round(W * k), round(H * k)), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, "JPEG", quality=82, optimize=True, progressive=True); b = b.getvalue()
        if len(b) >= raw * 0.9: continue
        cs = o.get("/ColorSpace")
        o.write(b, filter=pikepdf.Name.DCTDecode)
        o.Width, o.Height, o.BitsPerComponent = im.size[0], im.size[1], 8
        if "/DecodeParms" in o: del o["/DecodeParms"]
        if "/Decode" in o: del o["/Decode"]
        rgb3 = isinstance(cs, pikepdf.Array) and len(cs) > 1 and cs[0] == "/ICCBased" and int(cs[1].get("/N", 0)) == 3
        o.ColorSpace = pikepdf.Name.DeviceGray if im.mode == "L" else (cs if rgb3 else pikepdf.Name.DeviceRGB)
    out = io.BytesIO(); pdf.save(out, compress_streams=True, object_stream_mode=pikepdf.ObjectStreamMode.generate)
    return out.getvalue(), len(pdf.pages)


src = open(A.pdf, "rb").read()
data, np_ = (src, len(pikepdf.open(A.pdf).pages)) if A.keep else squeeze(A.pdf)
key, iv = os.urandom(32), os.urandom(12)
os.makedirs(os.path.join(ROOT, "__/c/xf"), exist_ok=True)
open(os.path.join(ROOT, f"__/c/xf/{A.id}.bin"), "wb").write(iv + AESGCM(key).encrypt(iv, data, None))
_b = open(os.path.join(ROOT, f"__/c/xf/{A.id}.bin"), "rb").read()   # تأكد: نفس الفك اللي بالتلفون يرجّع PDF ينفتح
assert AESGCM(key).decrypt(_b[:12], _b[12:], None) == data and len(pikepdf.open(io.BytesIO(data)).pages) == np_
pg = {k: int(v) for k, v in (x.split("=") for x in A.pg.split(",") if x)}
P = {"xf": {"px": A.px, "id": A.id, "t": A.t, "s": A.s or A.t[:30], "by": A.by, "k": base64.b64encode(key).decode(), "n": len(data), "np": np_, "v": int(time.time()), "pg": pg}}
if A.crc is not None: P["pxo"] = {"px": A.px, "crc": A.crc}
with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f: json.dump(P, f, ensure_ascii=False)
subprocess.run([sys.executable, os.path.join(ROOT, "tools/exam/seal.py"), f.name], check=True); os.unlink(f.name)
print(f"✓ __/c/xf/{A.id}.bin — {len(src) / 1e6:.1f} MB ← {len(data) / 1e6:.1f} MB · {np_} صفحة · المختبرات: {pg or '—'}")
