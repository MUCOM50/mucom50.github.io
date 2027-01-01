#!/usr/bin/env python3
# ⚡ «فتح فوري» (حسن 1/1/2027: «سرع اداء المنصة»): بصمة كل ملف من ملفات المنصة ← __/shell.json (وقت النشر بس، pages.yml)
#   sw.js يتأكد من كل ملف ببصمته وقت تنزيل النسخة، وبعدها المنصة تنفتح من التلفون مباشرة بلا ما تسأل السيرفر عن كل ملف،
#   والتحديث ينزّل الملفات المتغيّرة بس. + modulepreload لملفات البداية بـ index.html (أول زيارة: تنزل سوا مو وحدة ورا وحدة).
#   تشغيل: python3 .github/scripts/shell_manifest.py <مجلد الموقع>
import hashlib, json, os, re, sys
R = sys.argv[1] if len(sys.argv) > 1 else "."
P = lambda *a: os.path.join(R, *a)
rd = lambda f: open(P(f), encoding="utf-8").read()
sw = rd("sw.js"); ver = re.search(r'const CACHE = "([^"]+)"', sw).group(1)
shell = json.loads("[" + re.search(r"const SHELL = \[(.*?)\];", sw, re.S).group(1).rstrip().rstrip(",") + "]")
def graph(f, seen):   # ملفات البداية = app.js وكل import ثابت وراه (مو import())
    if f in seen or not os.path.exists(P(f)): return seen
    seen.append(f)
    for m in re.finditer(r'^\s*(?:import|export)\s[^;]*?from\s*"(\./[^"]+)"|^\s*import\s*"(\./[^"]+)"', rd(f), re.M): graph(os.path.normpath(os.path.join(os.path.dirname(f), m.group(1) or m.group(2))), seen)
    return seen
html = re.sub(r'<link rel="modulepreload"[^>]*>\n?', "", rd("index.html")); js = graph("js/app.js", [])
fb = re.search(r'const FB = "([^"]+)"', sw).group(1)
L = [f'<link rel="modulepreload" href="{f}">' for f in js] + [f'<link rel="modulepreload" href="{fb}{f}" crossorigin>' for f in ("firebase-app.js", "firebase-auth.js", "firebase-firestore.js")]
assert "</head>" in html and len(js) > 5, "index.html أو app.js مو مثل المتوقع"
open(P("index.html"), "w", encoding="utf-8").write(html.replace("</head>", "\n".join(L) + "\n</head>", 1))
F = {}
for u in shell:
    f = (u.split("?")[0].removeprefix("./") or "index.html"); f += "index.html" if f.endswith("/") else ""
    F[u] = hashlib.sha256(open(P(f), "rb").read()).hexdigest()
os.makedirs(P("__"), exist_ok=True); json.dump({"v": ver, "f": F}, open(P("__", "shell.json"), "w"), separators=(",", ":"))
print(f"⚡ __/shell.json: {ver} · {len(F)} ملف · {len(js)} ملف بداية")
