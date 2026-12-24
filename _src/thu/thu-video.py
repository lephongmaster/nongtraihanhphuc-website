# -*- coding: utf-8 -*-
"""Thử nguồn video (nguon/video.py) bằng dữ liệu giả: không vào mạng, không ghi gì vào kho mã.
Chạy: python3 _src/thu/thu-video.py  (đạt thì in "VIDEO OK")"""
import contextlib, copy, datetime, http.server, io, json, os, re, subprocess, sys, tempfile, threading, urllib.error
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


CO, KHONG = (lambda *nhom: {"co": True, "nhom": list(nhom)}), {"co": False, "nhom": []}
class Thu:
    """Một thư mục web giả: chạy đồng bộ rồi đọc lại video.json. tl: câu trả lời của chủ web, co: những video đã bấm "Có"."""
    def __init__(self, co=()):
        self.d = tempfile.mkdtemp(); self.tep = os.path.join(self.d, "video.json"); self.hong = set(); self.da_lam = []; self.anh = os.path.join(self.d, "img")
        os.makedirs(self.anh); self.tl = {ma(i): CO() for i in co}
    def lam(self, m, doc, cho):
        if m in self.hong and cho: raise LookupError("YouTube chưa tạo xong khung hình")
        self.da_lam.append(m); anh.ghi(Image.new("RGB", (720, 998) if doc else (1280, 720), "#2a5"), m)
        return f"{int(m[-6:]):016x}", False
    def chay(self, d, gio=GIO, **k):
        anh.IMG = anh.anh_nho.IMG = self.anh
        with contextlib.redirect_stdout(io.StringIO()): doi, ke = V.dong_bo(copy.deepcopy(d), NHOM, copy.deepcopy(self.tl), self.tep, self.lam, gio, bo=BO, **k)
        self.kho = json.load(open(self.tep, encoding="utf-8")) if os.path.exists(self.tep) else {"video": [], "cho": [], "bo_qua": [], "cu": [], "vuong": {}}
        self.ds = {v["id"]: v for v in self.kho["video"]}
        return doi, "\n".join(ke)
    def web(self): return {int(m[-6:]): "+".join(v["nhom"]) for m, v in self.ds.items()}
    def cho(self): return {int(v["id"][-6:]): "+".join(v["nhom"]) for v in self.kho["cho"]}
    def cu(self): return {v["id"]: v.get("ly_do") or "+".join(v["nhom"]) for v in self.kho["cu"]}


# 1. Chủ web bấm "Có" thì video vào đúng nhóm, tên gọn, có ảnh bìa đủ cỡ, mới nhất đứng đầu
t = Thu(co=(1, 2))
A = {ma(1): vid("CÁCH TRỒNG TRE TỨ QUÝ ĐÚNG KỸ THUẬT ??? #tretuquy #mangtre", dang="2027-01-09T07:00:00Z"),
     ma(2): vid("Giao 500 Cây Giống Về Gia Lai | Nông Trại Hạnh Phúc", rong=1280),
     ma(3): vid("Cách nuôi dê sinh sản")}
doi, ke = t.chay(dl(A, ky_thuat_trong=[ma(1)], delivery=[ma(2)], dat_giong=[ma(2)]))
assert doi and list(t.ds) == [ma(2), ma(1)], t.ds
assert t.ds[ma(1)]["t"] == "Cách Trồng Tre Tứ Quý Đúng Kỹ Thuật?" and t.ds[ma(1)]["nhom"] == ["ky-thuat-trong"] and t.ds[ma(1)]["short"] and t.ds[ma(1)]["giay"] == 65
assert t.ds[ma(2)]["t"] == "Giao 500 Cây Giống Về Gia Lai" and t.ds[ma(2)]["nhom"] == ["delivery", "dat-giong"] and not t.ds[ma(2)]["short"]
assert "* Thêm video: Giao 500 Cây Giống Về Gia Lai (Giao giống, Đặt giống)" in ke and "* Không hỏi vì không hợp với web: Cách nuôi dê sinh sản (không nói tới tre, măng)" in ke and ma(3) not in t.ds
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

