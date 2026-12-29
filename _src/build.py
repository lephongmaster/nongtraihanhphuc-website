# -*- coding: utf-8 -*-
import os, re, sys, json, html, base64, shutil, secrets, datetime, subprocess, hashlib, urllib.parse
SRC = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [SRC, os.path.join(SRC, "nguon")]
from content import *
from chung import doc_json, khoa_anh, ma_video, seo_chung, slug
from bai_viet import bai_goc, nhu_goc
import ngay
import nhom_video

OUT = sys.argv[1] if len(sys.argv) > 1 else "/mnt/project-files/website"
if os.path.exists(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT + "/kien-thuc", exist_ok=True)
os.makedirs(OUT + "/assets", exist_ok=True)

# Giao diện: "2026" (bản 1, menu nổi), "golden-gate" (bản 2, kiểu macOS Golden Gate) hoặc "mam" (bản 3, mảng màu lớn, hình mầm măng). Đổi ở đây hoặc đặt biến môi trường GIAO_DIEN.
GIAO_DIEN = os.environ.get("GIAO_DIEN", "2026")
GG = GIAO_DIEN == "golden-gate"
MAM = GIAO_DIEN == "mam"
# Phông chữ: Be Vietnam Pro để sẵn trên web (_src/fonts, tạo bằng tools/cat_phong.py) nên không phải chờ Google Fonts. Bản 3 dùng Archivo của Google Fonts.
PHONG_GOOGLE = """<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap" rel="stylesheet">
""" if MAM else ""
def phong_links(p=""):
    """Phông tải sớm: 400 (chữ thường) và 800 (tiêu đề), hai loại luôn có ở đầu trang."""
    return PHONG_GOOGLE or "".join(f'<link rel="preload" href="{p}assets/fonts/be-vietnam-pro-{w}.woff2" as="font" type="font/woff2" crossorigin>\n' for w in (400, 800))

DEPTH = [0]
def thumb(vid, short=False, hi=True):
    return "../" * DEPTH[0] + f"assets/img/{vid}.webp"
def abs_img(vid):
    return f"https://{DOMAIN}/assets/img/{vid}.webp"

E = html.escape
# Biểu tượng nét mảnh (SVG nhúng thẳng, không tải thêm file)
ICONS = {
 "home": '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v11h14V9"/><path d="M10 20v-6h4v6"/>',
 "book": '<path d="M12 6.5C10 5 7 4.5 3.5 4.7v13.6c3.5-.2 6.5.3 8.5 1.7 2-1.4 5-1.9 8.5-1.7V4.7C17 4.5 14 5 12 6.5z"/><path d="M12 6.5V20"/>',
 "cart": '<circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/><path d="M3 4h2.5l2.3 11.5h10.4L20.5 8H6.4"/>',
 "image": '<rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.7" cy="9.7" r="1.7"/><path d="m4 17 5-4.5 3.5 3 3.5-3.5 4.5 4"/>',
 "phone": '<path d="M5.5 3.5h3.3l1.7 4.3-2.2 1.6a12 12 0 0 0 6.3 6.3l1.6-2.2 4.3 1.7v3.3a2 2 0 0 1-2.2 2A17 17 0 0 1 3.5 5.7a2 2 0 0 1 2-2.2z"/>',
 "arrow": '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
 "sprout": '<path d="M12 21v-9"/><path d="M12 13c0-4-3-6.5-8-6.5 0 4.5 3 6.5 8 6.5z"/><path d="M12 10.5c0-4 3-7 8-7 0 5-3 7-8 7z"/>',
 "leaf": '<path d="M4.5 19.5C4 10 9 4 20 4c0 11-6 16-14 14.5"/><path d="M4.5 19.5C7 14.5 10 11.5 14 9.5"/>',
 "tree": '<path d="M9 21V3"/><path d="M15 21V3"/><path d="M7.5 8h3M7.5 14h3M13.5 6h3M13.5 11h3M13.5 17h3"/>',
 "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
 "clock": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.3 2"/>',
 "pin": '<path d="M12 21.5c4.6-4.6 7-8.2 7-11.5a7 7 0 1 0-14 0c0 3.3 2.4 6.9 7 11.5z"/><circle cx="12" cy="10" r="2.6"/>',
 "search": '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
}
def ic(name, cls="ic"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>'

CATS = ["Chọn giống", "Kỹ thuật trồng", "Chăm sóc", "Thu hoạch", "Đặt giống"]

SITE_NAME = "Nông Trại Hạnh Phúc"
SITE_URL = f"https://{DOMAIN}/"
ORG_ID = SITE_URL + "#organization"
SITE_PUBLISHED = "2026-12-08T13:51:12+07:00"  # lúc 15 bài viết lên web lần đầu. Ngày cập nhật từng trang: xem ngay.py

# Bài chủ web đăng trong trang quản lý, do nguon/bai_viet.py ghi: cùng kiểu với ARTICLES, thêm id, bia (ảnh bìa chủ web chọn), dang (lúc đăng), luc (lần lưu cuối).
# Mới nhất đứng đầu, rồi tới 15 bài viết tay (BAI_CU). Bài viết tay mà chủ web đã sửa thì dùng bản sửa (có dang), vẫn đứng chỗ cũ, giữ ngày đăng và các video phía sau;
# lưu lại hay ẩn rồi hiện lại mà không đổi chữ nào thì vẫn là bản viết tay; đang ẩn thì bỏ.
_da_luu = {b["id"]: b for b in doc_json("bai_viet.json", {"bai": []})["bai"]}
def _ban_sua(a):
    b = _da_luu.pop(ma_bai_cu(a["slug"]), None)
    if not b: return a
    if b.get("an"): return None
    if nhu_goc(b, a): return {**a, "id": b["id"], "luc": b["luc"]}
    return {**b, "dang": SITE_PUBLISHED, "videos": b["videos"] and b["videos"] + [v for v in a["videos"][1:] if v not in b["videos"]]}
BAI_CU = [b for b in map(_ban_sua, ARTICLES) if b]
BAI_MOI = [b for b in _da_luu.values() if not b.get("an")]
BAI = BAI_MOI + BAI_CU
for a in BAI:  # nhóm bài tự đặt nằm sau các nhóm có sẵn, nhóm không còn bài nào thì bỏ
    if "dang" in a: a["cat"] = next((c for c in CATS if slug(c) == slug(a["cat"])), a["cat"])
    if a["cat"] not in CATS: CATS.append(a["cat"])
CATS = [c for c in CATS if any(a["cat"] == c for a in BAI)]
def co_bai(dia_chi): return any(a["slug"] == dia_chi for a in BAI)
BRAND = os.path.join(os.path.dirname(os.path.abspath(__file__)), "brand")  # logo + favicon (tạo bằng tools/make_logo.py)
IMG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "img")

# Bản chụp danh sách sản phẩm trong Google Sheet và phần máy đặt cho sản phẩm chủ web tự đăng (địa chỉ trang, tên ảnh đã chép về web).
# Cả hai do nguon/san_pham.py ghi, có thể chạy tay. "an": sản phẩm chính đang bị ẩn, trang của nó vẫn còn nhưng không có trong danh sách
SNAPSHOT, TU_DONG = doc_json("sp_snapshot.json")["products"], doc_json("sp_tu_dong.json")
DANG_BAN = [p for p in SNAPSHOT if not p.get("an")]
# Mã sản phẩm -> trang riêng. Sản phẩm vừa đăng, máy chưa dựng trang thì mở ở sp.html?id=<mã>
TRANG = {p["id"]: SP_TRANG.get(p["id"]) or TU_DONG["trang"].get(p["id"]) for p in SNAPSHOT}
TRANG = {ma: t for ma, t in TRANG.items() if t}

def bang_gia(p, loai=None):
    """[(mua từ, đơn giá)] của sản phẩm, hoặc của một phân loại. Mọi chỗ ghi giá hay số lượng tối thiểu trên web đều lấy từ đây để không lệch với Sheet.
    Chủ web đổi giá mà web chưa dựng lại thì shop.js sửa các chỗ đó theo giá mới. Trang không có shop.js (trang chủ, bài viết) không ghi giá."""
    gon = lambda x: slug(x).replace("-", "")
    vs = [v for v in p["variants"] if loai is None or gon(v["name"]) == gon(loai)]
    return sorted((t["min"], t["price"]) for v in vs for t in v["tiers"]) or ([] if loai else [(1, p["price"])])

def nghin(n):
    return f"{n:,}".replace(",", ".")

def gia_chu(p, loai=None):
    """Giá bằng chữ: "175.000đ" hoặc "35.000–72.000đ". Cùng quy tắc với giaChu() trong shop.js."""
    g = [x[1] for x in bang_gia(p, loai)]
    if not g: return "xem bảng giá"  # phân loại đã đổi tên hoặc bỏ
    return "liên hệ" if not min(g) else nghin(min(g)) + (f"–{nghin(max(g))}" if max(g) > min(g) else "") + "đ"

def dien_gia(t, p, the=True):
    """Điền {gia}, {gia:<phân loại>}, {toi_thieu} trong nội dung sản phẩm. the=True: bọc thẻ để shop.js sửa được khi chủ web đổi giá."""
    def gia(m):
        loai = html.unescape(m[1]) if m[1] else None
        return f'<span data-gia="{html.escape(loai or "")}">{gia_chu(p, loai)}</span>' if the else gia_chu(p, loai)
    it_nhat = nghin(bang_gia(p)[0][0])
    return re.sub(r"\{gia(?::([^}]+))?\}", gia, t).replace("{toi_thieu}", f"<span data-toi-thieu>{it_nhat}</span>" if the else it_nhat)

def seo_tu_dong():
    """{mã: như một mục của SP_SEO} cho sản phẩm chủ web tự đăng. Quy tắc nằm ở seo-chung.js, bảng chấm SEO trong trang quản lý dùng chung."""
    ra, da_co = {}, {x[k] for x in SP_SEO.values() for k in ("title", "desc")}
    ds = [p for p in SNAPSHOT if p["id"] in TRANG and p["id"] not in SP_SEO]
    if not ds: return ra
    gia = lambda p: "" if gia_chu(p) == "liên hệ" else gia_chu(p)
    viet = lambda p, ten: [["tieuDe", ten], ["moTa", ten, p["desc"], gia(p), p["unit"], True]]
    kq = seo_chung(*(x for p in ds for x in viet(p, p["name"]) + viet(p, f'{p["name"]} ({p["id"]})')))
    for i, p in enumerate(ds):
        dau, sau = kq[4 * i:4 * i + 2], kq[4 * i + 2:4 * i + 4]
        tieu_de, mo_ta = sau if da_co & set(dau) else dau  # nhân bản mà chưa đổi tên: thêm mã cho hai trang khỏi trùng
        da_co |= {tieu_de, mo_ta}
        ra[p["id"]] = {"trang": TRANG[p["id"]], "name": " ".join(p["name"].split()), "title": tieu_de, "desc": mo_ta, "nhom": p.get("cat")}
    return ra

def anh_sheet(p):
    """[tên ảnh trên web] theo ô "Link ảnh" của sản phẩm: ảnh có sẵn hoặc đã chép về, rồi tới ảnh bìa video. Ảnh chưa chép được thì bỏ qua."""
    anh, bia = [], []
    for t in filter(None, re.split(r"[\s,]+", p["image"])):
        k = khoa_anh(t)
        if ma_video(t): bia.append(ma_video(t))
        else: anh.append(TU_DONG["anh"].get(k) if k else t.replace(".webp", ""))
    return [x for x in dict.fromkeys(anh + bia) if x and os.path.exists(os.path.join(IMG_DIR, x + ".webp"))]

def img_size(vid):
    try:
        from PIL import Image
        with Image.open(os.path.join(IMG_DIR, f"{vid}.webp")) as im:
            return im.size
    except Exception:
        return (1280, 720)

def ban_nho(vid):
    """[(thư mục, số điểm ảnh ngang)] các bản nhỏ của một ảnh, tạo bằng tools/anh_nho.py"""
    w, h = img_size(vid)
    return [(d, n) for d, n in ((640, 640 if w >= h else 480), (960, 960)) if os.path.exists(os.path.join(IMG_DIR, str(d), f"{vid}.webp"))]

DA_CHIA_SE = set()  # ảnh chia sẻ dùng trong lần dựng này

def anh_chia_se(vid, ben=()):
    """Ảnh hiện khi gửi link qua Zalo, Facebook: (địa chỉ, ngang, cao) của bản JPG trong img/chia-se, chưa có thì tạo.
    Hai nơi đó hiện khung ngang 1,91:1, ảnh không vừa thì bị cắt. Ảnh sản phẩm thường vuông nên đặt trọn ở giữa, hai ảnh phụ (ben) ở hai bên.
    Không ghi chữ hay logo lên ảnh: Google khuyên vậy. Dùng JPG vì Zalo không nói rõ có đọc được WebP không.
    Tên tệp có mã theo nội dung ảnh: đổi ảnh là đổi địa chỉ, Zalo và Facebook không giữ ảnh cũ.
    https://developers.facebook.com/docs/sharing/webmasters/images, https://developers.google.com/search/docs/appearance/google-images"""
    from PIL import Image, ImageOps
    w, h = img_size(vid)
    goc = [os.path.join(IMG_DIR, x + ".webp") for x in ([vid, *ben[:2]] if w < 1.4 * h else [vid])]
    ten = f"{vid}-{hashlib.md5(b''.join(open(x, 'rb').read() for x in goc)).hexdigest()[:6]}.jpg"
    f = os.path.join(IMG_DIR, "chia-se", ten)
    DA_CHIA_SE.add(ten)
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        anh = [Image.open(x).convert("RGB") for x in goc]
        if len(anh) == 1:
            o = anh[0].copy(); o.thumbnail((1200, 1200), Image.LANCZOS)
            if w < 1.4 * h or o.width < 600 or o.height < 315: o = ImageOps.pad(anh[0], (1200, 630), Image.LANCZOS, "#fff")  # chỉ có một ảnh vuông, dọc hoặc quá nhỏ: đặt trọn giữa nền trắng
        else:
            o = Image.new("RGB", (1200, 630), "#fff")
            for im, (trai, rong) in zip(anh, ((285, 630), (0, 279), (921, 279)) if len(anh) == 3 else ((0, 597), (603, 597))):
                o.paste(ImageOps.fit(im, (rong, 630), Image.LANCZOS), (trai, 0))
        o.save(f, "JPEG", quality=85, optimize=True, progressive=True)
    with Image.open(f) as im:
        return f"{SITE_URL}assets/img/chia-se/{ten}", *im.size

