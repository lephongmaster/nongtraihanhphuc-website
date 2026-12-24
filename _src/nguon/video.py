# -*- coding: utf-8 -*-
"""Nguồn video: lấy video trên kênh YouTube của nông trại, hỏi Ngài trong trang quản lý (quan-ly.html, mục Video), Ngài bấm "Có" thì đưa lên web đúng nhóm.
Ghi
- _src/video.json: "video" là các video trên web; "cho" là video đang chờ Ngài trả lời; "bo_qua" là video mới mà máy thấy không hợp với web nên không hỏi;
  "cu" là mọi video công khai còn lại, Ngài mở ra xem thì trang quản lý mới hỏi; "vuong" là lý do một video Ngài đã đồng ý mà chưa lên được.
  build.py chép phần trang quản lý cần ra assets/video.json,
- assets/img: ảnh bìa (anh.bia_video).

Không video nào tự lên web. Hỏi những video nào:
- đăng sau TU_NGAY, tên video hợp với một chủ đề của web (chu_de.py). Đúng chủ đề mà không rõ nhóm thì hỏi kèm ô chọn nhóm,
- video cũ hơn mà Ngài cho vào danh sách phát của một nhóm (bảng nối ở _src/nhom_video.py).
Các video cũ còn lại thì kể riêng, không nhắn tin: Ngài bấm vào "Video cũ" trong mục Video, trả lời lúc nào cũng được.
Đã có trên web thì ở lại, tới khi Ngài bấm "Không", rút lại câu "Có", cho vào danh sách phát "Không lên web", hoặc khách không xem được trên YouTube nữa.

Chỉ hỏi và đưa lên web video mà khách xem được ngay: của đúng kênh mình, công khai, cho nhúng, không giới hạn tuổi, không phải buổi phát
trực tiếp, không phải video đang dành cho hội viên. Video cho hội viên xem trước thì tới khi mở công khai mới hỏi.

Chạy tay: python3 _src/nguon/video.py
          python3 _src/nguon/video.py --cho-xoa  (Ngài cố ý bỏ nhiều video cùng lúc và muốn gỡ ngay, không chờ một ngày)"""
import datetime, json, os, re, sys, unicodedata
from PIL import Image
from chung import SRC, link_quan_ly, loi_nguon, tai
sys.path.insert(0, SRC)
import anh, chu_de, nhom_video
from content import GALLERY

# Link /exec của dự án Apps Script "Đọc kênh YouTube" (nguon/youtube). Link này chỉ trả về thông tin công khai của kênh.
LINK = "https://script.google.com/macros/s/AKfycbydXLKLAoprZ8f4hSh6C3j4TEFv6kEjrkoHKKFl0BZbDkLNsZ7IwbJIP-GFey7mtnn1Pg/exec"
TEP = os.path.join(SRC, "video.json")
TU_NGAY = "2026-12-21T11:00:31Z"             # video mới nhất đã xếp nhóm bằng tay. Đăng sau lúc này thì máy tự đọc tên để hỏi
BO_QUA = 20                                  # trang quản lý kể chừng này video mới gần nhất mà máy không hỏi, để Ngài xem lại được. Nhiều hơn thì xếp vào video cũ
MOI_LUOT = 15                                # số ảnh bìa máy tự chọn mỗi lượt, để lượt nào cũng xong trong vài phút. Ảnh có ô cắt sẵn thì nhanh gấp mười
CHO_BO = datetime.timedelta(minutes=15)      # video không còn thấy trong danh sách phải vắng ít nhất chừng này mới gỡ khỏi web,
CHO_BO_NHIEU = datetime.timedelta(days=1)    # còn nhiều video cùng vắng một lúc thì chờ một ngày, phòng khi YouTube trả thiếu
GHI_CHU = "Tệp do _src/nguon/video.py tự ghi từ kênh YouTube, đừng sửa tay. Đưa lên, gỡ, đổi nhóm: trang quản lý, mục Video. Đổi tên: trên YouTube."
MA = re.compile(r"[\w-]{11}\Z", re.A)
DANG = re.compile(r"20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z\Z")
KHO_XEM = "khách chưa xem được trên YouTube"  # tệp này công khai nên không nói rõ là riêng tư, dành cho hội viên hay đã xóa