# 3b. Chưa trả lời thì không video nào lên. Chỉ hỏi video hợp với web; không hợp thì kể riêng; video cũ thì để ở "cu"; video hội viên thì không nhắc tới
t = Thu(); hop = "Cách trồng Tre Tứ Quý trên đất phèn #tretuquy"
B = {ma(1): vid("Giao 1200 cây giống Tre Tứ Quý về Đắk Lắk #tretuquy"), ma(2): vid("Tại sao măng Tre Tứ Quý lên quá nhỏ? #mangtre #tretuquy"),
     ma(3): vid("Nuôi dê dưới tán Tre Tứ Quý #tretuquy"), ma(4): vid("Cách chăm sóc mai tứ quý #tretuquy"), ma(5): vid("Một ngày ở vườn Tre Tứ Quý #tretuquy"),
     ma(6): vid(hop, dang=V.TU_NGAY), ma(7): vid(hop, hoiVien=True), ma(8): vid(hop, dang="2026-12-21T11:00:32Z"), ma(9): vid(hop, kenh="UCkhac")}
doi, ke = t.chay(dl(B)); assert doi and not t.ds and t.cho() == {1: "delivery", 2: "cham-soc", 5: "", 8: "ky-thuat-trong"} and [v["id"] for v in t.kho["bo_qua"]] == [ma(4), ma(3)], (t.kho, ke)
assert "* Chờ chủ web trả lời: Giao 1200 cây giống Tre Tứ Quý về Đắk Lắk (Giao giống)" in ke and "* Chờ chủ web trả lời: Một ngày ở vườn Tre Tứ Quý (chưa rõ nhóm)" in ke and "* Không hỏi vì không hợp với web: Nuôi dê dưới tán Tre Tứ Quý (nói chuyện khác: nuôi)" in ke
assert "* Thêm" not in ke and "(đang dành cho hội viên)" in ke and all(x not in open(t.tep, encoding="utf-8").read() for x in (ma(7), ma(9))) and not t.da_lam and t.cu() == {ma(6): "ky-thuat-trong"}, t.kho["cu"]
doi, ke = t.chay(dl(B)); assert not doi and "* " not in ke, ke
# Có thì lên, đúng nhóm chủ web chọn. Không thì thôi. Chưa trả lời thì vẫn chờ. Video máy bỏ qua mà chủ web muốn thì cũng lên
t.tl = {ma(1): CO(), ma(2): KHONG, ma(5): CO("visit"), ma(3): CO("cham-soc", "harvest")}
_, ke = t.chay(dl(B)); assert t.web() == {1: "delivery", 5: "visit", 3: "cham-soc+harvest"} and t.cho() == {8: "ky-thuat-trong"} and [v["id"] for v in t.kho["bo_qua"]] == [ma(4)], (t.kho, ke)
assert "* Thêm video: Giao 1200 cây giống Tre Tứ Quý về Đắk Lắk (Giao giống)" in ke and "* Chủ web không đưa lên: Tại sao măng Tre Tứ Quý lên quá nhỏ?" in ke, ke
# Đổi ý: bấm "Không" thì gỡ ngay, bấm "Có" thì lên, đổi nhóm thì web theo
t.tl |= {ma(1): KHONG, ma(2): CO(), ma(5): CO("thu-hoach")}; _, ke = t.chay(dl(B)); assert t.web() == {2: "cham-soc", 5: "thu-hoach", 3: "cham-soc+harvest"} and "* Gỡ video: Giao 1200" in ke and "* Chuyển nhóm video: Một ngày ở vườn Tre Tứ Quý (Thu hoạch)" in ke, ke
# Rút câu "Có": hỏi lại, và chờ thấy hai lượt liền mới gỡ, phòng khi trang quản lý trả thiếu
del t.tl[ma(2)]; _, ke = t.chay(dl(B), GIO + phut(1)); assert 2 in t.web() and t.cho() == {2: "cham-soc", 8: "ky-thuat-trong"} and "Chủ web rút lại câu trả lời, chờ ít phút" in ke, ke
_, ke = t.chay(dl(B), GIO + phut(17)); assert 2 not in t.web() and 2 in t.cho() and "* Gỡ video: Tại sao măng" in ke, ke
# Đã có câu "Có" thì đổi tên thành gì cũng ở lại; rời nhóm trên YouTube cũng ở lại
B[ma(5)]["ten"] = "Nuôi ong lấy mật"; _, ke = t.chay(dl(B)); assert t.web()[5] == "thu-hoach" and "* Đổi tên video: Nuôi ong lấy mật" in ke, ke
# Danh sách phát trên YouTube: nói nhóm khi hỏi, video cũ nằm trong đó cũng được hỏi. "Không lên web" thì thắng cả câu "Có", và trang quản lý biết vì sao
t = Thu(); _, ke = t.chay(dl(B, visit=[ma(1)], harvest=[ma(6), ma(3)])); assert not t.ds and t.cho() == {1: "visit", 2: "cham-soc", 3: "harvest", 6: "harvest", 8: "ky-thuat-trong"} and not t.kho["cu"], (t.kho, ke)
t.tl = {ma(1): CO(), ma(6): CO("cham-soc"), ma(8): CO()}; t.chay(dl(B, visit=[ma(1)], harvest=[ma(6)], bo=[ma(8), ma(2)])); assert t.web() == {1: "visit", 6: "cham-soc"} and 2 not in t.cho() and list(t.kho["vuong"]) == [ma(8)] and "Không lên web" in t.kho["vuong"][ma(8)], t.kho
_, ke = t.chay(dl(B, visit=[ma(1)], bo=[ma(1), ma(8)])); assert t.web() == {6: "cham-soc"} and "* Gỡ video: Giao 1200" in ke, ke
# Đã đồng ý mà chưa lên được: chưa biết nhóm, khách chưa xem được, mã không có trên kênh. Lý do không nói video riêng tư hay dành cho hội viên
t = Thu(co=(4, 7, 9, 77)); t.chay(dl(B)); assert not t.ds and t.kho["vuong"] == {ma(4): "chưa chọn nhóm", ma(7): V.KHO_XEM, ma(9): V.KHO_XEM, ma(77): V.KHO_XEM}, t.kho["vuong"]
# Chỉ kể 20 video bỏ qua gần nhất, còn lại xếp vào video cũ, không mất video nào
t = Thu(); t.chay(dl({ma(i): vid(f"Nuôi rùa ngày {i}", dang=f"2027-01-{i:02}T07:00:00Z") for i in range(1, 30)})); assert [v["id"] for v in t.kho["bo_qua"]] == [ma(i) for i in range(29, 9, -1)]
assert list(t.cu()) == [ma(i) for i in range(9, 0, -1)] and all(t.cu().values()), t.kho["cu"]