def don_anh_chia_se():
    """Bỏ các bản JPG không còn trang nào dùng."""
    d = os.path.join(IMG_DIR, "chia-se")
    for x in set(os.listdir(d)) - DA_CHIA_SE: os.remove(os.path.join(d, x))

def img_attrs(vid, sizes="(max-width: 700px) 100vw, 400px"):
    """src + srcset (các bản nhỏ nếu có) + width/height để tránh nhảy bố cục (CLS)."""
    p = "../" * DEPTH[0]
    w, h = img_size(vid)
    s = f'src="{p}assets/img/{vid}.webp" width="{w}" height="{h}"'
    nho = ban_nho(vid)
    if nho:
        s += ' srcset="' + "".join(f"{p}assets/img/{d}/{vid}.webp {n}w, " for d, n in nho) + f'{p}assets/img/{vid}.webp {w}w" sizes="{sizes}"'
    return s

def nhung(obj):
    """Ghi dữ liệu thành JSON để đặt trong thẻ <script>. "</" và "<!--" trong chữ chủ web gõ có thể làm trình duyệt đọc sai chỗ kết thúc thẻ."""
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/").replace("<!--", "\\u003c!--")

KY = f' data-ky="{secrets.token_hex(8)}"'  # dấu của lần dựng này trên các đoạn mã do chính tệp này viết ra, để chan_ma_la() nhận mặt. Trang làm xong thì gỡ dấu

def jsonld(obj):
    return '<script type="application/ld+json">' + nhung(obj) + "</script>\n"

def org_ld():
    return {
        "@type": ["OnlineStore", "LocalBusiness"], "@id": ORG_ID, "name": SITE_NAME,
        "alternateName": "Măng Tre Tứ Quý Nông Trại Hạnh Phúc",
        "url": SITE_URL, "foundingDate": NAM_LAP, "logo": {"@type": "ImageObject", "url": SITE_URL + "assets/logo-512.png", "width": 512, "height": 512},
        "image": abs_img("spare_dUtX"),
        "description": "Cung cấp cây giống tre Tứ Quý lấy măng quanh năm và hướng dẫn kỹ thuật trồng cho bà con trên cả nước.",
        "telephone": "+84979978394",
        "address": {"@type": "PostalAddress", "streetAddress": DIA_CHI, "addressLocality": DIA_CHI_XA, "addressRegion": DIA_CHI_TINH, "addressCountry": "VN"},
        "geo": {"@type": "GeoCoordinates", "latitude": TOA_DO[0], "longitude": TOA_DO[1]}, "hasMap": BAN_DO,
        "contactPoint": {"@type": "ContactPoint", "telephone": "+84979978394", "contactType": "sales", "areaServed": "VN", "availableLanguage": "vi"},
        "sameAs": [YOUTUBE, FACEBOOK],
    }

def breadcrumb_ld(items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(items)]}

CHU_GOOGLE = set()  # tiêu đề và mô tả các trang đã dựng, để bài chủ web đăng không trùng với trang nào

def head(title, desc, path, img=None, depth=0, og_type="website", ld=None, noindex=False, shop=False, canon=True, them="", ben=()):
    p = "../" * depth
    CHU_GOOGLE.update((title, desc))
    url = f"https://{DOMAIN}/{path}"
    img, iw, ih = anh_chia_se((img or abs_img("spare_dUtX")).rsplit("/", 1)[-1].replace(".webp", ""), ben)
    # max-image-preview:large cho Google hiện ảnh lớn trong kết quả tìm kiếm và Google Khám phá
    meta_robots = '<meta name="robots" content="noindex">\n' if noindex else (f'<link rel="canonical" href="{url}">\n' if canon else "") + '<meta name="robots" content="max-image-preview:large">\n'
    og_url = f'<meta property="og:url" content="{url}">\n' if canon else ""
    pre = them
    if shop:  # trang cửa hàng: mở sẵn kết nối tới Apps Script (đỡ ~0,3–0,5 giây khi tải giá mới)
        pre += '<link rel="preconnect" href="https://script.google.com" crossorigin>\n<link rel="preconnect" href="https://script.googleusercontent.com" crossorigin>\n'
    lds = "".join(jsonld(dict({"@context": "https://schema.org"}, **x)) for x in (ld or []))
    return f"""<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
{meta_robots}<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="{SITE_NAME}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="{iw}">
<meta property="og:image:height" content="{ih}">
{og_url}<meta property="og:locale" content="vi_VN">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="{"#f6f7f5" if GG else "#ffcb1f" if MAM else "#0f3d24"}">
<link rel="icon" href="{p}assets/favicon-48.png" sizes="48x48" type="image/png">
<link rel="icon" href="{p}assets/favicon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="{p}assets/apple-touch-icon.png">
{pre}{phong_links(p)}<link rel="stylesheet" href="{p}assets/style.css">
{lds}
<script type="speculationrules"{KY}>{{"prefetch":[{{"where":{{"href_matches":"/*"}},"eagerness":"moderate"}}]}}</script>
</head>
<body>
"""

def nav_gg(depth, active):
    """Bản Golden Gate: thanh bên sát mép (icon có màu), thanh công cụ kính ở trên; điện thoại dùng thanh tab dưới."""
    p = "../" * depth
    home = p or "./"
    badge = '<b class="cart-n" data-cart-n hidden></b>'
    cur = lambda k: ' aria-current="page"' if k == active else ""
    def it(href, icon, color, label, key="", extra="", attr=""):
        return f'<a href="{href}" class="c-{color}"{cur(key) if key else ""}{attr}>{ic(icon)}<span>{label}</span>{extra}</a>'
    subs = "".join(f'<a class="sub" href="{p}kien-thuc/#{slug(c)}">{E(c)}</a>' for c in CATS) if active == "kt" else ""
    title = {"gt": "Trang chủ", "kt": "Kỹ thuật", "tv": "Vườn bà con", "dh": "Đặt mua"}.get(active, SITE_NAME)
    ext = ' target="_blank" rel="noopener"'
    return f"""<a class="skip" href="#noi-dung">Tới nội dung chính</a>
<aside class="side">
 <a class="logo" href="{home}" aria-label="Nông Trại Hạnh Phúc – Trang chủ"><img src="{p}assets/logo-mark.webp" alt="" width="40" height="40"><span>Nông Trại<br><b>Hạnh Phúc</b></span></a>
 <nav aria-label="Menu chính">
  {it(home, "home", "blue", "Trang chủ", "gt")}
  {it(home + '#gioi-thieu', "sprout", "green", "Giống Tứ Quý")}
  {it(p + "kien-thuc/", "book", "orange", "Kỹ thuật", "kt")}{subs}
  {it(p + "thu-vien.html", "image", "purple", "Vườn bà con", "tv")}
  {it(p + "dat-hang.html", "cart", "red", "Đặt mua", "dh", badge)}
 </nav>
 <p class="side-h">Liên hệ</p>
 <nav aria-label="Liên hệ">
  {it("tel:" + PHONE_RAW, "phone", "green", PHONE)}
  <a href="{ZALO}"{ext}><span class="ic zalo-ic" aria-hidden="true"></span><span>Nhắn Zalo</span></a>
  <a href="{MESSENGER}"{ext}><span class="ic msg-ic" aria-hidden="true"></span><span>Nhắn Messenger</span></a>
 </nav>
</aside>
<header class="tb" id="top">
 <a class="logo" href="{home}" aria-label="Nông Trại Hạnh Phúc – Trang chủ"><img src="{p}assets/logo-mark.webp" alt="" width="36" height="36"></a>
 <p>{title}</p>
 <a class="btn btn-sm" href="tel:{PHONE_RAW}">{ic('phone')}<span>{PHONE}</span></a>
</header>
<nav class="tabbar" aria-label="Menu nhanh">
 {it(home, 'home', 'blue', 'Trang chủ', 'gt')}
 {it(p + 'kien-thuc/', 'book', 'orange', 'Kỹ thuật', 'kt')}
 {it(p + 'dat-hang.html', 'cart', 'red', 'Đặt mua', 'dh', badge)}
 {it(p + 'thu-vien.html', 'image', 'purple', 'Vườn', 'tv')}
 {it('tel:' + PHONE_RAW, 'phone', 'green', 'Gọi')}
</nav>
<main id="noi-dung">
"""

def nav_mam(depth, active):
    """Bản Mầm: thanh menu là một mảng màu liền trang; điện thoại có thanh dưới với nút Đặt mua hình mầm măng ở giữa."""
    p = "../" * depth
    home = p or "./"
    badge = '<b class="cart-n" data-cart-n hidden></b>'
    cur = lambda k: ' aria-current="page"' if k == active else ""
    return f"""<a class="skip" href="#noi-dung">Tới nội dung chính</a>
<header class="hd" id="top" data-p="{active}">
 <a class="logo" href="{home}" aria-label="Nông Trại Hạnh Phúc – Trang chủ"><img src="{p}assets/logo-mark.webp" alt="" width="48" height="48"><span>Nông Trại<br><b>Hạnh Phúc</b></span></a>
 <nav aria-label="Menu chính">
  <a href="{home}#gioi-thieu">Giống Tứ Quý</a>
  <a href="{p}kien-thuc/"{cur("kt")}>Kỹ thuật</a>
  <a href="{p}thu-vien.html"{cur("tv")}>Vườn bà con</a>
 </nav>
 <a class="hd-tel" href="tel:{PHONE_RAW}">{ic('phone')}<span>{PHONE}</span></a>
 <a class="hd-buy" href="{p}dat-hang.html"{cur("dh")}>Đặt mua{badge}</a>
</header>
<nav class="tabbar" aria-label="Menu nhanh">
 <a href="{home}"{cur("gt")}>{ic('home')}<span>Trang chủ</span></a>
 <a href="{p}kien-thuc/"{cur("kt")}>{ic('book')}<span>Kỹ thuật</span></a>
 <a class="tb-buy" href="{p}dat-hang.html"{cur("dh")}><i>{ic('cart')}</i><span>Đặt mua</span>{badge}</a>
 <a href="{p}thu-vien.html"{cur("tv")}>{ic('image')}<span>Vườn</span></a>
 <a href="tel:{PHONE_RAW}">{ic('phone')}<span>Gọi</span></a>
</nav>
<main id="noi-dung">
"""

def hero_mam():
    """Đầu trang chủ bản Mầm: chữ lớn trên nền vàng, năm tấm ảnh hình mầm măng mọc lên từ mép dưới."""
    anh = ["mang-tre-tu-quy-moc-quanh-goc", "giong-tre-tu-quy-cay-giong-co-bau", "spare_dUtX", "thu-hoach-mang-tre-tu-quy", "nAPSd0mxLts"]
    mam = "".join(f'<li><img {img_attrs(a, "(max-width: 760px) 34vw, 20vw")} alt=""{" fetchpriority=\"high\"" if i == 1 else ""}></li>' for i, a in enumerate(anh))
    return f"""
<section class="hero-m">
 <div class="hm-t">
  <h1><span>Măng Tre Tứ Quý</span> xanh bốn mùa, thu hoạch quanh năm</h1>
  <div>
   <p class="lead">Giống tre lấy măng cho măng liên tục quanh năm, không phân biệt mùa nắng hay mùa mưa. Chọn đúng giống, trồng đúng kỹ thuật: có măng sau 6–8 tháng, khai thác 10–15 năm.</p>
   <div class="hero-cta"><a class="btn" href="dat-hang.html">Đặt mua cây giống {ic('arrow')}</a><a class="btn glass" href="kien-thuc/">Xem kỹ thuật trồng</a></div>
  </div>
 </div>
 <ul class="hm-mam" aria-hidden="true">{mam}</ul>
</section>
<section class="so-m" id="so-lieu"><div class="wrap stats-grid">
 <div class="stat"><b>6–8 tháng</b><span>là có măng, nếu đúng giống và đúng kỹ thuật</span></div>
 <div class="stat"><b>2–3 ngày</b><span>thu hoạch một lần</span></div>
 <div class="stat"><b>10–15 năm</b><span>khai thác từ một lần trồng</span></div>
 <div class="stat"><b>2–3 kg</b><span>mỗi mụt măng trung bình, có lúc 4–5 kg</span></div>
</div></section>
"""

SEO = {**SP_SEO, **seo_tu_dong()}  # tiêu đề, mô tả... của mọi sản phẩm có trang riêng

def nav(depth=0, active=""):
    if GG: return nav_gg(depth, active)
    if MAM: return nav_mam(depth, active)
    p = "../" * depth
    home = p or "./"
    def a(href, label, key):
        cls = ' class="active" aria-current="page"' if key == active else ""
        return f'<a href="{p}{href}"{cls}>{label}</a>'
    def tab(href, icon, label, key, extra=""):
        cls = ' class="active" aria-current="page"' if key == active else ""
        return f'<a href="{href}"{cls}>{ic(icon)}<span>{label}</span>{extra}</a>'
    badge = '<b class="cart-n" data-cart-n hidden></b>'
    return f"""<a class="skip" href="#noi-dung">Tới nội dung chính</a>
<header class="nav" id="top">
 <div class="nav-in">
  <a class="logo" href="{home}" aria-label="Nông Trại Hạnh Phúc – Trang chủ"><img src="{p}assets/logo-mark.webp" alt="" width="44" height="44"><span>Nông Trại<br><b>Hạnh Phúc</b></span></a>
  <nav class="menu" aria-label="Menu chính">
   {a('gioi-thieu.html','Giới thiệu','nt')}
   {a(('' if p else './') + '#gioi-thieu','Giống Tứ Quý','gt').replace('<a ', '<a data-phu ', 1)}
   {a('kien-thuc/','Kỹ thuật','kt')}
   {a('thu-vien.html','Vườn bà con','tv')}
   <a href="{p}dat-hang.html"{' class="active" aria-current="page"' if active == 'dh' else ''}>Đặt mua{badge}</a>
   {a('lien-he.html','Liên hệ','lh')}
  </nav>
  <div class="nav-lh">
   <a class="nav-c nav-msg" href="{MESSENGER}" target="_blank" rel="noopener" aria-label="Nhắn tin Facebook Messenger"><span class="msg-ic" aria-hidden="true"></span></a>
   <a class="nav-c nav-zalo" href="{ZALO}" target="_blank" rel="noopener" aria-label="Nhắn Zalo"><span class="zalo-ic" aria-hidden="true"></span></a>
   <a class="btn btn-sm nav-tel" href="tel:{PHONE_RAW}" aria-label="Gọi {PHONE}">{ic('phone')}<span>{PHONE}</span></a>
  </div>
 </div>
</header>
<nav class="tabbar" aria-label="Menu nhanh">
 {tab(home, 'home', 'Trang chủ', 'gt')}
 {tab(p + 'kien-thuc/', 'book', 'Kỹ thuật', 'kt')}
 {tab(p + 'dat-hang.html', 'cart', 'Đặt mua', 'dh', badge)}
 {tab(p + 'thu-vien.html', 'image', 'Vườn', 'tv')}
 {tab('tel:' + PHONE_RAW, 'phone', 'Gọi', 'goi')}
</nav>
<main id="noi-dung">
"""

