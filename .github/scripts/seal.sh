#!/bin/bash
# 🔒 نتائج الفحص والبناء ما تنحفظ مكشوفة: تتشفّر بالمفتاح العام (.github/ci-results-pub.pem) وتنفك فقط بالمفتاح الخاص عند المطوّر
#   seal.sh pack <srcdir> <dstdir> <name>   → <name>.bin + <name>.key
#   seal.sh push <dir> <branch>             → يدفع كل ملفات المجلد لفرع منفصل (commit واحد، بدون تاريخ)
set -euo pipefail; umask 077
case "$1" in
pack)
  S="$2"; O="$3"; N="$4"; W=$(mktemp -d); mkdir -p "$O"
  tar -C "$S" -czf "$W/r.tgz" .
  openssl rand -hex 32 > "$W/k"
  openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -salt -pass file:"$W/k" -in "$W/r.tgz" -out "$O/$N.bin"
  openssl pkeyutl -encrypt -pubin -inkey "${GITHUB_WORKSPACE:-.}/.github/ci-results-pub.pem" -pkeyopt rsa_padding_mode:oaep -pkeyopt rsa_oaep_md:sha256 -in "$W/k" -out "$O/$N.key"
  shred -u "$W/k" "$W/r.tgz"; echo "packed → $O/$N.{bin,key}";;
push)
  D="$2"; B="$3"; L=""
  for f in "$D"/*; do L+="100644 blob $(git hash-object -w "$f")"$'\t'"$(basename "$f")"$'\n'; done
  T=$(printf '%s' "$L" | git mktree)
  C=$(git -c user.name=mucom50-bot -c user.email=actions@users.noreply.github.com commit-tree "$T" -m "sealed $(date -u +%FT%TZ)")
  git push -fq origin "$C:refs/heads/$B"; echo "pushed → $B";;
esac
