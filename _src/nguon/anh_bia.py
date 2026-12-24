# -*- coding: utf-8 -*-
"""Chọn ảnh bìa cho một video YouTube mới, cùng kiểu với các ảnh bìa đã cắt tay trong assets/img. anh.bia_video() gọi tệp này.

YouTube tự chụp sẵn 3 khung hình ở 1/4, 1/2 và 3/4 video. Khung hình của Shorts là ảnh dọc 1080x1920 (oar1..3.jpg), video ngang là
1280x720 (maxres1..3.jpg). Máy tìm chữ và khuôn mặt trong từng khung, rồi chọn ô cắt lớn nhất không dính phụ đề, không dính logo góc
trên, không cắt ngang mặt người, và không giống ảnh bìa của video khác. Mọi thứ chạy tại chỗ, không gửi ảnh đi đâu.

Làm lại ảnh bìa cho một video: xóa assets/img/<mã>.webp và các bản nhỏ rồi chạy python3 _src/nguon/anh_bia.py <mã video>"""
import importlib, io, os, subprocess, sys, urllib.error
from PIL import Image
from chung import doc_json, tai
import anh

GOI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "requirements-anh.txt")
def _goi():
    global np, cv2, RapidOCR
    import cv2, numpy as np
    from rapidocr_onnxruntime import RapidOCR
try: _goi()
except ImportError:
    if sys.prefix == sys.base_prefix: raise                             # chỉ tự cài trong môi trường ảo của máy tự cập nhật
    r = subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--no-deps", "--require-hashes", "--only-binary=:all:", "-r", GOI], capture_output=True, text=True)
    if r.returncode: raise ImportError("pip: " + r.stderr.strip()[-300:])
    importlib.invalidate_caches(); _goi()

TI_LE = {True: 720 / 998, False: 16 / 9}      # ngang : dọc của ảnh bìa Shorts và video ngang trên web
RONG = {True: 720, False: 1280}               # số điểm ảnh ngang lớn nhất khi lưu
NHO_NHAT = {True: (.56, .4), False: (.6,)}    # ô cắt không nhỏ hơn chừng này so với ô lớn nhất, để ảnh còn nét. Video dọc mà ô nào cũng dính chữ
                                              # thì tìm lại tới ô nhỏ hơn: vẫn đủ nét cho ô video, và sạch chữ (video ghép nhiều ảnh, chữ ở giữa)
_doc_chu = _tim_mat = None


def _khung(vid, ten):
    """Một khung hình của video. YouTube không có thì trả 404, hoặc ảnh xám 120x90."""
    try: b = tai(f"https://i.ytimg.com/vi/{vid}/{ten}.jpg")[0]
    except urllib.error.HTTPError as e:
        if e.code == 404: return None
        raise
    im = Image.open(io.BytesIO(b)).convert("RGB")
    return im if im.width > 120 else None


