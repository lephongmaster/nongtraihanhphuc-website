# -*- coding: utf-8 -*-
"""Thử nguồn video (nguon/video.py) bằng dữ liệu giả: không vào mạng, không ghi gì vào kho mã.
Chạy: python3 _src/thu/thu-video.py  (đạt thì in "VIDEO OK")"""
import contextlib, copy, datetime, http.server, io, json, os, subprocess, sys, tempfile, threading
sys.dont_write_bytecode = True
SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [SRC, os.path.join(SRC, "nguon")]
import anh, chu_de, nhom_video, video as V
from PIL import Image

NHOM, BO = [(*n[:4], "PLthu" + n[0]) for n in nhom_video.NHOM], "PLthu-khong-len-web"
GIO = datetime.datetime(2027, 1, 10, 8, 0, tzinfo=datetime.timezone.utc)
phut = lambda n: datetime.timedelta(minutes=n)
ma = lambda i: f"video{i:06d}"


def vid(ten, **k):
    return {"ten": ten, "dang": "2027-01-10T07:00:00Z", "kenh": nhom_video.KENH, "trucTiep": "none", "trangThai": "public", "taiLen": "processed",
            "nhung": True, "dai": "PT1M5S", "tuoi": False, "rong": 405, "cao": 720, "congKhai": True, "hoiVien": False, **k}


def dl(video, **nhom):
    """Đúng dạng link /exec trả về. bo: các video trong danh sách phát "Không lên web"."""
    return {"ok": True, "luc": "", "kenh": nhom_video.KENH, "tong": len(video) or 1, "hoiVien": 0, "kin": 0, "video": video,
            "nhom": [{"id": n[4], "ten": n[3], "video": nhom.get(n[0].replace("-", "_"), [])} for n in NHOM] + [{"id": BO, "ten": nhom_video.KHONG_LEN_WEB[0], "video": nhom.get("bo", [])}]}


class Thu:
    """Một thư mục web giả: chạy đồng bộ rồi đọc lại video.json."""
    def __init__(self):
        self.d = tempfile.mkdtemp(); self.tep = os.path.join(self.d, "video.json"); self.hong = set(); self.da_lam = []; self.anh = os.path.join(self.d, "img")
        os.makedirs(self.anh)
    def lam(self, m, doc, cho):
        if m in self.hong and cho: raise LookupError("YouTube chưa tạo xong khung hình")
        self.da_lam.append(m); anh.ghi(Image.new("RGB", (720, 998) if doc else (1280, 720), "#2a5"), m)
        return f"{int(m[-6:]):016x}", False
    def chay(self, d, gio=GIO, **k):
        anh.IMG = anh.anh_nho.IMG = self.anh
        with contextlib.redirect_stdout(io.StringIO()): doi, ke = V.dong_bo(copy.deepcopy(d), NHOM, self.tep, self.lam, gio, bo=BO, **k)
        self.ds = {v["id"]: v for v in json.load(open(self.tep, encoding="utf-8"))["video"]} if os.path.exists(self.tep) else {}
        return doi, "\n".join(ke)


# 1. Video mới vào đúng nhóm, tên gọn, có ảnh bìa đủ cỡ, mới nhất đứng đầu
t = Thu()
A = {ma(1): vid("CÁCH TRỒNG TRE TỨ QUÝ ĐÚNG KỸ THUẬT ??? #tretuquy #mangtre", dang="2027-01-09T07:00:00Z"),
     ma(2): vid("Giao 500 Cây Giống Về Gia Lai | Nông Trại Hạnh Phúc", rong=1280),
     ma(3): vid("Cách nuôi dê sinh sản")}
doi, ke = t.chay(dl(A, ky_thuat_trong=[ma(1)], delivery=[ma(2)], dat_giong=[ma(2)]))
assert doi and list(t.ds) == [ma(2), ma(1)], t.ds
assert t.ds[ma(1)]["t"] == "Cách Trồng Tre Tứ Quý Đúng Kỹ Thuật?" and t.ds[ma(1)]["nhom"] == ["ky-thuat-trong"] and t.ds[ma(1)]["short"] and t.ds[ma(1)]["giay"] == 65
assert t.ds[ma(2)]["t"] == "Giao 500 Cây Giống Về Gia Lai" and t.ds[ma(2)]["nhom"] == ["delivery", "dat-giong"] and not t.ds[ma(2)]["short"]
assert "* Thêm video: Giao 500 Cây Giống Về Gia Lai (Giao giống, Đặt giống)" in ke and "Không lên web: Cách nuôi dê sinh sản (không nói tới tre, măng)" in ke and ma(3) not in t.ds
assert all(os.path.exists(os.path.join(t.anh, d, ma(i) + ".webp")) for i in (1, 2) for d in (".", "640", "240"))

