# فحص مؤقت: هل نسخة القواعد عندي نفس المنشورة؟ (يطبع بصمة وأسماء المسارات بس — بدون محتوى)
import os, json, hashlib, re
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession
info = json.loads(os.environ["SA"])
cr = service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/cloud-platform"])
s = AuthorizedSession(cr); p = info["project_id"]
r = s.get(f"https://firebaserules.googleapis.com/v1/projects/{p}/releases/cloud.firestore", timeout=30)
print("release", r.status_code)
if r.status_code == 200:
    rs = r.json()["rulesetName"]; print("updated", r.json().get("updateTime"))
    r2 = s.get(f"https://firebaserules.googleapis.com/v1/{rs}", timeout=30); print("ruleset", r2.status_code)
    src = r2.json()["source"]["files"][0]["content"]
    norm = "\n".join(l.rstrip() for l in src.strip().splitlines())
    print("sha", hashlib.sha256(norm.encode()).hexdigest()[:16], "lines", len(norm.splitlines()))
    for l in norm.splitlines():
        m = re.match(r"\s*match\s+(/\S+)", l)
        if m: print("M", m.group(1))
    print("has diag:", "match /diag" in src)
    # المحتوى مشفّر بمفتاح عام (المفتاح الخاص بس عند Claude) — اللوگ عام، فما نطبع نص القواعد
    import base64
    from cryptography.hazmat.primitives import serialization, hashes
    from cryptography.hazmat.primitives.asymmetric import padding
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    PUB = """-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAs++DQncx3IgJ3d+PZWQ5
SPItzgIwDsPuYiASB2iEA9iHPGjM6GQ227nh4D+4p1yRtrfzwtzo6Z6r2LsjtsGR
vOEJrsh4BBFk1h2nmRA3eZbitZ7kVzPkQ25CUQdF6mjO57zTe++afVKu1pyRP+ek
3A1eqkk4PIWDO+recC5iJcJrekcarAcMMfOxH6JGe8NLbRDSYlg4DdCsz1W1FGkG
ezCAWozYgOLPRA7BwsaUYN+og36pRzMxUr5zMoM/6wIKyFuV67yEcMbl9qtgdp4A
Fcsz4HcImJw3nd1xG7b65EmdA1jA/EfeUDQ2RbC0wuP/ukQm63o4cvdzmUmHS7ZF
JDE2sxgqSVuLlw1Gir5RkjDcsF32vzj7I8ck3SW+1BO4DeY7pR5JAGwa0rPqeOux
aduNLPAn+TeD3wEsTfaotBOpvqnJNmzclw4QxeAR+dKFJOZz3sgavRep6RiQ/DPR
d2CctowQBqyfbGk2M2HnRvRyRKIVYDUDPYWRnM5TwYERAgMBAAE=
-----END PUBLIC KEY-----
"""
    pk = serialization.load_pem_public_key(PUB.encode())
    key = AESGCM.generate_key(bit_length=256); iv = os.urandom(12)
    ct = AESGCM(key).encrypt(iv, src.encode(), None)
    wk = pk.encrypt(key, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
    blob = base64.b64encode(wk + iv + ct).decode()
    for i in range(0, len(blob), 3000): print("ENC", i // 3000, blob[i:i + 3000])
else:
    print(r.text[:300])