def lien_ten(t):
    """Địa chỉ chỉ xuống dòng sau dấu phẩy, không tách giữa tên ("TP. Hồ | Chí Minh")."""
    return re.sub(r"[^,]+,?", lambda m: f' <span class="nb">{m[0].strip()}</span>', t).strip()

SVG_FB = '<svg class="soc-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#fff" d="M13.4 19.5v-6.1h2.05l.31-2.38H13.4V9.5c0-.69.19-1.16 1.18-1.16h1.26V6.21a16.9 16.9 0 0 0-1.84-.09c-1.82 0-3.07 1.11-3.07 3.15v1.75H8.87v2.38h2.06v6.1z"/></svg>'
SVG_YT = '<svg class="soc-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="0" y="4" width="24" height="16.5" rx="4.6" fill="#FF0000"/><path fill="#fff" d="M9.6 8.6v7.3l6.3-3.65z"/></svg>'

def footer(depth=0):
    p = "../" * depth
    return f"""</main>
<footer class="foot">
 <div class="wrap foot-grid">
  <div>
   <a class="foot-logo" href="{p or './'}" aria-label="Nông Trại Hạnh Phúc – Trang chủ"><img src="{p}assets/logo.webp" alt="Logo Nông Trại Hạnh Phúc – Since 1995" width="320" height="320" loading="lazy" decoding="async"></a>
   <p>Cung cấp giống tre Tứ Quý lấy măng quanh năm và hướng dẫn kỹ thuật trồng cho bà con trên cả nước.</p>
   <p class="foot-trang"><a href="{p}gioi-thieu.html">Giới thiệu nông trại</a><a href="{p}lien-he.html">Liên hệ</a></p>
  </div>
  <div>
   <p class="foot-h">Liên hệ đặt giống</p>
   <p class="foot-tel">📞 Điện thoại : <a href="tel:{PHONE_RAW}">{PHONE}</a> (<a href="{ZALO}" target="_blank" rel="noopener">Zalo</a>)</p>
   <p class="soc">{SVG_FB}Facebook: <a href="{FACEBOOK}" target="_blank" rel="noopener">Nông Trại Hạnh Phúc</a></p>
   <p class="soc">{SVG_YT}Kênh YouTube: <a href="{YOUTUBE}" target="_blank" rel="noopener">@nongtraihanhphuc</a></p>
   <address>📍 Địa chỉ : {lien_ten(f"{DIA_CHI}, {DIA_CHI_XA}, {DIA_CHI_TINH}")} <small>(tên cũ: {lien_ten(DIA_CHI_CU + ")")}</small> <a href="{BAN_DO}" target="_blank" rel="noopener">Xem đường đi trên Google Maps</a></address>
  </div>
  <div>
   <p class="foot-h">Kiến thức</p>
   {''.join(f'<p><a href="{p}kien-thuc/{x["slug"]}.html">{E(x["title"])}</a></p>' for x in BAI_CU[:5])}
  </div>
 </div>
 <div class="wrap copy">© 1995 Nông Trại Hạnh Phúc · Nội dung hướng dẫn kỹ thuật và các video thuộc bản quyền của Nông Trại Hạnh Phúc.</div>
</footer>
<div class="fab-stack" aria-label="Liên hệ nhanh">
 <a class="fab fab-msg" href="{MESSENGER}" target="_blank" rel="noopener" aria-label="Nhắn tin Facebook Messenger"><span class="fab-ic msg-ic" aria-hidden="true"></span><span class="fab-lbl">Nhắn Messenger</span></a>
 <a class="fab fab-zalo" href="{ZALO}" target="_blank" rel="noopener" aria-label="Nhắn Zalo"><span class="fab-ic zalo-ic" aria-hidden="true"></span><span class="fab-lbl">Nhắn Zalo</span></a>
 <a class="fab fab-tel" href="tel:{PHONE_RAW}" aria-label="Gọi điện {PHONE}">{ic("phone", "fab-ic")}<span class="fab-lbl">Gọi {PHONE}</span></a>
</div>
<div class="lightbox" id="lb"><div class="lb-in"><button class="lb-x" aria-label="Đóng">×</button><div class="lb-frame" id="lbf"></div><p id="lbt"></p></div></div>
<script src="{p}assets/app.js"></script>
</body></html>
"""

# Ảnh trong màn hình đầu tiên phải tải ngay (Google đo tốc độ bằng ảnh lớn nhất ở đó); ảnh phía dưới cuộn tới mới tải.
ANH_SAU, ANH_NGAY = 'loading="lazy" decoding="async"', 'fetchpriority="high"'

def anh_bai(a):
    """Ảnh đại diện của bài: ảnh bìa chủ web chọn, không có thì ảnh từ video, rồi ảnh đầu tiên trong bài."""
    ds = [a.get("bia"), *a["videos"][:1], *re.findall(r'<figure><img src="([^"]+)"', a["body"]), "spare_dUtX"]
    return next(x for x in ds if x and os.path.exists(os.path.join(IMG_DIR, x + ".webp")))

def card_article(a, depth=0, h="h3", dau=False):
    p = "../" * depth
    return f"""<a class="acard{'' if dau else ' reveal'}" href="{p}kien-thuc/{a['slug']}.html" data-c="{E(a['cat'])}">
 <div class="acard-img"><img {ANH_NGAY if dau else ANH_SAU} {img_attrs(anh_bai(a))} alt="{E(a['title'])}"><span class="tag">{E(a['cat'])}</span></div>
 <div class="acard-body"><{h}>{E(a['title'])}</{h}><p>{E(a['summary'])}</p><span class="more">Đọc bài →</span></div>
</a>"""

TYPE_LABEL = nhom_video.TEN
# Do nguon/video.py ghi: video trên web (mới nhất đứng đầu), video đang chờ chủ web trả lời, video mới mà máy không hỏi vì không hợp, video cũ chưa có trên web, lý do video đã đồng ý mà chưa lên được
KHO_VIDEO = {"video": [], "cho": [], "bo_qua": [], "cu": [], "vuong": {}, **doc_json("video.json", {})}
VIDEO = KHO_VIDEO["video"]
_NHOM = {v["id"]: v["nhom"] for v in VIDEO}
# Nối kênh rồi thì video.json có cả video của thư viện soạn tay. Thiếu video nào là chủ web không muốn hiện, hoặc khách không xem được nữa
if any(g["id"] in _NHOM for g in GALLERY): GALLERY = [g for g in GALLERY if g["id"] in _NHOM]
_SOAN_TAY = {g["id"]: {"t": g["t"], "short": g["short"]} for g in GALLERY}

def nhom_cua(g, trang=None):
    """Nhóm của một video: theo video.json (chủ web chọn trong trang quản lý hoặc trên YouTube), chưa có thì theo nhóm ghi sẵn trong content.GALLERY."""
    ds = _NHOM.get(g["id"]) or ([g["type"]] if "type" in g else [])
    return [n for n in ds if trang is None or n in nhom_video.cua_trang(trang)]
THU_VIEN = [g for g in GALLERY if nhom_cua(g, "thu-vien")]  # chủ web có thể chuyển một video của thư viện sang nhóm ở trang Kỹ thuật

def ten_chinh(t):
    """Ô video chỉ ghi phần tên trước dấu "|" cho gọn. Tên đầy đủ có trong mô tả ảnh và khi mở video."""
    dau = t.split(" | ")[0]
    return dau if len(dau) >= 20 else t

# Bề rộng ô video để trình duyệt chọn bản ảnh. Trên điện thoại ghi hẹp hơn ô thật một chút: bản 480 trong ô 177px (gấp 2,7 lần) đã đủ nét
# cho màn hình 3x mà nhẹ bằng nửa bản lớn, trang có mấy chục ảnh nên mở nhanh hơn hẳn trên mạng chậm.
CO_DOC, CO_NGANG = "(max-width: 700px) 40vw, 290px", "(max-width: 700px) 58vw, 600px"

def gitem(g, dau=False, trang="thu-vien", an=False, co="(max-width: 700px) 40vw, 320px"):
    cls = "g-item" + ("" if dau else " reveal") + (" tall" if g["short"] else "") + (" hide" if an else "")
    nhom = nhom_cua(g, trang) or nhom_cua(g)
    return f"""<figure class="{cls}" data-type="{' '.join(nhom)}" data-vid="{g['id']}" data-short="{1 if g['short'] else 0}" data-title="{E(g['t'])}" tabindex="0">
 <img {ANH_NGAY if dau else ANH_SAU} {img_attrs(g['id'], co)} alt="{E(g['t'])}">
 <span class="play">▶</span>
 <figcaption><span class="badge b-{nhom[0]}">{' · '.join(TYPE_LABEL[n] for n in nhom)}</span><span class="g-ten">{E(ten_chinh(g['t']))}</span></figcaption>
</figure>"""

def gallery_filters():
    return """<div class="filters" role="group" aria-label="Lọc video">
 <button class="on" data-f="all">Tất cả</button>
 <button data-f="visit">Thăm vườn bà con</button>
 <button data-f="delivery">Giao cây giống</button>
 <button data-f="harvest">Kết quả măng</button>
</div>"""

MOI_LAN = 12  # số ô lưới hiện lúc đầu (3 hàng trên máy tính, 6 hàng trên điện thoại), mỗi lần bấm "Xem thêm video" hiện thêm chừng đó. Cùng số trong app.js
def rong(v):
    """Video ngang chiếm hai ô lưới."""
    return 1 if v["short"] else 2

def vua_o(ds, o):
    """Những video xếp vừa o ô lưới, giữ thứ tự ngày đăng. Video ngang không còn đủ chỗ thì nhường cho video dọc phía sau."""
    ra = []
    for v in ds:
        if rong(v) <= o: ra.append(v["id"]); o -= rong(v)
    return ra, o

def luoi_video(ds, trang=None, dau=0):
    """Lưới video mới, xếp theo ngày đăng, mới nhất đứng đầu."""
    if not ds: return ""
    hien, _ = vua_o(ds, MOI_LAN)
    o = "".join(gitem(v, i < dau, trang, v["id"] not in hien, CO_DOC if v["short"] else CO_NGANG) for i, v in enumerate(ds))
    return f'<div class="gmoi">{o}</div>' + ('<div class="center"><button class="btn ghost dark" type="button" data-them>Xem thêm video</button></div>' if len(hien) < len(ds) else "")

def video_moi(trang):
    """Video tự lấy của một trang. Video có sẵn trong content.GALLERY thì giữ tên soạn tay, và không lặp lại ở trang Vườn bà con."""
    return [{**v, **_SOAN_TAY.get(v["id"], {})} for v in VIDEO if nhom_cua(v, trang) and not (trang == "thu-vien" and v["id"] in _SOAN_TAY)]

def video_trang_chu(o=8):
    """Những video mới nhất vừa kín hai hàng ở trang chủ. Chưa đủ thì chưa hiện mục này."""
    ds = [v for v in VIDEO if v["id"] not in _SOAN_TAY]
    hien, con = vua_o(ds, o)
    return [v for v in ds if v["id"] in hien] if con == 0 else []

# ---------------- INDEX ----------------
def khung_video_moi():
    ds = video_trang_chu()
    if not ds: return ""
    return f"""<section class="sec alt" id="video-moi">
 <div class="wrap">
  <div class="sec-head reveal"><h2>Video mới từ nông trại</h2><p>Kỹ thuật trồng, chọn giống và những chuyến giao cây mới nhất. Bấm vào ảnh để xem video.</p></div>
  {luoi_video(ds)}
  <div class="center"><a class="btn ghost dark" href="kien-thuc/#video">Xem video theo từng chủ đề →</a></div>
 </div>
</section>

"""