class LoiNguon(Exception):
    """Không đọc được đầy đủ từ YouTube hoặc từ trang quản lý: giữ nguyên web."""


def doc(link, noi="kênh YouTube"):
    try: d = json.loads(tai(link)[0])
    except (OSError, ValueError) as e: raise LoiNguon(f"không đọc được {noi}: {type(e).__name__}: {e}")
    if not isinstance(d, dict) or d.get("ok") is not True: raise LoiNguon(f"{noi} báo: " + str(d.get("loi") or d.get("error") if isinstance(d, dict) else d)[:300])
    return d


def tra_loi(link):
    """Câu trả lời của Ngài trong trang quản lý: {mã video: {"co": cho lên web hay không, "nhom": [mã nhóm Ngài chọn]}}. Video chưa trả lời thì không có."""
    ds = doc(link, "trang quản lý").get("video")
    if not isinstance(ds, list): raise LoiNguon("máy chủ trang quản lý chưa có phần video (QuanLy.gs còn bản cũ)")
    if not all(isinstance(x, dict) and isinstance(x.get("id"), str) and MA.match(x["id"]) and isinstance(x.get("co"), bool) and isinstance(x.get("nhom"), str) for x in ds):
        raise LoiNguon("câu trả lời trong trang quản lý sai dạng")
    return {x["id"]: {"co": x["co"], "nhom": [n for n in nhom_video.THU_TU if n in x["nhom"].split(",")]} for x in ds}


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

GIU_HOA = {"TP.HCM", "HCM", "TV", "VTV", "HTV", "HTV9", "THVL", "USA", "VN", "NPK", "TQ01", "2N", "OK"}


def giay(s):
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", s or "")
    return sum(int(x or 0) * k for x, k in zip(m.groups(), (86400, 3600, 60, 1))) if m else 0


def ngay(s):
    return datetime.datetime.fromisoformat(s.replace("Z", "+00:00"))


def ten_nhom(v):
    return ", ".join(nhom_video.TEN.get(n, n) for n in v["nhom"])


def nhom_cu(ma, ten):
    """(nhóm, lý do không hợp) của một video cũ: theo bảng xếp tay, không có thì đọc tên. Hợp mà không rõ nhóm thì cả hai đều trống, Ngài chọn lúc được hỏi."""
    n, ly_do = (nhom_video.CU[ma], "") if ma in nhom_video.CU else chu_de.nhan(ten)
    return n, "" if ly_do.startswith("chưa rõ nhóm") else ly_do


