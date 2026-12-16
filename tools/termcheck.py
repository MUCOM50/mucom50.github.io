#!/usr/bin/env python3
# 🔒 فحص أمانة المصطلحات (قاعدة حسن 2026-12-16: «لتغير معنى اي كلمة… كما مذكور بالملازم»)
# يقارن محتوى دراسي (JSON: خانة عملي، بنك، DECODE…) بنص الملزمة نفسها، ويطلّع لكل نص:
#   ⟦كلمة⟧ = مو موجودة بالملزمة أبداً (مرادف؟ معلومة من برّا؟ تقييد انشال؟) + أقرب جملة بالملزمة حتى تقارن السياق.
# الفحص يدلّك وين تقرا — مو بديل عن القراءة: «basic» و«simple» ثنتينهن بالملزمة، فالسياق (أي سؤال وأي جواب) يتأكد بالعين.
# ⚠️ نص الملازم ما ينحط بالمستودع (عام): خليه بمجلد شغلك، ومرره بـ --src.
#
#   python3 tools/termcheck.py --src lab5.txt --src lab5_notes.txt content.json            # كل النصوص بالملف
#   python3 tools/termcheck.py --src handout.txt content.json --only a,q,x --novel-only     # حقول معيّنة، واللي بيها كلمة جديدة بس
import argparse, json, re, sys, unicodedata

STOP = set("""a an the and or of to in on at by for with without from into onto over under as is are was were be been being it its this that these those
which who whom whose what when where why how than then there here also only not no nor but if so such both either neither each every all any some
more most less least very much many few several other another same own can could may might must should would will shall do does did done has have had
having e g eg i ie etc vs via per up down out off about above below between through during before after again further once one two three four five
six seven eight nine ten first second third mostly just like seen see shows show showing shown present found appear appears called known due because
thus hence therefore however while whereas their they them he she his her we our you your me my yes non""".split())
AE = [("haem", "hem"), ("anaem", "anem"), ("oedem", "edem"), ("oesoph", "esoph"), ("leukaem", "leukem"), ("aemia", "emia"), ("foet", "fet"),
      ("tumour", "tumor"), ("colour", "color"), ("ischaem", "ischem"), ("paed", "ped"), ("oestr", "estr"), ("faec", "fec"), ("fibre", "fiber"),
      ("centre", "center"), ("litre", "liter"), ("isation", "ization"), ("ised", "ized"), ("ising", "izing")]
GREEK = {"α": "alpha", "β": "beta", "γ": "gamma", "δ": "delta", "κ": "kappa", "λ": "lambda", "μ": "mu"}
TOK = re.compile(r"[A-Za-zΑ-Ωα-ω][A-Za-zΑ-Ωα-ω0-9\-']*|\d+(?:[.,]\d+)?")

def norm_word(w):
    w = w.lower()
    for a, b in AE:
        if a in w: w = w.replace(a, b)
    return w

def stem(w):
    for suf in ("ies", "es", "s"):
        if len(w) > 4 and w.endswith(suf) and not w.endswith(("ss", "us", "is")):
            return w[: -len(suf)] + ("y" if suf == "ies" else "")
    return w

def words(t):
    t = unicodedata.normalize("NFKC", t or "")
    for g, n in GREEK.items(): t = t.replace(g, " " + n + " ")
    t = re.sub(r"[‐‑‒–—−]", "-", t).replace("’", "'")
    out = []
    for m in TOK.finditer(t):
        w = norm_word(m.group(0)).strip("-'")
        if w: out += [stem(p) for p in [w] + (w.split("-") if "-" in w else []) if p]
    return out

def content_words(t): return [w for w in words(t) if w not in STOP and not re.fullmatch(r"[a-z]", w)]

class Source:
    def __init__(self, text):
        self.vocab = set(words(text))
        self.sents = [p.strip() for p in re.split(r"(?<=[.!?;:])\s+|\n+", re.sub(r"[ \t]+", " ", text)) if len(p.strip()) > 2]
        self.sw = [set(content_words(s)) for s in self.sents]
    def novel(self, t): return sorted({w for w in content_words(t) if w not in self.vocab and not re.fullmatch(r"[\d.,]+", w)})
    def best(self, t):
        cw = set(content_words(t))
        sc = [(len(cw & s) / ((len(cw) * len(s)) ** 0.5), i) for i, s in enumerate(self.sw) if s and cw & s]
        return self.sents[max(sc)[1]] if sc else ""
    def mark(self, t):
        nv = set(self.novel(t))
        return TOK.sub(lambda m: f"⟦{m.group(0)}⟧" if (ws := [x for x in words(m.group(0)) if x not in STOP]) and all(x in nv for x in ws) else m.group(0), t)

def strings(x, path=""):
    if isinstance(x, dict):
        for k, v in x.items(): yield from strings(v, f"{path}.{k}" if path else str(k))
    elif isinstance(x, list):
        for i, v in enumerate(x): yield from strings(v, f"{path}[{i}]")
    elif isinstance(x, str): yield path, x

def main():
    ap = argparse.ArgumentParser(description="Term fidelity check: content vs handout text")
    ap.add_argument("content"); ap.add_argument("--src", action="append", required=True, help="handout text file (repeatable)")
    ap.add_argument("--only", default="", help="comma list of field names to check (last path part), e.g. a,q,x")
    ap.add_argument("--novel-only", action="store_true", help="print only texts that contain words absent from the handout")
    a = ap.parse_args()
    S = Source("\n".join(open(f, encoding="utf-8").read() for f in a.src))
    only = {f for f in a.only.split(",") if f}
    n = hits = 0
    for path, t in strings(json.load(open(a.content, encoding="utf-8"))):
        last = re.sub(r"\[\d+\]$", "", path).split(".")[-1]
        if only and last not in only: continue
        if not re.search(r"[A-Za-z]{3}", t): continue
        n += 1; nv = S.novel(re.sub(r"[؀-ۿ]+", " ", t))
        if a.novel_only and not nv: continue
        hits += bool(nv)
        print(f"{path}: {S.mark(t)}")
        if nv: print(f"   ↳ «{S.best(t)[:300]}»")
    print(f"\n{n} texts · {hits} with words not in the handout", file=sys.stderr)

if __name__ == "__main__":
    main()