def build_index():
    DEPTH[0]=0
    noi_bat = [ARTICLES[i]["slug"] for i in (0, 2, 6, 8, 9, 10)]
    featured = (BAI_MOI[:2] + sorted(BAI_CU, key=lambda a: noi_bat.index(a["slug"]) if a["slug"] in noi_bat else 99))[:6]
    gal = [g for g in THU_VIEN if g["id"] in ("jOQgenXn_N0","z2pDzUhKhz8","nAPSd0mxLts","H0bYz4L3B3c","CT4N7O3fkWg","LJTOoLuIz8I","xSS20FoB6xc","rY_yhNt1w0I","Rik-6jpr70s","XhBh32hkGSw","EAsQO8KEdUM","yfrfXSgOmnY")]
    site_ld = {"@type": "WebSite", "@id": SITE_URL + "#website", "name": SITE_NAME,
               "alternateName": ["Nông Trại Hạnh Phúc – Măng Tre Tứ Quý", "nongtraihanhphuc.com"],
               "url": SITE_URL, "inLanguage": "vi", "publisher": {"@id": ORG_ID}}
    s = head("Măng Tre Tứ Quý – Cây giống tre lấy măng quanh năm | Nông Trại Hạnh Phúc",
             "Cây giống tre Tứ Quý lấy măng quanh năm: có măng sau 6–8 tháng, khai thác 10–15 năm. Kỹ thuật trồng, chăm sóc từ kênh YouTube Nông Trại Hạnh Phúc. Đặt giống: 0979.978.394.", "",
             ld=[site_ld, org_ld()])
    s += nav(0, "gt")
    s += f"""
<section class="hero">
 <div class="hero-card">
  <img class="hero-img" {img_attrs('spare_dUtX', '100vw')} alt="Mụt măng tre Tứ Quý nhú lên từ gốc tre" fetchpriority="high">
  <div class="hero-in">
   <p class="eyebrow">Giống tre lấy măng</p>
   <h1>Măng Tre Tứ Quý xanh bốn mùa, thu hoạch quanh năm</h1>
   <p class="lead">Giống tre lấy măng cho măng liên tục quanh năm, không phân biệt mùa nắng hay mùa mưa. Chọn đúng giống, trồng đúng kỹ thuật: có măng sau 6–8 tháng, khai thác 10–15 năm.</p>
   <div class="hero-cta">
    <a class="btn" href="dat-hang.html">Đặt mua cây giống {ic('arrow')}</a>
    <a class="btn glass" href="kien-thuc/">Xem kỹ thuật trồng</a>
   </div>
  </div>
 </div>
 <div class="stats-grid hero-stats" id="so-lieu">
  <div class="stat"><b>6–8 tháng</b><span>là có măng, nếu đúng giống và đúng kỹ thuật</span></div>
  <div class="stat"><b>2–3 ngày</b><span>thu hoạch một lần</span></div>
  <div class="stat"><b>10–15 năm</b><span>khai thác từ một lần trồng</span></div>
  <div class="stat"><b>2–3 kg</b><span>mỗi mụt măng trung bình, có lúc 4–5 kg</span></div>
 </div>
</section>

<section class="sec" id="gioi-thieu">
 <div class="wrap bento">
  <div class="tile t-video reveal">
   <div class="yt" data-vid="UnQhKOxYu-I"><img loading="lazy" decoding="async" {img_attrs('UnQhKOxYu-I', "(max-width: 900px) 100vw, 680px")} alt="Video: cách phân biệt tre Tứ Quý chuẩn giống"><span class="play big">▶</span></div>
   <p class="cap">Video: Cách phân biệt tre Tứ Quý</p>
  </div>
  <div class="tile t-intro reveal">
   <h2>Vì sao gọi là tre “Tứ Quý”?</h2>
   <p>Vì giống tre này <strong>cho măng đều và nhiều quanh năm</strong>, không chờ mùa. Chỉ cần đủ nước, đủ dinh dưỡng và chăm sóc đúng kỹ thuật, cứ 2–3 ngày bà con lại có một lứa măng, nguồn thu đều đặn.</p>
  </div>
  <div class="tile t-photo reveal"><img loading="lazy" decoding="async" {img_attrs('rIlSxRzvY7k', "(max-width: 900px) 100vw, 460px")} alt="Măng tre Tứ Quý vừa thu hoạch"><p><b>Măng ngon</b>Trắng tươi, giòn, ngọt; luộc lên vàng óng, phơi nắng thành <a href="mang-kho-tu-quy.html">măng khô Tứ Quý</a> màu vàng tự nhiên.</p></div>
  <div class="tile t-f reveal">{ic('leaf')}<h3>Lá to</h3><p>Dài 30–35 cm, bản rộng, giúp cây quang hợp mạnh, lớn nhanh.</p></div>
  <div class="tile t-f reveal">{ic('tree')}<h3>Thân đặc ruột, mọc thẳng</h3><p>Có rễ phụ ở các đốt: vừa lấy măng vừa dùng được cây.</p></div>
  <div class="tile t-f reveal">{ic('sprout')}<h3>Dễ trồng</h3><p>Thích nghi từ Bắc vào Nam, chịu được đất bạc màu, cát trắng, sỏi đá, đất đỏ bazan.</p></div>
  <div class="tile t-f reveal">{ic('sun')}<h3>Ít tốn công</h3><p>Ít dùng phân hóa học và thuốc bảo vệ thực vật, cho măng tươi sạch.</p></div>
 </div>
</section>

<section class="sec alt">
 <div class="wrap">
  <div class="sec-head reveal"><h2>Từ cây giống đến mùa măng bội thu</h2></div>
  <ol class="timeline">
   <li class="reveal"><span class="tl-dot">1</span><div><h3>Đặt giống, chuẩn bị đất</h3><p>Nông trại tuyển chọn cây giống cái đúng tuổi, ươm khoảng 45 ngày. Bà con múc hố sẵn: sâu 50–60 cm, rộng 60–70 cm, cách nhau 3 m × 3 m.</p></div></li>
   <li class="reveal"><span class="tl-dot">2</span><div><h3>Trồng và giữ ẩm</h3><p>Đặt cây nằm nghiêng, lấp đất vừa đủ, phủ rơm, tưới 5 ngày liên tục. Trồng mùa nào cũng được nếu có nước tưới.</p></div></li>
   <li class="reveal"><span class="tl-dot">3</span><div><h3>3–4 tháng: bón phân</h3><p>Khi bụi tre đâm mụt măng đầu tiên thì bón phân bò, phân dê (hoặc lân, urê) để nuôi bộ rễ.</p></div></li>
   <li class="reveal"><span class="tl-dot">4</span><div><h3>6–8 tháng: chọn cây mẹ, cắt tỉa</h3><p>Để 1–2 cây mẹ khỏe, cắt sạch cành nhánh từ gốc lên 1–1,5 m. Bắt đầu có măng để thu.</p></div></li>
   <li class="reveal"><span class="tl-dot">5</span><div><h3>Thu hoạch quanh năm</h3><p>Cắt măng khi cao 30–35 cm, 2–3 ngày một lần. Thay lứa cây mẹ đúng lúc để măng ra nhiều khi giá cao.</p></div></li>
  </ol>
 </div>
</section>

<section class="sec" id="kien-thuc">
 <div class="wrap">
  <div class="sec-head reveal"><h2>Bài viết từ kinh nghiệm thực tế của nông trại</h2><p>{"Nhiều bài có video kèm theo" if BAI_MOI else "Tổng hợp từ các video"} trên kênh YouTube Nông Trại Hạnh Phúc.</p></div>
  <div class="agrid">{''.join(card_article(a) for a in featured)}</div>
  <div class="center"><a class="btn ghost dark" href="kien-thuc/">Xem tất cả {len(BAI)} bài {"viết" if BAI_MOI else "kỹ thuật"} →</a></div>
 </div>
</section>

{khung_video_moi()}<section class="sec dark" id="vuon-ba-con">
 <div class="wrap">
  <div class="sec-head reveal"><h2>Cây giống đã về vườn và kết quả măng</h2><p>Những chuyến giao giống, những lần ghé thăm vườn tre của bà con đã đặt giống, và thành quả thu hoạch. Bấm vào ảnh để xem video.</p></div>
  {gallery_filters()}
  <div class="gallery">{''.join(gitem(g) for g in gal)}</div>
  <div class="center"><a class="btn" href="thu-vien.html">Xem toàn bộ thư viện ({len(THU_VIEN) + len(video_moi("thu-vien"))} video) →</a></div>
 </div>
</section>

<section class="sec">
 <div class="wrap split rev">
  <div class="reveal">
   <h2>Chọn sai giống, mất trắng 1–2 năm</h2>
   <p>Giống đực hoặc giống yếu chỉ ra cành lá, chờ 1,5–2 năm vẫn không có măng. Có nơi còn bán giống Bát Độ, Điền Trúc nhưng gọi là “Tứ Quý lá lớn”.</p>
   <div class="warn"><b>⚠ Cảnh báo giả mạo:</b> Có người lấy hình ảnh, video của Nông Trại Hạnh Phúc để bán giống trộn lẫn, giống già yếu, giống đực. Bà con chỉ đặt giống qua số chính thức <a href="tel:{PHONE_RAW}">{PHONE}</a>.</div>
   {'<a class="btn ghost dark" href="kien-thuc/sai-lam-khi-chon-mua-giong-tre.html">Đọc: Những sai lầm khi chọn giống →</a>' if co_bai("sai-lam-khi-chon-mua-giong-tre") else ""}
  </div>
  <div class="split-media reveal">
   <div class="yt" data-vid="O1s_T-BOP-4"><img loading="lazy" decoding="async" {img_attrs('O1s_T-BOP-4', "(max-width: 900px) 100vw, 560px")} alt="Video: sai lầm mua nhầm cây giống tre"><span class="play big">▶</span></div>
   <p class="cap">Video: Sai lầm mua nhầm cây giống mất 54 triệu</p>
  </div>
 </div>
</section>

<section class="sec alt" id="dat-giong">
 <div class="wrap">
  <div class="sec-head reveal"><h2>4 bước nhận cây giống Tứ Quý chuẩn</h2></div>
  <div class="steps4">
   <div class="reveal"><span>01</span><h3>Gọi / nhắn Zalo</h3><p>Liên hệ <a href="tel:{PHONE_RAW}">{PHONE}</a> để được tư vấn số lượng và đất trồng.</p></div>
   <div class="reveal"><span>02</span><h3>Tuyển chọn &amp; ươm</h3><p>Nông trại chọn cây giống cái đúng tuổi, ươm khoảng 45 ngày. Mua ít thường có sẵn cây.</p></div>
   <div class="reveal"><span>03</span><h3>Giao khắp cả nước</h3><p>Nhận tại vườn, gửi xe khách, nhà xe hoặc giao tận nơi với đơn lớn.</p></div>
   <div class="reveal"><span>04</span><h3>Hướng dẫn kỹ thuật</h3><p>Hỗ trợ từ lúc trồng, chăm sóc đến thu hoạch và đầu ra.</p></div>
  </div>
  <div class="cta-box reveal">
   <div><h3>Bắt đầu vườn măng quanh năm của bạn</h3><p>Tư vấn miễn phí loại đất, số lượng cây và cách trồng.</p></div>
   <div class="cta-btns"><a class="btn" href="san-pham.html">Xem giá cây giống tre Tứ Quý</a><a class="btn glass" href="tel:{PHONE_RAW}">Gọi {PHONE}</a><a class="btn btn-zalo" href="{ZALO}" target="_blank" rel="noopener"><span class="zalo-ic" aria-hidden="true"></span>Nhắn Zalo</a></div>
  </div>
 </div>
</section>

<section class="sec">
 <div class="wrap faq-wrap">
  <div class="sec-head reveal"><h2>Câu hỏi bà con hay hỏi</h2></div>
  <details class="reveal"><summary>Bao lâu thì tre Tứ Quý có măng?</summary><p>Đúng giống và chăm đúng kỹ thuật thì khoảng 6–8 tháng sau trồng là có măng. Trồng và chăm bình thường thì khoảng 8–12 tháng. Mua nhầm giống có khi phải chờ 1,5–2 năm.</p></details>
  <details class="reveal"><summary>Giá cây giống tre Tứ Quý bao nhiêu?</summary><p>Giá tính theo số lượng, mua càng nhiều thì giá mỗi cây càng rẻ, chưa gồm phí giao hàng. Mời bà con xem <a href="san-pham.html">bảng giá cây giống tre Tứ Quý</a> mới nhất.</p></details>
  <details class="reveal"><summary>Trồng vào mùa nào là tốt nhất?</summary><p>Tre Tứ Quý trồng được quanh năm, miễn là có nguồn nước tưới quanh năm.</p></details>
  <details class="reveal"><summary>Một hecta trồng bao nhiêu cây?</summary><p>Với khoảng cách chuẩn 3 m × 3 m, mỗi hecta trồng khoảng 1.000 cây.</p></details>
  <details class="reveal"><summary>Đất xấu, đất sỏi, đất cát có trồng được không?</summary><p>Được. Tre Tứ Quý chịu được đất bạc màu, cát trắng, sỏi đá, đất san lấp; đất đỏ bazan thì càng tốt. Đất phải cao ráo hoặc thoát nước tốt, chỉ chịu ngập ngắn 1–2 ngày.</p></details>
  <details class="reveal"><summary>Có trồng dưới đường điện cao thế được không?</summary><p>Được, nhưng phải giữ cây mẹ cao khoảng 3,5–4 m và theo dõi thường xuyên để đảm bảo an toàn.</p></details>
  <details class="reveal"><summary>Nông trại có giao giống đi xa không?</summary><p>Có. Nông trại đã giao giống từ Nam ra Bắc, qua xe khách, nhà xe hoặc giao tận vườn với đơn lớn. Mua ít thường có sẵn cây, giao trong 3–7 ngày tùy xa gần. Mua nhiều thì nông trại ươm khoảng 45 ngày rồi giao.</p></details>
 </div>
</section>
"""
    if MAM:  # thay phần đầu trang, các phần còn lại dùng chung
        a, b = s.index('<section class="hero">'), s.index('<section class="sec" id="gioi-thieu">')
        s = s[:a] + hero_mam().lstrip() + "\n" + s[b:]
    s += footer(0)
    open(OUT + "/index.html", "w").write(s)

# ---------------- ARTICLES ----------------
def lien_quan(a):
    """3 bài gợi ý cuối bài: 2 bài cùng nhóm kế tiếp + bài liền sau. Nhờ xoay vòng nên bài nào cũng có bài khác dẫn tới, Google dễ tìm thấy hơn."""
    i = BAI.index(a); sau = BAI[i + 1:] + BAI[:i]
    ra = [x for x in sau if x["cat"] == a["cat"]][:2]
    return ra + [x for x in sau if x not in ra][:3 - len(ra)]

def link_bai(m):
    """Một link trong bài chủ web đăng. Trang của web thì thành địa chỉ ngắn, bỏ phần sau dấu ?; trang không còn thì bỏ link, giữ chữ. Link ngoài mở cửa sổ mới."""
    u = html.unescape(m[1]); t = re.match(r"https?://(?:www\.)?" + re.escape(DOMAIN) + r"(?::\d+)?(?:/([^?#]*))?(\?[^#]*)?(#.*)?$", u, re.I)
    if not t: return f'<a href="{E(u)}"' + (' target="_blank" rel="noopener"' if u[:4].lower() == "http" else "") + f">{m[2]}</a>"
    den = urllib.parse.unquote(t[1] or "")
    if den == "sp.html":  # sản phẩm lúc gắn link chưa có trang riêng
        den = TRANG.get(urllib.parse.parse_qs((t[2] or "?")[1:]).get("id", [""])[0], "")
        if not den: return m[2]
    den = re.sub(r"(^|/)index\.html$", r"\1", den)
    if den == "kien-thuc": den += "/"
    if den and not den.endswith("/") and "." not in den.rsplit("/", 1)[-1]: den += ".html"  # GitHub Pages mở được cả địa chỉ không có .html
    con = {"", "kien-thuc/"} | {f"kien-thuc/{a['slug']}.html" for a in BAI}
    if den not in con and (den in ("quan-ly.html", "404.html") or not re.fullmatch(r"[\w./-]+", den) or ".." in den or not os.path.isfile(f"{OUT}/{den}")): return m[2]
    den = (den[len("kien-thuc/"):] or "./") if den.startswith("kien-thuc/") else "../" + den
    return f'<a href="{E(den + (t[3] or ""))}">{m[2]}</a>'

