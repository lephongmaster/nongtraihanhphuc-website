# -*- coding: utf-8 -*-
"""Tạo ảnh sản phẩm vuông có logo chìm (mờ) ở giữa.
Chạy: python3 _src/tools/make_watermark.py <ảnh gốc> <tên-file-khong-dau> [top] [độ mờ, mặc định 0.10]
 - Cắt vuông (top = vị trí bắt đầu cắt theo chiều dọc, mặc định cắt giữa), thu về 1200x1200.
 - Logo (_src/tools/logo-goc.png, đã chỉnh màu) đặt giữa, rộng 50% ảnh, độ mờ 10%.
 - Ghi assets/img/<tên>.webp + assets/img/640/<tên>.webp; xoá thông tin EXIF/GPS của ảnh gốc.
"""
import os, sys
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, HERE)

def load_logo():
    import importlib.util
    spec = importlib.util.spec_from_file_location("ml_recolor", os.path.join(HERE, "make_logo.py"))
    src = open(spec.origin, encoding="utf-8").read().split("\nlogo = recolor(")[0]  # chỉ lấy hàm, không ghi file
    ns = {"__file__": spec.origin}; exec(compile(src, spec.origin, "exec"), ns)
    return ns["recolor"](Image.open(os.path.join(HERE, "logo-goc.png")))

def main(src, name, top=None, opacity=0.10, size=1200):
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    w, h = im.size; s = min(w, h)
    if h > w:
        y = (h - s) // 2 if top is None else max(0, min(h - s, int(top)))
        im = im.crop((0, y, s, y + s))
    else:
        x = (w - s) // 2; im = im.crop((x, 0, x + s, s))
    im = im.resize((size, size), Image.LANCZOS).convert("RGBA")
    logo = load_logo()
    lw = int(size * 0.5); logo = logo.resize((lw, lw), Image.LANCZOS)
    a = logo.getchannel("A").point(lambda v: int(v * opacity)); logo.putalpha(a)
    im.alpha_composite(logo, ((size - lw) // 2, (size - lw) // 2))
    im = im.convert("RGB")
    out = os.path.join(ROOT, "assets", "img")
    im.save(os.path.join(out, name + ".webp"), "WEBP", quality=76, method=6)
    im.resize((640, 640), Image.LANCZOS).save(os.path.join(out, "640", name + ".webp"), "WEBP", quality=76, method=6)
    print("OK", name)

if __name__ == "__main__":
    a = sys.argv[1:]
    main(a[0], a[1], a[2] if len(a) > 2 and a[2] != "-" else None, float(a[3]) if len(a) > 3 else 0.10)
