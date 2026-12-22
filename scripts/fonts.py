#!/usr/bin/env python3
"""Pretendard 글꼴을 사용 빈도에 따라 네 조각으로 나눕니다 (한 번만 실행하면 됩니다).
브라우저는 화면에 나온 글자가 들어 있는 조각만 내려받으므로 첫 화면이 빨라집니다.
원본 assets/fonts/Pretendard-sub.woff2 는 관리자 화면과 공유 이미지(og.py)가 그대로 씁니다.
필요: pip install fonttools brotli   ·   실행: python3 scripts/fonts.py → assets/css/fonts.css 내용을 main.css 의 '글꼴 조각' 자리에 넣습니다."""
import collections, glob, io, os, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
os.chdir(ROOT)
SRC = "assets/fonts/Pretendard-sub.woff2"
cmap = set(TTFont(SRC).getBestCmap())
count, pages = collections.Counter(), 0
for p in glob.glob("**/*.html", recursive=True):
    if p.startswith("admin"):
        continue
    s = re.sub(r"<(script|style)\b.*?</\1>", "", open(p, encoding="utf-8").read(), flags=re.S)
    for ch in set(re.sub(r"<[^>]+>", "", s)):
        count[ord(ch)] += 1
    pages += 1
core = {c for c in cmap if c < 0x250 or 0x2000 <= c < 0x3000 or count[c] >= pages * 0.3}
mid = {c for c in cmap - core if count[c] >= pages * 0.04}
rare = sorted(cmap - core - mid)
used = [c for c in rare if count[c]]
rest = [c for c in rare if not count[c]]
def ranges(cs):
    cs, out = sorted(cs), []
    for c in cs:
        if out and out[-1][1] == c - 1: out[-1][1] = c
        else: out.append([c, c])
    return ",".join("U+%X" % a if a == b else "U+%X-%X" % (a, b) for a, b in out)
base = instancer.instantiateVariableFont(TTFont(SRC), {"wght": (300, 800)})
base.flavor = None
buf = io.BytesIO(); base.save(buf)
css = []
for i, cs in enumerate([core, mid, used, rest], 1):
    f = TTFont(io.BytesIO(buf.getvalue()))
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]
    s = subset.Subsetter(o); s.populate(unicodes=cs); s.subset(f)
    out = "assets/fonts/Pretendard-%d.woff2" % i
    f.flavor = "woff2"; f.save(out)
    print(out, len(cs), os.path.getsize(out) // 1024, "KB", file=sys.stderr)
    css.append('@font-face{font-family:"Pretendard";src:url("../fonts/Pretendard-%d.woff2") format("woff2");font-weight:300 800;font-style:normal;font-display:swap;unicode-range:%s}' % (i, ranges(cs)))
print("\n".join(css))
