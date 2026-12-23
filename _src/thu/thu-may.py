# -*- coding: utf-8 -*-
"""Thử máy tự cập nhật web (nguon/tu_dong.py, nguon/san_pham.py) với cửa hàng giả, Google Drive giả, GitHub giả: không gọi mạng, không đụng kho mã thật.
Chạy: python3 _src/thu/thu-may.py [tên nhóm]   Đạt thì mỗi nhóm in "... OK". Cần Playwright như thu-giao-dien.js."""
import concurrent.futures, copy, io, json, os, re, shutil, subprocess, sys, tempfile, traceback
from PIL import Image

GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MANG_GIA = '''
import io, json, os, re, shutil, subprocess, time, urllib.error, urllib.request
G = os.environ["GIA"]
time.sleep = lambda giay: None  # khỏi chờ thật giữa hai lần thử lại
gio = time.time; time.time = lambda: gio() + float(os.environ.get("TRE", 0))  # chạy như thể đã qua thêm từng này giây
class Tra(io.BytesIO):
    def __init__(s, b, kieu): super().__init__(b); s.kieu = kieu; s.headers = s
    def get_content_type(s): return s.kieu
def tep(f, u, kieu):
    if not os.path.isfile(f): raise urllib.error.HTTPError(u, 404, "khong co", {}, None)
    return Tra(open(f, "rb").read(), kieu)
def mo(q, timeout=0):
    u = q if isinstance(q, str) else q.full_url; cach = "GET" if isinstance(q, str) else q.get_method()
    if u.startswith("https://script.google.com/"):
        with open(G + "/da_doc", "a") as f: f.write("x")
        b = open(G + ("/ds2" if os.path.exists(G + "/ds2") and os.path.getsize(G + "/da_doc") > int(os.environ["LAN_DAU"]) else "/ds"), "rb").read()
        if b == b"mat mang": raise urllib.error.URLError("mat mang")
        return Tra(b, "application/json")
    m = re.match(r"https://drive\\.google\\.com/thumbnail\\?id=([\\w-]+)&sz=w1600$", u) or re.match(r"https://anh\\.test/(\\w+)\\.jpg$", u)
    if m: return tep(f"{G}/anh/{m[1]}", u, "image/jpeg")
    m = re.match(r"https://i\\.ytimg\\.com/vi/(\\w+)/(\\w+)\\.jpg$", u)
    if m: return tep(f"{G}/anh/{m[1]}-{m[2]}", u, "image/jpeg")
    if u == "https://kenh.test/exec": return tep(G + "/kenh", u, "application/json")
    if u.startswith("https://nongtraihanhphuc.com/"):
        if os.environ.get("HONG") == "web": raise urllib.error.URLError("web sap")
        return tep(G + "/that/" + u[29:].split("?")[0], u, "text/html")
    if u.startswith("https://api.github.com/repos/chu/web/"):
        if os.environ.get("HONG") == "github": raise urllib.error.HTTPError(u, 503, "ban", {}, None)
        d = u[37:]; than = json.loads(q.data or b"null"); assert q.headers["Authorization"] == "Bearer khoa-gia"
        with open(G + "/github", "a") as f: f.write(json.dumps([cach, d, than]) + "\\n")
        ds = json.load(open(G + "/issue")); ra = None
        if d == "pages/builds" and os.environ.get("HONG") != "pages":
            shutil.rmtree(G + "/that", ignore_errors=True); subprocess.run(["git", "clone", "-q", G + "/kho.git", G + "/that"], check=True)
        elif d == "commits/main": ra = {"sha": subprocess.run(["git", "-C", G + "/kho.git", "rev-parse", "main"], capture_output=True, text=True).stdout.strip()}
        elif cach == "GET": ra = ds
        elif d == "issues": ds.append({"number": 7, "title": than["title"]}); json.dump(ds, open(G + "/issue", "w"))
        elif cach == "PATCH": json.dump([], open(G + "/issue", "w"))
        return Tra(json.dumps(ra).encode(), "application/json")
    raise urllib.error.HTTPError(u, 404, "ngoai danh sach thu", {}, None)
urllib.request.urlopen = mo
'''

