# -*- coding: utf-8 -*-
"""Ngày cập nhật của từng trang (sitemap.xml) và từng bài viết (dòng "Cập nhật", dữ liệu có cấu trúc).

Google chỉ tin ngày trong sitemap khi ngày đó đúng với lần sửa nội dung gần nhất, nên ngày không gõ tay: mỗi lần dựng web,
nội dung được so với lần trước (dấu vân tay lưu trong ngay-cap-nhat.json). Khác thì lấy giờ hiện tại, giống thì giữ ngày cũ.
https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap

Đang thử mà dựng nhiều lần: trước khi gộp, chạy `git checkout origin/main -- _src/ngay-cap-nhat.json` rồi dựng lại một lần."""
import datetime, hashlib, json, os, re

FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ngay-cap-nhat.json")
BAY_GIO = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).isoformat(timespec="seconds")
_so = json.load(open(FILE, encoding="utf-8")) if os.path.exists(FILE) else {}

def noi_dung(t):
    """Phần Google coi là nội dung của trang: tiêu đề, mô tả, dữ liệu có cấu trúc, chữ, link và ảnh trong <main>.
    Không tính menu, chân trang, giao diện, mã lệnh, biểu mẫu và chính ngày cập nhật."""
    dau, than = t.split("</head>", 1)
    than = than[than.index("<main"):than.index("<footer")]
    than = re.sub(r"<(script|style|svg|time|form)\b.*?</\1>", " ", than, flags=re.S)
    than = re.sub(r'<span class="nb">(.*?)</span>', r"\1", than)
    ld = "".join(re.findall(r'<script type="application/ld\+json">(.*?)</script>', dau, re.S))
    return "\n".join([
        *re.findall(r'<title>.*?</title>|<meta name="description"[^>]*>', dau),
        re.sub(r'"dateModified":"[^"]*",?', "", ld),
        *sorted(set(re.findall(r'href="([^"]+)"', than))),
        *sorted(set(re.findall(r'assets/img/(?:\d+/)?([\w-]+)\.webp', than)) | set(re.findall(r'alt="([^"]+)"', than))),
        " ".join(re.sub(r"<[^>]+>", " ", than).split())])

def cap_nhat(khoa, chu):
    ma = hashlib.sha1(chu.encode()).hexdigest()[:12]
    if _so.get(khoa, {}).get("ma") != ma:
        _so[khoa] = {"ma": ma, "ngay": BAY_GIO}
    return _so[khoa]["ngay"]

def luu():
    with open(FILE, "w", encoding="utf-8") as f:
        json.dump(_so, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")
