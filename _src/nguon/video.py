# -*- coding: utf-8 -*-
"""Nguồn video: lấy video trên kênh YouTube của nông trại, xếp đúng nhóm rồi ghi
- _src/video.json: tên, nhóm, ngày đăng của từng video trên web,
- assets/img: ảnh bìa (anh.bia_video).

Video đăng sau TU_NGAY: máy tự nhận ra từ tên video có hợp với web không, thuộc nhóm nào (chu_de.py). Không hợp hoặc không chắc thì không
đưa lên. Ngài cho video vào danh sách phát của một nhóm thì theo danh sách đó; cho vào "Không lên web" thì gỡ ngay (bảng nối ở _src/nhom_video.py).
Video cũ hơn chỉ lên web khi nằm trong danh sách phát của nhóm, hoặc có trong thư viện soạn tay (content.GALLERY).

Chỉ đưa lên web video mà khách xem được ngay: của đúng kênh mình, công khai, cho nhúng, không giới hạn tuổi, không phải buổi phát
trực tiếp, không phải video đang dành cho hội viên. Video cho hội viên xem trước sẽ tự lên web khi Ngài mở công khai.

Chạy tay: python3 _src/nguon/video.py
          python3 _src/nguon/video.py --cho-xoa  (Ngài cố ý bỏ nhiều video cùng lúc và muốn gỡ ngay, không chờ một ngày)"""
import datetime, json, os, re, sys, unicodedata
from PIL import Image
from chung import SRC, loi_nguon, tai
sys.path.insert(0, SRC)
import anh, chu_de, nhom_video
from content import GALLERY

# Link /exec của dự án Apps Script "Đọc kênh YouTube" (nguon/youtube). Link này chỉ trả về thông tin công khai của kênh.
LINK = "https://script.google.com/macros/s/AKfycbydXLKLAoprZ8f4hSh6C3j4TEFv6kEjrkoHKKFl0BZbDkLNsZ7IwbJIP-GFey7mtnn1Pg/exec"
TEP = os.path.join(SRC, "video.json")
TU_NGAY = "2026-12-21T11:00:31Z"             # video mới nhất đã xếp nhóm bằng tay. Đăng sau lúc này thì máy tự xếp
MOI_LUOT = 15                                # số ảnh bìa làm mỗi lượt, để lượt nào cũng xong trong vài phút
CHO_BO = datetime.timedelta(minutes=15)      # video không còn thấy trong danh sách phải vắng ít nhất chừng này mới gỡ khỏi web,
CHO_BO_NHIEU = datetime.timedelta(days=1)    # còn nhiều video cùng vắng một lúc thì chờ một ngày, phòng khi YouTube trả thiếu
GHI_CHU = "Tệp do _src/nguon/video.py tự ghi từ kênh YouTube, đừng sửa tay. Đổi tên, đổi nhóm, gỡ video: làm trên YouTube."
MA = re.compile(r"[\w-]{11}\Z", re.A)
DANG = re.compile(r"20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z\Z")


class LoiNguon(Exception):
    """Không đọc được đầy đủ từ YouTube: giữ nguyên web."""


def doc(link):
    try: d = json.loads(tai(link)[0])
    except (OSError, ValueError) as e: raise LoiNguon(f"không đọc được kênh YouTube: {type(e).__name__}: {e}")
    if not isinstance(d, dict) or d.get("ok") is not True: raise LoiNguon("YouTube báo: " + str(d.get("loi") if isinstance(d, dict) else d)[:300])
    return d


