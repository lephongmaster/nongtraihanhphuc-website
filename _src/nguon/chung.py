# -*- coding: utf-8 -*-
"""Dùng chung cho các nguồn trong thư mục này. Quy ước của một nguồn (san_pham.py, bai_viet.py, video.py...), do tu_dong.py chạy theo lịch:
- Chỉ đọc (GET). Đọc lỗi, danh sách rỗng hoặc dữ liệu lạ thì thoát mã khác 0 (loi_nguon), tu_dong.py bỏ mọi thứ nguồn đó vừa ghi, web giữ bản cũ.
- Dữ liệu không đổi thì không ghi tệp nào.
- Có đổi thì in mỗi thay đổi một dòng bắt đầu bằng "* ", dòng đó thành ghi chú trong lịch sử của web.
- Nguồn có nhiều mục (sản phẩm, bài viết) thì mục có mã trong de_nguyen() phải để y như đang có trên web: tu_dong.py nhờ vậy tìm ra mục làm hỏng cả mẻ
  và vẫn đưa các mục khác lên. Khi đó khai thêm nguồn vào DANH_SACH trong tu_dong.py."""
import json, os, re, subprocess, sys, time, unicodedata, urllib.error, urllib.request

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GOC = os.path.dirname(SRC)
MAY = {"User-Agent": "Mozilla/5.0 (compatible; nongtraihanhphuc-web)"}

def loi_nguon(cau):
    print("LỖI", cau)
    sys.exit(1)

def tai(url, toi_da=5_000_000, lan=3, cho=(5, 20)):
    """Tải một địa chỉ, mạng chập chờn thì thử lại. Trả (nội dung, kiểu)."""
    for i in range(lan):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=MAY), timeout=60) as r:
                b = r.read(toi_da + 1)
                if len(b) > toi_da: raise ValueError(f"quá {toi_da} byte")
                return b, r.headers.get_content_type()
        except (OSError, ValueError) as e:
            if i == lan - 1 or isinstance(e, ValueError) or isinstance(e, urllib.error.HTTPError) and e.code in (401, 403, 404, 410): raise
            time.sleep(cho[min(i, len(cho) - 1)])

def tai_json(url, toi_da=5_000_000):
    """JSON từ máy chủ của trang quản lý. Chữ bị cắt giữa một biểu tượng (🎋 là hai nửa) thì bỏ nửa còn sót, để lại là lúc ghi tệp sẽ lỗi."""
    return json.loads(json.dumps(json.loads(tai(url, toi_da)[0]), ensure_ascii=False).encode("utf-8", "ignore"))

def doc_json(ten, trong=None):
    """Đọc _src/<ten>, chưa có tệp thì trả giá trị "trong"."""
    f = os.path.join(SRC, ten)
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else trong

def ghi(ten, chu):
    """Ghi _src/<ten> nếu nội dung khác bản đang có. Trả True nếu có ghi."""
    f = os.path.join(SRC, ten)
    if os.path.exists(f) and open(f, encoding="utf-8").read() == chu: return False
    with open(f, "w", encoding="utf-8") as o: o.write(chu)
    return True

def de_nguyen():
    return set(json.loads(os.environ.get("DE_NGUYEN") or "[]"))

def link_quan_ly():
    """Link máy chủ của trang quản lý. SP_LINK: máy chủ giả để chạy thử."""
    return os.environ.get("SP_LINK") or re.search(r'SHOP_ADMIN_API = "([^"]+)"', open(os.path.join(SRC, "shop-config.js"), encoding="utf-8").read())[1]

def slug(t):
    t = unicodedata.normalize("NFD", t.lower().replace("đ", "d"))
    return re.sub(r"[^a-z0-9]+", "-", "".join(c for c in t if not unicodedata.combining(c))).strip("-")

def ma_video(link):
    m = re.search(r"(?:youtube(?:-nocookie)?\.com/(?:watch\?(?:[^#]*&)?v=|shorts/|embed/|live/)|youtu\.be/)([\w-]{11})", link)
    return m[1] if m else ""

def khoa_anh(link):
    """Khóa của một ảnh cần chép về web: mã tệp Google Drive hoặc chính link ảnh. Trả "" nếu là video hoặc tên ảnh có sẵn trên web.
    imgUrl() trong shop.js và quan-ly.js tra bảng ảnh đã chép (window.SP_ANH_CHEP) theo đúng khóa này."""
    if not re.match(r"https?://", link, re.I) or ma_video(link): return ""
    m = re.search(r"drive\.google\.com/(?:file/d/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?id=)([\w-]{20,})", link)
    return m[1] if m else link

def seo_chung(*viec):
    """Gọi các hàm trong seo-chung.js: seo_chung(["diaChi", tên, mã, [địa chỉ đã có]], ...) trả danh sách kết quả."""
    r = subprocess.run(["node", os.path.join(SRC, "seo-chung.js")], input=json.dumps(viec), capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(r.stdout)
