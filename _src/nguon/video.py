# -*- coding: utf-8 -*-
"""Lấy video mới trên kênh YouTube của nông trại, xếp đúng nhóm rồi ghi vào _src/video.json, ảnh bìa vào assets/img.

Nhóm của video là danh sách phát Ngài đã chọn khi đăng (bảng nối ở _src/nhom_video.py). Máy không đoán.

Chỉ đưa lên web video mà khách xem được ngay: của đúng kênh mình, công khai, cho nhúng, không giới hạn tuổi, không phải buổi phát
trực tiếp, không phải video đang dành cho hội viên. Video cho hội viên xem trước sẽ tự lên web khi Ngài mở công khai.

Đọc lỗi, rỗng, thiếu hay sai dạng: thoát mã khác 0 và không ghi gì, web giữ nguyên. Không có gì mới: không đụng tệp nào.

Chạy: python3 _src/nguon/video.py            (đọc link /exec trong NGUON)
      python3 _src/nguon/video.py --cho-xoa  (Ngài cố ý bỏ nhiều video cùng lúc và muốn gỡ ngay, không chờ một ngày)
Có video mới thì cần gói đọc ảnh: pip install --no-deps -r _src/nguon/requirements.txt (Python 3.12)."""
import datetime, json, os, re, sys, time, unicodedata, urllib.request

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [GOC, os.path.join(GOC, "nguon")]
import nhom_video

# Link /exec của dự án Apps Script "Đọc kênh YouTube" (_src/nguon/youtube). Link này chỉ trả về thông tin công khai của kênh.
NGUON = os.environ.get("VIDEO_NGUON", "")
TEP = os.path.join(GOC, "video.json")
ANH = os.path.join(GOC, "..", "assets", "img")
CHO_BO = datetime.timedelta(minutes=15)      # video không còn thấy trong danh sách phải vắng ít nhất chừng này mới gỡ khỏi web,
CHO_BO_NHIEU = datetime.timedelta(days=1)    # còn nhiều video cùng vắng một lúc thì chờ một ngày, phòng khi YouTube trả thiếu
GHI_CHU = "Tệp do _src/nguon/video.py tự ghi từ kênh YouTube, đừng sửa tay. Đổi tên, đổi nhóm, gỡ video: làm trên YouTube."
MA = re.compile(r"[\w-]{11}\Z", re.A)


class LoiNguon(Exception):
    """Không đọc được đầy đủ từ YouTube: giữ nguyên web."""


def doc(nguon, lan=3):
    for i in range(lan):
        try:
            with urllib.request.urlopen(urllib.request.Request(nguon, headers={"User-Agent": "Mozilla/5.0"}), timeout=90) as r:
                d = json.loads(r.read().decode("utf-8"))
            if isinstance(d, dict) and d.get("ok") is True: return d
            loi = "YouTube báo: " + str(d.get("loi") if isinstance(d, dict) else d)[:200]
        except (OSError, ValueError) as e:
            loi = f"{type(e).__name__}: {e}"
        if i + 1 < lan: time.sleep(5 * (i + 1))
    raise LoiNguon(loi)


def soat(d, nhom):
    """Dữ liệu phải đủ và đúng dạng. Thiếu một danh sách phát cũng coi là lỗi, vì gỡ nhầm cả một nhóm video là chuyện lớn."""
    if not isinstance(d, dict) or d.get("ok") is not True: raise LoiNguon("dữ liệu không phải bản đọc thành công")
    if d.get("kenh") != nhom_video.KENH: raise LoiNguon(f"dữ liệu của kênh khác: {d.get('kenh')}")
    if not isinstance(d.get("tong"), int) or d["tong"] < 1: raise LoiNguon("không thấy video nào trên kênh")
    if not isinstance(d.get("nhom"), list) or not isinstance(d.get("video"), dict): raise LoiNguon("thiếu danh sách nhóm hoặc danh sách video")
    co = {}
    for n in d["nhom"]:
        if not isinstance(n, dict) or not isinstance(n.get("video"), list) or not all(isinstance(v, str) and MA.match(v) for v in n["video"]):
            raise LoiNguon("danh sách phát sai dạng")
        co[n.get("id")] = n["video"]
    thieu = [n[3] for n in nhom if n[4] not in co]
    if thieu: raise LoiNguon("YouTube không trả về danh sách phát: " + ", ".join(thieu))
    for k, v in d["video"].items():
        if not MA.match(k) or not isinstance(v, dict) or not all(isinstance(v.get(x), t) for x, t in
                (("ten", str), ("dang", str), ("kenh", str), ("trangThai", str), ("nhung", bool), ("congKhai", bool), ("hoiVien", bool))):
            raise LoiNguon(f"thông tin video {k} sai dạng")
    return co