def khung_anh(x):
    """Ảnh đứng thì khung hẹp hơn: (lớp CSS, gợi ý cỡ ảnh cho trình duyệt)."""
    w, h = img_size(x)
    return (' class="doc"', "(max-width: 500px) 100vw, 460px") if h > w else ("", "(max-width: 820px) 100vw, 780px")

def than_bai(a):
    """Phần chữ của bài. Bài chủ web đăng thì điền cỡ ảnh, chỉnh link, đánh số tiếp các bước bị ảnh chen giữa."""
    t = a["body"]
    if "dang" not in a: return t
    def anh(m):
        lop, co = khung_anh(m[1])
        return f'<figure{lop}><img {ANH_SAU} {img_attrs(m[1], co)} alt="{m[2]}">'
    t = re.sub(r'<figure><img src="([^"]+)" alt="([^"]*)">', anh, t)
    t = re.sub(r'<ol start="(\d+)">', lambda m: f'<ol start="{m[1]}" style="counter-reset:s {int(m[1]) - 1}">', t)
    return re.sub(r'<a href="([^"]*)">(.*?)</a>', link_bai, t)

def dau_bai(a):
    """Đầu bài: video, hoặc ảnh bìa nếu bài không có video. Video dọc (Shorts) thì khung dọc."""
    if not a["videos"]:
        if not a["bia"]: return ""
        lop, co = khung_anh(a["bia"])
        return f'<figure{lop}><img {ANH_NGAY} {img_attrs(a["bia"], co)} alt="{E(a["title"])}"></figure>'
    v = a["videos"][0]; w, h = img_size(v); doc = h > w
    return f'<div class="yt{" doc" if doc else ""}" data-vid="{v}"><img {ANH_NGAY} {img_attrs(v if doc else anh_bai(a), "(max-width: 820px) 100vw, 780px")} alt="Video: {E(a["title"])}"><span class="play big">▶</span></div>'

def chu_google(a):
    """Tiêu đề và mô tả trên Google. Bài chủ web đăng theo quy tắc trong seo-chung.js; trùng trang khác (sản phẩm cùng tên...) thì thêm chữ cho khác."""
    if "dang" not in a: return a["title"] + ("" if SITE_NAME in a["title"] else " – " + SITE_NAME), a["summary"]
    cat = lambda t, n: t if len(t) <= n else t[:n].rsplit(" ", 1)[0].rstrip(" ,;:.–-") + "…"
    chua = lambda ds: next(x for x in ds if x not in CHU_GOOGLE)
    ten = seo_chung(["tieuDe", a["title"]])[0]
    return (chua([ten, f'{cat(a["title"], 80)} ({a["cat"]})', *(f'{cat(a["title"], 80)} ({n})' for n in range(2, 99))]),
            chua([cat(a["summary"], 199), cat(f'{a["title"]}: {a["summary"]}', 199), *(f'{cat(a["summary"], 190)} ({n})' for n in range(2, 99))]))

def build_articles():
    DEPTH[0]=1
    s = head("Kỹ thuật trồng tre Tứ Quý lấy măng – Nông Trại Hạnh Phúc",
             "Các bài chia sẻ kỹ thuật chọn giống, trồng, bón phân, cắt tỉa, thay lứa và thu hoạch măng tre Tứ Quý.", "kien-thuc/", depth=1,
             ld=[breadcrumb_ld([("Trang chủ", SITE_URL), ("Kỹ thuật", SITE_URL + "kien-thuc/")])])
    s += nav(1, "kt")
    vd = video_moi("kien-thuc")
    s += f"""<section class="page-hero"><div class="wrap"><h1>Kỹ thuật trồng tre Tứ Quý lấy măng</h1><p>{len(BAI)} bài viết{f' và <a href="#video">{len(vd)} video hướng dẫn</a> của' if vd else ', nhiều bài có video kèm theo trên' if BAI_MOI else ' tổng hợp từ video của'} kênh Nông Trại Hạnh Phúc.</p></div></section>
<section class="sec"><div class="wrap">
<div class="filters" id="catf" role="group" aria-label="Lọc bài viết"><button class="on" data-c="all">Tất cả</button>{''.join(f'<button data-c="{E(c)}" data-slug="{slug(c)}">{E(c)}</button>' for c in CATS)}</div>
<div class="agrid" id="alist">{''.join(card_article(a, 1, "h2", i == 0) for i, a in enumerate(BAI))}</div>
</div></section>"""
    if vd:
        nut = "".join(f'<button data-f="{n}">{TYPE_LABEL[n]}</button>' for n in nhom_video.cua_trang("kien-thuc") if any(n in v["nhom"] for v in vd))
        s += f"""
<section class="sec alt" id="video"><div class="wrap">
<div class="sec-head reveal"><h2>Video kỹ thuật theo từng chủ đề</h2><p>Video mới nhất đứng đầu. Bấm vào ảnh để xem.</p></div>
<div class="filters" role="group" aria-label="Lọc video"><button class="on" data-f="all">Tất cả</button>{nut}</div>
{luoi_video(vd, "kien-thuc")}
</div></section>"""
    s += footer(1)
    open(OUT + "/kien-thuc/index.html", "w").write(s)
    for a in BAI_CU:
        if "dang" not in a: trang_bai(a)

def trang_bai(a):
    DEPTH[0] = 1
    vids, anh, (ten, mo_ta) = a["videos"], anh_bai(a), chu_google(a)
    sua = ngay.cap_nhat("bài " + a["slug"], "\n".join([a["title"], a["summary"], a["body"], *vids, *filter(None, [a.get("bia")])]))  # ngày chữ trong bài đổi gần nhất
    dang = min(a["dang"], sua) if "dang" in a else SITE_PUBLISHED
    url = f"{SITE_URL}kien-thuc/{a['slug']}.html"
    art_ld = {"@type": "Article", "@id": url + "#article", "mainEntityOfPage": url,
              "headline": a["title"], "description": a["summary"], "image": [abs_img(anh)],
              "datePublished": dang, "dateModified": sua, "inLanguage": "vi",
              "articleSection": a["cat"],
              "author": {"@type": "Organization", "name": SITE_NAME, "url": SITE_URL},
              "publisher": {"@type": "Organization", "@id": ORG_ID, "name": SITE_NAME,
                            "logo": {"@type": "ImageObject", "url": SITE_URL + "assets/logo-512.png"}}}
    bc = breadcrumb_ld([("Trang chủ", SITE_URL), ("Kỹ thuật", SITE_URL + "kien-thuc/"), (a["title"], url)])
    xem = f"""<div class="src"><b>Xem video gốc trên YouTube:</b>{''.join(f'<a class="pill" href="https://www.youtube.com/watch?v={v}" target="_blank" rel="noopener">▶ Video gốc {i+1}</a>' for i,v in enumerate(vids))}</div>
 """ if vids else ""
    s = head(ten, mo_ta, f"kien-thuc/{a['slug']}.html", abs_img(anh), depth=1, og_type="article", ld=[art_ld, bc])
    s += nav(1, "kt")
    s += f"""<article class="post">
<div class="read-bar" aria-hidden="true"></div>
<header class="post-hero"><div class="wrap narrow">
 <nav class="crumbs" aria-label="Breadcrumb"><a class="crumb" href="../">Trang chủ</a> › <a class="crumb" href="./">Kỹ thuật</a></nav><span class="tag">{E(a['cat'])}</span>
 <h1>{E(a['title'])}</h1><p class="lead">{E(a['summary'])}</p>
 <p class="byline">{SITE_NAME} · <time datetime="{sua}">Cập nhật {datetime.datetime.fromisoformat(sua).strftime("%d/%m/%Y")}</time></p>
</div></header>
<div class="wrap narrow post-body">
 {dau_bai(a)}
 {than_bai(a)}
 {xem}<div class="cta-box"><div><h3>Cần giống chuẩn và hướng dẫn tận nơi?</h3><p>Bà con đặt giống tại nông trại được hướng dẫn đầy đủ kỹ thuật.</p></div><div class="cta-btns"><a class="btn" href="../san-pham.html">Xem giá cây giống tre Tứ Quý</a><a class="btn glass" href="tel:{PHONE_RAW}">Gọi {PHONE}</a><a class="btn btn-zalo" href="{ZALO}" target="_blank" rel="noopener"><span class="zalo-ic" aria-hidden="true"></span>Nhắn Zalo</a></div></div>
</div>
</article>
<section class="sec alt"><div class="wrap"><div class="sec-head"><h2>Bài liên quan</h2></div><div class="agrid">{''.join(card_article(r, 1) for r in lien_quan(a))}</div></div></section>
"""
    s += footer(1)
    open(f"{OUT}/kien-thuc/{a['slug']}.html", "w").write(s)

def build_bai_moi():
    """Bài chủ web đăng hoặc sửa: dựng sau mọi trang khác vì phải biết trang nào đang có (để gắn link) và tiêu đề nào đã dùng."""
    for a in reversed(BAI):
        if "dang" in a: trang_bai(a)  # bài cũ hơn giữ tiêu đề của nó, bài mới hơn mà trùng thì phải thêm chữ

def build_gallery():
    DEPTH[0]=0
    s = head("Vườn tre của bà con & kết quả măng – Nông Trại Hạnh Phúc",
             "Hình ảnh giao cây giống tre Tứ Quý, thăm vườn tre của bà con khắp nơi và kết quả thu hoạch măng.", "thu-vien.html",
             ld=[breadcrumb_ld([("Trang chủ", SITE_URL), ("Vườn bà con", SITE_URL + "thu-vien.html")])])
    s += nav(0, "tv")
    vd = video_moi("thu-vien")
    s += f"""<section class="page-hero"><div class="wrap"><h1>Vườn tre của bà con &amp; kết quả măng</h1><p>Hình ảnh lấy từ các video trên kênh YouTube Nông Trại Hạnh Phúc. Bấm vào ảnh để xem video.</p></div></section>
<section class="sec"><div class="wrap">{gallery_filters()}{luoi_video(vd, "thu-vien", 2)}<div class="gallery">{''.join(gitem(g, not vd and i < 2) for i, g in enumerate(THU_VIEN))}</div></div></section>"""
    s += footer(0)
    open(OUT + "/thu-vien.html", "w").write(s)


