# -*- coding: utf-8 -*-
"""Tạo các bản nhỏ còn thiếu của ảnh trong assets/img: img/960 (điện thoại màn hình 2x), img/640 (thẻ, danh sách) và
img/240 (dải ảnh nhỏ ở trang sản phẩm). Trình duyệt tự chọn bản vừa đủ nét.
Thêm ảnh mới vào assets/img thì chạy: python3 _src/tools/anh_nho.py. Ảnh do máy tự chép về (nguon/anh.py) thì đã có sẵn."""
import os
from PIL import Image

IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "img")

def tao(ten, thu_muc, co, net, tu=0):
    dich = os.path.join(IMG, thu_muc, ten)
    if os.path.exists(dich): return
    os.makedirs(os.path.dirname(dich), exist_ok=True)
    with Image.open(os.path.join(IMG, ten)) as im:
        if im.width < tu: return
        im = im.convert("RGB")
        im.resize(co(*im.size), Image.LANCZOS).save(dich, "WEBP", quality=net, method=6)
    print(thu_muc, ten, os.path.getsize(dich) // 1024, "KB")

def mot_anh(ten):
    tao(ten, "960", lambda w, h: (960, round(960 * h / w)), 80, 1100)
    tao(ten, "640", lambda w, h: (640, round(640 * h / w)) if w >= h else (480, round(480 * h / w)), 76)
    tao(ten, "240", lambda w, h: (240, round(240 * h / w)) if w <= h else (round(240 * w / h), 240), 66)  # cạnh ngắn 240: đủ nét cho ô 78px, màn hình 3x

if __name__ == "__main__":
    for ten in sorted(os.listdir(IMG)):
        if ten.endswith(".webp"): mot_anh(ten)