# 3c. Video có trên web từ trước khi có phần hỏi (và thư viện soạn tay): ở lại, không hỏi. Đổi tên, bỏ khỏi danh sách phát cũng ở lại. "Không" hoặc xóa trên YouTube thì gỡ
t = Thu(); C = {ma(i): vid(f"Chuyện vườn {i}", dang="2023-05-01T03:00:00Z") for i in range(1, 7)}; tay = {ma(1): "visit", ma(2): "harvest", ma(3): "delivery"}
json.dump({"video": [{"id": ma(6), "t": "Chuyện vườn 6", "d": "2023-05-01T03:00:00Z", "nhom": ["cham-soc"], "giay": 65, "short": True}]}, open(t.tep, "w", encoding="utf-8")); t.lam(ma(6), True, False)
t.chay(dl(C), tay=tay); assert t.web() == {1: "visit", 2: "harvest", 3: "delivery", 6: "cham-soc"} and not t.cho() and not any("dong_y" in v for v in t.ds.values()), t.kho
C[ma(6)]["ten"] = "Bán vả tươi"; _, ke = t.chay(dl(C, cham_soc=[ma(1)], bo=[ma(2)]), tay=tay); assert t.web() == {1: "cham-soc", 3: "delivery", 6: "cham-soc"} and "* Gỡ video: Chuyện vườn 2" in ke, (t.web(), ke)
t.tl = {ma(1): KHONG, ma(6): CO("dat-giong")}; t.chay(dl(C), tay=tay); assert t.web() == {2: "harvest", 3: "delivery", 6: "dat-giong"}, t.web()
t.tl = {}; t.chay(dl(C), tay=tay); assert t.web() == {1: "visit", 2: "harvest", 3: "delivery", 6: "dat-giong"}, t.web()   # đổi nhóm rồi rút câu trả lời: video vẫn ở lại vì có trên web từ trước
del C[ma(3)]; t.chay(dl(C), tay=tay); assert 3 in t.web(); t.chay(dl(C), GIO + phut(16), tay=tay); assert set(t.web()) == {1, 2, 6}, t.web()