# ---------------- GIỚI THIỆU, LIÊN HỆ ----------------
# Chỉ ghi điều chủ web đã xác nhận hoặc đã có ở trang khác trên web (content.py). Chưa có thông tin thì để trống, không tự đặt ra:
# giờ làm việc, diện tích, số năm, giấy chứng nhận, lời khách nói.
def build_gioi_thieu():
    DEPTH[0] = 0
    url = SITE_URL + "gioi-thieu.html"
    ten, mo_ta = "Giới thiệu Nông Trại Hạnh Phúc – Vườn chuyên giống tre Tứ Quý", "Nông Trại Hạnh Phúc ở xã Hồ Tràm, TP. Hồ Chí Minh: vườn chuyên khai thác cây giống tre Tứ Quý lấy măng, làm măng khô và hướng dẫn kỹ thuật trồng cho bà con."
    s = head(ten, mo_ta, "gioi-thieu.html", abs_img("giong-tre-tu-quy-cay-giong-co-bau"), ben=("thu-hoach-mang-tre-tu-quy", "giao-cay-giong-tre-tu-quy-toan-quoc"),
             ld=[{"@type": "AboutPage", "@id": url, "url": url, "name": ten, "inLanguage": "vi", "mainEntity": org_ld()},
                 breadcrumb_ld([("Trang chủ", SITE_URL), ("Giới thiệu", url)])])
    s += nav(0, "nt")
    viec = [("san-pham.html", "cA5FNYY5RhE", "Cây giống tre Tứ Quý có bầu, xếp hàng chờ giao", "Cây giống tre Tứ Quý", "Cây giống có bầu nhỏ, đi xa không động rễ. Gửi được tới mọi tỉnh trên cả nước.", "Xem cây giống →")]
    if "MK01" in TRANG:  # chủ web ẩn măng khô thì trang của nó không còn
        viec.append((TRANG["MK01"], "mang-kho-tu-quy-nong-trai-hanh-phuc", "Túi măng khô Tứ Quý của Nông Trại Hạnh Phúc", "Măng khô Tứ Quý", "Măng tre non luộc chín rồi phơi nắng tự nhiên, không chất bảo quản.", "Xem măng khô →"))
    viec.append(("kien-thuc/", "jbcuXlgs4fo", "Hướng dẫn chọn măng làm cây tre mẹ", "Hướng dẫn kỹ thuật", f"{len(BAI)} bài viết và nhiều video, từ đào hố, bón phân, cắt tỉa tới thu hoạch măng.", "Xem kỹ thuật →"))
    the = "".join(f"""<a class="acard reveal" href="{h}">
 <div class="acard-img"><img {ANH_SAU} {img_attrs(a)} alt="{alt}"></div>
 <div class="acard-body"><h3>{t}</h3><p>{m}</p><span class="more">{x}</span></div>
</a>""" for h, a, alt, t, m, x in viec)
    # Bốn ô video dọc vừa một hàng trên máy tính; chủ web gỡ video nào thì video sau thế chỗ
    chuyen = [g for i in ("CT4N7O3fkWg", "z2pDzUhKhz8", "L9US9woPqVk", "Rik-6jpr70s", "zOJ8K2lUNGc", "yfrfXSgOmnY") for g in THU_VIEN if g["id"] == i][:4]
    vuon = f"""
<section class="sec dark">
 <div class="wrap">
  <div class="sec-head reveal"><h2>Cây giống đã đi tới đâu?</h2><p>Vài chuyến giao giống và lần gặp bà con đã được nông trại quay lại. Bấm vào ảnh để xem video.</p></div>
  <div class="gmoi">{"".join(gitem(g) for g in chuyen)}</div>
  <div class="center"><a class="btn" href="thu-vien.html">Xem vườn của bà con →</a></div>
 </div>
</section>
""" if len(chuyen) == 4 else ""
    s += f"""<section class="gt-dau">
 <div class="gt-chu">
  <p class="eyebrow">Nông Trại Hạnh Phúc · Từ năm {NAM_LAP}</p>
  <h1>Nông trại chuyên giống <span class="nb">tre Tứ Quý</span> lấy măng</h1>
  <p class="lead">Nông trại lập năm {NAM_LAP}, ở {DIA_CHI_XA}, {lien_ten(DIA_CHI_TINH)}. Đây là vườn chuyên khai thác giống: cây được chọn tại vườn, ươm tại vườn rồi giao cho bà con khắp cả nước.</p>
  <div class="hero-cta"><a class="btn" href="san-pham.html">Xem cây giống {ic('arrow')}</a><a class="btn glass" href="lien-he.html">Liên hệ nông trại</a></div>
 </div>
 <img {ANH_NGAY} {img_attrs("giong-tre-tu-quy-cay-giong-co-bau", "(max-width: 960px) 100vw, 50vw")} alt="Người của Nông Trại Hạnh Phúc vẫy chào bên những cây giống tre Tứ Quý đã vào bầu">
</section>

<section class="sec">
 <div class="wrap">
  <div class="sec-head reveal"><h2>Nông trại làm gì?</h2></div>
  <div class="agrid">{the}</div>
 </div>
</section>

<section class="sec alt">
 <div class="wrap split">
  <div class="reveal">
   <img class="gt-anh" {ANH_SAU} {img_attrs("n-6YMOH6-Qs", "(max-width: 960px) 100vw, 600px")} alt="Cây giống tre Tứ Quý được ươm trực tiếp xuống đất tại nông trại">
   <p class="cap">Cây giống ươm trực tiếp xuống đất, khoảng 45 ngày thì ra rễ, ra cành.</p>
  </div>
  <div class="reveal">
   <h2>Một cây giống được chọn thế nào?</h2>
   <ol class="steps">
    <li><b>Chọn cây giống cái, đúng tuổi.</b> Quá non hay quá già đều không lấy.</li>
    <li><b>Bỏ cây lỗi khuyết, già yếu.</b> Chỉ giữ cây sung sức để trồng xong sớm có măng.</li>
    <li><b>Ươm khoảng 45 ngày</b> với đơn số lượng nhiều. Đơn ít thường có sẵn cây.</li>
    <li><b>Giao cây, kèm hướng dẫn</b> trồng, chăm sóc và thu hoạch.</li>
   </ol>
  </div>
 </div>
</section>
{vuon}
<section class="sec">
 <div class="wrap split rev">
  <div class="reveal">
   <h2>Đặt giống ở <span class="nb">nông trại</span>, bà con được gì?</h2>
   <ul class="checks">
    <li><b>Tư vấn miễn phí</b> loại đất, số lượng cây và cách trồng trước khi mua.</li>
    <li><b>Gọi lại xác nhận</b> đơn, giá và phí giao rồi mới gửi cây.</li>
    <li><b>Hướng dẫn kỹ thuật</b> từ lúc trồng đến khi thu hoạch.</li>
   </ul>
   <div class="warn"><b>⚠ Cảnh báo giả mạo:</b> Có người lấy hình ảnh, video của Nông Trại Hạnh Phúc để bán giống trộn lẫn. Bà con chỉ đặt giống qua số chính thức <a href="tel:{PHONE_RAW}">{PHONE}</a> hoặc trang web này.</div>
  </div>
  <div class="reveal"><img class="gt-anh" {ANH_SAU} {img_attrs("giao-cay-giong-tre-tu-quy-toan-quoc", "(max-width: 960px) 100vw, 600px")} alt="Bốc cây giống tre Tứ Quý lên xe tải giao cho bà con"></div>
 </div>
 <div class="wrap">
  <div class="cta-box reveal">
   <div><h2>Mời bà con ghé thăm nông trại</h2><p>{lien_ten(f"{DIA_CHI}, {DIA_CHI_XA}, {DIA_CHI_TINH}")}</p></div>
   <div class="cta-btns"><a class="btn" href="lien-he.html">Xem địa chỉ và đường đi</a><a class="btn glass" href="tel:{PHONE_RAW}">Gọi {PHONE}</a></div>
  </div>
 </div>
</section>
"""
    open(OUT + "/gioi-thieu.html", "w").write(s + footer(0))

def build_lien_he():
    DEPTH[0] = 0
    url = SITE_URL + "lien-he.html"
    ten, mo_ta = "Liên hệ Nông Trại Hạnh Phúc – Điện thoại, Zalo, địa chỉ", f"Gọi hoặc nhắn Zalo {PHONE} để được tư vấn giống tre Tứ Quý. Địa chỉ: {DIA_CHI}, {DIA_CHI_XA}, {DIA_CHI_TINH}, có chỉ đường trên Google Maps."
    s = head(ten, mo_ta, "lien-he.html", abs_img("giong-tre-tu-quy-cay-giong-co-bau"), ben=("thu-hoach-mang-tre-tu-quy", "giao-cay-giong-tre-tu-quy-toan-quoc"),
             ld=[{"@type": "ContactPage", "@id": url, "url": url, "name": ten, "inLanguage": "vi", "mainEntity": org_ld()},
                 breadcrumb_ld([("Trang chủ", SITE_URL), ("Liên hệ", url)])])
    s += nav(0, "lh")
    ngoai = ' target="_blank" rel="noopener"'
    s += f"""<section class="page-hero"><div class="wrap"><h1>Liên hệ Nông Trại Hạnh Phúc</h1><p>Bà con cần tư vấn giống tre, hỏi giá hay muốn ghé vườn, cứ gọi hoặc nhắn tin cho nông trại.</p></div></section>
<section class="sec">
 <div class="wrap lh-luoi">
  <a class="lh-goi" href="tel:{PHONE_RAW}">{ic("phone")}<span>Điện thoại, nghe máy 24/24</span><b>{PHONE}</b><em class="btn">Gọi ngay</em></a>
  <a class="lh-o" href="{ZALO}"{ngoai}><i class="lh-zalo"><span class="zalo-ic" aria-hidden="true"></span></i><span><b>Zalo</b>{PHONE}</span></a>
  <a class="lh-o" href="{MESSENGER}"{ngoai}><i class="lh-msg"><span class="msg-ic" aria-hidden="true"></span></i><span><b>Messenger</b>Nhắn tin qua Facebook</span></a>
  <a class="lh-o" href="{FACEBOOK}"{ngoai}><i>{SVG_FB}</i><span><b>Facebook</b>Nông Trại Hạnh Phúc</span></a>
  <a class="lh-o" href="{YOUTUBE}"{ngoai}><i>{SVG_YT}</i><span><b>YouTube</b>@nongtraihanhphuc</span></a>
 </div>
 <div class="wrap">
  <div class="warn">Đây là số điện thoại, Zalo và các kênh chính thức của nông trại. Có người lấy hình ảnh, video của Nông Trại Hạnh Phúc để bán giống trộn lẫn, bà con xem kỹ số trước khi đặt giống.</div>
 </div>
</section>

<section class="sec alt">
 <div class="wrap split">
  <div class="reveal">
   <h2>Đường tới nông trại</h2>
   <address class="lh-dc">{ic("pin")}<p><b>{lien_ten(f"{DIA_CHI}, {DIA_CHI_XA}, {DIA_CHI_TINH}")}</b><small>Tên cũ: {lien_ten(DIA_CHI_CU)}</small></p></address>
   <p>Bà con có thể tới tận vườn nhận cây giống. Trước khi đi, nhớ gọi cho nông trại để hẹn giờ và hỏi số cây đang có sẵn.</p>
   <div class="hero-cta"><a class="btn" href="{BAN_DO}"{ngoai}>Chỉ đường trên Google Maps</a><a class="btn ghost dark" href="tel:{PHONE_RAW}">Gọi hẹn trước</a></div>
  </div>
  <div class="reveal"><img class="gt-anh" {ANH_SAU} {img_attrs("xIOXa6kc_Kk", "(max-width: 960px) 100vw, 560px")} alt="Người của Nông Trại Hạnh Phúc vẫy chào trong vườn tre"></div>
 </div>
</section>

<section class="sec">
 <div class="wrap">
  <div class="sec-head reveal"><h2>Nói trước 4 điều này, nông trại tư vấn đúng hơn</h2></div>
  <div class="lh-hoi">
   <div class="reveal"><h3>Diện tích</h3><p>Trồng khoảng cách <span class="nb">3 m × 3 m</span>, mỗi hecta khoảng 1.000 cây.</p></div>
   <div class="reveal"><h3>Loại đất</h3><p>Đất đỏ, đất cát, đất sỏi hay đất ruộng, có hay bị ngập không.</p></div>
   <div class="reveal"><h3>Nước tưới</h3><p>Muốn có măng quanh năm thì cần nguồn nước tưới quanh năm.</p></div>
   <div class="reveal"><h3>Nơi nhận, ngày nhận</h3><p>Mua ít thường giao trong 3–7 ngày. Mua nhiều thì ươm khoảng 45 ngày.</p></div>
  </div>
  <div class="cta-box reveal">
   <div><h2>Muốn đặt luôn trên web?</h2><p>Chọn sản phẩm, để lại tên, số điện thoại và địa chỉ. Nông trại gọi lại xác nhận đơn và phí giao.</p></div>
   <div class="cta-btns"><a class="btn" href="dat-hang.html">Đặt mua trên web</a><a class="btn glass" href="gioi-thieu.html">Tìm hiểu về nông trại</a></div>
  </div>
 </div>
</section>
"""
    open(OUT + "/lien-he.html", "w").write(s + footer(0))


# ---------------- SHOP ----------------
def build_shop():
    DEPTH[0]=0
    s = head("Đặt mua cây giống tre Tứ Quý – Nông Trại Hạnh Phúc",
             "Đặt mua cây giống tre Tứ Quý và sản phẩm của Nông Trại Hạnh Phúc. Chọn sản phẩm, để lại tên, số điện thoại, địa chỉ, nông trại sẽ gọi lại xác nhận.", "dat-hang.html",
             img=abs_img(SP_ANH_CHINH["TQ01"][0]), ben=SP_SEO["TQ01"]["anh_ben"],
             ld=[breadcrumb_ld([("Trang chủ", SITE_URL), ("Đặt mua", SITE_URL + "dat-hang.html")])], shop=True)
    s += nav(0, "dh")
    s += f"""<section class="page-hero"><div class="wrap"><h1>Đặt mua cây giống &amp; sản phẩm</h1><p>Chọn sản phẩm, để lại tên, số điện thoại và địa chỉ. Nông trại sẽ gọi lại xác nhận đơn và phí giao hàng.</p></div></section>
<section class="sec shop-sec"><div class="wrap shop" id="shop" data-tel="{PHONE_RAW}" data-phone="{PHONE}" data-img-base="assets/img/">
 <div class="shop-main">
  <h2 class="shop-h">Sản phẩm</h2>
  <div class="sp-tools" id="sp-tools"{"" if len(DANG_BAN) > 1 else " hidden"}>
   <label class="sp-search">{ic('search')}<input type="search" placeholder="Tìm sản phẩm" aria-label="Tìm sản phẩm" autocomplete="off"></label>
   <select aria-label="Sắp xếp"><option value="">Mặc định</option><option value="up">Giá thấp đến cao</option><option value="down">Giá cao đến thấp</option></select>
   <div class="cats" role="group" aria-label="Danh mục"><!--ve:cats--><!--/ve--></div>
  </div>
  <div class="pgrid" id="sp-grid"><!--ve:grid--><div class="pcard sk"></div><div class="pcard sk"></div><!--/ve--></div>
 </div>
 <aside class="shop-side" id="gio-hang">
  <div class="cart">
   <h2 class="shop-h">Giỏ hàng</h2>
   <div id="cart-items"><p class="empty">Giỏ hàng trống. Chọn sản phẩm và bấm “Thêm vào giỏ”.</p></div>
   <p class="cart-total" id="cart-total"></p>
   <form id="order-form" class="order-form" novalidate>
    <h3>Thông tin nhận hàng</h3>
    <label>Họ và tên *<input name="name" required maxlength="80" autocomplete="name" placeholder="Nguyễn Văn A"></label>
    <label>Số điện thoại / Zalo *<input name="phone" required type="tel" inputmode="tel" maxlength="16" autocomplete="tel" placeholder="Ví dụ: 0912 345 678" aria-describedby="phone-err"><small class="field-err" id="phone-err" aria-live="polite"></small></label>
    <label>Địa chỉ nhận hàng *<textarea name="address" required maxlength="400" rows="3" autocomplete="off" placeholder="Số nhà/thôn, xã/phường, tỉnh/thành phố"></textarea><small class="field-tip">Gõ tên xã/phường hoặc tỉnh, hệ thống sẽ gợi ý để chọn nhanh (theo địa giới mới từ 1/7/2025, gõ tên cũ cũng được).</small></label>
    <label>Ghi chú (không bắt buộc)<textarea name="note" maxlength="500" rows="2" placeholder="Ví dụ: loại đất, diện tích, thời gian muốn nhận cây…"></textarea></label>
    <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
    <button class="btn" type="submit" disabled>Gửi đơn đặt hàng</button>
    <p class="form-hint">Chọn sản phẩm vào giỏ trước khi gửi đơn.</p>
    <p class="order-msg" role="status" hidden></p>
    <p class="fine">Thông tin của bạn chỉ dùng để nông trại liên hệ giao hàng. Cần gấp? Gọi <a href="tel:{PHONE_RAW}">{PHONE}</a>.</p>
   </form>
  </div>
 </aside>
</div></section>
<a class="cart-fab" id="cart-fab" href="#gio-hang">🛒 Giỏ hàng <b>0</b></a>
<script src="assets/shop-config.js"></script>
<script src="assets/addr.js"></script>
<script{KY}>{du_lieu_shop()}</script>
<script src="assets/demo.js"></script>
<script src="assets/shop.js"></script>
"""
    s += footer(0)
    open(OUT + "/dat-hang.html", "w").write(s)