class CuaHang:
    """Một kho mã, một cửa hàng và một web thật giả lập, nằm trong thư mục tạm."""
    def __init__(s):
        s.t = tempfile.mkdtemp(prefix="thu-may-"); s.g = s.t + "/gia"
        for d in ("/anh", "/that"): os.makedirs(s.g + d)
        open(s.g + "/sitecustomize.py", "w").write(MANG_GIA); json.dump([], open(s.g + "/issue", "w")); open(s.g + "/github", "w")
        ds = subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "-z"], cwd=GOC, capture_output=True, text=True, check=True).stdout.split("\0")
        for f in filter(None, ds):
            if os.path.isfile(f"{GOC}/{f}"): os.makedirs(os.path.dirname(f"{s.t}/goc/{f}"), exist_ok=True); shutil.copy2(f"{GOC}/{f}", f"{s.t}/goc/{f}")
        s.git("init", "-q", "-b", "main", o="/goc"); s.git("add", "-A", o="/goc"); s.git("commit", "-q", "-m", "goc", o="/goc"); s.git("clone", "-q", "--bare", s.t + "/goc", s.g + "/kho.git", o="")
        s.git("clone", "-q", s.g + "/kho.git", s.g + "/that", o="")
        s.sp = {p["id"]: p for p in json.load(open(GOC + "/_src/sp_snapshot.json", encoding="utf-8"))["products"]}
    def git(s, *a, o="/web"):
        return subprocess.run(["git", "-c", "user.name=thu", "-c", "user.email=thu@thu", *a], cwd=s.t + o, capture_output=True, text=True, check=True).stdout.strip()
    def anh(s, ten, rong=1050, cao=1400, mau="#3a7"):
        im = Image.new("RGB", (rong, cao), mau); im.paste("#fc3", (rong // 4, cao // 4, rong // 2, cao // 2)); im.save(f"{s.g}/anh/{ten}", "JPEG")
    def luot(s, ds, ds2=None, lan_dau=1, bo=(), giua=None, **mt):
        """Một lượt chạy của máy: lấy mã mới nhất về rồi doc, dung, dua-len, trừ các bước trong bo. giua: việc xảy ra ngay trước dua-len. HONG: thứ đang hỏng. ds: danh sách sản phẩm, hoặc chữ thô máy chủ trả về;
        đọc quá lan_dau lần thì trả ds2."""
        tho = lambda x: x if isinstance(x, str) else json.dumps({"ok": True, "products": [{"cat": "", "old": 0, "soldOut": False, "badge": "", **p} for p in x]}, ensure_ascii=False)
        for f in (s.g + "/ds2", s.g + "/da_doc", s.t + "/tu-dong.json"):
            if os.path.exists(f): os.remove(f)
        open(s.g + "/ds", "w", encoding="utf-8").write(tho(ds))
        if ds2 is not None: open(s.g + "/ds2", "w", encoding="utf-8").write(tho(ds2))
        shutil.rmtree(s.t + "/web", ignore_errors=True); s.git("clone", "-q", s.g + "/kho.git", s.t + "/web", o="")
        truoc = s.git("rev-parse", "HEAD"); open(s.g + "/github", "w"); ra = ""
        m = {**os.environ, "GIA": s.g, "PYTHONPATH": s.g, "PYTHONDONTWRITEBYTECODE": "1", "RUNNER_TEMP": s.t, "GITHUB_REPOSITORY": "chu/web", "GH_TOKEN": "khoa-gia", "CHO_GIAY": "0", "BAO_NGAY": "0", "LAN_DAU": str(lan_dau), "VIDEO_LINK": "", **mt}
        for b in [b for b in ("doc", "dung", "dua-len") if b not in bo]:
            if giua and b == "dua-len": giua()
            r = subprocess.run([sys.executable, s.t + "/web/_src/nguon/tu_dong.py", b], cwd=s.t, env=m, capture_output=True, text=True, encoding="utf-8"); ra += r.stdout + r.stderr
            assert r.returncode == 0, ra[-3000:]
        s.ra = ra; s.goi = [json.loads(x) for x in open(s.g + "/github")]
        s.moi = s.git("--git-dir", s.g + "/kho.git", "rev-parse", "main", o="") != truoc
        shutil.rmtree(s.t + "/web"); s.git("clone", "-q", s.g + "/kho.git", s.t + "/web", o="")
        return ra
    def co(s, f): return os.path.exists(f"{s.t}/web/{f}")
    def doc(s, f): return open(f"{s.t}/web/{f}", encoding="utf-8").read()
    def that(s, f): return os.path.exists(f"{s.g}/that/{f}")
    def ld(s, f): return next((json.loads(x) for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s.doc(f), re.S) if '"@type":"Product' in x), None)
    def dep(s): shutil.rmtree(s.t)

def sp(ma, ten, gia=45000, **k):
    vs = k.pop("variants", []); g = [t["price"] for v in vs for t in v["tiers"]] or [gia]
    return {"id": ma, "name": ten, "price": min(g), "priceMax": max(g), "variants": vs, "unit": "hũ", "desc": "Măng tươi luộc sẵn, hút chân không, mở ra là nấu được ngay.\n- Bảo quản lạnh 30 ngày", "image": "", **k}

ANH1, ANH2 = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345", "1ZyXwVuTsRqPoNmLkJiHgFeDcBa987654"
DRIVE = "https://drive.google.com/thumbnail?id={}&sz=w1200"

def doi_song():
    """Vòng đời một sản phẩm: đăng, đổi giá, đổi tên, hết hàng, ẩn, hiện lại; ẩn sản phẩm chính."""
    c = CuaHang(); goc = list(c.sp.values()); c.anh(ANH1); c.anh(ANH2, 1400, 1050, "#a37"); c.anh("AAAAAAAAAAA-oar2", 1080, 1920)
    c.luot(goc); assert not c.moi and "Sản phẩm không đổi" in c.ra and not [x for x in c.goi if x[0] != "GET"], c.ra
    m = sp("SP01", "Măng luộc sẵn (hút chân không)", image=" ".join([DRIVE.format(ANH1), "https://youtube.com/shorts/AAAAAAAAAAA", DRIVE.format(ANH2)]), cat="Măng", old=99000,
           variants=[{"name": "Hũ 500g", "tiers": [{"min": 1, "price": 45000}, {"min": 10, "price": 40000}]}, {"name": "Hũ 1kg", "tiers": [{"min": 1, "price": 85000}]}])
    c.luot([m] + goc); T = "mang-luoc-san.html"
    assert c.moi and c.co(T) and c.that(T) and "* Thêm sản phẩm Măng luộc sẵn (hút chân không) (mang-luoc-san.html)" in c.ra and "Web thật đã có" in c.ra, c.ra
    assert [x[:2] for x in c.goi if x[0] != "GET"] == [["POST", "pages/builds"]], c.goi
    h, ld, tu = c.doc(T), c.ld(T), json.loads(c.doc("_src/sp_tu_dong.json")); a1, a2 = tu["anh"][ANH1], tu["anh"][ANH2]
    assert re.fullmatch(r"mang-luoc-san-[0-9a-f]{6}", a1) and all(c.co(f"assets/img/{d}{x}.webp") for x in (a1, a2, "AAAAAAAAAAA") for d in ("", "640/", "240/")), tu
    assert "<title>Măng luộc sẵn (hút chân không) – Nông Trại Hạnh Phúc</title>" in h and "drive.google.com" not in re.sub(r"<script>.*?</script>", "", h, flags=re.S)
    assert ld["@type"] == "ProductGroup" and [v["offers"]["url"][-13:] for v in ld["hasVariant"]] == ["?loai=hu-500g", ".html?loai=hu-1kg"[-13:]] and len(ld["image"]) == 3 and "brand" not in ld, ld
    assert re.search(r'og:image" content="https://nongtraihanhphuc.com/assets/img/chia-se/' + a1 + r"-\w+\.jpg", h) and f"<loc>https://nongtraihanhphuc.com/{T}</loc>" in c.doc("sitemap.xml") and f'href="{T}"' in c.doc("dat-hang.html")
    mo_ta = re.search(r'<meta name="description" content="([^"]*)"', h)[1]; assert mo_ta.startswith("Măng luộc sẵn (hút chân không): Măng tươi") and "Giá 40.000–85.000đ/hũ." in mo_ta and len(mo_ta) <= 155, mo_ta
    c.luot([m] + goc); assert not c.moi, c.ra
    n = copy.deepcopy(m); n["name"] = "Măng luộc hũ"; n["variants"][1]["tiers"][0]["price"] = n["priceMax"] = 88000; n["soldOut"] = True
    c.luot([n] + goc, [m] + goc); assert not c.moi and "đang sửa dở" in c.ra, c.ra
    c.luot([n] + goc); assert c.moi and "Đổi tên, giá, hết hàng" in c.ra and c.co(T) and not c.co("mang-luoc-hu.html") and "Tạm hết hàng" not in c.doc("san-pham.html"), c.ra
    assert c.ld(T)["hasVariant"][1]["offers"]["price"] == 88000 and "OutOfStock" in c.ld(T)["hasVariant"][0]["offers"]["availability"] and "tạm hết hàng" in c.doc(T)
    con = [p for p in goc if p["id"] != "TQ01"] + [sp("SP90", "Dưa măng chua")]
    c.luot(con); s = c.doc("san-pham.html")  # ẩn cả sản phẩm mới lẫn sản phẩm chính
    assert c.moi and not c.co(T) and not c.that(T) and not c.co(f"assets/img/{a1}.webp") and not c.co(f"assets/img/240/{a2}.webp") and "tạm hết hàng" in s and T not in c.doc("dat-hang.html") and "san-pham.html" not in re.findall(r'<h3><a href="([^"]+)', c.doc("dat-hang.html")), c.ra
    c.luot(con); assert not c.moi, c.ra
    c.luot(goc + [m]); assert c.moi and c.co(T) and c.co(f"assets/img/{a1}.webp") and "tạm hết hàng" not in c.doc("san-pham.html"), c.ra
    c.dep()

def viet_tay():
    """Chủ web sửa đủ kiểu hai sản phẩm có trang viết riêng (cây giống, măng khô): chữ viết sẵn, ảnh, dữ liệu cho Google vẫn khớp, mọi bài kiểm tra vẫn đạt."""
    c = CuaHang(); c.anh(ANH1); T = "mang-kho-tu-quy.html"; tq = c.sp["TQ01"]
    mk = sp("MK01", "Măng khô Tứ Quý phơi nắng tự nhiên", unit="", cat="Măng", variants=[{"name": "Túi 500g", "tiers": [{"min": 1, "price": 175000}]}, {"name": "Hộp 1kg", "tiers": [{"min": 1, "price": 340000}]}])
    loai = lambda **k: [{"name": n, "tiers": [{"min": a, "price": g} for a, g in ds]} for n, ds in k.items()]
    if "MK01" not in c.sp: c.luot([tq, mk]); assert c.moi and c.co(T) and T in c.doc("index.html") and len(c.ld(T)["hasVariant"]) == 2, c.ra
    a = {**tq, "name": "Giống tre lấy măng", "unit": "bầu", "soldOut": True, "desc": ""}
    b = {**mk, "variants": loai(GóiNửaKý=[(2, 170000), (10, 160000)]), "price": 160000, "priceMax": 170000, "image": DRIVE.format(ANH1), "desc": ""}
    c.luot([b, a]); assert c.moi and c.ld(T)["@type"] == "Product" and "xem bảng giá" in c.doc(T) and "OutOfStock" in c.doc("san-pham.html"), c.ra
    a = {**tq, "variants": loai(CâyLớn=[(5, 90000)], CâyNhỏ=[(10, 30000), (50, 25000)]), "price": 25000, "priceMax": 90000, "image": ""}
    b = {**mk, "variants": [], "price": 0, "priceMax": 0, "image": "", "unit": "kg"}
    c.luot([a, b]); assert c.moi and c.ld(T) is None and "liên hệ" in c.doc(T) and len(c.ld("san-pham.html")["hasVariant"]) == 2, c.ra
    c.luot([a]); assert c.moi and not c.co(T) and not any(T in x for x in re.findall(r'href="([^"]+)', c.doc("index.html") + c.doc("dat-hang.html") + "".join(c.doc("kien-thuc/" + f) for f in os.listdir(c.t + "/web/kien-thuc")))), c.ra
    c.dep()

def ten_la():
    """Tên, mô tả, mã, ảnh lạ: trang vẫn dựng đúng, đạt mọi bài kiểm tra, chữ của chủ web không chạy thành mã."""
    c = CuaHang(); goc = list(c.sp.values()); c.anh("nho", 800, 600)
    m = "<!--<script>x</script> \"nháy\" & 'đơn' </script><img src=x onerror=alert(1)>"
    ds = [sp("SP01", "Phân <b>tre</b> & </script><!--<script>", 0, desc=m + "\n\n- " + m, image="https://anh.test/khongco.jpg"),
          sp("SP02", "Rượu măng " + "rất dài " * 17, image="https://anh.test/nho.jpg, spare_n6_cooked"), sp("SP03", "🎋"), sp("SP04", "Đất trộn", unit="bao" * 15, desc="Xem https://www.facebook.com/nongtraihanhphuc/posts/pfbid0abcdefghijklmnopqrstuvwxyz1234567890"), sp("SP05", "Đất trộn", cat="Đất & phân"),
          sp('SP "6"', "Google", desc="", unit=""), sp("DONG9", "Xơ dừa", image="https://youtu.be/BBBBBBBBBBB"), sp("SP08", "Hai loại trùng tên", variants=[{"name": "Loại 1", "tiers": [{"min": 1, "price": 5000}]}, {"name": "loại-1", "tiers": [{"min": 2, "price": 7000}]}]),
          sp("SP10", "Phân bón NaNo", image="khong-co-anh-nay", variants=[{"name": "Chai", "tiers": [{"min": 1, "price": 90000}, {"min": 10, "price": 80000}, {"min": 50, "price": 70000}]}, {"name": "Can 5 lít", "tiers": [{"min": 1, "price": 400000}]}])]
    c.luot(goc + ds); assert c.moi, c.ra
    tr = json.loads(c.doc("assets/sp-trang.json")); tu = json.loads(c.doc("_src/sp_tu_dong.json"))
    assert [tr[p["id"]] for p in ds] == ["phan-b-tre-b-script-script.html", "ruou-mang-rat-dai-rat-dai-rat-dai-rat-dai-rat-dai-rat-dai.html", "san-pham-sp03.html", "dat-tron.html", "dat-tron-sp05.html", "san-pham-google.html", "xo-dua.html", "hai-loai-trung-ten.html", "phan-bon-nano.html"], tr
    assert list(tu["anh"]) == ["https://anh.test/nho.jpg"] and "Chưa chép được ảnh https://anh.test/khongco.jpg" in c.ra and "Chưa chép được ảnh https://youtu.be/BBBBBBBBBBB" in c.ra, tu
    assert c.ld(tr["SP01"]) is None and "image" not in c.ld(tr["SP03"]) and c.ld(tr["SP08"])["offers"] == {**c.ld(tr["SP08"])["offers"], "@type": "AggregateOffer", "lowPrice": 5000, "highPrice": 7000, "offerCount": 2}
    assert len({re.search("<title>(.*?)</title>", c.doc(t))[1] for t in tr.values()}) == len(tr)
    c.luot(goc + ds); assert not c.moi, c.ra
    c.anh("be", 320, 240); c.anh("dai", 2400, 200); c.anh("cao", 200, 2400); c.anh("vuong", 900, 900); Image.new("CMYK", (700, 700)).save(c.g + "/anh/muc", "JPEG"); Image.new("P", (700, 700)).save(c.g + "/anh/trong", "GIF", transparency=0)
    c.luot(goc + [sp("A" + x, "Ảnh " + x, image=f"https://anh.test/{x}.jpg") for x in ("be", "dai", "cao", "vuong", "muc", "trong")]); assert c.moi, c.ra  # ảnh cỡ nào cũng ra ảnh chia sẻ đúng khung
    for x in ("be", "dai", "cao", "vuong", "muc", "trong"): assert 'og:image:width" content="1200"' in c.doc(f"anh-{x}.html") and 'og:image:height" content="630"' in c.doc(f"anh-{x}.html"), x
    dong = [{**p, "id": "DONG10"} if p["id"] == "DONG9" else p for p in ds] + [sp("DONG9", "Vỏ trấu")]  # chèn một dòng trong Sheet, mã theo số dòng bị dời
    c.luot(goc + dong); tr = json.loads(c.doc("assets/sp-trang.json")); assert tr["DONG10"].startswith("xo-dua") and tr["DONG9"] == "vo-trau.html", tr
    c.dep()

def truc_trac():
    """Google, GitHub, web thật hỏng, dữ liệu lạ, mã nguồn chưa dựng lại, có người gộp cùng lúc: web giữ nguyên, báo chủ web đúng một lần rồi tự đóng khi khỏi."""
    c = CuaHang(); goc = list(c.sp.values()); moi = [sp("SP01", "Măng luộc")] + goc; ghi = lambda: [x for x in c.goi if x[0] != "GET"]
    for hong in ("mat mang", "<html>lỗi</html>", '{"ok":false}', '{"ok":true,"products":[]}', [{"id": "A", "name": "Thiếu giá"}], goc + goc[:1]):
        c.luot(hong); assert not c.moi and "lượt sau thử lại: {'san_pham'" in c.ra and not c.goi, c.ra
    c.luot("mat mang", goc, 3, BAO_NGAY="1"); assert "Sản phẩm không đổi" in c.ra and "lượt sau thử lại" not in c.ra and not ghi(), c.ra  # 5 phút sau đọc được
    c.luot(moi, bo=["dung"]); assert not c.moi and "chưa cài được trình duyệt" in c.ra and not ghi(), c.ra
    c.luot(moi, bo=["doc", "dung"]); assert not c.moi and "chưa cài được phần mềm" in c.ra and not ghi(), c.ra
    c.luot("mat mang", BAO_NGAY="1"); assert [x[1] for x in ghi()] == ["issues"] and ghi()[0][2]["assignees"] == ["chu"] and "Khách vẫn xem" in ghi()[0][2]["body"], c.goi
    c.luot("mat mang", BAO_NGAY="1"); assert not ghi(), c.goi
    c.luot(goc); assert [x[:2] for x in ghi()] == [["POST", "issues/7/comments"], ["PATCH", "issues/7"]], c.goi
    # mã nguồn đã sửa mà chưa dựng lại web: không được lẳng lặng đưa lên cùng sản phẩm mới
    def sua(f, a, b):
        d = c.t + "/goc/" + f; t = open(d, encoding="utf-8").read(); assert a in t; open(d, "w", encoding="utf-8").write(t.replace(a, b, 1))
        c.git("commit", "-qam", "sua", o="/goc"); c.git("push", "-q", "-f", c.g + "/kho.git", "main", o="/goc")
    gop = lambda: sua("README.md", "# Website", "# Trang web"); c.luot(moi, giua=gop); assert "để lượt sau" in c.ra and not ghi() and not c.co("mang-luoc.html") and "# Trang web" in c.doc("README.md"), c.ra
    sua("_src/content.py", "Dễ trồng:", "Rất dễ trồng:"); c.luot(moi); assert not c.moi and "không khớp mã nguồn" in c.ra and [x[1] for x in ghi()] == ["issues"] and not c.co("mang-luoc.html"), c.ra
    # đã ghi vào main mà web thật chưa đổi: chờ 15 phút, lượt sau gọi Pages lại, vẫn không được thì báo một lần, được thì đóng
    sua("_src/content.py", "Rất dễ trồng:", "Dễ trồng:"); viec = lambda: [x[1] for x in ghi()]; TRE = "1000"
    c.luot(moi, HONG="github"); assert c.moi and "lượt sau thử lại: {'dua-len'" in c.ra and not c.that("mang-luoc.html"), c.ra
    c.luot(moi, HONG="pages"); assert not c.moi and viec() == ["issues/7/comments", "issues/7"], c.goi
    c.luot(moi, HONG="pages", TRE=TRE); assert viec() == ["pages/builds", "issues"] and "không đưa bản mới" in ghi()[1][2]["body"], c.goi
    c.luot(moi, HONG="web", TRE=TRE); assert viec() == ["pages/builds"] and "không mở được web thật" in c.ra, c.goi
    c.luot(moi, TRE=TRE); assert viec() == ["issues/7/comments", "issues/7"] and c.that("mang-luoc.html"), c.goi
    c.luot(moi, HONG="web", TRE=TRE); assert viec() == ["pages/builds", "issues"] and "Web không vào được, xem giúp" in ghi()[1][2]["body"] and "Khách vẫn" not in ghi()[1][2]["body"], c.goi
    # kho mã im ắng lâu: tự ghi một dòng để GitHub không tắt lịch chạy
    c.luot(moi, TRE=str(46 * 86400)); assert c.moi and c.co("_src/nhat-ky-may.json") and "vẫn chạy" in c.git("log", "-1", "--format=%s"), c.ra
    c.dep()

def kenh_video():
    """Ngài đăng video lên YouTube: máy tự nhận ra video hợp với web hoặc theo danh sách phát Ngài chọn, video vào đúng nhóm trên ba trang, đổi nhóm, gỡ;
    video không liên quan, video hội viên không lên; YouTube hỏng thì web giữ nguyên."""
    c = CuaHang(); goc = list(c.sp.values()); K = {"VIDEO_LINK": "https://kenh.test/exec"}; A, B = "VVVVVVVVVV1", "VVVVVVVVVV2"
    f = c.t + "/goc/_src/nhom_video.py"; t = open(f, encoding="utf-8").read(); m = {}
    exec(open(c.t + "/goc/_src/content.py", encoding="utf-8").read(), m); cu = {g["id"]: {"ten": "Tên trên YouTube", "dang": "2023-05-01T03:00:00Z"} for g in m["GALLERY"]}  # thư viện soạn tay
    exec(t, m); nhom = {n[0]: n[4] or "PLgia-" + n[0] for n in m["NHOM"]}
    for k, pl in nhom.items(): t = re.sub(rf'(\("{k}",.*)"[^"]*"\),', rf'\1"{pl}"),', t)
    t = re.sub(r'(KHONG_LEN_WEB = \(".*?", )".*?"', r'\1"PLgia-khong"', t); nhom["bo"] = "PLgia-khong"
    open(f, "w", encoding="utf-8").write(t); os.remove(c.t + "/goc/_src/video.json") if os.path.exists(c.t + "/goc/_src/video.json") else None
    subprocess.run([sys.executable, "_src/build.py", c.t + "/dung"], cwd=c.t + "/goc", check=True, capture_output=True); shutil.copytree(c.t + "/dung", c.t + "/goc", dirs_exist_ok=True)
    c.git("add", "-A", o="/goc"); c.git("commit", "-qm", "noi kenh", o="/goc"); c.git("push", "-q", c.g + "/kho.git", "main", o="/goc")
    for v in (A, B): c.anh(v + "-oar2", 1080, 1920)
    c.anh("CCCCCCCCCCC-maxres2", 1280, 720)
    def kenh(video, **xep):
        v = lambda ten, **k: {"ten": ten, "dang": "2026-12-22T03:00:00Z", "kenh": m["KENH"], "trucTiep": "none", "trangThai": "public", "taiLen": "processed", "nhung": True, "dai": "PT50S", "tuoi": False, "rong": 405, "cao": 720, "congKhai": True, "hoiVien": False, **k}
        open(c.g + "/kenh", "w", encoding="utf-8").write(json.dumps({"ok": True, "kenh": m["KENH"], "tong": 9, "video": {k: v(**x) for k, x in {**cu, **video}.items()}, "nhom": [{"id": pl, "ten": k, "video": xep.get(k.replace("-", "_"), [])} for k, pl in nhom.items()]}))
    truoc = open(c.t + "/goc/thu-vien.html", encoding="utf-8").read(); kenh({}); c.luot(goc, **K); assert "KHÔNG ĐẠT" not in c.ra and c.doc("thu-vien.html") == truoc and truoc.count("data-vid=") == len(cu), c.ra  # vừa nối kênh: trang Vườn bà con y như cũ
    v = {A: {"ten": "CÁCH TỦ GỐC TRE <b>& giữ ẩm</b> #tretuquy"}, B: {"ten": "Giao 300 cây giống Tre Tứ Quý về Đắk Lắk"}, "CCCCCCCCCCC": {"ten": "Nuôi dê dưới tán Tre Tứ Quý #tretuquy", "rong": 1280}}
    kenh(v, cham_soc=[A]); c.luot(goc, **K); k, tv = c.doc("kien-thuc/index.html"), c.doc("thu-vien.html")
    assert c.moi and "* Thêm video: Giao 300 cây giống Tre Tứ Quý về Đắk Lắk (Giao giống)" in c.ra and "Không lên web: Nuôi dê dưới tán Tre Tứ Quý (nói chuyện khác: nuôi)" in c.ra and "KHÔNG ĐẠT" not in c.ra, c.ra
    assert f'data-type="cham-soc" data-vid="{A}"' in k and B not in k and f'data-type="delivery" data-vid="{B}"' in tv and A not in tv and "CCCCCCCCCCC" not in k + tv and "&lt;b&gt;" in k and "<b>&amp; giữ" not in k
    assert all(c.co(f"assets/img/{d}{x}.webp") for x in (A, B) for d in ("", "640/", "240/")) and c.that(f"assets/img/{A}.webp")
    c.luot(goc, **K); assert not c.moi and "Video không đổi" in c.ra, c.ra
    S = "jOQgenXn_N0"; kenh(v, cham_soc=[A, S], delivery=[S]); c.luot(goc, **K); k, tv = c.doc("kien-thuc/index.html"), c.doc("thu-vien.html")
    assert f'data-type="cham-soc" data-vid="{S}"' in k and tv.count(f'data-vid="{S}"') == 1 and f'data-type="delivery" data-vid="{S}"' in tv and "Tên trên YouTube" not in k + tv, c.ra  # video có sẵn trong thư viện: đúng nhóm, giữ tên soạn tay, không lặp
    kenh(v, thu_hoach=[A]); c.luot(goc, **K); assert c.moi and "* Chuyển nhóm video" in c.ra and f'data-type="thu-hoach" data-vid="{A}"' in c.doc("kien-thuc/index.html"), c.ra
    open(c.g + "/kenh", "w").write('{"ok":false,"loi":"quota"}'); c.luot([sp("SP01", "Măng luộc")] + goc, **K)  # nguồn video hỏng, sản phẩm mới vẫn lên
    assert c.moi and c.co("mang-luoc.html") and "lượt sau thử lại: {'video'" in c.ra and A in c.doc("kien-thuc/index.html"), c.ra
    v[A]["hoiVien"] = True; kenh(v, thu_hoach=[A], bo=[B, S]); c.luot([sp("SP01", "Măng luộc")] + goc, **K); tv = c.doc("thu-vien.html"); assert c.moi and c.ra.count("* Gỡ video") == 3 and A not in c.doc("kien-thuc/index.html") and B not in tv and S not in tv + c.doc("index.html") and tv.count("data-vid=") == len(cu) - 1, c.ra
    c.dep()

if __name__ == "__main__":
    NHOM = {f.__name__: f for f in (doi_song, viet_tay, ten_la, truc_trac, kenh_video)}
    with concurrent.futures.ThreadPoolExecutor() as ex:
        viec = {n: ex.submit(NHOM[n]) for n in sys.argv[1:] or NHOM}
        hong = 0
        for n, v in viec.items():
            e = v.exception(); hong += bool(e)
            dong = [x.lineno for x in traceback.extract_tb(e.__traceback__) if x.filename == __file__][-2:] if e else []
            print(n, "OK" if not e else f"KHÔNG ĐẠT, dòng {dong} {type(e).__name__}: {str(e)[-3000:]}", flush=True)
    sys.exit(bool(hong))