# 3d. Video cũ chưa có trên web: kể hết trong "cu", kèm nhóm xếp sẵn hoặc lý do không hợp, không nằm trong "cho" nên không nhắn chủ web.
# Khách chưa xem được trên YouTube (riêng tư, không công khai, dành cho hội viên...) thì không một chữ nào lọt ra tệp công khai hay nhật ký
cu = lambda ten, **k: vid(ten, dang="2024-05-01T03:00:00Z", **k); XEP = next(iter(nhom_video.CU)); t = Thu()
D = {ma(1): cu("Cách chăm sóc Tre Tứ Quý mùa khô #tretuquy"), ma(2): cu("Nuôi dê dưới tán Tre Tứ Quý", rong=1280), ma(3): cu("Một ngày ở vườn Tre Tứ Quý"), XEP: cu("Tên không nói gì"), ma(8): vid("Cách trồng Tre Tứ Quý trên đất phèn"),
     **{ma(20 + i): cu(f"Bí mật {i}", **k) for i, k in enumerate(({"hoiVien": True}, {"trangThai": "private", "congKhai": False}, {"trangThai": "unlisted"}, {"congKhai": False}, {"kenh": "UCkhac"}, {"tuoi": True}, {"nhung": False}, {"trucTiep": "upcoming"}))}}
doi, ke = t.chay(dl(D)); tep = open(t.tep, encoding="utf-8").read()
assert doi and t.cu() == {ma(1): "cham-soc", ma(2): "nói chuyện khác: nuôi", ma(3): "", XEP: nhom_video.CU[XEP]} and t.cho() == {8: "ky-thuat-trong"} and not t.ds, t.kho
assert [v.get("ngang", False) for v in t.kho["cu"]] == [v["id"] == ma(2) for v in t.kho["cu"]] and "Bí mật" not in tep + ke and not any(ma(20 + i) in tep + ke for i in range(8)) and "chọn: còn 4" in ke, (tep, ke)
doi, ke = t.chay(dl(D)); assert not doi and "* " not in ke, ke
# "Có" thì lên đúng nhóm được chọn, kể cả video máy thấy không hợp; "Không" thì thôi hỏi; chưa trả lời thì vẫn ở đó
t.tl = {ma(1): CO("cham-soc"), ma(2): CO("visit"), ma(3): KHONG}; _, ke = t.chay(dl(D)); assert t.web() == {1: "cham-soc", 2: "visit"} and t.cu() == {XEP: nhom_video.CU[XEP]} and "* Thêm video: Cách chăm sóc Tre Tứ Quý mùa khô (Chăm sóc)" in ke, (t.kho, ke)
# Đã đồng ý rồi mà chủ web chuyển video sang riêng tư: gỡ ngay, không nhắc tên nữa. Rút câu "Có": gỡ sau ít phút, về lại "Video cũ" chứ không thành video mới
D[ma(2)] |= {"trangThai": "private", "congKhai": False}; t.chay(dl(D)); assert t.web() == {1: "cham-soc"} and t.kho["vuong"] == {ma(2): V.KHO_XEM} and "Nuôi dê" not in open(t.tep, encoding="utf-8").read(), t.kho
del t.tl[ma(1)]; t.chay(dl(D), GIO + phut(1)); assert 1 in t.web(); t.chay(dl(D), GIO + phut(17)); assert not t.ds and ma(1) in t.cu() and t.cho() == {8: "ky-thuat-trong"}, t.kho

