# -*- coding: utf-8 -*-
"""Chép ảnh về assets/img cho các nguồn dùng chung: ảnh chủ web đăng (nằm ở Google Drive), ảnh ở link khác, ảnh bìa video YouTube.
Chép về web thì trang mở nhanh hơn, Google Hình ảnh đọc được, và ảnh gốc có mất thì web vẫn còn ảnh."""
import hashlib, io, os, sys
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

def bia_video(vid):
    """Ảnh bìa assets/img/<mã video>.webp. Lấy khung hình cắt từ chính video vì ảnh bìa tự làm hay có chữ, vào ô vuông bị mất chữ.
    Shorts: khung dọc 1080x1920, lấy phần giữa. Video ngang: khung 1280x720. YouTube thiếu ảnh thì trả ảnh xám 120x90."""
    if co_san(vid): return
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