def tinh(d, nhom, kho, tl, bay_gio, cho_xoa=False, bo="", tay={}):
    """(video trên web, phần cho trang quản lý, việc cần kể). kho: nội dung video.json đang có. tl: câu trả lời của Ngài (hàm tra_loi).
    tay: {mã: nhóm} của thư viện soạn tay. Dòng có "* " ở đầu là thay đổi thấy được trên web hoặc trong trang quản lý.
    Video lên nhờ câu "Có" được ghi "dong_y": Ngài rút câu đó lại thì video cũng rời web. Không ghi là video có trên web từ trước khi có phần hỏi."""
    co, ke = soat(d, nhom, bo), []
    an, xep = set(co.get(bo, [])), {}
    for n in nhom:
        for ma in co[n[4]]: xep.setdefault(ma, []).append(n[0])
    cu, dong_y = {v["id"]: v for v in kho.get("video", [])}, {ma for ma, t in tl.items() if t["co"]}
    khong = an | {ma for ma, t in tl.items() if not t["co"]}
    moi, cho, bo_qua, con_lai, vuong = {}, [], [], [], {ma: f"đang nằm trong danh sách phát “{nhom_video.KHONG_LEN_WEB[0]}”" if ma in an else KHO_XEM for ma in dong_y if ma in an or ma not in d["video"]}
    for ma, v in d["video"].items():
        if ma in khong: continue
        duoc = ma in dong_y or ma in tay or ma in cu and not cu[ma].get("dong_y")
        o, chua = {"id": ma, "t": ten_gon(v["ten"]), "d": v["dang"]}, vi_sao_chua(v)
        hoi = {**o, **({} if v.get("cao", 0) > v.get("rong", 0) else {"ngang": True})}   # cho trang quản lý biết ảnh dọc hay ngang
        if not duoc and v["dang"] <= TU_NGAY and ma not in xep:   # video cũ Ngài chưa trả lời. Khách chưa xem được thì không nhắc tới, kể cả trong nhật ký
            if not chua:
                n, ly_do = nhom_cu(ma, v["ten"])
                con_lai.append({**hoi, "nhom": [n] if n else [], **({"ly_do": ly_do} if ly_do else {})})
            continue
        ds, ly_do = tl.get(ma, {}).get("nhom") or xep.get(ma) or ([tay[ma]] if ma in tay else []), ""
        if not ds and v["dang"] > TU_NGAY:
            n, ly_do = chu_de.nhan(v["ten"])
            if n: ds = [n]
        if not ds and ma in cu: ds = cu[ma]["nhom"]    # đã lên web rồi thì đổi tên, bỏ khỏi danh sách phát cũng vẫn ở nhóm cũ
        if chua:
            if ds or duoc: ke.append(f"Chưa lên web: {ma if v['hoiVien'] else o['t']} ({chua})")  # nhật ký của máy ai cũng đọc được
            if ma in dong_y: vuong[ma] = KHO_XEM
        elif not ds and duoc: vuong[ma] = "chưa chọn nhóm"
        elif duoc:
            o |= {"nhom": ds, "giay": giay(v.get("dai"))}
            if ma in dong_y and ma not in tay and (ma not in cu or cu[ma].get("dong_y")): o["dong_y"] = True
            if ma in cu:
                if "khung" in cu[ma]: o["khung"] = cu[ma]["khung"]
                if o["t"] != cu[ma]["t"]: ke.append(f"* Đổi tên video: {o['t']}")
                if o["nhom"] != cu[ma]["nhom"]: ke.append(f"* Chuyển nhóm video: {o['t']} ({ten_nhom(o)})")
            if v.get("cao") and v.get("rong"): o["doc"] = v["cao"] > v["rong"]
            moi[ma] = o
        elif ds or ly_do.startswith("chưa rõ nhóm"): cho.append({**hoi, "nhom": ds})
        else: bo_qua.append({**hoi, "ly_do": ly_do})
    vang = [m for m in cu if m not in moi]
    nhieu = len([m for m in vang if m not in khong]) > max(3, .3 * len(cu))
    for m in vang:
        tu, sao = cu[m].get("vang"), "Không còn thấy trên kênh" if m not in d["video"] else "Khách không xem được" if vi_sao_chua(d["video"][m]) else "Chủ web rút lại câu trả lời"
        # Ngài không muốn hiện, hoặc YouTube nói rõ khách không xem được nữa: gỡ ngay
        if cho_xoa or m in khong or (sao == "Khách không xem được" and not nhieu) or (tu and bay_gio - datetime.datetime.fromisoformat(tu) >= (CHO_BO_NHIEU if nhieu else CHO_BO)):
            ke.append(f"* Gỡ video: {cu[m]['t']}")
        else:
            moi[m] = dict(cu[m], vang=tu or bay_gio.isoformat(timespec="seconds"))
            ke.append(f"{sao}, chờ {'một ngày' if nhieu else 'ít phút'} cho chắc rồi mới gỡ: {cu[m]['t']}")
    ke += [f"Danh sách phát chưa nối với nhóm nào trên web: {n.get('ten')}" for n in d["nhom"] if n.get("id") not in {bo, *(x[4] for x in nhom)}]
    moi_nhat = lambda ds: sorted(ds, key=lambda v: (v["d"], v["id"]), reverse=True)
    bo_qua = moi_nhat(bo_qua)
    ql = {"cho": moi_nhat(cho), "bo_qua": bo_qua[:BO_QUA], "cu": moi_nhat(con_lai + bo_qua[BO_QUA:]), "vuong": {k: vuong[k] for k in sorted(vuong) if k not in moi}}
    da_co = {k: {v["id"] for v in kho.get(k, [])} for k in ("cho", "bo_qua")}
    ke += [f"* Chờ chủ web trả lời: {v['t']} ({ten_nhom(v) or 'chưa rõ nhóm'})" for v in ql["cho"] if v["id"] not in da_co["cho"]]
    ke += [f"* Chủ web không đưa lên: {v['t']}" for v in kho.get("cho", []) if v["id"] in khong]
    ke += [f"* Không hỏi vì không hợp với web: {v['t']} ({v['ly_do']})" for v in ql["bo_qua"] if v["id"] not in da_co["bo_qua"]]
    if {v["id"] for v in ql["cu"]} != {v["id"] for v in kho.get("cu", [])}: ke.append(f"* Video cũ chưa có trên web, chủ web muốn thì chọn: còn {len(ql['cu'])}")
    return moi_nhat(moi.values()), ql, ke


