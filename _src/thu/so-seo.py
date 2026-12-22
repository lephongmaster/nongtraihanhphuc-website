# -*- coding: utf-8 -*-
"""Soát SEO của cả web vừa dựng, không cần mạng.  Chạy: python3 _src/thu/so-seo.py [thư mục web đang chạy]

1. Soát từng trang theo hướng dẫn của Google (tiêu đề, mô tả, địa chỉ chính, H1, ảnh, link, dữ liệu có cấu trúc, sitemap). Đạt thì in "SEO OK",
   không đạt thì in từng lỗi và thoát với mã 1.
2. Có thêm thư mục web đang chạy (git worktree add ../web-cu origin/main) thì in chỗ khác nhau giữa hai bản. Dòng nào cũng phải là thay đổi có chủ ý."""
import datetime, glob, json, os, re, sys

B = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + "/"
WEB = "https://nongtraihanhphuc.com/"
AN = {"404.html", "quan-ly.html"}   # không cho Google hiện
CHUNG = {"sp.html"}                 # khung dùng chung, shop.js ghi tiêu đề và địa chỉ chính của từng sản phẩm
loi = []

def trang(goc):
    ds = glob.glob(goc + "*.html") + glob.glob(goc + "kien-thuc/*.html")
    return sorted(os.path.relpath(f, goc) for f in ds if not os.path.basename(f).startswith("google"))

def doc(f):
    t = open(f, encoding="utf-8").read()
    hd, _, than = t.partition("</head>")
    than = re.sub(r"<script.*?</script>|<style.*?</style>|<svg.*?</svg>", "", than, flags=re.S)
    chu = re.sub(r"<[^>]+>", " ", than).split()
    return {
        "title": re.findall(r"<title>(.*?)</title>", hd), "mota": re.findall(r'<meta name="description" content="([^"]*)"', hd),
        "meta": sorted(re.findall(r"<meta [^>]*>", hd)), "canon": re.findall(r'<link rel="canonical" href="([^"]*)"', hd),
        "robots": re.findall(r'<meta name="robots" content="([^"]*)"', hd), "lang": re.findall(r'<html lang="(\w+)"', t),
        "ld": re.findall(r'<script type="application/ld\+json">(.*?)</script>', hd, re.S),
        "h1": [" ".join(re.sub(r"<[^>]+>", " ", x).split()) for x in re.findall(r"<h1.*?</h1>", than, re.S)],
        "links": sorted(set(re.findall(r'<a [^>]*href="([^"#]+)', than))), "img": re.findall(r"<img [^>]*>", than),
        "alts": sorted(set(re.findall(r'alt="([^"]+)"', than))), "chu": " ".join(chu), "tu": set(chu), "n": len(chu)}

def dia_chi(p):
    return WEB + re.sub(r"(^|/)index\.html$", r"\1", p)