# 2. Không có gì mới thì không đụng tệp nào
moc = os.stat(t.tep).st_mtime_ns
doi, _ = t.chay(dl(A, ky_thuat_trong=[ma(1)], delivery=[ma(2)], dat_giong=[ma(2)]))
assert not doi and os.stat(t.tep).st_mtime_ns == moc and t.da_lam == [ma(2), ma(1)]

# 3. Đổi tên, đổi nhóm trên YouTube thì web theo, ảnh bìa giữ nguyên
A[ma(1)]["ten"] = "Trồng tre đúng cách"
doi, ke = t.chay(dl(A, cham_soc=[ma(1)], delivery=[ma(2)]))
assert "* Đổi tên video: Trồng tre đúng cách" in ke and "* Chuyển nhóm video: Trồng tre đúng cách (Chăm sóc)" in ke
assert doi and t.ds[ma(1)]["t"] == "Trồng tre đúng cách" and t.ds[ma(1)]["nhom"] == ["cham-soc"] and t.ds[ma(2)]["nhom"] == ["delivery"] and len(t.da_lam) == 2

# 3b. Ngài không chọn danh sách phát nào: máy tự nhận ra video hợp với web, xếp đúng nhóm. Không hợp, không chắc, hoặc video cũ thì không lên
t = Thu(); hop = "Cách trồng Tre Tứ Quý trên đất phèn #tretuquy"
B = {ma(1): vid("Giao 1200 cây giống Tre Tứ Quý về Đắk Lắk #tretuquy"), ma(2): vid("Tại sao măng Tre Tứ Quý lên quá nhỏ? #mangtre #tretuquy"),
     ma(3): vid("Nuôi dê dưới tán Tre Tứ Quý #tretuquy"), ma(4): vid("Cách chăm sóc mai tứ quý #tretuquy"), ma(5): vid("Một ngày ở vườn Tre Tứ Quý #tretuquy"),
     ma(6): vid(hop, dang=V.TU_NGAY), ma(7): vid(hop, hoiVien=True), ma(8): vid(hop, dang="2026-12-21T11:00:32Z")}
nhom_cua = lambda: {int(m[-6:]): "+".join(v["nhom"]) for m, v in t.ds.items()}
_, ke = t.chay(dl(B)); assert nhom_cua() == {1: "delivery", 2: "cham-soc", 8: "ky-thuat-trong"}, (nhom_cua(), ke)
assert "* Thêm video: Giao 1200 cây giống Tre Tứ Quý về Đắk Lắk (Giao giống)" in ke and "Một ngày ở vườn Tre Tứ Quý (chưa rõ nhóm)" in ke and "(nói chuyện khác: nuôi)" in ke and "(đang dành cho hội viên)" in ke, ke
# Ngài chọn thì theo Ngài: đổi nhóm, đưa thêm video máy không chắc. "Không lên web" thì gỡ ngay, dù có nằm trong nhóm nào
_, ke = t.chay(dl(B, visit=[ma(1), ma(5)], harvest=[ma(2), ma(6)], bo=[ma(2), ma(8)])); assert nhom_cua() == {1: "visit", 5: "visit", 6: "harvest"} and ke.count("* Gỡ video") == 2, (nhom_cua(), ke)
t.chay(dl(B)); t.chay(dl(B), GIO + phut(16)); assert nhom_cua() == {1: "delivery", 2: "cham-soc", 8: "ky-thuat-trong"}, nhom_cua()   # bỏ khỏi các danh sách thì máy lại tự xếp
B[ma(1)]["ten"] = "Nuôi ong lấy mật"; t.chay(dl(B), GIO + phut(20)); _, ke = t.chay(dl(B), GIO + phut(36)); assert 1 not in nhom_cua() and "* Gỡ video: Giao 1200" in ke, ke   # đổi tên thành chuyện khác

# 3c. Video cũ của thư viện soạn tay: chưa chọn danh sách phát thì giữ nhóm ghi sẵn, chọn rồi thì theo Ngài, "Không lên web" hoặc xóa trên YouTube thì gỡ
t = Thu(); C = {ma(i): vid(f"Chuyện vườn {i}", dang="2023-05-01T03:00:00Z") for i in range(1, 6)}; tay = {ma(1): "visit", ma(2): "harvest", ma(3): "delivery"}
t.chay(dl(C), tay=tay); assert nhom_cua() == {1: "visit", 2: "harvest", 3: "delivery"}, nhom_cua()
_, ke = t.chay(dl(C, cham_soc=[ma(1)], bo=[ma(2)]), tay=tay); assert nhom_cua() == {1: "cham-soc", 3: "delivery"} and "* Gỡ video: Chuyện vườn 2" in ke, (nhom_cua(), ke)
del C[ma(3)]; t.chay(dl(C), tay=tay); t.chay(dl(C), GIO + phut(16), tay=tay); assert nhom_cua() == {1: "visit", 2: "harvest"}, nhom_cua()