def sp_chi_tiet_html(p):
    """Bài mô tả soạn sẵn của sản phẩm (content.SP_CHI_TIET), nằm dưới phần mô tả lấy từ Google Sheet."""
    e = html.escape
    parts, lst = [], []
    def flush():
        if lst:
            parts.append('<ul class="pd-bullets">' + "".join(f"<li>{x}</li>" for x in lst) + "</ul>")
            lst.clear()
    for b in SP_CHI_TIET.get(p["id"], []):
        k = b[0]
        if k == "li":
            lst.append(e(b[1])); continue
        flush()
        if k == "title": parts.append(f'<h3 class="pdx-title">{e(b[1])}</h3>')
        elif k == "h": parts.append(f'<h4 class="pdx-h">{e(b[1])}</h4>')
        elif k == "p": parts.append(f"<p>{e(b[1])}</p>")
        elif k == "tags": parts.append(f'<p class="pdx-tags">{e(b[1])}</p>')
        elif k == "html": parts.append(b[1])
        elif k == "ol": parts.append('<ol class="pdx-ol">' + "".join(f"<li>{x}</li>" for x in b[1]) + "</ol>")
        elif k == "bang": parts.append('<table class="pdx-bang"><tbody>' + "".join(f'<tr><th scope="row">{e(x)}</th><td>{e(y)}</td></tr>' for x, y in b[1]) + "</tbody></table>")
        elif k == "img":
            w, h = img_size(b[1])
            cls = ' class="tall"' if h > w * 1.2 else ""
            parts.append(f'<figure class="pdx-fig"><img{cls} {img_attrs(b[1], "(max-width: 960px) 92vw, 680px")} loading="lazy" decoding="async" alt="{e(b[2])}"></figure>')
        else: raise ValueError(f"SP_CHI_TIET {p['id']}: không có loại {k}")
    flush()
    return f'<div class="pd-extra" data-sp="{e(p["id"])}">' + dien_gia("".join(parts), p) + "</div>" if parts else ""

def sp_anh():
    """{tên ảnh: [ngang, cao, ngang của bản trong img/640, ngang của bản trong img/960 nếu có]} của mọi ảnh sản phẩm, để shop.js cho điện thoại tải ảnh vừa đủ."""
    ds = {i for p in SNAPSHOT for i in sp_anh_trang(p) + anh_sheet(p) + [v[0] for v in SP_VIDEO.get(p["id"], [])] + list(SEO.get(p["id"], {}).get("anh_loai", {}).values())} | {ANH_THIEU}
    return {i: [*img_size(i)] + [n for _, n in ban_nho(i)] for i in sorted(ds)}

def du_lieu_shop(sid=""):
    """Dữ liệu nhúng sẵn cho trang cửa hàng: danh sách sản phẩm (khách thấy ngay, không chờ Google Apps Script 2–3 giây;
    shop.js vẫn tải giá mới từ Sheet rồi cập nhật), video và ảnh soạn sẵn, kích thước ảnh, mã sản phẩm có trang riêng,
    ba dòng cam kết và câu mô tả của sản phẩm mà trang này viết riêng (sid)."""
    # Trang riêng của một sản phẩm không cần bài mô tả của sản phẩm khác (chỉ hiện ảnh, tên, giá ở "Sản phẩm khác"): bỏ đi cho trang nhẹ
    ds = [{**p, "desc": ""} if sid and p["id"] != sid else p for p in SNAPSHOT if not p.get("an") or p["id"] == sid]
    s = f"window.SP_MEDIA={sp_media_json()};window.SP_SNAPSHOT={nhung(ds)};window.SP_ANH={nhung(sp_anh())};window.SP_TRANG={nhung(TRANG)};"
    if TU_DONG["anh"]: s += f"window.SP_ANH_CHEP={nhung(TU_DONG['anh'])};"
    return s + f"window.SP_CAM_KET={nhung(SP_KHUNG.get(sid, SP_KHUNG[''])['cam_ket'])};" + (f"window.SP_MOTA={nhung(SEO[sid]['desc'])};" if sid else "")

def sp_media_json():
    """Video + ảnh mặc định cho thư viện ảnh vuốt ngang của từng sản phẩm (shop.js ghép với "Link ảnh" trong Sheet)."""
    m = {}
    for sid in set(SP_VIDEO) | set(SP_CHI_TIET) | set(SP_ANH_CHINH):
        d = {"images": [[b[1], b[2]] for b in SP_CHI_TIET.get(sid, []) if b[0] == "img"]}
        if sid in SP_ANH_CHINH:
            d["main"] = list(SP_ANH_CHINH[sid])
        if sid in SP_VIDEO:
            d["videos"] = [list(v) for v in SP_VIDEO[sid]]
        if SP_SEO.get(sid, {}).get("anh_loai"):
            d["loai"] = SP_SEO[sid]["anh_loai"]
        m[sid] = d
    return json.dumps(m, ensure_ascii=False, sort_keys=True).replace("</", "<\\/")

ANH_THIEU = "chua-co-anh"  # ảnh thay thế khi sản phẩm chưa có ảnh, cùng tên với DEFAULT_IMG trong shop.js

def sp_anh_trang(p):
    """Ảnh của sản phẩm, ảnh đại diện đứng đầu: khai cho Google, sitemap và ảnh hiện khi gửi link. Không có ảnh soạn sẵn thì lấy ảnh chủ web đăng."""
    ds = [SP_ANH_CHINH[p["id"]][0]] if p["id"] in SP_ANH_CHINH else []
    return ds + [b[1] for b in SP_CHI_TIET.get(p["id"], []) if b[0] == "img"] or anh_sheet(p)

def ld_san_pham(p, mo_ta, anh, url):
    """Dữ liệu Product cho Google. Nhiều phân loại: ProductGroup, mỗi phân loại một giá và một địa chỉ mở thẳng (?loai=...), theo
    https://developers.google.com/search/docs/appearance/structured-data/product-variants
    Một loại, giá giảm theo số lượng: AggregateOffer (khoảng giá). Một giá: Offer. Giá liên hệ: Google không nhận sản phẩm thiếu giá nên không khai."""
    seo, bang = SEO[p["id"]], bang_gia(p)
    if not min(x[1] for x in bang): return []
    def offer(loai, den, **gia):
        return {"@type": loai, "priceCurrency": "VND", **gia, "availability": "https://schema.org/" + ("OutOfStock" if p.get("soldOut") else "InStock"),
                "url": den, "seller": {"@type": "Organization", "@id": ORG_ID, "name": SITE_NAME}}
    vs = [v for v in p["variants"] if v["tiers"]]
    # Hai phân loại bỏ dấu mà giống nhau thì không có địa chỉ ?loai= riêng, khai chung một khoảng giá
    nhieu = len(vs) > 1 and len({slug(v["name"]).replace("-", "") for v in vs} - {""}) == len(vs)
    o = {"@type": "ProductGroup" if nhieu else "Product", "@id": url + "#product", "name": seo["name"], "sku": p["id"], "description": mo_ta}
    if anh: o["image"] = [abs_img(i) for i in anh]
    if p["id"] in SP_SEO: o["brand"] = {"@type": "Brand", "name": SITE_NAME}  # hàng tự đăng: máy không biết có phải nông trại làm ra không nên không khai
    if seo["nhom"]: o["category"] = seo["nhom"]
    if nhieu:
        del o["sku"]
        loai_anh = seo.get("anh_loai", {})
        o.update(productGroupID=p["id"], url=url, variesBy=["https://schema.org/size"], hasVariant=[
            {"@type": "Product", "name": f'{seo["name"]}, {v["name"]}', "sku": f'{p["id"]}-{slug(v["name"])}', "size": v["name"],
             **({"image": abs_img(loai_anh.get(v["name"], anh[0]))} if anh else {}), "description": mo_ta,
             "offers": offer("Offer", f'{url}?loai={slug(v["name"])}', price=v["tiers"][0]["price"])} for v in vs])
    elif len(bang) > 1:
        gia = [x[1] for x in bang]
        o["offers"] = offer("AggregateOffer", url, lowPrice=min(gia), highPrice=max(gia), offerCount=len(gia))
    else:
        o["offers"] = offer("Offer", url, price=bang[0][1])
    return [o]

def build_san_pham():
    """Mỗi sản phẩm trong TRANG có trang tĩnh riêng, nội dung vẽ sẵn trong HTML để Google, Zalo, Facebook đọc được ngay.
    sp.html?id=...: khung dùng chung cho sản phẩm chưa có trang riêng (vừa đăng từ trang quản lý). Trang này không khai địa chỉ chính (canonical)
    trong HTML, shop.js tự ghi tiêu đề, mô tả, canonical và dữ liệu có cấu trúc của đúng sản phẩm đang xem."""
    DEPTH[0]=0
    # Link dạng ?id=<mã>: có trang riêng thì chuyển tới đó, trước khi trang kịp vẽ
    chuyen = lambda dk, den: f'<script{KY}>(function(){{var i=new URLSearchParams(location.search).get("id"),t={nhung(TRANG)};if({dk})location.replace(({den})+location.hash)}})()</script>\n'
    for p in SNAPSHOT:
        if p["id"] not in TRANG: continue
        seo, ten = SEO[p["id"]], TRANG[p["id"]]
        url, mo_ta, anh = SITE_URL + ten, dien_gia(seo["desc"], p, the=False), sp_anh_trang(p)
        khung_san_pham(ten, p, head(seo["title"], mo_ta, ten, img=abs_img(anh[0]) if anh else None, ben=seo.get("anh_ben") or anh[1:3], shop=True,
            ld=ld_san_pham(p, mo_ta, anh, url) + [breadcrumb_ld([("Trang chủ", SITE_URL), ("Đặt mua", SITE_URL + "dat-hang.html"), (seo["name"], url)])],
            them=chuyen(f'i&&i!=="{p["id"]}"', 't[i]||"sp.html"+location.search') if ten == "san-pham.html" else ""))  # link cũ san-pham.html?id=<sản phẩm khác>
    khung_san_pham("sp.html", None, head("Sản phẩm – " + SITE_NAME, f"Sản phẩm của {SITE_NAME}: hình ảnh, giá và đặt mua trực tuyến. Gọi {PHONE}.", "sp.html", shop=True, canon=False,
        them=chuyen('!i||t[i]', 'i?t[i]:"dat-hang.html"')))

def khung_san_pham(ten, p, s):
    sid = p["id"] if p else ""
    k = SP_KHUNG.get(sid, SP_KHUNG[""])
    dien = lambda t: dien_gia(t, p) if p else t
    nut = lambda x: f'\n  <div class="center"><a class="btn ghost dark" href="{x[0]}">{x[1]}</a></div>' if x else ""
    # Nền trắng và nền cát xen kẽ; phần đặt mua luôn nền cát
    nen_buoc, nen_hoi = ("sec", "sec alt") if "anh" in k or "hoi" not in k else ("sec alt", "sec")
    nen_khac = "sec alt" if "anh" in k else "sec"
    so = vi_sao = anh = hoi = ""
    if "so" in k:
        so = f"""
<section class="pd-stats">
 <div class="wrap stats-grid">
{chr(10).join(f'  <div class="stat"><b>{a}</b><span>{b}</span></div>' for a, b in k["so"])}
 </div>
</section>
"""
    if "vi_sao" in k:
        vi_sao = f"""
 <aside class="pd-why">
  <h3>{k["vi_sao"][0]}</h3>
  <ul class="checks">
{chr(10).join(f"   <li>{dien(x)}</li>" for x in k["vi_sao"][1])}
  </ul>{f"""
  <div class="warn">{k["luu_y"]}</div>""" if "luu_y" in k else ""}
 </aside>"""
    if "anh" in k:
        tieu_de, dan, ds, *xem = k["anh"]
        anh = f"""
<section class="sec alt">
 <div class="wrap">
  <div class="sec-head"><h2>{tieu_de}</h2><p>{dan}</p></div>
  <div class="gallery">{''.join(gitem(g) for g in GALLERY if g["id"] in ds)}</div>{nut(xem and xem[0])}
 </div>
</section>
"""
    if "hoi" in k:
        tieu_de, ds, *xem = k["hoi"]
        hoi = f"""
<section class="{nen_hoi}">
 <div class="wrap faq-wrap">
  <div class="sec-head"><h2>{tieu_de}</h2></div>
{chr(10).join(f"  <details><summary>{h}</summary><p>{dien(d)}</p></details>" for h, d in ds)}{nut(xem and xem[0])}
 </div>
</section>
"""
    s += nav(0, "dh")
    s += f"""<div class="pd-page" id="product" data-sp="{E(sid)}" data-tel="{PHONE_RAW}" data-phone="{PHONE}">
<section class="pd-top"><div class="wrap pd-main" id="pd-main"><!--ve:main-->
 <div class="pd-gallery"><div class="pd-main-img sk"></div></div>
 <div class="pd-info"><p class="pd-crumb">Đang tải sản phẩm…</p><div class="pd-skel"></div><div class="pd-skel s2"></div><div class="pd-skel s3"></div></div>
<!--/ve--></div></section>
{so}
<section class="sec"><div class="wrap pd-detail{"" if vi_sao else " mot-cot"}">
 <article class="pd-desc-box">
  <h2>Mô tả chi tiết</h2>
  <div id="pd-desc" class="pd-desc"><!--ve:desc--><!--/ve--></div>
  {sp_chi_tiet_html(p) if p else ""}
 </article>{vi_sao}
</div></section>
{anh}
<section class="{nen_buoc}">
 <div class="wrap">
  <div class="sec-head"><h2>Đặt online, tiện lợi và giao hàng nhanh</h2></div>
  <div class="steps4">
{chr(10).join(f"   <div><span>{i:02}</span><h3>{a}</h3><p>{b}</p></div>" for i, (a, b) in enumerate(k["buoc"], 1))}
  </div>
 </div>
</section>
{hoi}
<section class="sec od-sec" id="dat-hang-ngay" hidden>
 <div class="wrap">
  <div class="sec-head"><h2>Đặt mua ngay tại đây</h2><p>Chọn phân loại, số lượng và để lại thông tin. Nông trại sẽ gọi lại xác nhận đơn và phí giao hàng.</p></div>
  <div class="od-grid">
   <div class="od-prod cart"><!--ve:od--><!--/ve--></div>
   <form id="pd-order-form" class="order-form cart" novalidate>
    <h3>Thông tin nhận hàng</h3>
    <label>Họ và tên *<input name="name" required maxlength="80" autocomplete="name" placeholder="Nguyễn Văn A"></label>
    <label>Số điện thoại / Zalo *<input name="phone" required type="tel" inputmode="tel" maxlength="16" autocomplete="tel" placeholder="Ví dụ: 0912 345 678" aria-describedby="pd-phone-err"><small class="field-err" id="pd-phone-err" aria-live="polite"></small></label>
    <label>Địa chỉ nhận hàng *<textarea name="address" required maxlength="400" rows="3" autocomplete="off" placeholder="Số nhà/thôn, xã/phường, tỉnh/thành phố"></textarea><small class="field-tip">Gõ tên xã/phường hoặc tỉnh, hệ thống sẽ gợi ý để chọn nhanh (theo địa giới mới từ 1/7/2025, gõ tên cũ cũng được).</small></label>
    <label>Ghi chú (không bắt buộc)<textarea name="note" maxlength="500" rows="2" placeholder="{k.get("ghi_chu", "Ví dụ: thời gian muốn nhận hàng…")}"></textarea></label>
    <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
    <button class="btn" type="submit" disabled>Gửi đơn đặt hàng</button>
    <p class="form-hint"></p>
    <p class="order-msg" role="status" hidden></p>
    <p class="fine">Thông tin của bạn chỉ dùng để nông trại liên hệ giao hàng. Cần gấp? Gọi <a href="tel:{PHONE_RAW}">{PHONE}</a>.</p>
   </form>
  </div>
 </div>
</section>

<section class="{nen_khac}" id="pd-related" hidden>
 <div class="wrap"><h2 class="shop-h">Sản phẩm khác của nông trại</h2><div class="pgrid"><!--ve:rel--><!--/ve--></div></div>
</section>
</div>
<div class="pd-bar" id="pd-bar"></div>
<a class="cart-fab" id="cart-fab" href="dat-hang.html#gio-hang">🛒 Giỏ hàng <b>0</b></a>
<script src="assets/shop-config.js"></script>
<script src="assets/addr.js"></script>
<script{KY}>{du_lieu_shop(sid)}</script>
<script src="assets/demo.js"></script>
<script src="assets/shop.js"></script>
"""
    s += footer(0)
    open(OUT + "/" + ten, "w").write(s)

