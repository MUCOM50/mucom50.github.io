# 📴 قائمة محتوى «الدراسة بدون نت» → __/offline.json (تتولّد وقت النشر بـ pages.yml — ما تنحفظ بالمستودع)
#   js/offline.js يقراها حتى يعرف شنو ينزّل بـ «📥 جهّز» وكم حجمه:
#     labs   = صور العملي (data/**/*.webp|png|jpg) ← sw.js يخزنها بمخزن OFF
#     sounds = أصوات الدراسة الصافية (snd/*.mp3)  ← sw.js يخزنها بمخزن XCACHE
#   الاستعمال: python3 .github/scripts/offline_manifest.py [جذر الموقع]
import os, sys, json, glob, time
ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
def group(patterns):
    files = sorted({os.path.relpath(p, ROOT).replace(os.sep, "/") for pat in patterns for p in glob.glob(os.path.join(ROOT, pat), recursive=True) if os.path.isfile(p)})
    return {"files": files, "bytes": sum(os.path.getsize(os.path.join(ROOT, f)) for f in files)}
out = {"at": int(time.time() * 1000), "groups": {
    "labs": group(["data/**/*.webp", "data/**/*.png", "data/**/*.jpg", "data/**/*.jpeg"]),
    "sounds": group(["snd/*.mp3"]),
}}
os.makedirs(os.path.join(ROOT, "__"), exist_ok=True)
with open(os.path.join(ROOT, "__", "offline.json"), "w", encoding="utf-8") as f: json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
for k, g in out["groups"].items(): print(f"{k}: {len(g['files'])} ملف · {g['bytes'] / 1e6:.1f} MB")
