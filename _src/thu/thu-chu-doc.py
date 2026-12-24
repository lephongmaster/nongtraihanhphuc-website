# -*- coding: utf-8 -*-
"""Thử nhét mã độc vào mọi ô chủ web gõ được (sản phẩm, bài viết) rồi dựng web trong thư mục tạm và soi từng trang: chữ độc phải nằm im là chữ.
Chạy: python3 -B _src/thu/thu-chu-doc.py  (đạt thì in "CHỮ ĐỘC OK")"""
import json, os, re, shutil, subprocess, sys, tempfile
from html.parser import HTMLParser
GOC = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path[:0] = [os.path.join(GOC, "_src", "nguon"), os.path.join(GOC, "_src")]
import bai_viet as B

MA = "window.HACK=1"
DOC = [f"<script>{MA}</script>", f'"><img src=x onerror={MA}>', f"'><svg/onload={MA}>", f"</script><script>{MA}</script>", "<!--<script>", f"</title></textarea><script>{MA}</script>",
       f"javascript:{MA}", f"&lt;script&gt;{MA}&lt;/script&gt;", f"\u2028</script\n><SCRIPT>{MA}</SCRIPT>"]
THE = f'''<a href="javascript:{MA}">a</a><b onclick="{MA}">b</b><script>{MA}</script><iframe src="https://ke-xau.example"></iframe><img src="x" onerror="{MA}"><form action="https://ke-xau.example"><input></form>
<object data="x"></object><style>*{{display:none}}</style><base href="https://ke-xau.example/"><meta http-equiv="refresh" content="0;url=https://ke-xau.example"><link rel="stylesheet" href="https://ke-xau.example/x.css">'''

class Soi(HTMLParser):
    """Ghi lại mọi chỗ trong trang có thể chạy mã hoặc kéo đồ từ nơi lạ."""
    def __init__(s, chu): super().__init__(); s.la = []; s.feed(chu); s.close()
    def handle_starttag(s, the, ds):
        d = {k: v or "" for k, v in ds}
        s.la += [(the, k, v[:80]) for k, v in d.items() if k.startswith("on") or re.match(r"\s*(javascript|vbscript|data:text)", v, re.I) or k in ("href", "src", "action", "data") and "ke-xau" in v]
        if the in ("iframe", "object", "embed", "base") or d.get("http-equiv", "").lower() == "refresh" or the == "img" and d.get("src") == "x": s.la.append((the, str(d)[:120]))
        if the == "script" and "src" in d and not re.fullmatch(r"(\.\./|/)?assets/[\w-]+\.js(\?v=\w+)?", d["src"]): s.la.append((the, d["src"]))
        if the == "script" and MA in d.get("src", ""): s.la.append((the, d["src"]))
    handle_startendtag = handle_starttag
    def handle_data(s, chu):
        if s.lasttag == "script" and chu.strip().startswith(MA): s.la.append(("script", chu[:80]))

def ghi(t, ten, x):
    with open(f"{t}/_src/{ten}", "w", encoding="utf-8") as f: json.dump(x, f, ensure_ascii=False)

def dung(t):
    return subprocess.run([sys.executable, "-B", "_src/build.py", t + "/web"], cwd=t, capture_output=True, text=True, encoding="utf-8")

with tempfile.TemporaryDirectory() as t:
    for x in ("_src", "assets"): shutil.copytree(f"{GOC}/{x}", f"{t}/{x}")
    goc = json.load(open(f"{t}/_src/sp_snapshot.json", encoding="utf-8"))["products"][0]
    ghi(t, "sp_snapshot.json", {"ok": True, "products": [goc] + [{**goc, "id": f"XX{i:02}", "name": "Tên " + d, "unit": "cây" + d, "desc": f"Mô tả {d}\n- gạch {d}\n\n## Mục {d}", "cat": "Nhóm " + d, "badge": "Nhãn " + d,
        "image": f"https://drive.google.com/file/d/ABCDEFGHIJKLMNOPQRSTUVWX{i}/view{d}", "variants": [{"name": "Loại " + d, "tiers": [{"min": 1, "price": 1000}]}], "price": 1000, "priceMax": 1000} for i, d in enumerate(DOC)]})
    ghi(t, "sp_tu_dong.json", {"trang": {f"XX{i:02}": f"hang-doc-{i}.html" for i in range(len(DOC))}, "anh": {}})
    bai = [{"id": f"B{i}", "slug": f"bai-doc-{i}", "title": B.mot_dong("Bài " + d), "cat": B.mot_dong("Nhóm " + d), "summary": B.mot_dong("Tóm tắt " + d), "videos": [], "bia": "", "dang": "2026-01-01T01:00:00+07:00", "luc": 1,
            "body": B.viet(B.Doc(f'<h2>{d}</h2><p class="note" onmouseover="{MA}">{d}</p><ul><li>{d}</ul><img src="https://drive.google.com/file/d/ABCDEFGHIJKLMNOPQRSTUVWXYZ/view" alt="{d}">{THE}').ks, {})} for i, d in enumerate(DOC)]
    bai += [{**bai[i % len(DOC)], "id": B.ma_bai_cu(a["slug"]), "slug": a["slug"]} for i, a in enumerate(B.ARTICLES)]  # cả 15 bài viết tay, khi chủ web đã sửa
    ghi(t, "bai_viet.json", {"bai": bai, "anh": {}})
    r = dung(t)
    assert not r.returncode, r.stderr[-3000:]
    trang = [os.path.join(g, f) for g, _, fs in os.walk(t + "/web") for f in fs if f.endswith(".html")]; co = 0
    for f in trang:
        chu = open(f, encoding="utf-8").read(); la = Soi(chu).la; co += MA in chu
        assert not la, (os.path.basename(f), la[:5])
    assert co >= 2 * len(DOC) + len(B.ARTICLES), ("chữ độc không tới đủ các trang, bài thử hỏng", co)
    # nhỡ bộ lọc sót: đoạn mã không do build.py viết ra thì dừng, không đưa lên web
    ghi(t, "bai_viet.json", {"bai": [{**bai[0], "body": f"<p>a</p><script>{MA}</script>"}], "anh": {}}); shutil.rmtree(t + "/web")
    r = dung(t)
    assert r.returncode and "không phải của web" in r.stderr, r.stderr[-1000:]
print("CHỮ ĐỘC OK", len(trang), "trang")
