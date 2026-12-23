# -*- coding: utf-8 -*-
"""Nguồn bài viết: đọc các bài đang cho hiện trong mục Bài viết của trang quản lý (link /exec?bai=1 công khai, chỉ đọc) rồi ghi
- _src/bai_viet.json: các bài để build.py dựng trang ("bai", mới nhất đứng đầu, cùng kiểu với ARTICLES trong content.py) và tên ảnh đã chép về web ("anh"),
- assets/img: ảnh trong bài, ảnh bìa, ảnh bìa video.
Bài bị ẩn hoặc xóa thì trang của nó không còn, hiện lại thì trang trở lại đúng địa chỉ cũ.
Một bài có gì chưa ổn (ảnh chưa chép được, thiếu nội dung) thì chỉ bài đó giữ bản đang có trên web, các bài khác và sản phẩm vẫn lên bình thường.
Chủ web chưa cho bài viết tự lên web (BAI_VIET_TU_LEN trong content.py) thì phải có DUA_BAI_VIET=true mới đọc.
Chạy tay: DUA_BAI_VIET=true python3 _src/nguon/bai_viet.py"""
import datetime, html, json, os, re, sys, time, unicodedata
from html.parser import HTMLParser
from chung import SRC, de_nguyen, doc_json, ghi, khoa_anh, link_quan_ly, loi_nguon, ma_video, slug, tai_json
sys.path.insert(0, SRC)
from content import ARTICLES, BAI_VIET_TU_LEN

VN = datetime.timezone(datetime.timedelta(hours=7))
CHO_ANH = 3600   # giây. Bài vừa lưu mà ảnh chưa chép được thì chờ các lượt sau; quá lâu thì đăng bài, bỏ ảnh hỏng
TOI_DA = 300     # giây. Lượt này đã chép ảnh lâu thế thì các bài mới còn lại để lượt sau, khỏi quá giờ rồi mất hết
BAT_DAU = time.time()

class ChuaDuoc(Exception):
    """Bài này để lượt sau."""

# ---------------- Nội dung bài ----------------
class Doc(HTMLParser):
    """HTML của bài -> danh sách đoạn {the, luuY, manh: [[chữ, đậm, link]]} hoặc {the: "figure", src, alt}. Khung soạn (quan-ly/soan.js) chỉ tạo ra
    các thẻ dưới đây; thứ khác là do sửa tay trong Sheet thì bỏ thẻ, giữ chữ. Nhờ vậy không có mã lạ nào lên được web."""
    BO = {"script", "style", "iframe", "object", "template", "noscript", "svg", "math", "title", "textarea", "select", "button", "figcaption"}
    TIEU_DE = {"h1": "h2", "h2": "h2", "h3": "h3", "h4": "h3", "h5": "h3", "h6": "h3"}
    DOAN = {"p", "div", "section", "article", "blockquote", "pre", "tr", "table", "figure"}

    def __init__(s, chu):
        super().__init__(convert_charrefs=True)
        s.ds, s.bo, s.ks = "", "", []
        s.mo("p"); s.feed(chu); s.close()
        s.ks = [k for k in s.ks if k["the"] == "figure" or gon(k)]
    def mo(s, the, luu_y=False):
        s.ks.append({"the": the, "luuY": luu_y, "manh": []}); s.dam, s.link = 0, ""
    def handle_starttag(s, t, thuoc):
        d = {k: v or "" for k, v in thuoc}
        if s.bo and not (s.bo == "figcaption" and (t in s.DOAN or t in s.TIEU_DE or t in ("ul", "ol", "li"))): return
        s.bo = t if t in s.BO else ""
        if t in s.TIEU_DE: s.mo(s.TIEU_DE[t])
        elif t in ("ul", "ol"): s.ds = t
        elif t == "li": s.mo(s.ds or "ul")
        elif t in s.DOAN and not s.ds: s.mo("p", "note" in d.get("class", "").split())
        elif t == "br" or t in s.DOAN: s.ks[-1]["manh"].append(["\n", s.dam > 0, s.link])
        elif t in ("td", "th"): s.handle_data(" ")
        elif t == "img": s.ks.append({"the": "figure", "src": d.get("src", "").strip(), "alt": mot_dong(d.get("alt"))}); s.mo("p")
        elif t in ("strong", "b"): s.dam += 1
        elif t == "a": s.link = link_sach(d.get("href", ""))
    def handle_endtag(s, t):
        if s.bo: s.bo = "" if t == s.bo else s.bo; return
        if t in ("ul", "ol"): s.ds = ""; s.mo("p")
        elif t in s.TIEU_DE or t == "li" or t in s.DOAN and not s.ds: s.mo("p")
        elif t in ("strong", "b"): s.dam = max(0, s.dam - 1)
        elif t == "a": s.link = ""
    def handle_data(s, chu):
        if not s.bo: s.ks[-1]["manh"].append([re.sub(r"\s", " ", chu), s.dam > 0, s.link])

