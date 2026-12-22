# -*- coding: utf-8 -*-
"""Tạo phông chữ nhẹ cho web: _src/fonts/be-vietnam-pro-<độ đậm>.woff2 (mỗi file khoảng 15 KB).

Vì sao để phông trên web thay vì gọi Google Fonts: Google Fonts bắt trình duyệt nối thêm 2 máy chủ rồi tải 15 file nhỏ
trước khi hiện chữ; để sẵn trên web thì chỉ còn 5 file, cùng máy chủ. Nét chữ giữ nguyên, chỉ bỏ những ký tự web không dùng
(giữ đủ tiếng Việt, chữ Latin có dấu, dấu câu, ký hiệu tiền). Giấy phép SIL OFL 1.1 cho phép làm việc này: xem _src/fonts/OFL.txt.

Chạy: pip install fonttools brotli && python3 _src/tools/cat_phong.py
"""
import io, os, re, urllib.request
from fontTools import subset

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fonts")
CSS = "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap"
KY_TU = ([*range(0x20, 0x7F), *range(0xA0, 0x100), *range(0x1EA0, 0x1EFA), *range(0x2010, 0x2040)]
         + [ord(c) for c in "ĂăĐđĨĩŨũƠơƯư₫€™−"] + [0x300, 0x301, 0x303, 0x309, 0x323])

def tai(url):
    return urllib.request.urlopen(url, timeout=60).read()  # không khai trình duyệt nên Google trả về file .ttf đủ ký tự

for khoi in tai(CSS).decode().split("@font-face")[1:]:
    dam = re.search(r"font-weight: (\d+)", khoi).group(1)
    o = subset.Options(); o.flavor = "woff2"; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.notdef_outline = True
    phong = subset.load_font(io.BytesIO(tai(re.search(r"url\((\S+?)\)", khoi).group(1))), o)
    s = subset.Subsetter(o); s.populate(unicodes=KY_TU); s.subset(phong)
    ten = os.path.join(OUT, f"be-vietnam-pro-{dam}.woff2")
    subset.save_font(phong, ten, o)
    print(os.path.basename(ten), os.path.getsize(ten))