def soat(d, nhom, bo):
    """Dữ liệu phải đủ và đúng dạng. Thiếu một danh sách phát cũng coi là lỗi, vì gỡ nhầm cả một nhóm video là chuyện lớn.
    Trả {mã danh sách phát: các video trong đó}. bo: mã danh sách "Không lên web", rỗng nếu chưa có."""
    if d.get("kenh") != nhom_video.KENH: raise LoiNguon(f"dữ liệu của kênh khác: {d.get('kenh')}")
    if not isinstance(d.get("tong"), int) or d["tong"] < 1: raise LoiNguon("không thấy video nào trên kênh")
    if not isinstance(d.get("nhom"), list) or not isinstance(d.get("video"), dict): raise LoiNguon("thiếu danh sách nhóm hoặc danh sách video")
    co = {}
    for n in d["nhom"]:
        if not isinstance(n, dict) or not isinstance(n.get("video"), list) or not all(isinstance(v, str) and MA.match(v) for v in n["video"]):
            raise LoiNguon("danh sách phát sai dạng")
        co[n.get("id")] = n["video"]
    thieu = [n[3] for n in nhom if n[4] not in co] + [nhom_video.KHONG_LEN_WEB[0]] * (bool(bo) and bo not in co)
    if thieu: raise LoiNguon("YouTube không trả về danh sách phát: " + ", ".join(thieu))
    for k, v in d["video"].items():
        if not MA.match(k) or not isinstance(v, dict) or not all(isinstance(v.get(x), t) for x, t in
                (("ten", str), ("dang", str), ("kenh", str), ("trangThai", str), ("nhung", bool), ("congKhai", bool), ("hoiVien", bool))) or not DANG.match(v["dang"]):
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


def ngay(s):
    return datetime.datetime.fromisoformat(s.replace("Z", "+00:00"))


def ten_nhom(v):
    return ", ".join(nhom_video.TEN.get(n, n) for n in v["nhom"])


def tinh(d, nhom, cu, bay_gio, cho_xoa=False, bo="", tay={}):
    """(danh sách video mới, việc cần kể). cu: danh sách đang có trong video.json. tay: {mã: nhóm} của thư viện soạn tay.
    Dòng có "* " ở đầu là thay đổi khách nhìn thấy trên web."""
    co, ke = soat(d, nhom, bo), []
    bo_qua, thuoc = set(co.get(bo, [])), {}
    for n in nhom:
        for v in co[n[4]]: thuoc.setdefault(v, []).append(n[0])
    for ma, n in tay.items(): thuoc.setdefault(ma, [n])
    for ma, v in d["video"].items():
        if ma in thuoc or ma in bo_qua or v["dang"] <= TU_NGAY: continue
        n, ly_do = chu_de.nhan(v["ten"])
        if n: thuoc[ma] = [n]
        elif bay_gio - ngay(v["dang"]) < datetime.timedelta(days=30): ke.append(f"Không lên web: {ten_gon(v['ten'])} ({ly_do})")
    for ma in bo_qua: thuoc.pop(ma, None)
    cu = {v["id"]: v for v in cu}
    moi = {}
    for ma, ds in thuoc.items():
        v = d["video"].get(ma)
        if v is None: continue                      # video đã xóa hoặc không công khai
        ly_do = vi_sao_chua(v)
        if ly_do:
            ke.append(f"Chưa lên web: {ten_gon(v['ten'])} ({ly_do})")
            continue
        o = {"id": ma, "t": ten_gon(v["ten"]), "d": v["dang"], "nhom": ds, "giay": giay(v.get("dai"))}
        if ma in cu:
            if "khung" in cu[ma]: o["khung"] = cu[ma]["khung"]
            if o["t"] != cu[ma]["t"]: ke.append(f"* Đổi tên video: {o['t']}")
            if o["nhom"] != cu[ma]["nhom"]: ke.append(f"* Chuyển nhóm video: {o['t']} ({ten_nhom(o)})")
        if v.get("cao") and v.get("rong"): o["doc"] = v["cao"] > v["rong"]
        moi[ma] = o
    vang = [m for m in cu if m not in moi]
    nhieu = len([m for m in vang if m not in bo_qua]) > max(3, .3 * len(cu))
    for m in vang:
        noi_ro = m in d["video"] and m in thuoc     # YouTube nói rõ khách không xem được nữa: gỡ ngay
        tu = cu[m].get("vang")
        if cho_xoa or m in bo_qua or (noi_ro and not nhieu) or (tu and bay_gio - datetime.datetime.fromisoformat(tu) >= (CHO_BO_NHIEU if nhieu else CHO_BO)):
            ke.append(f"* Gỡ video: {cu[m]['t']}")
        else:
            moi[m] = dict(cu[m], vang=tu or bay_gio.isoformat(timespec="seconds"))
            ke.append(f"Không còn {'thuộc nhóm nào' if m in d['video'] else 'thấy trên kênh'}, chờ {'một ngày' if nhieu else 'ít phút'} cho chắc rồi mới gỡ: {cu[m]['t']}")
    ke += [f"Danh sách phát chưa nối với nhóm nào trên web: {n.get('ten')}" for n in d["nhom"] if n.get("id") not in {bo, *(x[4] for x in nhom)}]
    return sorted(moi.values(), key=lambda v: (v["d"], v["id"]), reverse=True), ke