# 3d. Hơn 600 tên video thật (mọi video trên kênh tới 21/12/2026, và tên gặp ở kênh khác), đã ghi sẵn nhóm đúng. "khac" là không liên quan, "chung" là
# đúng chủ đề mà không thuộc nhóm nào. Không được lọt video lạ nào, không được xếp nhầm nhóm nào, kể cả khi mọi tên đều gắn #tretuquy
TEN = [x.split("\t") for x in open(os.path.join(SRC, "thu", "ten-video.tsv"), encoding="utf-8").read().splitlines()[1:]]
sai = [(n, dung, x) for dung, ten in TEN for x in (ten, ten + " #tretuquy") for n in [chu_de.nhan(x)[0]] if n and n not in dung.split("/")]
assert not sai, "\n".join(map(str, sai))
nhan_ra = sum(bool(chu_de.nhan(ten)[0]) for _, ten in TEN); print(f"Nhận ra {nhan_ra} trên {len(TEN)} tên, không nhầm tên nào"); assert nhan_ra >= 230

# 4. Video khách chưa xem được thì không lên, xem được rồi thì tự lên; đang có trên web mà chuyển thành video hội viên thì gỡ ngay
for k in ({"hoiVien": True}, {"kenh": "UCkhac"}, {"trangThai": "unlisted"}, {"trucTiep": "upcoming"}, {"trucTiep": "live"}, {"taiLen": "uploaded"}, {"tuoi": True}, {"nhung": False}, {"congKhai": False}):
    t = Thu(); d = dl({ma(1): vid("Video một"), ma(2): vid("Video hai", **k)}, visit=[ma(1), ma(2)])
    _, ke = t.chay(d); assert list(t.ds) == [ma(1)] and "Chưa lên web: Video hai" in ke, (k, ke)
    d["video"][ma(2)] = vid("Video hai"); t.chay(d); assert set(t.ds) == {ma(1), ma(2)}, k
    d["video"][ma(2)] = vid("Video hai", **k); t.chay(d); assert set(t.ds) == {ma(1)}, k

# 5. Gỡ video: vắng một lần chưa gỡ, vắng tiếp sau 15 phút mới gỡ, thấy lại thì thôi
t = Thu(); hai = {ma(1): vid("Một"), ma(2): vid("Hai")}
t.chay(dl(hai, visit=[ma(1), ma(2)]))
t.chay(dl(hai, visit=[ma(1)])); assert "vang" in t.ds[ma(2)]
t.chay(dl(hai, visit=[ma(1)]), GIO + phut(10)); assert ma(2) in t.ds
t.chay(dl(hai, visit=[ma(1), ma(2)]), GIO + phut(12)); assert "vang" not in t.ds[ma(2)]
t.chay(dl(hai, visit=[ma(1)]), GIO + phut(20)); assert ma(2) in t.ds
doi, ke = t.chay(dl(hai, visit=[ma(1)]), GIO + phut(36)); assert doi and list(t.ds) == [ma(1)] and "* Gỡ video: Hai" in ke

# 6. Nhiều video cùng biến mất: chờ một ngày, trong lúc đó video mới vẫn lên. Ngài cố ý bỏ thì có lệnh gỡ ngay
t = Thu(); muoi = {ma(i): vid(f"Video {i}") for i in range(1, 11)}
t.chay(dl(muoi, visit=list(muoi)))
it = {**muoi, ma(11): vid("Video mới")}
t.chay(dl(it, visit=[ma(1), ma(11)])); assert len(t.ds) == 11
t.chay(dl(it, visit=[ma(1), ma(11)]), GIO + phut(60)); assert len(t.ds) == 11
chep = open(t.tep, "rb").read()
t.chay(dl(it, visit=[ma(1), ma(11)]), GIO + phut(60 * 24 + 1)); assert set(t.ds) == {ma(1), ma(11)}
open(t.tep, "wb").write(chep); t.chay(dl(it, visit=[ma(1), ma(11)]), GIO + phut(61), cho_xoa=True); assert set(t.ds) == {ma(1), ma(11)}

# 7. YouTube chưa tạo xong khung hình: video đó chờ lượt sau, video khác vẫn lên. Quá một ngày thì dùng tạm khung đang có
t = Thu(); t.hong = {ma(2)}
_, ke = t.chay(dl(hai, visit=[ma(1), ma(2)])); assert list(t.ds) == [ma(1)] and "Chờ ảnh: Hai" in ke and "* Thêm video: Hai" not in ke
t.chay(dl(hai, visit=[ma(1), ma(2)]), GIO + phut(60 * 24)); assert set(t.ds) == {ma(1), ma(2)}