def vi_sao_chua(v):
    """Lý do khách chưa xem được video này trên web. None: xem được."""
    if v["kenh"] != nhom_video.KENH: return "của kênh khác"
    if v["hoiVien"]: return "đang dành cho hội viên"
    if v["trangThai"] != "public": return "chưa công khai"
    if v.get("trucTiep", "none") != "none": return "đang hoặc sắp phát trực tiếp"
    if v.get("taiLen", "processed") != "processed": return "YouTube đang xử lý"
    if v.get("tuoi"): return "giới hạn tuổi"
    if not v["nhung"]: return "không cho xem ở trang khác"
    if not v["congKhai"]: return "chưa có trong danh sách video công khai của kênh"
    return None


def ten_gon(t):
    """Tên video đúng lời Ngài đặt, chỉ bỏ hashtag, số điện thoại và tên kênh ở cuối. Tên viết HOA HẾT thì đưa về kiểu Viết Hoa Đầu Mỗi Chữ."""
    t = re.sub(r"\s+", " ", unicodedata.normalize("NFC", t)).strip()
    goc = t
    t = re.sub(r"#[^\s#]+", " ", t).replace("#", " ")
    t = re.sub(r"\(?\b0\d{2,3}[ .]?\d{3}[ .]?\d{3,4}\b\)?", " ", t)
    doan = [x.strip(" -–|·,") for x in t.split("|")]
    doan = [x for x in doan if x and x.casefold() not in ("nông trại hạnh phúc", "nong trai hanh phuc")]
    t = " | ".join(doan)
    t = re.sub(r"[\s–-]*\bnông trại hạnh phúc$", "", t, flags=re.I).strip() or t
    t = re.sub(r"\s+([?!.,:;…])", r"\1", re.sub(r"\s+", " ", t))
    t = re.sub(r"([?!])\1+", r"\1", t).strip(" -–|·,")
    chu = [c for c in t if c.isalpha()]
    if chu and sum(c.isupper() for c in chu) > .7 * len(chu):
        t = " ".join(w if w in GIU_HOA else w[:1] + w[1:].lower() if w[:1].isalpha() else w[:1] + w[1:2] + w[2:].lower() for w in t.split(" "))
    return t or goc

GIU_HOA = {"TP.HCM", "HCM", "TV", "VTV", "USA", "VN", "NPK", "TQ01", "2N", "OK"}


def giay(s):
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", s or "")
    return sum(int(x or 0) * k for x, k in zip(m.groups(), (86400, 3600, 60, 1))) if m else 0


def tinh(d, nhom, cu, bay_gio, cho_xoa=False):
    """(danh sách video mới, việc cần báo). cu: danh sách đang có trong video.json."""
    co, bao = soat(d, nhom), []
    thuoc = {}
    for n in nhom:
        for v in co[n[4]]: thuoc.setdefault(v, []).append(n[0])
    cu = {v["id"]: v for v in cu}
    moi = {}
    for ma, ds in thuoc.items():
        v = d["video"].get(ma)
        if v is None: continue                      # video đã xóa hoặc không công khai
        ly_do = vi_sao_chua(v)
        if ly_do:
            bao.append(f"Chưa lên web: {ten_gon(v['ten'])} ({ly_do})")
            continue
        o = {"id": ma, "t": ten_gon(v["ten"]), "d": v["dang"], "nhom": ds, "giay": giay(v.get("dai"))}
        if cu.get(ma): o.update({k: cu[ma][k] for k in ("short", "khung") if k in cu[ma]})
        elif v.get("cao") and v.get("rong"): o["doc"] = v["cao"] > v["rong"]
        moi[ma] = o
    vang = [m for m in cu if m not in moi]
    nhieu = len(vang) > max(3, .3 * len(cu))
    for m in vang:
        noi_ro = m in d["video"] and m in thuoc     # YouTube nói rõ khách không xem được nữa: gỡ ngay
        tu = cu[m].get("vang")
        if cho_xoa or (noi_ro and not nhieu) or (tu and bay_gio - datetime.datetime.fromisoformat(tu) >= (CHO_BO_NHIEU if nhieu else CHO_BO)):
            bao.append(f"Gỡ khỏi web: {cu[m]['t']}")
        else:
            moi[m] = dict(cu[m], vang=tu or bay_gio.isoformat(timespec="seconds"))
            bao.append(f"Không còn thấy trên kênh, chờ {'một ngày' if nhieu else 'ít phút'} cho chắc rồi mới gỡ: {cu[m]['t']}")
    bao += [f"Danh sách phát chưa nối với nhóm nào trên web: {n.get('ten')}" for n in d["nhom"] if n.get("id") not in {x[4] for x in nhom}]
    for m in d.get("moi", []):
        v = d["video"].get(m)
        if v and m not in thuoc and vi_sao_chua(v) is None: bao.append(f"Chưa chọn nhóm: {ten_gon(v['ten'])}")
    return sorted(moi.values(), key=lambda v: (v["d"], v["id"]), reverse=True), bao


