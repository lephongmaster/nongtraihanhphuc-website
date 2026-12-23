# -*- coding: utf-8 -*-
"""Soát SEO của cả web vừa dựng, không cần mạng.  Chạy: python3 _src/thu/so-seo.py [thư mục web đang chạy]

1. Soát từng trang theo hướng dẫn của Google (tiêu đề, mô tả, địa chỉ chính, H1, ảnh, link, dữ liệu có cấu trúc, sitemap). Đạt thì in "SEO OK",
   không đạt thì in từng lỗi và thoát với mã 1.
2. Có thêm thư mục web đang chạy (git worktree add ../web-cu origin/main) thì in chỗ khác nhau giữa hai bản. Dòng nào cũng phải là thay đổi có chủ ý."""
import datetime, glob, html, json, os, re, sys
from PIL import Image

B = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + "/"
WEB = "https://nongtraihanhphuc.com/"
AN = {"404.html", "quan-ly.html"}   # không cho Google hiện
CHUNG = {"sp.html"}                 # khung dùng chung, shop.js ghi tiêu đề và địa chỉ chính của từng sản phẩm
SP = json.load(open(B + "assets/sp-trang.json", encoding="utf-8"))  # mã sản phẩm -> trang riêng
KHO = json.load(open(B + "_src/sp_snapshot.json", encoding="utf-8"))["products"]
HOI_GIA = {SP[p["id"]] for p in KHO if p["id"] in SP and not p["price"]}  # giá "liên hệ"
AN_HANG = {SP[p["id"]] for p in KHO if p.get("an")}                        # sản phẩm chính đang bị ẩn, không có ở trang đặt mua
TU_DONG = set(json.load(open(B + "_src/sp_tu_dong.json", encoding="utf-8"))["trang"].values())  # chủ web tự đăng, có thể thiếu ảnh, nhóm hàng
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
        "title": [html.unescape(x) for x in re.findall(r"<title>(.*?)</title>", hd)], "mota": [html.unescape(x) for x in re.findall(r'<meta name="description" content="([^"]*)"', hd)],
        "meta": sorted(re.findall(r"<meta [^>]*>", hd)), "canon": re.findall(r'<link rel="canonical" href="([^"]*)"', hd),
        "robots": re.findall(r'<meta name="robots" content="([^"]*)"', hd), "lang": re.findall(r'<html lang="(\w+)"', t),
        "ld": re.findall(r'<script type="application/ld\+json">(.*?)</script>', hd, re.S),
        "h1": [" ".join(re.sub(r"<[^>]+>", " ", x).split()) for x in re.findall(r"<h1.*?</h1>", than, re.S)],
        "links": sorted(set(re.findall(r'<a [^>]*href="([^"#]+)', than))), "img": re.findall(r"<img [^>]*>", than),
        "alts": sorted(set(re.findall(r'alt="([^"]+)"', than))), "chu": " ".join(chu), "tu": set(chu), "n": len(chu)}

def dia_chi(p):
    return WEB + re.sub(r"(^|/)index\.html$", r"\1", p)

def soat_san_pham(o, url, sai, tu_dang):
    """Product có một giá hoặc một khoảng giá; ProductGroup có từng phân loại, mỗi loại một giá và một địa chỉ mở thẳng."""
    def gia(x, den):
        g = [x.get("price")] if x["@type"] == "Offer" else [x.get("lowPrice"), x.get("highPrice")]
        if not all(isinstance(n, int) and n > 0 for n in g) or g != sorted(g) or x["priceCurrency"] != "VND" or x["url"] != den or not x["availability"].startswith("https://schema.org/"): sai(f"giá khai với Google {x}")
    can = ("name", "description") if tu_dang else ("name", "image", "description", "brand", "category")
    if not all(o.get(k) for k in can): sai("Product thiếu tên, ảnh, mô tả, nhãn hiệu hoặc nhóm hàng")
    if o["@type"] == "Product": return gia(o["offers"], url)
    vs = o["hasVariant"]
    if len(vs) < 2 or not o.get("productGroupID") or not o.get("variesBy"): sai("ProductGroup thiếu mã nhóm, variesBy hoặc phân loại")
    if len({v["sku"] for v in vs}) < len(vs) or len({v["offers"]["url"] for v in vs}) < len(vs): sai("hai phân loại trùng mã hoặc trùng địa chỉ")
    for v in vs:
        if not v.get("name") or not v.get("size") or bool(v.get("image")) != bool(o.get("image")): sai(f"phân loại thiếu tên, ảnh hoặc cỡ {v}")
        gia(v["offers"], v["offers"]["url"])
        if not re.fullmatch(re.escape(url) + r"\?loai=[a-z0-9-]+", v["offers"]["url"]): sai("địa chỉ phân loại " + v["offers"]["url"])

def soat_anh_chia_se(meta, sai):
    """Ảnh hiện khi gửi link qua Zalo, Facebook: JPG trên web mình, từ 600x315, khai đúng kích thước."""
    lay = lambda k: next((re.search(r'content="([^"]*)"', m)[1] for m in meta if f'"og:{k}"' in m), "")
    f = B + lay("image")[len(WEB):]
    if not lay("image").startswith(WEB) or not f.endswith(".jpg") or not os.path.exists(f): return sai("ảnh chia sẻ " + lay("image"))
    with Image.open(f) as im: w, h = im.size
    if (str(w), str(h)) != (lay("image:width"), lay("image:height")) or w < 600 or h < 315 or os.path.getsize(f) > 8e6: sai(f"ảnh chia sẻ {f} {w}x{h}, khai {lay('image:width')}x{lay('image:height')}")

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
        soat_anh_chia_se(d["meta"], sai)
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
        can = {"index.html": ["OnlineStore", "LocalBusiness", "WebSite"]}.get(p, ["Article", "BreadcrumbList"] if p.startswith("kien-thuc/") and p != "kien-thuc/index.html" else ["BreadcrumbList"])
        for k in can:
            if k not in loai: sai("thiếu JSON-LD " + k)
        if "Article" in loai:
            a = loai["Article"]
            for k in ("headline", "image", "author", "publisher", "datePublished", "dateModified"):
                if not a.get(k): sai("Article thiếu " + k)
            x, y = (datetime.datetime.fromisoformat(a[k]) for k in ("datePublished", "dateModified"))
            if not x.tzinfo or not y.tzinfo or x > y: sai("ngày của Article sai hoặc thiếu múi giờ")
        sp = loai.get("Product") or loai.get("ProductGroup")
        if (p in SP.values() and p not in HOI_GIA) != bool(sp): sai("trang sản phẩm có giá, và chỉ trang đó, phải khai Product hoặc ProductGroup")
        if sp: soat_san_pham(sp, dia_chi(p), sai, p in TU_DONG)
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
    for p in hien:
        if (p == "index.html" or p.startswith("kien-thuc/") and p != "kien-thuc/index.html") and p not in toi[WEB + "san-pham.html"]: loi.append(p + ": thiếu link tới san-pham.html")
    for p in set(SP.values()) - AN_HANG:
        if "dat-hang.html" not in toi.get(dia_chi(p), ()): loi.append(p + ": trang đặt mua không có link tới")
    loi.extend(f"{p}: link hỏng thu.html" for p in D if "XHỎNGX" in D[p]["chu"])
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
