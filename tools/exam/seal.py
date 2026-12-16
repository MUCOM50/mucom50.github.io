#!/usr/bin/env python3
# يشفّر حمولة استيراد qimport (px · scopes · …) بالمفتاح العام ← .github/import/qbank.enc (وضع الامتحان: .github/EXAMMODE.md)
# python3 tools/exam/seal.py <payload.json>
import json, base64, os, sys
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
PUB = "kBa752oPaMTdNcpYjiJRL+X0zvXFhGUVqu5C0V5xqFI="
payload = json.load(open(sys.argv[1]))
eph = X25519PrivateKey.generate()
shared = eph.exchange(X25519PublicKey.from_public_bytes(base64.b64decode(PUB)))
key = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"mucom50-qimport").derive(shared)
n = os.urandom(12); ct = AESGCM(key).encrypt(n, json.dumps(payload, ensure_ascii=False).encode(), b"mucom50-qimport")
E = {"epk": base64.b64encode(eph.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)).decode(), "n": base64.b64encode(n).decode(), "c": base64.b64encode(ct).decode()}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".github", "import", "qbank.enc")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(E, open(OUT, "w"))
print("✓", os.path.normpath(OUT), "— push يشغّل qimport؛ بعد ما ينجح commit «🧹» يشيله")
print("sealed", len(E["c"]))
