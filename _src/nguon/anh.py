# -*- coding: utf-8 -*-
"""Chép ảnh về assets/img cho các nguồn dùng chung: ảnh chủ web đăng (nằm ở Google Drive), ảnh ở link khác, ảnh bìa video YouTube.
Chép về web thì trang mở nhanh hơn, Google Hình ảnh đọc được, và ảnh gốc có mất thì web vẫn còn ảnh."""
import hashlib, io, json, os, sys
from PIL import Image, ImageOps
from chung import GOC, SRC, tai
sys.path.insert(0, os.path.join(SRC, "tools"))
import anh_nho

IMG = os.path.join(GOC, "assets", "img")
Image.MAX_IMAGE_PIXELS = 60_000_000  # ảnh lớn hơn thế này là bất thường

def dat_ten(goc, k):
    """Tên ảnh đọc được cho Google (theo địa chỉ trang), thêm mã theo khóa để ảnh khác không bao giờ mang tên cũ."""
    return f"{goc}-{hashlib.sha1(k.encode()).hexdigest()[:6]}"

def co_san(ten):
    return os.path.exists(os.path.join(IMG, ten + ".webp"))

def ghi(im, ten, net=82):
    im.save(os.path.join(IMG, ten + ".webp"), "WEBP", quality=net, method=6)  # không ghi EXIF: ảnh điện thoại có kèm tọa độ nơi chụp
    anh_nho.mot_anh(ten + ".webp")

def mo(b):
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(b)))
    if min(im.size) < 40: raise ValueError(f"ảnh quá nhỏ {im.size}")
    if im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info:  # nền trong suốt thành nền trắng
        im = im.convert("RGBA"); nen = Image.new("RGBA", im.size, "white"); nen.alpha_composite(im); im = nen
    return im.convert("RGB")

def chep(k, ten):
    """Chép một ảnh về assets/img/<ten>.webp (cạnh dài tối đa 1600) và các bản nhỏ. Lỗi thì ném lỗi, không để lại tệp dở."""
    ds = [k] if "/" in k else [f"https://drive.google.com/thumbnail?id={k}&sz=w1600", f"https://lh3.googleusercontent.com/d/{k}=w1600"]
    for i, url in enumerate(ds):
        try:
            b, kieu = tai(url, 25_000_000, 2)
            if not kieu.startswith("image/"): raise ValueError("không phải ảnh: " + kieu)
            im = mo(b); break
        except Exception:
            if i == len(ds) - 1: raise
    im.thumbnail((1600, 1600), Image.LANCZOS)
    ghi(im, ten)

def bia_video(vid, doc=None, cho=False):
    """Ảnh bìa assets/img/<mã video>.webp, cắt từ chính video vì ảnh bìa tự làm hay có chữ, vào ô vuông bị mất chữ. Có sẵn thì thôi, trả None.
    Làm mới thì trả (vân tay khung hình đã dùng, ảnh còn dính chữ không). doc: YouTube nói video dọc hay ngang.
    cho=True: chưa làm được ảnh đẹp thì báo LookupError để lượt sau làm lại, thay vì dùng tạm."""
    if co_san(vid): return None
    khung = bia_chon(vid)
    if khung: return khung, False
    try: import anh_bia
    except ImportError as e:  # chưa có gói đọc chữ trong ảnh
        if cho: raise LookupError(f"chưa cài được gói đọc chữ trong ảnh ({e})")
        return bia_giua(vid), None
    im, khung, chu = anh_bia.lam(vid, doc, cho)
    ghi(im, vid)
    return khung, chu

def van_tay(im):
    """Dấu vân tay 64 bit của ảnh (so chênh sáng các ô cạnh nhau), viết thành 16 chữ: hai ảnh gần giống nhau thì lệch rất ít bit."""
    a = im.convert("L").resize((9, 8), Image.BILINEAR).tobytes()
    return f"{sum((a[9 * i + j + 1] > a[9 * i + j]) << (63 - 8 * i - j) for i in range(8) for j in range(8)):016x}"

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "khung_chon.json"), encoding="utf-8") as f: KHUNG_CHON = json.load(f)["khung"]

def bia_chon(vid):
    """Video cũ có ô cắt chọn sẵn trong khung_chon.json: cắt đúng ô đó, trả vân tay khung hình. Không có, hoặc khung hình trên YouTube đã khác lúc chọn
    (Ngài cắt lại video thì YouTube chụp lại khung) thì trả None để máy tự chọn."""
    if vid not in KHUNG_CHON: return None
    ten, x0, y0, x1, y1, vt, *cua = KHUNG_CHON[vid]
    try: im = mo(tai(f"https://i.ytimg.com/vi/{(cua or [vid])[0]}/{ten}.jpg", lan=2)[0])
    except (OSError, ValueError): return None
    if im.width <= 120 or (int(van_tay(im), 16) ^ int(vt, 16)).bit_count() > 8: return None
    im = im.crop((round(x0 * im.width), round(y0 * im.height), round(x1 * im.width), round(y1 * im.height)))
    im.thumbnail((720, 998) if im.height > im.width else (1280, 720), Image.LANCZOS)
    ghi(im, vid)
    return vt

def bia_giua(vid):
    """Cách đơn giản: phần giữa của khung hình giữa video. Shorts: khung dọc 1080x1920. Video ngang: khung 1280x720. YouTube thiếu ảnh thì trả ảnh xám 120x90."""
    for ten in ("oar2", "oardefault", "maxres2", "maxresdefault", "hq720"):
        try: im = mo(tai(f"https://i.ytimg.com/vi/{vid}/{ten}.jpg", lan=2)[0])
        except (OSError, ValueError): continue
        if im.width <= 120: continue
        return ghi(ImageOps.fit(im, (720, 998), Image.LANCZOS) if im.height > im.width else im, vid, 80)
    raise ValueError("YouTube không có ảnh bìa đủ nét cho video " + vid)

def xoa(ten):
    for d in ("", "960", "640", "240"):
        f = os.path.join(IMG, d, ten + ".webp")
        if os.path.exists(f): os.remove(f)