# 3e. Hơn 600 tên video thật (mọi video trên kênh tới 21/12/2026, và tên gặp ở kênh khác), đã ghi sẵn nhóm đúng. "khac" là không liên quan, "chung" là
# đúng chủ đề mà không thuộc nhóm nào. Không được lọt video lạ nào, không được xếp nhầm nhóm nào, kể cả khi mọi tên đều gắn #tretuquy
TEN = [x.split("\t") for x in open(os.path.join(SRC, "thu", "ten-video.tsv"), encoding="utf-8").read().splitlines()[1:]]
sai = [(n, dung, x) for dung, ten in TEN for x in (ten, ten + " #tretuquy") for n in [chu_de.nhan(x)[0]] if n and n not in dung.split("/")]
assert not sai, "\n".join(map(str, sai))
nhan_ra = sum(bool(chu_de.nhan(ten)[0]) for _, ten in TEN); print(f"Nhận ra {nhan_ra} trên {len(TEN)} tên, không nhầm tên nào"); assert nhan_ra >= 230

# 4. Video khách chưa xem được thì dù đã đồng ý cũng không lên, xem được rồi thì tự lên; đang có trên web mà chuyển thành video hội viên thì gỡ ngay
for k in ({"hoiVien": True}, {"kenh": "UCkhac"}, {"trangThai": "unlisted"}, {"trucTiep": "upcoming"}, {"trucTiep": "live"}, {"taiLen": "uploaded"}, {"tuoi": True}, {"nhung": False}, {"congKhai": False}):
    t = Thu(co=(1, 2)); d = dl({ma(1): vid("Video một"), ma(2): vid("Video hai", **k)}, visit=[ma(1), ma(2)])
    _, ke = t.chay(d); assert list(t.ds) == [ma(1)] and f"Chưa lên web: {ma(2) if 'hoiVien' in k else 'Video hai'} (" in ke and t.kho["vuong"] == {ma(2): V.KHO_XEM} and "Video hai" not in open(t.tep, encoding="utf-8").read(), (k, ke)
    d["video"][ma(2)] = vid("Video hai"); t.chay(d); assert set(t.ds) == {ma(1), ma(2)}, k
    d["video"][ma(2)] = vid("Video hai", **k); t.chay(d); assert set(t.ds) == {ma(1)}, k

# 5. Gỡ video không còn trên kênh: vắng một lần chưa gỡ, vắng tiếp sau 15 phút mới gỡ, thấy lại thì thôi
t = Thu(co=(1, 2)); hai = {ma(1): vid("Một"), ma(2): vid("Hai")}; mot = {ma(1): hai[ma(1)]}
t.chay(dl(hai, visit=[ma(1), ma(2)]))
t.chay(dl(mot, visit=[ma(1)])); assert "vang" in t.ds[ma(2)]
t.chay(dl(mot, visit=[ma(1)]), GIO + phut(10)); assert ma(2) in t.ds
t.chay(dl(hai, visit=[ma(1), ma(2)]), GIO + phut(12)); assert "vang" not in t.ds[ma(2)]
t.chay(dl(mot, visit=[ma(1)]), GIO + phut(20)); assert ma(2) in t.ds
doi, ke = t.chay(dl(mot, visit=[ma(1)]), GIO + phut(36)); assert doi and list(t.ds) == [ma(1)] and "* Gỡ video: Hai" in ke

# 6. Nhiều video cùng biến mất, hoặc mọi câu trả lời cùng mất: chờ một ngày, trong lúc đó video mới vẫn lên. Chủ web cố ý bỏ thì có lệnh gỡ ngay
t = Thu(co=range(1, 12)); muoi = {ma(i): vid(f"Video {i}") for i in range(1, 11)}
t.chay(dl(muoi, visit=list(muoi)))
it = {ma(1): muoi[ma(1)], ma(11): vid("Video mới")}
t.chay(dl(it, visit=[ma(1), ma(11)])); assert len(t.ds) == 11
t.chay(dl(it, visit=[ma(1), ma(11)]), GIO + phut(60)); assert len(t.ds) == 11
chep = open(t.tep, "rb").read()
t.chay(dl(it, visit=[ma(1), ma(11)]), GIO + phut(60 * 24 + 1)); assert set(t.ds) == {ma(1), ma(11)}
open(t.tep, "wb").write(chep); t.chay(dl(it, visit=[ma(1), ma(11)]), GIO + phut(61), cho_xoa=True); assert set(t.ds) == {ma(1), ma(11)}
t = Thu(co=range(1, 11)); t.chay(dl(muoi, visit=list(muoi))); t.tl = {}; t.chay(dl(muoi, visit=list(muoi)), GIO + phut(1)); t.chay(dl(muoi, visit=list(muoi)), GIO + phut(600)); assert len(t.ds) == 10
t.chay(dl(muoi, visit=list(muoi)), GIO + phut(60 * 24 + 1)); assert not t.ds and len(t.cho()) == 10

