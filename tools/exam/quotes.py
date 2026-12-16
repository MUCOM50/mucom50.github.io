#!/usr/bin/env python3
"""م16 — كل «…» بيه إنگليزي بمحتوى خانة امتحان = اقتباس من الملزمة، لازم يكون حرفياً بنصها (النص المستخرج + OCR).

python3 tools/exam/quotes.py <المحتوى.json> <نص ملزمة.txt> [نص…] [--ok "عبارة انفحصت بالعين من رسمة"]

نص الملازم ما ينحط بالمستودع (عام) — مرّره من برّا. «…» داخل الاقتباس = جزئين، كل واحد ينفحص وحده.
الترقيم وأرقام القوائم ما تنحسب. اللي يطلع ⟦⟧ تأكد منه بالعين (جدول أو رسمة ما تنقرا كنص متصل).
"""
import json, re, sys


def norm(s, lists=False):
    # الكلمات تهم مو الترقيم: الفواصل والنقاط والأقواس تنشال من الطرفين، وlists=True يشيل أرقام القوائم (1. · 1.) · (a))
    s = s.replace("’", "'").replace("“", '"').replace("”", '"')
    if lists:
        s = re.sub(r"(?<![\w.])(?:\d{1,2}\.\)?|\([a-z]\))(?=\s)", " ", s)
    s = re.sub(r"[^\w\s'+/%=<>-]", " ", s)
    s = re.sub(r"[-•\x0c➢▶_]", " ", s)
    return re.sub(r"\s+", " ", s).strip().lower()


def walk(o, path=""):
    if isinstance(o, str):
        yield path, o
    elif isinstance(o, dict):
        for k, v in o.items():
            yield from walk(v, f"{path}.{k}" if path else str(k))
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, f"{path}[{i}]")


def main(argv):
    ok, files, it = set(), [], iter(argv)
    for a in it:
        if a == "--ok":
            ok.add(next(it, ""))
        else:
            files.append(a)
    if len(files) < 2:
        print(__doc__)
        return 2
    data = json.load(open(files[0], encoding="utf-8"))
    raw = " ".join(open(f, encoding="utf-8", errors="ignore").read() for f in files[1:])
    src, src_l = norm(raw), norm(raw, True)   # «fibrillin 1.» آخر الجملة مو رقم قائمة — فينفحص بالطريقتين
    n = bad = 0
    for path, s in walk(data):
        if s.lstrip().startswith("ℹ️"):   # ℹ️ = معلّم إنه مو من ملزمتكم (م16) — مصدره مكتوب جوّا السطر
            continue
        for q in re.findall(r"«([^»]+)»", s):
            if not re.search(r"[A-Za-z]", q) or q in ok:
                continue
            n += 1
            for part in (p.strip(" .…") for p in q.split("…")):
                if part and norm(part) not in src and norm(part, True) not in src_l:
                    bad += 1
                    print(f"{path} ⟦{part[:200]}⟧")
    print(f"اقتباسات: {n} · مو حرفية: {bad}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