def them_anh(ds, bay_gio, anh=ANH, lam=None):
    """Làm ảnh bìa cho video chưa có ảnh. Chưa làm được (YouTube chưa tạo xong khung hình, mạng lỗi) thì video đó để lượt sau,
    các video khác vẫn lên. Quá một ngày mà YouTube vẫn chưa có khung hình đẹp thì dùng tạm khung đang có."""
    from PIL import Image
    ra, bao, da_co = [], [], None
    for v in ds:
        doc_, f = v.pop("doc", None), os.path.join(anh, v["id"] + ".webp")
        if not os.path.exists(f):
            import anh_bia
            if da_co is None: da_co = anh_bia.van_tay_san_co(anh) + [anh_bia.so_van_tay(x["khung"]) for x in ds if x.get("khung")]
            moi = bay_gio - datetime.datetime.fromisoformat(v["d"].replace("Z", "+00:00")) < datetime.timedelta(days=1)
            try:
                im, v["khung"], chu = (lam or anh_bia.lam)(v["id"], doc_, da_co, moi)
            except (LookupError, anh_bia.LoiTai) as e:
                bao.append(f"Chờ ảnh: {v['t']} ({e})")
                continue
            anh_bia.luu(im, v["id"], anh)
            da_co += [anh_bia.van_tay(im), anh_bia.so_van_tay(v["khung"])]
            if chu: bao.append(f"Ảnh bìa còn dính chữ: {v['t']}")
        with Image.open(f) as im: v["short"] = im.height > im.width
        ra.append(v)
    return ra, bao


def dong_bo(d, nhom, tep=TEP, anh=ANH, lam=None, bay_gio=None, cho_xoa=False):
    """Trả về (có đổi gì không, việc cần báo)."""
    bay_gio = bay_gio or datetime.datetime.now(datetime.timezone.utc)
    cu = json.load(open(tep, encoding="utf-8"))["video"] if os.path.exists(tep) else []
    moi, bao = tinh(d, nhom, cu, bay_gio, cho_xoa)
    moi, cho = them_anh(moi, bay_gio, anh, lam)
    da = {v["id"] for v in cu}
    bao = [f"Lên web: {v['t']} ({', '.join(nhom_video.TEN.get(n, n) for n in v['nhom'])})" for v in moi if v["id"] not in da] + bao + cho
    if moi == cu: return False, bao
    chu = json.dumps({"ghi_chu": GHI_CHU, "video": moi}, ensure_ascii=False, indent=1) + "\n"
    with open(tep + ".tam", "w", encoding="utf-8") as f: f.write(chu)
    os.replace(tep + ".tam", tep)
    return True, bao


def chinh():
    nhom = [n for n in nhom_video.NHOM if n[4]]
    if not NGUON or not nhom:
        print("Chưa nối kênh YouTube: thiếu link /exec hoặc mã danh sách phát. Không làm gì.")
        return
    try:
        doi, bao = dong_bo(doc(NGUON), nhom, cho_xoa="--cho-xoa" in sys.argv)
    except LoiNguon as e:
        print("LỖI, web giữ nguyên:", e)
        sys.exit(1)
    print("\n".join(bao + ["Có thay đổi, cần dựng lại web" if doi else "Không có gì mới"]))


if __name__ == "__main__":
    chinh()