# 7. YouTube chưa tạo xong khung hình: video đó chờ lượt sau, video khác vẫn lên. Quá một ngày thì dùng tạm khung đang có
t = Thu(co=(1, 2)); t.hong = {ma(2)}
_, ke = t.chay(dl(hai, visit=[ma(1), ma(2)])); assert list(t.ds) == [ma(1)] and "Chờ ảnh: Hai" in ke and "* Thêm video: Hai" not in ke
t.chay(dl(hai, visit=[ma(1), ma(2)]), GIO + phut(60 * 24)); assert set(t.ds) == {ma(1), ma(2)}

# 8. Chủ web đồng ý cả trăm video cùng lúc: mỗi lượt làm một phần, lượt nào cũng xong, cuối cùng đủ hết
t = Thu(co=range(1, 41)); nhieu = {ma(i): vid(f"Video {i}") for i in range(1, 41)}
for con in (15, 30, 40, 40): t.chay(dl(nhieu, visit=list(nhieu))); assert len(t.ds) == con, len(t.ds)

# 8b. Video cũ có ô cắt ảnh bìa chọn sẵn: đồng ý cả trăm cái cũng lên hết trong một lượt. Bảng ô cắt phải đúng dạng, ảnh cắt ra đúng khuôn, khung hình đã khác lúc chọn thì không dùng
for m, (ten, x0, y0, x1, y1, vt, *cua) in anh.KHUNG_CHON.items():
    assert V.MA.match(m) and re.fullmatch("(oar|maxres|sd|hq)[123]", ten) and 0 <= x0 < x1 <= 1 and 0 <= y0 < y1 <= 1 and re.fullmatch("[0-9a-f]{16}", vt) and all(map(V.MA.match, cua)), m
    if ten[0] == "m": assert min(abs((x1 - x0) * 16 / 9 / (y1 - y0) / k - 1) for k in (720 / 998, 16 / 9)) < .02, m
bang, tai_that = anh.KHUNG_CHON, anh.tai
def khung(im): b = io.BytesIO(); im.save(b, "JPEG", quality=95); return b.getvalue()
def tai_gia(b):
    def f(url, *a, **k):
        assert url == "https://i.ytimg.com/vi/muontuvideo/oar2.jpg", url
        if b is None: raise urllib.error.HTTPError(url, 404, "", {}, None)
        return b, "image/jpeg"
    return f
canh = Image.radial_gradient("L").resize((1080, 1920)).rotate(20).convert("RGB"); anh.KHUNG_CHON = {ma(1): ["oar2", 0, .2, 1, .9797, anh.van_tay(canh), "muontuvideo"]}; anh.IMG = anh.anh_nho.IMG = tempfile.mkdtemp()
for b in (None, khung(canh.rotate(90)), khung(Image.new("RGB", (120, 90), "#888")), b"<html>"): anh.tai = tai_gia(b); assert anh.bia_chon(ma(1)) is None and not anh.co_san(ma(1))
anh.tai = tai_gia(khung(canh)); assert anh.bia_chon(ma(2)) is None
with contextlib.redirect_stdout(io.StringIO()): assert anh.bia_video(ma(1), True, True) == (anh.van_tay(canh), False) and anh.bia_video(ma(1)) is None
assert Image.open(os.path.join(anh.IMG, ma(1) + ".webp")).size == (720, 998)
anh.KHUNG_CHON = nhieu; t = Thu(co=range(1, 41)); t.chay(dl(nhieu, visit=list(nhieu))); assert len(t.ds) == 40
anh.KHUNG_CHON, anh.tai = bang, tai_that