def them_anh(ds, bay_gio, lam):
    """Làm ảnh bìa cho video chưa có ảnh. Trả (những video đã có ảnh, việc cần kể). Chưa làm được (YouTube chưa tạo xong khung hình,
    mạng lỗi) thì video đó để lượt sau, các video khác vẫn lên. Quá một ngày thì dùng tạm khung đang có."""
    ra, ke, da_lam = [], [], 0
    for v in ds:
        doc_ = v.pop("doc", None)
        if not anh.co_san(v["id"]):
            if da_lam >= MOI_LUOT: ke.append(f"Chờ ảnh: {v['t']} (lượt sau làm tiếp)"); continue
            moi = bay_gio - ngay(v["d"]) < datetime.timedelta(days=1)
            da_lam += 1
            try: v["khung"], chu = lam(v["id"], doc_, moi)
            except (LookupError, OSError, ValueError) as e: ke.append(f"Chờ ảnh: {v['t']} ({e})"); continue
            if not v["khung"]: del v["khung"]
            if chu: ke.append(f"Ảnh bìa còn dính chữ: {v['t']} ({v['id']})")
        with Image.open(os.path.join(anh.IMG, v["id"] + ".webp")) as im: v["short"] = im.height > im.width
        ra.append(v)
    return ra, ke


def dong_bo(d, nhom, tep=TEP, lam=None, bay_gio=None, cho_xoa=False, bo="", tay={}):
    """Trả (có đổi gì không, việc cần kể)."""
    bay_gio = bay_gio or datetime.datetime.now(datetime.timezone.utc)
    cu = json.load(open(tep, encoding="utf-8"))["video"] if os.path.exists(tep) else []
    moi, ke = tinh(d, nhom, cu, bay_gio, cho_xoa, bo, tay)
    moi, them = them_anh(moi, bay_gio, lam or anh.bia_video)
    co = {v["id"] for v in cu}
    ke = [f"* Thêm video: {v['t']} ({ten_nhom(v)})" for v in moi if v["id"] not in co] + ke + them
    if moi == cu: return False, ke
    chu = json.dumps({"ghi_chu": GHI_CHU, "video": moi}, ensure_ascii=False, indent=1) + "\n"
    with open(tep + ".tam", "w", encoding="utf-8") as f: f.write(chu)
    os.replace(tep + ".tam", tep)
    return True, ke


def main():
    nhom, link = [n for n in nhom_video.NHOM if n[4]], os.environ.get("VIDEO_LINK", LINK)
    if not link or not nhom: return print("Chưa nối kênh YouTube, xem nguon/youtube/HUONG-DAN.md")
    try: doi, ke = dong_bo(doc(link), nhom, cho_xoa="--cho-xoa" in sys.argv, bo=nhom_video.KHONG_LEN_WEB[1], tay={g["id"]: g["type"] for g in GALLERY})
    except LoiNguon as e: loi_nguon(e)
    print("\n".join(ke + ([] if doi else ["Video không đổi"])))


if __name__ == "__main__": main()