def soat():
    D = {p: doc(B + p) for p in trang(B)}
    hien = [p for p in D if p not in AN | CHUNG]
    toi = {dia_chi(p): set() for p in D}  # địa chỉ -> các trang có link thường dẫn tới
    for p, d in D.items():
        sai = lambda s: loi.append(f"{p}: {s}")
        if d["lang"] != ["vi"]: sai("thiếu lang=vi")
        if len(d["title"]) != 1 or not 15 <= len(d["title"][0]) <= 110: sai(f"tiêu đề {d['title']}")
        for i in d["img"]:
            if " alt=" not in i or " width=" not in i or " height=" not in i: sai("ảnh thiếu alt hoặc kích thước: " + i[:120])
        for l in d["links"]:
            if re.match(r"(https?:|tel:|mailto:)", l): continue
            f = os.path.normpath(os.path.join("/" if l.startswith("/") else "/" + os.path.dirname(p), l.split("?")[0]))[1:]
            if l.endswith("/") or f == "" or os.path.isdir(B + f): f = os.path.join(f, "index.html")
            if not os.path.exists(B + f): sai("link hỏng " + l)
            elif "?" in l: sai("link có tham số, Google coi là trang khác: " + l)
            elif f != p: toi.setdefault(dia_chi(f), set()).add(p)
        if p in AN:
            if "noindex" not in ",".join(d["robots"]) or d["canon"]: sai("phải noindex và không có canonical")
            continue
        if d["robots"] != ["max-image-preview:large"]: sai(f"robots {d['robots']}")
        if len(d["mota"]) != 1 or not 50 <= len(d["mota"][0]) <= 200: sai(f"mô tả {d['mota']}")
        if p in CHUNG:
            if d["canon"]: sai("không được khai canonical trong HTML, shop.js mới biết đang xem sản phẩm nào")
            continue
        if d["canon"] != [dia_chi(p)]: sai(f"canonical {d['canon']}")
        if len(d["h1"]) != 1 or not d["h1"][0]: sai(f"H1 {d['h1']}")
        loai = {}
        for x in d["ld"]:
            o = json.loads(x); loai.update({t: o for t in ([o["@type"]] if isinstance(o["@type"], str) else o["@type"])})
            if o.get("@context") != "https://schema.org": sai("JSON-LD thiếu @context")
        can = {"index.html": ["OnlineStore", "LocalBusiness", "WebSite"], "san-pham.html": ["Product", "BreadcrumbList"]}.get(p, ["Article", "BreadcrumbList"] if p.startswith("kien-thuc/") and p != "kien-thuc/index.html" else ["BreadcrumbList"])
        for k in can:
            if k not in loai: sai("thiếu JSON-LD " + k)
        if "Article" in loai:
            a = loai["Article"]
            for k in ("headline", "image", "author", "publisher", "datePublished", "dateModified"):
                if not a.get(k): sai("Article thiếu " + k)
            x, y = (datetime.datetime.fromisoformat(a[k]) for k in ("datePublished", "dateModified"))
            if not x.tzinfo or not y.tzinfo or x > y: sai("ngày của Article sai hoặc thiếu múi giờ")
        if "Product" in loai:
            o = loai["Product"]["offers"]
            if not (loai["Product"].get("name") and loai["Product"].get("image") and 0 < o["lowPrice"] <= o["highPrice"] and o["priceCurrency"] == "VND"): sai("Product thiếu tên, ảnh hoặc giá")
        if "LocalBusiness" in loai:
            a = loai["LocalBusiness"].get("address", {}); ten = [a.get(k) for k in ("streetAddress", "addressLocality", "addressRegion")]
            if not all(ten) or a.get("addressCountry") != "VN": sai("nông trại thiếu địa chỉ")
            elif ", ".join(ten) not in d["chu"]: sai("địa chỉ khai với Google khác địa chỉ ở chân trang")
        if "BreadcrumbList" in loai:
            e = loai["BreadcrumbList"]["itemListElement"]
            if [i["position"] for i in e] != list(range(1, len(e) + 1)) or e[-1]["item"] != dia_chi(p): sai("BreadcrumbList sai thứ tự hoặc địa chỉ cuối")
        for x in d["ld"]:
            for u in re.findall(r'"(' + re.escape(WEB) + r'assets/[^"]+)"', x):
                if not os.path.exists(B + u[len(WEB):]): sai("JSON-LD trỏ tới ảnh không có " + u)
    for k in ("title", "mota"):
        ds = [D[p][k][0] for p in hien if D[p][k]]
        for x in {x for x in ds if ds.count(x) > 1}: loi.append(f"{k} trùng ở nhiều trang: {x}")
    sm = open(B + "sitemap.xml", encoding="utf-8").read()
    if sorted(re.findall(r"<loc>(.*?)</loc>", sm)) != sorted(dia_chi(p) for p in hien): loi.append("sitemap.xml không khớp danh sách trang")
    for x in re.findall(r"<lastmod>(.*?)</lastmod>", sm):
        if datetime.datetime.fromisoformat(x).astimezone() > datetime.datetime.now().astimezone(): loi.append("sitemap.xml có ngày ở tương lai " + x)
    for p in hien:
        n = len(toi[dia_chi(p)])
        if n < 2: loi.append(f"{p}: chỉ có {n} trang dẫn link tới")
    if len(toi[WEB + "san-pham.html"]) < 17: loi.append("san-pham.html phải có link từ trang chủ, trang đặt mua và mọi bài viết")
    for l in loi: print("LỖI", l)
    print("SEO OK" if not loi else f"{len(loi)} lỗi", "|", len(hien), "trang cho Google, ít link tới nhất:", min((len(toi[dia_chi(p)]), p) for p in hien))

def so(A):
    for p in trang(A):
        a, b = doc(A + p), doc(B + p)
        for k in ("title", "meta", "canon", "ld", "h1", "links", "alts"):
            if a[k] != b[k]: print(p, k, "mất", [x for x in a[k] if x not in b[k]][:4], "thêm", [x for x in b[k] if x not in a[k]][:4])
        if a["tu"] - b["tu"]: print(p, "chữ", a["n"], b["n"], "mất", sorted(a["tu"] - b["tu"])[:40])
    for f in ("robots.txt", "google4769ac88a9b1f3d8.html", "CNAME", ".nojekyll"):
        if open(A + f).read() != open(B + f).read(): print("KHÁC", f)

soat()
if len(sys.argv) > 1: so(sys.argv[1].rstrip("/") + "/")
sys.exit(bool(loi))