def them_anh(ds, bay_gio, lam):
    """Làm ảnh bìa cho video chưa có ảnh. Trả (những video đã có ảnh, việc cần kể). Chưa làm được (YouTube chưa tạo xong khung hình,
    mạng lỗi) thì video đó để lượt sau, các video khác vẫn lên. Quá một ngày thì dùng tạm khung đang có."""
    ra, ke, da_lam = [], [], 0
    for v in ds:
        doc_ = v.pop("doc", None)
        if not anh.co_san(v["id"]):
            if da_lam >= MOI_LUOT: ke.append(f"Chờ ảnh: {v['t']} (lượt sau làm tiếp)"); continue
            moi = bay_gio - ngay(v["d"]) < datetime.timedelta(days=1)
            da_lam += .1 if v["id"] in anh.KHUNG_CHON else 1
            try: v["khung"], chu = lam(v["id"], doc_, moi)
            except (LookupError, OSError, ValueError) as e: ke.append(f"Chờ ảnh: {v['t']} ({e})"); continue
            if not v["khung"]: del v["khung"]
            if chu: ke.append(f"Ảnh bìa còn dính chữ: {v['t']} ({v['id']})")
        with Image.open(os.path.join(anh.IMG, v["id"] + ".webp")) as im: v["short"] = im.height > im.width
        ra.append(v)
    return ra, ke


def dong_bo(d, nhom, tl, tep=TEP, lam=None, bay_gio=None, cho_xoa=False, bo="", tay={}):
    """Trả (có đổi gì không, việc cần kể)."""
    bay_gio = bay_gio or datetime.datetime.now(datetime.timezone.utc)
    kho = {"video": [], "cho": [], "bo_qua": [], "cu": [], "vuong": {}}
    if os.path.exists(tep):
        with open(tep, encoding="utf-8") as f: kho |= {k: v for k, v in json.load(f).items() if k in kho}
    moi, ql, ke = tinh(d, nhom, kho, tl, bay_gio, cho_xoa, bo, tay)
    moi, them = them_anh(moi, bay_gio, lam or anh.bia_video)
    co = {v["id"] for v in kho["video"]}
    ke = [f"* Thêm video: {v['t']} ({ten_nhom(v)})" for v in moi if v["id"] not in co] + ke + them
    if {"video": moi, **ql} == kho: return False, ke
    chu = json.dumps({"ghi_chu": GHI_CHU, "video": moi, **ql}, ensure_ascii=False, indent=1) + "\n"
    with open(tep + ".tam", "w", encoding="utf-8") as f: f.write(chu)
    os.replace(tep + ".tam", tep)
    return True, ke


def main():
    nhom, link = [n for n in nhom_video.NHOM if n[4]], os.environ.get("VIDEO_LINK", LINK)
    if not link or not nhom: return print("Chưa nối kênh YouTube, xem nguon/youtube/HUONG-DAN.md")
    try: doi, ke = dong_bo(doc(link), nhom, tra_loi(link_quan_ly() + "?video=1"), cho_xoa="--cho-xoa" in sys.argv, bo=nhom_video.KHONG_LEN_WEB[1], tay={g["id"]: g["type"] for g in GALLERY})
    except LoiNguon as e: loi_nguon(e)
    print("\n".join(ke + ([] if doi else ["Video không đổi"])))


if __name__ == "__main__": main()
