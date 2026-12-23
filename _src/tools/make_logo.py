# -*- coding: utf-8 -*-
"""Tạo logo + favicon cho website từ logo gốc (_src/tools/logo-goc.png).
Chỉnh màu logo cho khớp bảng màu website (xanh đậm #0f3d24, xanh lá #3aa35c, nền kem #fbf8ef),
rồi tạo biểu tượng tròn (ông nông dân) cho menu, favicon, icon điện thoại.
Chạy: python3 _src/tools/make_logo.py   -> ghi vào _src/brand/
"""
import os
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "logo-goc.png")
OUT = os.path.join(HERE, "..", "brand")
os.makedirs(OUT, exist_ok=True)

CREAM = (251, 248, 239)
OLD = np.array([(247,249,249),(7,68,45),(50,180,74),(249,249,215),(255,255,255)], float)
NEW = np.array([CREAM,(15,61,36),(58,163,92),(247,238,206),(255,255,255)], float)

def recolor(im):
    """Đổi từng màu gốc sang màu mới, giữ nguyên viền mịn (khử răng cưa)."""
    a = np.asarray(im.convert("RGBA")).astype(float)
    px = a[..., :3].reshape(-1, 3)
    best = np.full(len(px), 1e18); out = px.copy()
    for i in range(len(OLD)):
        for j in range(i, len(OLD)):
            A, B = OLD[i], OLD[j]; d = B - A; L = (d * d).sum()
            t = np.zeros(len(px)) if L == 0 else np.clip(((px - A) @ d) / L, 0, 1)
            proj = A + t[:, None] * d; dist = ((px - proj) ** 2).sum(1)
            m = dist < best; best[m] = dist[m]
            out[m] = NEW[i] + t[m, None] * (NEW[j] - NEW[i]) + (px[m] - proj[m])
    out = np.clip(out, 0, 255).reshape(a.shape[0], a.shape[1], 3)
    return Image.fromarray(np.concatenate([out, a[..., 3:]], 2).astype("uint8"), "RGBA")

def emblem(logo, S=1024):
    """Biểu tượng tròn: ông nông dân + cây lá trên nền kem, viền xanh lá.
    Đặt nhân vật cao lên giữa vòng tròn; phần thân phía dưới được kéo dài
    (lặp hàng điểm ảnh cuối) xuống tới mép tròn để không bị cụt."""
    x0, y0, x1, y1 = 142, 108, 370, 279
    c0 = Image.new("RGBA", (x1 - x0, y1 - y0), CREAM + (255,)); c0.alpha_composite(logo.crop((x0, y0, x1, y1)))
    k = 3.4
    crop = c0.resize((int((x1 - x0) * k), int((y1 - y0) * k)), Image.LANCZOS)
    top = 175                                    # khoảng cách từ đỉnh vòng tròn tới mũ
    em = Image.new("RGBA", (S, S), CREAM + (255,))
    left = (S - crop.width) // 2
    em.alpha_composite(crop, (left, top))
    last = crop.crop((0, crop.height - 2, crop.width, crop.height - 1))
    for y in range(top + crop.height - 1, S):
        em.alpha_composite(last, (left, y))
    mask = Image.new("L", (S, S), 0); ImageDraw.Draw(mask).ellipse((4, 4, S - 5, S - 5), fill=255)
    em.putalpha(mask)
    ImageDraw.Draw(em).ellipse((4, 4, S - 5, S - 5), outline=(58, 163, 92, 255), width=40)
    return em

def on_bg(im, size, pad=0.0):
    bg = Image.new("RGBA", (size, size), CREAM + (255,))
    inner = int(size * (1 - 2 * pad)); sm = im.resize((inner, inner), Image.LANCZOS)
    bg.alpha_composite(sm, ((size - inner) // 2, (size - inner) // 2))
    return bg.convert("RGB")

logo = recolor(Image.open(SRC))
logo.resize((320, 320), Image.LANCZOS).save(os.path.join(OUT, "logo.png"), optimize=True)  # chân trang (nền trong suốt)
on_bg(logo, 512, 0.04).save(os.path.join(OUT, "logo-512.png"), optimize=True)  # logo cho Google (nền kem)
logo.resize((320, 320), Image.LANCZOS).save(os.path.join(OUT, "logo.webp"), quality=90, method=6)  # bản nhẹ dùng trên trang
em = emblem(logo)
em.resize((144, 144), Image.LANCZOS).save(os.path.join(OUT, "logo-mark.webp"), quality=90, method=6)  # menu: 48px, nét cả trên màn hình 3x
em.resize((96, 96), Image.LANCZOS).save(os.path.join(OUT, "logo-mark.png"), optimize=True)
em.resize((48, 48), Image.LANCZOS).save(os.path.join(OUT, "favicon-48.png"), optimize=True)
em.resize((192, 192), Image.LANCZOS).save(os.path.join(OUT, "favicon-192.png"), optimize=True)
on_bg(em, 180, 0.06).save(os.path.join(OUT, "apple-touch-icon.png"), optimize=True)
# Ảnh thay thế khi sản phẩm chưa có ảnh (ANH_THIEU trong build.py): logo trên nền xanh nhạt của web. Chạy xong thì chạy tiếp anh_nho.py
nen = Image.new("RGBA", (1200, 1200), (233, 238, 226, 255)); nen.alpha_composite(logo.resize((620, 620), Image.LANCZOS), (290, 290))
nen.convert("RGB").save(os.path.join(HERE, "..", "..", "assets", "img", "chua-co-anh.webp"), quality=88, method=6)
print("ok", sorted(os.listdir(OUT)))