# 9. Tên video: giữ lời Ngài đặt, chỉ bỏ hashtag, số điện thoại, tên kênh
for goc, gon in (("Cách Ủ Phân | Nông Trại Hạnh Phúc", "Cách Ủ Phân"), ("BÁN MĂNG KHÔ | 0979.978.394", "Bán Măng Khô"), ("Khi nào lên măng?#tretuquy", "Khi nào lên măng?"),
                 ("  Giao   200 cây !!!  #a #b", "Giao 200 cây!"), ("#tretuquy #mangtre", "#tretuquy #mangtre"), ("Trồng 6-8 tháng có măng 🎋", "Trồng 6-8 tháng có măng 🎋")):
    assert V.ten_gon(goc) == gon, (goc, V.ten_gon(goc))

# 10. Kênh YouTube hoặc trang quản lý hỏng kiểu gì cũng không được đụng tới web, và phải báo lỗi (mã thoát 1)
t = Thu(co=(1, 2)); tot = dl(hai, visit=[ma(1), ma(2)]); t.chay(tot); moc = open(t.tep, "rb").read()
def sua(f): d = copy.deepcopy(tot); f(d); return json.dumps(d).encode()
def tra(*v): return json.dumps({"ok": True, "video": list(v)}).encode()
cau = lambda i, co=True, nhom="": {"id": ma(i), "co": co, "nhom": nhom}
DONG_Y = tra(cau(1), cau(2))
HONG = {"mất mạng": None, "trang lỗi của Google": b"<html>Sorry, unable to open the file</html>", "rỗng": b"", "đứt giữa chừng": json.dumps(tot).encode()[:200],
        "báo lỗi": b'{"ok": false, "loi": "quota"}', "danh sách trơn": b"[]"}
HONG_KENH = {**HONG, "kênh khác": sua(lambda d: d.update(kenh="UCkhac")), "không có video nào": sua(lambda d: d.update(tong=0)),
        "thiếu một danh sách phát": sua(lambda d: d["nhom"].pop(3)), "thiếu tên": sua(lambda d: d["video"][ma(1)].pop("ten")), "thiếu cờ hội viên": sua(lambda d: d["video"][ma(1)].pop("hoiVien")),
        "mã lạ": sua(lambda d: d["nhom"][0]["video"].append("../../x")), "ngày lạ": sua(lambda d: d["video"][ma(1)].update(dang="hôm qua")),
        "thiếu danh sách Không lên web": sua(lambda d: d["nhom"].pop())}
HONG_TL = {**HONG, "máy chủ bản cũ": b'{"ok": true, "products": []}', "thiếu phần video": b'{"ok": true}', "mã lạ": tra(cau(1), {**cau(2), "id": "../../../x"}), "câu trả lời lạ": tra(cau(1), {**cau(2), "co": "Không"}),
        "chưa trả lời": tra(cau(1), cau(2, None)), "nhóm sai dạng": tra(cau(1), {**cau(2), "nhom": ["visit"]}), "không phải danh sách": tra("x")}
class May(http.server.BaseHTTPRequestHandler):
    """Kênh giả ở /kenh, trang quản lý giả ở /ql."""
    tra, hoi = {}, []
    def do_GET(self):
        May.hoi.append(self.path); b = May.tra[self.path.split("?")[0]]
        self.send_response(500 if b is None else 200); self.end_headers(); self.wfile.write(b or b"")
    def log_message(self, *a): pass
may = http.server.HTTPServer(("127.0.0.1", 0), May); threading.Thread(target=may.serve_forever, daemon=True).start()
CHAY = f"""import sys, time; sys.dont_write_bytecode = True; time.sleep = lambda s: None
sys.path[:0] = [{SRC!r}, {os.path.join(SRC, 'nguon')!r}]
import anh, nhom_video, video, datetime
nhom_video.NHOM = {NHOM!r}; nhom_video.KHONG_LEN_WEB = ("Không lên web", {BO!r}); anh.IMG = {t.anh!r}; goc = video.dong_bo; video.GALLERY = []
video.dong_bo = lambda d, nhom, tl, **k: goc(d, nhom, tl, {t.tep!r}, bay_gio=datetime.datetime.fromisoformat({GIO.isoformat()!r}), **k)
video.main()"""
def chay_that(kenh, tl=DONG_Y):
    May.tra = {"/kenh": kenh, "/ql": tl}; May.hoi.clear(); u = f"http://127.0.0.1:{may.server_port}/"
    return subprocess.run([sys.executable, "-c", CHAY], capture_output=True, text=True, env={**os.environ, "VIDEO_LINK": u + "kenh", "SP_LINK": u + "ql", "no_proxy": "*", "NO_PROXY": "*"})