def sitemap_imgs(u):
    return "".join(f"<image:image><image:loc>{abs_img(i)}</image:loc></image:image>" for p in SNAPSHOT if TRANG.get(p["id"]) == u for i in sp_anh_trang(p))

TEP_QL = ("quan-ly.js", "quan-ly.css", "chinh-ta.js", "seo.js", "seo-bang.js", "soan.js", "tinh-trang.js", "nhap.js", "bai-viet.js", "video.js")  # nằm trong _src/quan-ly
TEP = ("app.js", "shop.js", "shop-config.js", "addr.js", "demo.js", "seo-chung.js") + TEP_QL

def build_misc():
    for f in TEP + ("vn-dia-chi.json",):
        shutil.copy(os.path.join(os.path.dirname(__file__), "quan-ly" if f in TEP_QL else "", f), OUT + "/assets/" + f)
    here = os.path.dirname(os.path.abspath(__file__))
    rd = lambda *a: open(os.path.join(here, *a), encoding="utf-8").read()
    open(OUT + "/assets/style.css", "w").write(rd("style.css") + (rd("golden-gate.css") if GG else rd("mam.css") if MAM else ""))
    if GG or MAM:
        open(OUT + "/assets/quan-ly.css", "a").write(rd("quan-ly", GIAO_DIEN + ".css"))
    for f in os.listdir(BRAND):
        shutil.copy(os.path.join(BRAND, f), OUT + "/assets/" + f)
    shutil.copytree(os.path.join(here, "fonts"), OUT + "/assets/fonts")
    open(OUT + "/assets/sp-trang.json", "w").write(nhung(TRANG) + "\n")
    # các bài đang có trên web, để trang quản lý biết bài nào đã lên (id, luc: bản lưu lần nào; ma: bài viết tay chưa sửa lần nào) và không đặt trùng tiêu đề, địa chỉ
    open(OUT + "/assets/bai-viet.json", "w").write("[" + ",\n".join(nhung({"diaChi": a["slug"], "tieuDe": a["title"], "tomTat": a["summary"], "nhom": a["cat"], "anh": anh_bai(a), **({"id": a["id"], "luc": a["luc"]} if "id" in a else {"ma": ma_bai_cu(a["slug"])})}) for a in BAI) + "]\n")
    # các bài viết tay mà chủ web chưa sửa, chưa ẩn lần nào: trang quản lý chỉ tải khi chủ web mở bài ra sửa hoặc ẩn. Bài đã ẩn thì chữ của nó không nằm lại đây
    open(OUT + "/assets/bai-cu.json", "w").write("[" + ",\n".join(nhung(bai_goc(a)) for a in BAI_CU if "id" not in a) + "]\n")
    # cho mục Video của trang quản lý: video nào đang có trên web, video nào đang chờ hỏi (máy chủ quản lý cũng đọc phần này để nhắn chủ web)
    web = [{**{k: v[k] for k in ("id", "t", "d", "nhom")}, **{"t": s["t"] for s in [_SOAN_TAY.get(v["id"])] if s}} for v in VIDEO] or [{"id": g["id"], "t": g["t"], "d": "", "nhom": nhom_cua(g)} for g in GALLERY]
    dong = lambda ds: "[" + ",\n".join(map(nhung, ds)) + "]"
    open(OUT + "/assets/video.json", "w").write(f'{{"web":{dong(web)},\n"cho":{dong(KHO_VIDEO["cho"])},\n"bo_qua":{dong(KHO_VIDEO["bo_qua"])},\n"cu":{dong(KHO_VIDEO["cu"])},\n"vuong":{nhung(KHO_VIDEO["vuong"])}}}\n')
    open(OUT + "/CNAME", "w").write(DOMAIN + "\n")
    open(OUT + "/.nojekyll", "w").write("")
    open(OUT + "/robots.txt", "w").write(f"User-agent: *\nAllow: /\nSitemap: https://{DOMAIN}/sitemap.xml\n")
    absol = lambda t: re.sub(r'(href|src)="(?!https?:|tel:|mailto:|/|#)(\./)?', r'\1="/', t)
    s = absol(head("Không tìm thấy trang – Nông Trại Hạnh Phúc", "Trang không tồn tại", "404.html", noindex=True))
    s += absol(nav(0))
    s += '<section class="page-hero" style="min-height:60vh"><div class="wrap"><h1>Ôi, không tìm thấy trang này 🎋</h1><p>Trang đã đổi địa chỉ, hoặc sản phẩm này nông trại đã ngừng bán.</p><p style="margin-top:1.4rem"><a class="btn" href="/dat-hang.html">Xem cửa hàng</a> <a class="btn ghost dark" href="/">Về trang chủ</a></p></div></section>'
    s += absol(footer(0))
    open(OUT + "/404.html", "w").write(s)

def build_quan_ly():
    """Trang quản lý sản phẩm cho chủ nông trại: không có trong menu, không cho Google lập chỉ mục."""
    t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "quan-ly", "quan-ly.html"), encoding="utf-8").read().replace("<script>", f"<script{KY}>")
    open(OUT + "/quan-ly.html", "w").write(t.replace("/*DATA*/", du_lieu_shop() + f"window.BAI_TU_LEN={nhung(BAI_VIET_TU_LEN)};window.VIDEO_NHOM={nhung([n[:3] for n in nhom_video.NHOM])};").replace("<!--PHONG-->\n", phong_links()))

def ve_san():
    """Chụp lại phần sản phẩm do shop.js vẽ và đặt vào HTML của san-pham.html, dat-hang.html: Google và khách thấy ngay tên, giá, ảnh,
    link sản phẩm mà không phải chờ chạy mã. Cùng một mã vẽ nên lúc trang chạy thật không bị nháy."""
    subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "tools", "ve_san.js"), OUT], check=True)

def build_sitemap():
    urls = ["", "dat-hang.html", *TRANG.values(), "thu-vien.html", "gioi-thieu.html", "lien-he.html", "kien-thuc/"] + [f"kien-thuc/{a['slug']}.html" for a in BAI]
    def dong(u):
        t = open(OUT + "/" + (u + "index.html" if u == "" or u.endswith("/") else u), encoding="utf-8").read()
        return f"<url><loc>{SITE_URL}{u}</loc><lastmod>{ngay.cap_nhat('trang /' + u, ngay.noi_dung(t))}</lastmod>{sitemap_imgs(u)}</url>\n"
    open(OUT + "/sitemap.xml", "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + "".join(map(dong, urls)) + "</urlset>\n")

build_index(); build_articles(); build_gallery(); build_gioi_thieu(); build_lien_he(); build_shop(); build_san_pham(); build_bai_moi(); build_quan_ly(); build_misc()

def cache_bust():
    """Thêm ?v=<mã nội dung> vào CSS/JS để trình duyệt lấy bản mới ngay sau mỗi lần cập nhật."""
    ver = {}
    for f in ("style.css",) + TEP:
        ver[f] = hashlib.md5(open(os.path.join(OUT, "assets", f), "rb").read()).hexdigest()[:8]
    pat = re.compile(r'(assets/(' + "|".join(map(re.escape, ver)) + r'))"')
    for root, _, files in os.walk(OUT):
        for fn in files:
            if fn.endswith(".html"):
                fp = os.path.join(root, fn); t = open(fp).read()
                t2 = pat.sub(lambda m: f'{m.group(1)}?v={ver[m.group(2)]}"', t)
                if t2 != t: open(fp, "w").write(t2)

def bo_link_het():
    """Chủ web ẩn một sản phẩm hoặc một bài viết tay thì trang của nó không còn. Link tới trang đó trong bài viết và các trang khác thành chữ thường,
    khách không bấm vào trang trống. Vì vậy câu có link tới sản phẩm hay bài viết phải đọc xuôi cả khi mất link."""
    het = "|".join(re.escape(t) for t in [t for ma, t in SP_TRANG.items() if ma not in TRANG] + [f"kien-thuc/{a['slug']}.html" for a in ARTICLES if not co_bai(a["slug"])])
    if not het: return
    for root, _, files in os.walk(OUT):
        for fn in files:
            if not fn.endswith(".html"): continue
            fp = os.path.join(root, fn); t = open(fp, encoding="utf-8").read()
            open(fp, "w", encoding="utf-8").write(re.sub(rf'<a href="(?:\.\./)?(?:{het})">(.*?)</a>', r"\1", t))

KHOANG_SO = re.compile(r"\d[\d.,]*(?:\s?–\s?\d[\d.,]*(?: (?:ngày|tháng|năm|giờ|phút|lần|cm|m|mét|kg|tấn|cây)\b)?|-\d[\d.,]* (?:ngày|tháng|năm|giờ|phút|lần|cm|m|mét|kg|tấn|cây)\b)")
def giu_so():
    """Khoảng số và đơn vị ("3–7 ngày", "1–1,5 m") luôn nằm cùng một dòng, không bị tách khi màn hình hẹp.
    Chữ do shop.js vẽ có giuSo() cùng quy tắc."""
    for root, _, files in os.walk(OUT):
        for fn in files:
            if not fn.endswith(".html") or fn == "quan-ly.html": continue
            fp = os.path.join(root, fn); t = open(fp, encoding="utf-8").read(); k = t.find("<body")
            if k < 0: continue
            manh = re.split(r"(<(?:script|style|svg|textarea|select)\b.*?</(?:script|style|svg|textarea|select)>|<[^>]+>)", t[k:], flags=re.S)
            manh[::2] = [KHOANG_SO.sub(r'<span class="nb">\g<0></span>', x) for x in manh[::2]]  # chỉ sửa chữ, không đụng tới thẻ
            open(fp, "w", encoding="utf-8").write(t[:k] + "".join(manh))

def chan_ma_la():
    """Dặn trình duyệt chỉ chạy mã của chính web (assets/*.js và các đoạn mã ngắn do tệp này viết, nhận theo mã băm): Content-Security-Policy.
    Chữ khách và chủ web gõ đã được lọc, đây là lớp khóa thứ hai: nhỡ mã lạ lọt được vào trang thì cũng không chạy, không lấy được phiên đăng nhập trang quản lý.
    GitHub Pages không cho đặt header nên đặt bằng thẻ meta. Web dùng thêm dịch vụ ngoài thì thêm địa chỉ vào đây; mã viết thẳng trong thẻ (onclick="...") sẽ không chạy."""
    for root, _, files in os.walk(OUT):
        for fn in files:
            if not fn.endswith(".html"): continue
            fp = os.path.join(root, fn); t = open(fp, encoding="utf-8").read(); dau = '<meta charset="utf-8">\n'
            if dau not in t: continue  # tệp xác minh của Google không phải trang web
            ma = {x: KY in the for the, x in re.findall(r"<script\b([^>]*)>(.*?)</script>", t, flags=re.S | re.I) if " src=" not in the and "ld+json" not in the}
            if not all(ma.values()): raise SystemExit(f"{fn} có đoạn mã không phải của web, dừng: {[x[:200] for x in ma if not ma[x]]}")
            t = t.replace(KY, "")
            bam = "".join(f" 'sha256-{base64.b64encode(hashlib.sha256(x.encode()).digest()).decode()}'" for x in ma)
            goi = " https://api.github.com" if fn == "quan-ly.html" else ""  # dòng báo tình trạng máy tự cập nhật
            luat = (f"default-src 'self'; script-src 'self'{bam}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; "
                    f"connect-src 'self' https://script.google.com https://script.googleusercontent.com{goi}; "
                    "frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'self'")
            open(fp, "w", encoding="utf-8").write(t.replace(dau, f'{dau}<meta http-equiv="Content-Security-Policy" content="{luat}">\n', 1))
cache_bust(); bo_link_het(); giu_so(); ve_san(); chan_ma_la(); build_sitemap(); don_anh_chia_se()
if GIAO_DIEN == "2026": ngay.luu()  # dựng thử giao diện khác thì không ghi ngày
print("built", OUT, len(BAI), "articles", len(GALLERY), "gallery")