def khoa(link):
    """Mã tệp Google Drive của ảnh. Ảnh ở nơi khác thì bỏ, giống khung soạn."""
    k = khoa_anh(link)
    return "" if "/" in k else k

def mot_dong(t):
    return " ".join(unicodedata.normalize("NFC", str(t or "")).split())

def link_sach(u):
    u = u.strip()
    if re.match(r"tel:", u, re.I): return "tel:" + re.sub(r"[^\d+]", "", u)
    return u if re.fullmatch(r"""(?:https?://|mailto:)[^\s"<>]+""", u, re.I) else ""

def gon(k):
    """Bỏ khoảng trắng thừa, nối các mảnh cùng kiểu. Trả False nếu không còn chữ nào."""
    ra = []
    for chu, dam, link in k["manh"]:
        chu = re.sub(r" ?\n[\n ]*", "\n", re.sub(r"[^\S\n]+", " ", re.sub("[\u0000-\u0009\u000b-\u001f\u00ad\u200b\u200c\u2060\ufeff]", "", unicodedata.normalize("NFC", chu))))
        dam = dam and k["the"] not in ("h2", "h3")
        if not ra or ra[-1][0].endswith("\n"): chu = chu.lstrip(" \n")
        elif ra[-1][0].endswith(" "):
            if chu.startswith("\n"): ra[-1][0] = ra[-1][0][:-1]
            else: chu = chu.lstrip(" ")
        if not chu: continue
        if ra and ra[-1][1:] == [dam, link]: ra[-1][0] += chu
        else: ra.append([chu, dam, link])
    while ra:
        ra[-1][0] = ra[-1][0].rstrip(" \n")
        if ra[-1][0]: break
        ra.pop()
    k["manh"] = ra
    return bool(ra)

def viet(ks, ten_anh):
    """Danh sách đoạn -> HTML sạch. Ảnh ghi bằng tên trong assets/img (ten_anh: khóa -> tên), ảnh chưa có tên thì bỏ. build.py lo cỡ ảnh, link trong web."""
    ra, ds, so = [], "", 0  # so: đã đánh số tới mấy. Giữa hai bước chỉ có ảnh thì đánh số tiếp
    for k in ks:
        if k["the"] == "figure" and not ten_anh.get(khoa(k["src"])): continue
        la = k["the"] if k["the"] in ("ul", "ol") else ""
        if la != "ol" and k["the"] != "figure": so = 0
        if la != ds:
            if ds: ra.append(f"</{ds}>")
            if la: ra.append(f'<{la} start="{so + 1}">' if la == "ol" and so else f"<{la}>")
            ds = la
        if la == "ol": so += 1
        if k["the"] == "figure":
            chu = html.escape(k["alt"])
            ra.append(f'<figure><img src="{ten_anh[khoa(k["src"])]}" alt="{chu}">' + (f"<figcaption>{chu}</figcaption>" if chu else "") + "</figure>")
            continue
        chu, link = "", ""
        for t, dam, a in k["manh"]:
            if a != link: chu += ("</a>" if link else "") + (f'<a href="{html.escape(a)}">' if a else ""); link = a
            t = html.escape(t).replace("\n", "<br>")
            chu += f"<strong>{t}</strong>" if dam else t
        the = "li" if la else k["the"]; lop = ' class="note"' if k["luuY"] and the == "p" else ""
        ra.append(f'<{the}{lop}>{chu}{"</a>" if link else ""}</{the}>')
    return "".join(ra) + (f"</{ds}>" if ds else "")