for ten, kenh, tl in [(k, v, DONG_Y) for k, v in HONG_KENH.items()] + [("trang quản lý: " + k, json.dumps(tot).encode(), v) for k, v in HONG_TL.items()]:
    r = chay_that(kenh, tl)
    assert r.returncode == 1 and r.stdout.startswith("LỖI ") and "Traceback" not in r.stderr and open(t.tep, "rb").read() == moc, (ten, r.returncode, r.stdout, r.stderr[-800:])
r = chay_that(json.dumps(tot).encode()); assert r.returncode == 0 and "Video không đổi" in r.stdout and May.hoi == ["/kenh", "/ql?video=1"], (r, May.hoi)
r = chay_that(json.dumps(tot).encode(), tra(cau(1, nhom="cham-soc,nhom-la"), cau(2, False))); d = json.load(open(t.tep, encoding="utf-8"))["video"]
assert r.returncode == 0 and "* Gỡ video: Hai" in r.stdout and [(v["id"], v["nhom"]) for v in d] == [(ma(1), ["cham-soc"])], r
r = chay_that(sua(lambda d: d["video"][ma(1)].update(ten="Tên mới"))); assert r.returncode == 0 and "* Đổi tên video: Tên mới" in r.stdout and "Tên mới" in open(t.tep, encoding="utf-8").read(), r

# 11. Bước nhắn chủ web (nhac.py): chỉ nhắn khi có video đang chờ và web thật đã có đúng danh sách đó. Hỏng thì báo lỗi, không làm gì khác
def nhac(cho, that, ql=b'{"ok": true, "nhan": 2}'):
    d = tempfile.mkdtemp(); os.makedirs(d + "/assets"); os.makedirs(d + "/_src"); json.dump({"video": [], **({"cho": cho} if cho is not None else {})}, open(d + "/_src/video.json", "w")); open(d + "/assets/video.json", "wb").write(b"danh sach moi")
    May.tra = {"/web/assets/video.json": that, "/ql": ql}; May.hoi.clear(); u = f"http://127.0.0.1:{may.server_port}/"
    r = subprocess.run([sys.executable, "-c", f"import sys, time; sys.dont_write_bytecode = True; time.sleep = lambda s: None; sys.path[:0] = [{SRC!r}, {os.path.join(SRC, 'nguon')!r}]; import nhac; nhac.SRC = {d + '/_src'!r}; nhac.GOC = {d!r}; nhac.WEB = {u + 'web/'!r}; nhac.main()"],
                       capture_output=True, text=True, env={**os.environ, "SP_LINK": u + "ql", "no_proxy": "*", "NO_PROXY": "*"}); assert "Traceback" not in r.stderr, r.stderr
    return r.returncode, r.stdout.strip(), "/ql?nhac=1" in May.hoi
moi = b"danh sach moi"
for vao, ra in (((None, moi), (0, "Không có video nào", False)), (([], moi), (0, "Không có video nào", False)), (([1], moi), (0, "Đã nhắn 2 video mới", True)), (([1], moi, b'{"ok": true, "nhan": 0}'), (0, "Các video đang chờ đều đã nhắn", True)),
                (([1], b"danh sach cu"), (0, "Web thật chưa có danh sách mới", False)), (([1], None), (1, "LỖI chưa nhắn được", False)), (([1], moi, None), (1, "LỖI chưa nhắn được", True)), (([1], moi, b"<html>"), (1, "LỖI chưa nhắn được", True)),
                (([1], moi, b'{"ok": false, "error": "x"}'), (1, "LỖI chưa nhắn được: x", True)), (([1], moi, b'{"ok": true, "products": []}'), (1, "LỖI chưa nhắn được: máy chủ trang quản lý còn bản cũ", True))):
    r = nhac(*vao); assert (r[0], r[2]) == (ra[0], ra[2]) and r[1].startswith(ra[1]), (vao, r)
print("VIDEO OK")
