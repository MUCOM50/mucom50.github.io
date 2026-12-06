# 🧹 تنظيف أمني لمرة وحدة (قائمة ثابتة، ما يقرا مدخلات): يشيل أسرار ميتة ما يستعملها أي كود بالمستودع.
#    config/private.tgToken و tgChat — بوت التلگرام انشال نهائياً (CLAUDE.md)، بس الرمز بقى مخزون ويقراه كل الكادر.
#    (الأهم: الممثل يلغي الرمز من @BotFather ← /revoke — لأن نسخه موجودة بالنسخ الاحتياطية القديمة)
import json, os
import firebase_admin
from firebase_admin import credentials, firestore
info = json.loads(os.environ["SA"]); firebase_admin.initialize_app(credentials.Certificate(info)); db = firestore.client()
DEAD = {"config/private": ["tgToken", "tgChat"]}
out = {}
for path, fields in DEAD.items():
    ref = db.document(path); cur = ref.get().to_dict() or {}
    gone = [f for f in fields if f in cur]
    if gone: ref.update({f: firestore.DELETE_FIELD for f in gone})
    out[path] = {"removed": gone, "left": sorted(k for k in (ref.get().to_dict() or {}).keys())}
os.makedirs(os.environ["OUT"], exist_ok=True); json.dump(out, open(os.path.join(os.environ["OUT"], "cleanup.json"), "w"), indent=1)
print("cleanup:", {p: len(v["removed"]) for p, v in out.items()}, "fields removed — names in the sealed report")