# ---------------- Một bài ----------------
def tai_ds(dang_co):
    """Các bài đang cho hiện. None: máy chủ quản lý là bản cũ, chưa có phần bài viết."""
    try: d = tai_json(link_quan_ly() + "?bai=1", 20_000_000)
    except (OSError, ValueError) as e: loi_nguon(f"không đọc được bài viết: {e}")
    if not isinstance(d, dict) or not d.get("ok"): loi_nguon("máy chủ báo lỗi khi đọc bài viết")
    if "posts" not in d: return None
    if not isinstance(d["posts"], list) or not all(isinstance(p, dict) for p in d["posts"]): loi_nguon("danh sách bài viết có dữ liệu lạ")
    if dang_co and not d.get("tong"): loi_nguon("bảng bài viết trống trơn, trong khi web đang có bài")  # chủ web ẩn hết bài thì "tong" vẫn khác 0
    return d["posts"]

def gio(ms):
    return datetime.datetime.fromtimestamp(ms / 1000, VN).isoformat(timespec="seconds")

def mot_bai(p, cu, da_dung, ten, moi_chep):
    """Một bài trong danh sách -> một mục như trong ARTICLES, thêm id, bia (tên ảnh bìa chủ web chọn), dang (lúc đăng), luc (lần lưu cuối, trang quản lý so
    để biết bản mới đã lên web chưa). ten: mã ảnh -> tên trên web, chép thêm ảnh nào thì ghi vào đó và vào moi_chep."""
    tieu_de, nhom, tom_tat, dia_chi = (mot_dong(p.get(k)) for k in ("tieuDe", "nhom", "tomTat", "diaChi")); luc = int(p.get("capNhat") or 0)
    if dia_chi in da_dung: raise ChuaDuoc(f"địa chỉ {dia_chi} đã có bài khác dùng")
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", dia_chi) or dia_chi == "index": raise ChuaDuoc(f"địa chỉ trang lạ {dia_chi!r}")
    ks = Doc(str(p.get("html") or "")).ks
    if len(tieu_de) < 2 or not nhom or len(tom_tat) < 50 or not any(k["the"] != "figure" for k in ks): raise ChuaDuoc("thiếu tiêu đề, nhóm, tóm tắt hoặc nội dung")
    if luc != cu.get("luc") and time.time() - BAT_DAU > TOI_DA: raise ChuaDuoc("lượt này đã chép nhiều ảnh")
    bia, video, vua_luu = khoa(mot_dong(p.get("bia"))), ma_video(str(p.get("video") or "")), time.time() - luc / 1000 < CHO_ANH
    # tên ảnh theo lời mô tả hoặc địa chỉ bài, giữ nguyên dù sau này đổi lời mô tả
    for k, mo_ta in [(bia, "")] + [(khoa(x["src"]), x["alt"]) for x in ks if x["the"] == "figure"]:
        if not k: continue
        import anh as A  # chỉ cần Pillow khi có ảnh
        t = ten.get(k) or A.dat_ten(slug(mo_ta)[:60].strip("-") or dia_chi, "bài " + k)
        try:
            if not A.co_san(t): A.chep(k, t); moi_chep.add(t)
            ten[k] = t
        except Exception as e:
            print(f"Chưa chép được ảnh {k} của bài {dia_chi}: {e}"); ten.pop(k, None)
            if vua_luu: raise ChuaDuoc("chờ ảnh")
    if video:
        import anh as A
        try: A.bia_video(video)
        except Exception as e:
            print(f"Chưa có ảnh bìa video {video} của bài {dia_chi}: {e}")
            if vua_luu and not bia: raise ChuaDuoc("chờ ảnh bìa video")
    return {"id": mot_dong(p["id"]), "slug": dia_chi, "title": tieu_de, "cat": nhom, "summary": tom_tat, "videos": [video] if video else [], "bia": ten.get(bia, ""),
            "body": viet(ks, ten), "dang": gio(p["dang"]) if p.get("dang") else cu.get("dang") or gio(time.time() * 1000), "luc": luc}