def khung_hinh(vid, doc=None, cho=True):
    """(danh sách khung hình, có phải ảnh dọc không). doc: YouTube nói video dọc hay ngang (None: không rõ).
    YouTube chưa tạo xong khung hình thì báo LookupError để lượt sau làm lại; cho=False: không chờ nữa, dùng tạm bản đang có."""
    ds = [im for im in (_khung(vid, f"oar{i}") for i in (1, 2, 3)) if im and im.height > im.width]
    if ds: return ds, True
    if doc and cho: raise LookupError("YouTube chưa tạo xong khung hình dọc")
    for ten in ("maxres", "sd", "hq"):        # video cũ độ nét thấp không có bản maxres
        ds = [im for im in (_khung(vid, f"{ten}{i}") for i in (1, 2, 3)) if im]
        if ds: break
        if cho and ten == "maxres" and doc is False: raise LookupError("YouTube chưa tạo xong khung hình")
    if not ds: raise LookupError("YouTube chưa có khung hình nào")
    ds = [bo_vien_den(im) for im in ds]
    rong = round(ds[0].height * 9 / 16) if doc else long_dung(ds)
    if rong: return [im.crop(((im.width - rong) // 2 + 2, 0, (im.width + rong) // 2 - 2, im.height)) for im in ds], True
    return ds, False


def bo_vien_den(im):
    """Bản sd, hq là khung 4:3 có hai dải đen trên dưới: cắt về 16:9."""
    cao = round(im.width * 9 / 16)
    return im if im.height <= cao + 2 else im.crop((0, (im.height - cao) // 2, im.width, (im.height + cao) // 2))


def long_dung(ds):
    """Video quay dọc nhưng dựng trong khung ngang, hai bên là viền đen hoặc nền mờ: trả về bề rộng phần giữa. Không phải thì trả về 0."""
    for tl in (9 / 16, 3 / 4, 4 / 5, 1):
        dem = 0
        for im in ds:
            a = np.asarray(im.convert("L"), dtype=np.int16)
            d = np.abs(a[:, 2:] - a[:, :-2]).mean(axis=0)               # độ gãy ở từng cột
            r, manh = im.height * tl, 0
            for x in ((im.width - r) / 2, (im.width + r) / 2):
                x = int(round(x)) - 1
                manh += d[x - 4:x + 5].max() > 3 * np.median(d[max(0, x - 40):x + 40]) + 4
            dem += manh == 2
        if dem == len(ds): return round(ds[0].height * tl)
    return 0


def _bo_do():
    global _doc_chu, _tim_mat
    if _doc_chu is None:
        _doc_chu = RapidOCR()
        _tim_mat = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_alt2.xml")
        if _tim_mat.empty(): raise RuntimeError("thiếu bộ tìm khuôn mặt của OpenCV")
    return _doc_chu, _tim_mat


def doc_khung(im):
    """Chữ và khuôn mặt trong khung hình: {"chu": [[x0, y0, x1, y1]], "mat": [[x0, y0, x1, y1]]}"""
    doc_chu, tim_mat = _bo_do()
    a = np.asarray(im)[:, :, ::-1]
    hop = lambda b: [min(p[0] for p in b), min(p[1] for p in b), max(p[0] for p in b), max(p[1] for p in b)]
    r, _ = doc_chu(a, use_cls=False)
    chu = [hop(b) for b, _t, _s in (r or [])]
    r, _ = doc_chu(np.ascontiguousarray(np.rot90(a, -1)), use_cls=False)     # xoay một góc vuông để thấy cả chữ viết dọc
    for b, _t, _s in (r or []):
        x0, y0, x1, y1 = hop(b)
        if x1 - x0 >= .1 * im.height: chu.append([y0, im.height - x1, y1, im.height - x0])
    g, k = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), 640 / max(im.size)
    g = cv2.equalizeHist(cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_AREA))
    mat = [[x / k, y / k, (x + w) / k, (y + h) / k] for x, y, w, h in tim_mat.detectMultiScale(g, 1.08, 5, minSize=(28, 28))]
    return {"chu": chu, "mat": mat}


def phan_loai(q, W, H, doc):
    """Chia chữ thành phụ đề/đồ họa chèn (phải tránh) và chữ có sẵn trong cảnh, như logo trên áo (bỏ qua được)."""
    lon = max((m[2] - m[0] for m in q["mat"]), default=0)
    mat = [m for m in q["mat"] if m[2] - m[0] >= lon * .45]            # mặt nhỏ hơn hẳn thường là nhận nhầm nếp áo
    ao = [[m[0] - 1.3 * (m[2] - m[0]), m[3], m[2] + 1.3 * (m[2] - m[0]), m[3] + 3.2 * (m[3] - m[1])] for m in mat]
    chen, nho, goc = [], [], []
    for c in q["chu"]:
        w, h = c[2] - c[0], c[3] - c[1]
        if c[3] <= (.14 if doc else .22) * H and (c[2] <= .34 * W or c[0] >= .66 * W) and w <= .22 * W: goc.append(c)     # logo kênh
        elif w >= .17 * W or (h >= .045 * H and w >= .06 * W) or h >= .1 * H: chen.append(c)
        else: nho.append(c)
    tren_ao = [c for c in nho if any(o[0] <= (c[0] + c[2]) / 2 <= o[2] and o[1] <= (c[1] + c[3]) / 2 <= o[3] for o in ao)]
    ke = lambda a, b: a[0] < b[2] and b[0] < a[2] and a[1] - 1.3 * (a[3] - a[1]) < b[3] and b[1] < a[3] + 1.3 * (a[3] - a[1])
    canh = [c for c in chen]
    for c in nho:                                                       # nhãn nhỏ sát dòng phụ đề, hay cụm từ 3 dòng chữ nhỏ, cũng là đồ họa chèn
        if c not in tren_ao and (any(ke(c, o) for o in chen) or sum(ke(c, o) for o in nho) >= 3):
            canh.append(c)
    logo = [[0, 0, .27 * W, .135 * H] if doc else [0, 0, .135 * W, .205 * H]]   # chỗ logo kênh hay đứng
    if goc and min(c[0] for c in goc) > W / 2:                          # vài video cũ đặt logo ở góc phải
        logo = [[min(c[0] for c in goc) - .015 * W, 0, W, max(c[3] for c in goc) + .01 * H]]
    return canh, logo, [c for c in nho if c not in canh], mat


def vung_dau(m, W, H):
    """Từ khuôn mặt suy ra cái đầu (tóc, nón) để không cắt cụt, và phần thân bên dưới để không chụp người mất đầu."""
    w, h = m[2] - m[0], m[3] - m[1]
    return ([max(0, m[0] - .08 * w), max(0, m[1] - .4 * h), min(W, m[2] + .08 * w), min(H, m[3] + .25 * h)],
            [max(0, m[0] - .6 * w), min(H, m[3] + .25 * h), min(W, m[2] + .6 * w), min(H, m[3] + 2.4 * h)])


def van_tay(im):
    """Dấu vân tay 64 bit của ảnh (so chênh sáng các ô cạnh nhau): hai ảnh gần giống nhau thì lệch rất ít bit."""
    a = np.asarray(im.convert("L").resize((9, 8), Image.BILINEAR), dtype=np.int16)
    return (a[:, 1:] > a[:, :-1]).flatten()


def chu_van_tay(v):
    return f"{int(''.join('1' if b else '0' for b in v), 2):016x}"


def so_van_tay(s):
    return np.array([c == "1" for c in f"{int(s, 16):064b}"])


def giong(v, ds, bit=10):
    return bool(len(ds)) and int(np.count_nonzero(np.asarray(ds) != v, axis=1).min()) <= bit


def net(im):
    a = np.asarray(im.convert("L").resize((480, round(480 * im.height / im.width)), Image.BILINEAR), dtype=np.float32)
    return float(np.var(4 * a[1:-1, 1:-1] - a[:-2, 1:-1] - a[2:, 1:-1] - a[1:-1, :-2] - a[1:-1, 2:]))


def chon(khung, doc, da_co=(), doc_san=None):
    """(ảnh đã cắt, điểm, có dính chữ không, khung số mấy). da_co: vân tay ảnh bìa và khung hình của các video khác, để không có
    hai ô giống nhau: nhiều video của nông trại dùng chung một đoạn vẫy chào."""
    doc_san = doc_san or [doc_khung(im) for im in khung]
    for k, nho_nhat in enumerate(NHO_NHAT[doc]):
        d, i, chu, a = max(_ung_vien(khung, doc, da_co, doc_san, nho_nhat, k > 0), key=lambda u: u[0])
        if not chu: break
    if a.width > RONG[doc]: a = a.resize((RONG[doc], round(RONG[doc] / TI_LE[doc])), Image.LANCZOS)
    return a, float(d), bool(chu), i + 1


def _ung_vien(khung, doc, da_co, doc_san, nho_nhat, ghep):
    """[(điểm, khung số mấy, có dính chữ không, ảnh đã cắt)]. ghep: đang tìm trong video ghép nhiều ảnh, phải tránh cả khe trắng giữa các ảnh."""
    ung_vien = []
    do_net = [net(im) for im in khung]
    for i, im in enumerate(khung):
        W, H = im.size
        chen, logo, nho, mat = phan_loai(doc_san[i], W, H, doc)
        dau = [vung_dau(m, W, H) for m in mat]
        x, y, w, h = _luoi(W, H, TI_LE[doc], nho_nhat)
        to = w / w.max()
        diem = .55 * to + .15 * do_net[i] / max(do_net) - (.08 if i == 2 else 0)   # khung thứ 3 hay rơi vào đoạn vẫy chào cuối video
        if giong(van_tay(im), da_co): diem = diem - .6
        le = (.03 if len(chen) > 2 else .018) * H
        dinh = np.zeros(len(x))
        for c in chen: dinh += _phan_dinh(x, y, w, h, [c[0] - le, c[1] - le, c[2] + le, c[3] + le])
        for c in logo: dinh += 4 * _phan_dinh(x, y, w, h, c)
        diem -= np.where(dinh > 0, 1.5 + 6 * dinh, 0)                   # dính chữ: chỉ dùng khi không còn ô nào sạch
        for c in nho: diem -= .02 * (_phan_dinh(x, y, w, h, c) > 0)
        co_mat = np.zeros(len(x))
        for (d, than), m in zip(dau, mat):
            r = .05 * (m[2] - m[0])
            tron = (x <= max(0, m[0] - r)) & (y <= max(0, m[1] - r)) & (x + w >= min(W, m[2] + r)) & (y + h >= min(H, m[3] + r))
            cut = 1 - _phan_dinh(x, y, w, h, d) * w * h / ((d[2] - d[0]) * (d[3] - d[1]))      # phần tóc, nón, cằm bị cắt mất
            diem -= np.where(tron, np.minimum(.7, 1.5 * cut),
                             np.where((cut < 1) | (_phan_dinh(x, y, w, h, than) > .04), .7, 0))
            gx, gy = ((m[0] + m[2]) / 2 - x) / w, ((m[1] + m[3]) / 2 - y) / h
            co_mat = np.maximum(co_mat, np.where(tron, .25 - .3 * np.abs(gx - .5) - .3 * np.maximum(0, gy - .55), 0))
        diem += co_mat
        diem -= 2 * _trang(im, x, y, w, h) if not ghep else 6 * _trang(im, x, y, w, h, 232)
        for k in np.argsort(-diem)[:40]:
            o = tuple(int(round(v)) for v in (x[k], y[k], x[k] + w[k], y[k] + h[k]))
            a = im.crop(o)
            d = diem[k]
            if giong(van_tay(a), da_co): d -= .6
            ung_vien.append((d, i, dinh[k] > 0, a))
    return ung_vien


def _luoi(W, H, tl, nho):
    w0, x, y, w, h = min(W, H * tl), [], [], [], []
    for s in np.arange(1, nho - .001, -.04):
        a, b = w0 * s, w0 * s / tl
        for u in np.linspace(0, W - a, 13 if W - a > 1 else 1):
            for v in np.linspace(0, H - b, 25 if H - b > 1 else 1):
                x.append(u); y.append(v); w.append(a); h.append(b)
    return map(np.array, (x, y, w, h))


def _phan_dinh(x, y, w, h, c):
    """Phần diện tích ô cắt bị hình chữ nhật c chiếm."""
    dx = np.minimum(x + w, c[2]) - np.maximum(x, c[0])
    dy = np.minimum(y + h, c[3]) - np.maximum(y, c[1])
    return np.maximum(dx, 0) * np.maximum(dy, 0) / (w * h)


def _trang(im, x, y, w, h, sang=244):
    """Phần ô cắt là mảng trắng phẳng: nền của chữ chèn hoặc khung giấy trống."""
    k = 8
    t = np.asarray(im.resize((im.width // k, im.height // k), Image.BOX)).min(axis=2) > sang
    c = np.zeros((t.shape[0] + 1, t.shape[1] + 1))
    c[1:, 1:] = t.cumsum(0).cumsum(1)
    x0, y0 = (x / k).astype(int), (y / k).astype(int)
    x1, y1 = np.minimum(((x + w) / k).astype(int), t.shape[1]), np.minimum(((y + h) / k).astype(int), t.shape[0])
    return (c[y1, x1] - c[y0, x1] - c[y1, x0] + c[y0, x0]) / np.maximum((x1 - x0) * (y1 - y0), 1)


_vua_lam = []                                   # ảnh bìa và khung hình đã dùng trong lượt chạy này
def van_tay_san_co(bo_qua=""):
    """Vân tay mọi ảnh bìa đang có trên web (đọc bản nhỏ cho nhanh) và mọi khung hình đã dùng cho video trước."""
    d = os.path.join(anh.IMG, "240")
    ra = [so_van_tay(v["khung"]) for v in (doc_json("video.json") or {"video": []})["video"] if v.get("khung") and v["id"] != bo_qua]
    for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if f.endswith(".webp") and f[:-5] != bo_qua:
            with Image.open(os.path.join(d, f)) as im: ra.append(van_tay(im))
    return ra + _vua_lam


def lam(vid, doc=None, cho=False):
    """(ảnh bìa, vân tay của khung hình đã dùng, có dính chữ không)"""
    khung, doc = khung_hinh(vid, doc, cho)
    im, _diem, chu, thu = chon(khung, doc, van_tay_san_co(vid))
    vt = van_tay(khung[thu - 1])
    _vua_lam.extend([van_tay(im), vt])
    return im, chu_van_tay(vt), chu


if __name__ == "__main__":
    r = anh.bia_video(sys.argv[1])
    print("Đã có ảnh bìa, không làm lại" if not r else "Xong" + (", ảnh còn dính chữ" if r[1] else ""))