# 8. Ngài xếp cả trăm video cũ cùng lúc: mỗi lượt làm một phần, lượt nào cũng xong, cuối cùng đủ hết
t = Thu(); nhieu = {ma(i): vid(f"Video {i}") for i in range(1, 41)}
for con in (15, 30, 40, 40): t.chay(dl(nhieu, visit=list(nhieu))); assert len(t.ds) == con, len(t.ds)

# 9. Tên video: giữ lời Ngài đặt, chỉ bỏ hashtag, số điện thoại, tên kênh
for goc, gon in (("Cách Ủ Phân | Nông Trại Hạnh Phúc", "Cách Ủ Phân"), ("BÁN MĂNG KHÔ | 0979.978.394", "Bán Măng Khô"), ("Khi nào lên măng?#tretuquy", "Khi nào lên măng?"),
                 ("  Giao   200 cây !!!  #a #b", "Giao 200 cây!"), ("#tretuquy #mangtre", "#tretuquy #mangtre"), ("Trồng 6-8 tháng có măng 🎋", "Trồng 6-8 tháng có măng 🎋")):
    assert V.ten_gon(goc) == gon, (goc, V.ten_gon(goc))

# 10. Nguồn hỏng kiểu gì cũng không được đụng tới web, và phải báo lỗi (mã thoát 1)
t = Thu(); tot = dl(hai, visit=[ma(1), ma(2)]); t.chay(tot); moc = open(t.tep, "rb").read()
def sua(f): d = copy.deepcopy(tot); f(d); return json.dumps(d).encode()
HONG = {"mất mạng": None, "trang lỗi của Google": b"<html>Sorry, unable to open the file</html>", "rỗng": b"", "đứt giữa chừng": json.dumps(tot).encode()[:200],
        "báo lỗi": b'{"ok": false, "loi": "quota"}', "danh sách trơn": b"[]", "kênh khác": sua(lambda d: d.update(kenh="UCkhac")), "không có video nào": sua(lambda d: d.update(tong=0)),
        "thiếu một danh sách phát": sua(lambda d: d["nhom"].pop(3)), "thiếu tên": sua(lambda d: d["video"][ma(1)].pop("ten")), "thiếu cờ hội viên": sua(lambda d: d["video"][ma(1)].pop("hoiVien")),
        "mã lạ": sua(lambda d: d["nhom"][0]["video"].append("../../x")), "ngày lạ": sua(lambda d: d["video"][ma(1)].update(dang="hôm qua")),
        "thiếu danh sách Không lên web": sua(lambda d: d["nhom"].pop())}
class May(http.server.BaseHTTPRequestHandler):
    tra = b""
    def do_GET(self):
        self.send_response(500 if May.tra is None else 200); self.end_headers(); self.wfile.write(May.tra or b"")
    def log_message(self, *a): pass
may = http.server.HTTPServer(("127.0.0.1", 0), May); threading.Thread(target=may.serve_forever, daemon=True).start()
CHAY = f"""import sys, time; sys.dont_write_bytecode = True; time.sleep = lambda s: None
sys.path[:0] = [{SRC!r}, {os.path.join(SRC, 'nguon')!r}]
import anh, nhom_video, video, datetime
nhom_video.NHOM = {NHOM!r}; nhom_video.KHONG_LEN_WEB = ("Không lên web", {BO!r}); anh.IMG = {t.anh!r}; goc = video.dong_bo
video.dong_bo = lambda d, nhom, **k: goc(d, nhom, {t.tep!r}, bay_gio=datetime.datetime.fromisoformat({GIO.isoformat()!r}), **k)
video.main()"""
def chay_that(tra):
    May.tra = tra
    return subprocess.run([sys.executable, "-c", CHAY], capture_output=True, text=True, env={**os.environ, "VIDEO_LINK": f"http://127.0.0.1:{may.server_port}/exec", "no_proxy": "*", "NO_PROXY": "*"})
for ten, tra in HONG.items():
    r = chay_that(tra)
    assert r.returncode == 1 and r.stdout.startswith("LỖI ") and "Traceback" not in r.stderr and open(t.tep, "rb").read() == moc, (ten, r.returncode, r.stdout, r.stderr[-800:])
r = chay_that(json.dumps(tot).encode()); assert r.returncode == 0 and "Video không đổi" in r.stdout, r
r = chay_that(sua(lambda d: d["video"][ma(1)].update(ten="Tên mới"))); assert r.returncode == 0 and "* Đổi tên video: Tên mới" in r.stdout and "Tên mới" in open(t.tep, encoding="utf-8").read(), r
print("VIDEO OK")