def ke(cu, moi):
    """Kể thay đổi bằng lời, thành ghi chú trong lịch sử của web."""
    a, b = ({x["id"]: x for x in ds} for ds in (cu, moi))
    for ma, x in b.items():
        ten, bo_luc = f'{x["title"]} (kien-thuc/{x["slug"]}.html)', lambda v: {k: v[k] for k in v if k != "luc"}
        if ma not in a: print("* Đăng bài viết", ten)
        elif a[ma] != x: print("* Sửa bài viết" if bo_luc(a[ma]) != bo_luc(x) else "* Lưu lại, không đổi chữ nào, bài viết", ten)
    for ma in a.keys() - b.keys(): print("* Gỡ bài viết:", a[ma]["title"])

def main():
    if not BAI_VIET_TU_LEN and os.environ.get("DUA_BAI_VIET") != "true": return print("Chủ web chưa cho bài viết tự lên web, bỏ qua")
    kho = doc_json("bai_viet.json", {"bai": [], "anh": {}}); cu = kho["bai"]
    ds = tai_ds(cu)
    if ds is None: return print("Máy chủ quản lý chưa có phần bài viết")
    truoc, da_dung, ten, moi_chep, moi, giu = {b["id"]: b for b in cu}, {a["slug"] for a in ARTICLES}, dict(kho["anh"]), set(), [], de_nguyen()
    for p in ds:
        ma = mot_dong(p.get("id"))
        if not ma or ma in {b["id"] for b in moi}: print("Bỏ qua một dòng không có mã hoặc trùng mã:", mot_dong(p.get("tieuDe"))); continue
        try:
            if ma in giu: raise ChuaDuoc("chưa đạt bài kiểm tra")
            b = mot_bai(p, truoc.get(ma, {}), da_dung, ten, moi_chep)
        except Exception as e:  # dữ liệu lạ kiểu gì cũng chỉ bài này phải chờ
            b = truoc.get(ma) if truoc.get(ma, {}).get("slug") not in da_dung else None
            print(f"Bài {ma} {mot_dong(p.get('tieuDe'))!r}: {e}.", "Giữ bản đang có trên web" if b else "Chưa lên web", "và thử lại ở lượt sau")
        if b: moi.append(b); da_dung.add(b["slug"])
    moi += [b for ma, b in truoc.items() if ma in giu - {mot_dong(p.get("id")) for p in ds} and b["slug"] not in da_dung]
    moi.sort(key=lambda b: b["dang"], reverse=True)
    dung = {b["bia"] for b in moi} | set(re.findall(r'<img src="([^"]+)"', "".join(b["body"] for b in moi)))  # tính cả ảnh của bản cũ đang giữ lại
    anh = {k: t for k, t in ten.items() if t in dung}
    for t in (set(kho["anh"].values()) | moi_chep) - dung:
        import anh as A
        A.xoa(t)
    if moi == cu and anh == kho["anh"]: return print("Bài viết không đổi")
    ke(cu, moi)
    ghi("bai_viet.json", json.dumps({"bai": moi, "anh": anh}, ensure_ascii=False, indent=1) + "\n")

if __name__ == "__main__": main()
