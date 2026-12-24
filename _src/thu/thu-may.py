# -*- coding: utf-8 -*-
"""Thử máy tự cập nhật web (nguon/tu_dong.py, san_pham.py, bai_viet.py) với cửa hàng giả, Google Drive giả, GitHub giả: không gọi mạng, không đụng kho mã thật.
Chạy: python3 _src/thu/thu-may.py [tên nhóm]   Đạt thì mỗi nhóm in "... OK". Cần Playwright như thu-giao-dien.js."""
import concurrent.futures, copy, datetime, glob, html, io, json, os, re, shutil, subprocess, sys, tempfile, time, traceback
from PIL import Image

GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, GOC + "/_src")
from content import BAI_VIET_TU_LEN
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
        if u.endswith("?bai=1"): b = open(G + "/bai", "rb").read()
        elif u.endswith("?video=1") and os.path.exists(G + "/tra_loi"): b = open(G + "/tra_loi", "rb").read()
        elif u.endswith("?nhac=1") and os.path.exists(G + "/tra_loi"):  # máy chủ nhắn chủ web: chỉ đếm, không gửi gì
            cho = [v["id"] for v in json.load(open(G + "/that/assets/video.json"))["cho"]]
            with open(G + "/nhac", "a") as f: f.write(json.dumps(cho) + "\\n")
            b = json.dumps({"ok": True, "nhan": len(cho)}).encode()
        else:  # máy chủ bản cũ thì hỏi gì cũng trả danh sách sản phẩm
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
        elif d == "issues": ds.append({"number": 7, "title": than["title"], "body": than["body"]}); json.dump(ds, open(G + "/issue", "w"))
        elif cach == "PATCH": json.dump([] if than.get("state") == "closed" else [{**ds[0], **than}], open(G + "/issue", "w"))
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
        s.bo_bai(); s.git("init", "-q", "-b", "main", o="/goc"); s.git("add", "-A", o="/goc"); s.git("commit", "-q", "-m", "goc", o="/goc"); s.git("clone", "-q", "--bare", s.t + "/goc", s.g + "/kho.git", o="")
        s.git("clone", "-q", s.g + "/kho.git", s.g + "/that", o="")
        s.sp = {p["id"]: p for p in json.load(open(GOC + "/_src/sp_snapshot.json", encoding="utf-8"))["products"]}
    def bo_bai(s):
        """Bỏ các bài viết chủ web đang đăng thật, để bài thử nào cũng bắt đầu từ web chưa có bài nào."""
        g = s.t + "/goc/"; cu = json.load(open(g + "_src/bai_viet.json", encoding="utf-8"))
        if not cu["bai"]: return
        for f in [f"{g}kien-thuc/{b['slug']}.html" for b in cu["bai"] if not b.get("an")] + [f for a in cu["anh"].values() for f in glob.glob(f"{g}assets/img/**/{a}*", recursive=True)]: os.remove(f)
        open(g + "_src/bai_viet.json", "w").write('{\n "bai": [],\n "anh": {}\n}\n')
        subprocess.run([sys.executable, "_src/build.py", s.t + "/dung"], cwd=g, check=True, capture_output=True); shutil.copytree(s.t + "/dung", g, dirs_exist_ok=True)
    def git(s, *a, o="/web"):
        return subprocess.run(["git", "-c", "user.name=thu", "-c", "user.email=thu@thu", *a], cwd=s.t + o, capture_output=True, text=True, check=True).stdout.strip()
    def anh(s, ten, rong=1050, cao=1400, mau="#3a7"):
        im = Image.new("RGB", (rong, cao), mau); im.paste("#fc3", (rong // 4, cao // 4, rong // 2, cao // 2)); im.save(f"{s.g}/anh/{ten}", "JPEG")
    def luot(s, ds, ds2=None, lan_dau=1, bo=(), giua=None, bai=None, **mt):
        """Một lượt chạy của máy: lấy mã mới nhất về rồi doc, dung, dua-len, trừ các bước trong bo. giua: việc xảy ra ngay trước dua-len. HONG: thứ đang hỏng. ds: danh sách sản phẩm, hoặc chữ thô máy chủ trả về;
        đọc quá lan_dau lần thì trả ds2. bai: các bài viết đang hiện, hoặc chữ thô; None là máy chủ bản cũ, chưa có phần bài viết."""
        tho = lambda x: x if isinstance(x, str) else json.dumps({"ok": True, "products": [{"cat": "", "old": 0, "soldOut": False, "badge": "", **p} for p in x]})
        for f in (s.g + "/ds2", s.g + "/da_doc", s.t + "/tu-dong.json"):
            if os.path.exists(f): os.remove(f)
        open(s.g + "/ds", "w", encoding="utf-8").write(tho(ds))
        if ds2 is not None: open(s.g + "/ds2", "w", encoding="utf-8").write(tho(ds2))
        open(s.g + "/bai", "w", encoding="utf-8").write(bai if isinstance(bai, str) else tho([]) if bai is None else json.dumps({"ok": True, "tong": len(bai), "posts": bai}))
        shutil.rmtree(s.t + "/web", ignore_errors=True); s.git("clone", "-q", "--depth", "1", "file://" + s.g + "/kho.git", s.t + "/web", o="")
        truoc = s.git("rev-parse", "HEAD"); open(s.g + "/github", "w"); ra = ""
        m = {**os.environ, "GIA": s.g, "PYTHONPATH": s.g, "PYTHONDONTWRITEBYTECODE": "1", "RUNNER_TEMP": s.t, "GITHUB_REPOSITORY": "chu/web", "GH_TOKEN": "khoa-gia", "CHO_GIAY": "0", "BAO_NGAY": "0", "LAN_DAU": str(lan_dau), "VIDEO_LINK": "", "DUA_BAI_VIET": "true", **mt}
        for b in [b for b in ("doc", "dung", "dua-len") if b not in bo]:
            if giua and b == "dua-len": giua()
            r = subprocess.run([sys.executable, s.t + "/web/_src/nguon/tu_dong.py", b], cwd=s.t, env=m, capture_output=True, text=True, encoding="utf-8"); ra += r.stdout + r.stderr
            assert r.returncode == 0, ra[-3000:]
        open(s.g + "/nhac", "w"); r = subprocess.run([sys.executable, s.t + "/web/_src/nguon/nhac.py"], cwd=s.t, env=m, capture_output=True, text=True, encoding="utf-8")  # bước cuối trong tu-dong.yml
        s.nhac = [json.loads(x) for x in open(s.g + "/nhac")]; ra += r.stdout + r.stderr
        s.ra = ra; s.goi = [json.loads(x) for x in open(s.g + "/github")]
        s.moi = s.git("--git-dir", s.g + "/kho.git", "rev-parse", "main", o="") != truoc
        shutil.rmtree(s.t + "/web"); s.git("clone", "-q", s.g + "/kho.git", s.t + "/web", o="")  # lấy đủ lịch sử để xem lượt vừa rồi đổi gì
        return ra
    def co(s, f): return os.path.exists(f"{s.t}/web/{f}")
    def doc(s, f): return open(f"{s.t}/web/{f}", encoding="utf-8").read()
    def that(s, f): return os.path.exists(f"{s.g}/that/{f}")
    def ld(s, f): return next((json.loads(x) for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s.doc(f), re.S) if '"@type":"Product' in x), None)
    def ghi(s): return [x for x in s.goi if x[0] != "GET"]  # những gì máy đã ghi lên GitHub ở lượt vừa rồi, không tính git push
    def sua(s, f, a, b):
        """Có người sửa mã nguồn rồi gộp vào main."""
        d = s.t + "/goc/" + f; t = open(d, encoding="utf-8").read(); assert a in t; open(d, "w", encoding="utf-8").write(t.replace(a, b, 1))
        s.git("commit", "-qam", "sua", o="/goc"); s.git("push", "-q", "-f", s.g + "/kho.git", "main", o="/goc")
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

WEB = "https://nongtraihanhphuc.com/"
def bv(ma, ten, dia_chi, chu="<p>Rửa sạch, ngâm nước lạnh một đêm.</p>", gio=2, **k):
    """Một bài như máy chủ quản lý trả về. gio: lưu cách đây mấy giờ."""
    luc = int((time.time() - gio * 3600) * 1000)
    return {"id": ma, "tieuDe": ten, "nhom": "Chế biến măng", "tomTat": f"{ten}: hướng dẫn từng bước của nông trại để bà con làm theo tại nhà.", "diaChi": dia_chi, "html": chu, "bia": "", "video": "", "dang": luc, "capNhat": luc, **k}
def than(c, f):
    return re.search(r'<div class="wrap narrow post-body">(.*?)<div class="cta-box">', c.doc(f), re.S)[1]

def bai_viet():
    """Vòng đời một bài viết: đăng, sửa, lưu lại, ẩn, hiện lại; ảnh chưa tải được thì chờ; hỏng một chỗ thì web giữ bản cũ."""
    c = CuaHang(); goc = list(c.sp.values()); T = "kien-thuc/cach-ngam-mang-kho.html"; DS = "kien-thuc/index.html"; dau, ds_cu = c.git("ls-files", o="/goc").splitlines(), json.loads(open(c.t + "/goc/assets/bai-viet.json", encoding="utf-8").read())
    c.anh(ANH1, 1600, 1000); c.anh(ANH2, 1050, 1400, "#a37"); m = sp("SP01", "Măng luộc sẵn (hút chân không)")
    c.luot(goc); assert not c.moi and "chưa có phần bài viết" in c.ra, c.ra
    c.luot(goc, bai=[]); assert not c.moi and "Bài viết không đổi" in c.ra, c.ra
    lk = lambda den, chu: f'<a href="{den}">{chu}</a>'
    b = bv("BV1", "Cách ngâm măng khô", "cach-ngam-mang-kho", bia=DRIVE.format(ANH1), chu=f"""<p>Ngâm <strong>1-2 ngày</strong>, xem {lk(WEB + "san-pham.html?loai=x#gia", "cây giống")}, {lk(WEB + "sp.html?id=SP01", "măng luộc")}, {lk(WEB + "sp.html?id=KHONGCO", "hết bán")},
{lk("http://www.nongtraihanhphuc.com/kien-thuc/cach-dao-ho-trong-tre", "cách đào hố")}, {lk(WEB + "khong-co.html", "trang mất")}, {lk(WEB + "quan-ly.html", "trang kín")}, {lk(WEB + "kien-thuc/", "mọi bài")}, {lk(WEB, "trang chủ")}, {lk("https://vi.wikipedia.org/wiki/Tre?a=1&amp;b=2", "Wikipedia")}, {lk("tel:0979.978.394", "gọi")}.</p>
<h2>Các bước</h2><ol><li>Rửa</li></ol><figure><img src="{DRIVE.format(ANH2)}" alt="Măng &quot;nở&quot; mềm"><figcaption>Măng &quot;nở&quot; mềm</figcaption></figure><ol start="2"><li>Luộc</li></ol><p class="note">Mở nắp khi luộc.</p>""")
    c.luot(goc + [m], bai=[b]); assert c.moi and c.that(T) and f"* Đăng bài viết Cách ngâm măng khô ({T})" in c.ra and "Web thật đã có " + WEB + T in c.ra, c.ra
    h, t, tu = c.doc(T), than(c, T), json.loads(c.doc("_src/bai_viet.json")); a1, a2 = tu["anh"][ANH1], tu["anh"][ANH2]
    assert re.fullmatch(r"cach-ngam-mang-kho-[0-9a-f]{6}", a1) and re.fullmatch(r"mang-no-mem-[0-9a-f]{6}", a2) and all(c.co(f"assets/img/{d}{x}.webp") for x in (a1, a2) for d in ("", "640/", "240/")), tu
    assert "<title>Cách ngâm măng khô – Nông Trại Hạnh Phúc</title>" in h and f'og:image" content="{WEB}assets/img/chia-se/{a1}-' in h and "drive.google" not in h and 'class="yt' not in t and "Xem video gốc" not in t, t
    assert re.findall(r'<a href="([^"]+)"( target="_blank" rel="noopener")?>(.*?)</a>', t) == [("../san-pham.html#gia", "", "cây giống"), ("../mang-luoc-san.html", "", "măng luộc"), ("cach-dao-ho-trong-tre.html", "", "cách đào hố"), ("./", "", "mọi bài"), ("../", "", "trang chủ"),
        ("https://vi.wikipedia.org/wiki/Tre?a=1&amp;b=2", ' target="_blank" rel="noopener"', "Wikipedia"), ("tel:0979978394", "", "gọi")] and "hết bán, cách" not in t and "trang mất, trang kín" in t, t
    assert re.search(rf'<figure><img fetchpriority="high" src="../assets/img/{a1}.webp" width="1600" height="1000" [^>]*alt="Cách ngâm măng khô"></figure>', t) and re.search(rf'<figure class="doc"><img loading="lazy" [^>]*src="../assets/img/{a2}.webp" width="1050" height="1400" [^>]*alt="Măng &quot;nở&quot; mềm"><figcaption>', t), t
    assert '<ol start="2" style="counter-reset:s 1"><li>Luộc</li></ol><p class="note">' in t and '<span class="nb">1-2 ngày</span>' in t, t
    ld = next(json.loads(x) for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h) if '"Article"' in x)
    assert ld["datePublished"] == datetime.datetime.fromtimestamp(b["dang"] / 1000, datetime.timezone(datetime.timedelta(hours=7))).isoformat(timespec="seconds") < ld["dateModified"] and ld["image"] == [f"{WEB}assets/img/{a1}.webp"], ld
    web = json.loads(c.doc("assets/bai-viet.json")); assert web[0] == {"diaChi": "cach-ngam-mang-kho", "tieuDe": b["tieuDe"], "tomTat": b["tomTat"], "nhom": "Chế biến măng", "anh": a1, "id": "BV1", "luc": b["capNhat"]} and web[1:] == ds_cu, web[:2]
    assert re.search(r'id="kien-thuc">.*?<a class="acard reveal" href="kien-thuc/cach-ngam-mang-kho.html"', c.doc("index.html"), re.S) and "tất cả 16 bài viết" in c.doc("index.html") and 'data-slug="che-bien-mang">Chế biến măng</button>' in c.doc(DS) and "16 bài viết" in c.doc(DS)
    assert f"<loc>{WEB}{T}</loc>" in c.doc("sitemap.xml") and "cach-ngam-mang-kho.html" in c.doc("kien-thuc/quy-trinh-dat-giong-tre-tu-quy.html")
    ds = goc + [m]; c.luot(ds, bai=[b]); assert not c.moi, c.ra
    luu = {**b, "capNhat": b["capNhat"] + 60000}; c.luot(ds, bai=[luu]); doi = c.git("diff", "--name-only", "HEAD~1").splitlines()  # bấm lưu mà không sửa gì
    assert c.moi and doi == ["_src/bai_viet.json", "assets/bai-viet.json"] and "Lưu lại" in c.ra, c.ra
    # sửa bài: giữ địa chỉ, ảnh bìa mới thay ảnh cũ. Ảnh chưa tải được thì giữ nguyên bản cũ, một giờ sau vẫn không được thì lên không có ảnh đó, có lại thì thêm vào
    ANH3 = "1MmNnOoPpQqRrSsTtUuVvWwXxYyZz98765"; nay = int(time.time() * 1000)
    sua = {**b, "tieuDe": "Ngâm măng khô nhanh mềm", "bia": DRIVE.format(ANH2), "capNhat": nay, "html": b["html"] + f'<figure><img src="{DRIVE.format(ANH3)}" alt=""></figure><p>Xong.</p>'}
    moi = bv("BV2", "Măng khô kho thịt", "mang-kho-kho-thit", video="https://youtu.be/kQYGSiLfK2Q")
    c.luot(ds, bai=[sua, moi]); t = than(c, "kien-thuc/mang-kho-kho-thit.html")
    assert c.moi and "Cách ngâm măng khô</h1>" in c.doc(T) and "chờ ảnh. Giữ bản đang có" in c.ra and 'class="yt" data-vid="kQYGSiLfK2Q"' in t and "Xem video gốc" in t and "tất cả 17 bài" in c.doc("index.html"), c.ra
    c.luot(ds, bai=[sua, moi], TRE="4000"); tu = json.loads(c.doc("_src/bai_viet.json"))
    assert c.moi and "Ngâm măng khô nhanh mềm</h1>" in c.doc(T) and "* Sửa bài viết" in c.ra and list(tu["anh"]) == [ANH2] and not c.co(f"assets/img/{a1}.webp") and not c.co(f"assets/img/960/{a1}.webp") and than(c, T).count("<img") == 2, c.ra
    c.anh(ANH3, 500, 400); c.luot(ds, bai=[sua, moi], TRE="4000"); assert c.moi and than(c, T).count("<img") == 3 and c.co("assets/img/" + json.loads(c.doc("_src/bai_viet.json"))["anh"][ANH3] + ".webp"), c.ra
    for hong in ("mat mang", "<html>lỗi</html>", '{"ok":false}', '{"ok":true,"tong":0,"posts":[]}', '{"ok":true,"tong":2,"posts":["x"]}', '{"ok":true,"tong":2,"posts":[],"an":null}', '{"ok":true,"tong":2,"posts":[],"an":[["x"]]}'):
        c.luot(ds, bai=hong); assert not c.moi and "lượt sau thử lại: {'bai_viet'" in c.ra and "Traceback" not in c.ra, c.ra
    c.luot(goc, bai=json.dumps({"ok": True, "tong": 2, "posts": []}))  # ẩn hết bài, ẩn cả sản phẩm mà bài dẫn tới: web trở lại như chưa từng có bài nào
    con = [f for f in c.git("ls-files").splitlines() if f not in dau]; assert c.moi and not con and not c.that(T) and "* Gỡ bài viết: Ngâm măng khô nhanh mềm" in c.ra, (con, c.ra)
    for f in ("index.html", DS, "assets/bai-viet.json", "_src/bai_viet.json"): assert c.doc(f) == open(c.t + "/goc/" + f, encoding="utf-8").read(), f
    c.luot(goc, bai=[sua]); assert c.moi and c.that(T), c.ra
    # lượt chạy theo lịch: chủ web chưa cho bài viết tự lên web thì đăng, sửa, ẩn đều chờ
    c.luot(goc, bai=[moi], DUA_BAI_VIET=""); assert c.moi == c.co("kien-thuc/mang-kho-kho-thit.html") == (not c.co(T)) == BAI_VIET_TU_LEN and ("bỏ qua" in c.ra) != BAI_VIET_TU_LEN, c.ra
    c.dep()

def bai_la():
    """Bài viết có chữ lạ, trùng tên, ảnh quá nhỏ hay quá dài, thiếu đủ thứ: bài dùng được đều lên và đạt mọi bài kiểm tra, bài hỏng không kéo theo bài khác."""
    c = CuaHang(); goc = list(c.sp.values()) + [sp("SP01", "Măng muối chua")]; A = lambda n: "1" + n * 32
    c.anh(A("a"), 300, 200); c.anh(A("b"), 3000, 500); c.anh(A("c"), 900, 1600); c.anh("AAAAAAAAAAA-oar2", 1080, 1920); c.anh("CCCCCCCCCCC-maxresdefault", 1280, 720); bia = lambda n: DRIVE.format(A(n))
    xau = """<h1 onclick="alert(1)">Một</h1><script>alert(1)</script><p onmouseover=x>Chữ <iframe src="https://x.vn"></iframe><a href="javascript:alert(1)">xấu</a> &lt;/script&gt;&lt;!-- <img src=x onerror=alert(1)> </p><img src="https://x.vn/a.jpg"><style>*{display:none}</style><p><b>không đóng"""
    ds = [bv("B1", "Kỹ thuật trồng tre Tứ Quý lấy măng", "bai-1", bia=bia("a")), bv("B2", '<b>Măng</b> & "nháy" </script><!--<script>', "bai-2", xau, bia=bia("b")), bv("B3", "🎋🎋", "bai-3", bia=bia("c")), bv("B4", "Bài có tiêu đề rất dài " * 7, "bai-4", video="https://youtube.com/shorts/AAAAAAAAAAA?si=x"),
          bv("B5", "Tóm tắt giống nhau", "bai-5", video="https://www.youtube.com/watch?v=CCCCCCCCCCC", tomTat="Hai bài này có tóm tắt giống hệt nhau từng chữ một, từ đầu tới cuối câu."), bv("B6", "Tóm tắt giống nhau", "bai-6", video="https://youtu.be/CCCCCCCCCCC", tomTat="Hai bài này có tóm tắt giống hệt nhau từng chữ một, từ đầu tới cuối câu."),
          bv("B7", "Măng muối chua", "bai-7", nhom="chăm sóc", bia=bia("a"), tomTat="Rất dài. " * 33), bv("B8", "Không có ảnh nào", "bai-8", nhom="Ăn & uống", dang=0), bv("B9", "Ảnh chỉ có trong bài", "bai-9", f'<p>Một</p><figure><img src="{bia("b")}" alt=""></figure>', video="https://youtu.be/ZZZZZZZZZZZ"),
          bv("B10", "Chữ dính liền " + "Đâylàchữrấtdài" * 9 + "\ud83c", "bai-10", f'<h2>{"Đâylàchữrấtdài" * 20}</h2><p class="note"><a href="https://x.vn/{"a" * 300}">https://x.vn/{"a" * 300}</a> 🎋\ud83c</p>', tomTat="Đâylàchữrấtdài" * 21)]  # \ud83c: máy chủ cắt chữ trúng giữa một biểu tượng
    hong = [bv("C1", "Trùng địa chỉ bài viết tay", "cach-dao-ho-trong-tre"), bv("C2", "Địa chỉ lạ", "index"), bv("C3", "Địa chỉ lạ", "../x"), bv("C4", "Thiếu tóm tắt", "c-4", tomTat="ngắn"), bv("C5", "Không có chữ", "c-5", "<p> </p>"), bv("C6", "Giờ lạ", "c-6", capNhat="hôm qua"), bv("B1", "Trùng mã", "c-7"), bv("", "Không mã", "c-8"), {"id": "C9"}, bv("C10", "Trùng địa chỉ", "bai-1")]
    c.luot(goc, bai=ds + hong); assert c.moi and "KHÔNG ĐẠT" not in c.ra, c.ra
    tu = json.loads(c.doc("_src/bai_viet.json")); co = sorted(f for f in os.listdir(c.t + "/web/kien-thuc") if f.startswith(("bai-", "c-"))); assert co == sorted(f"bai-{i}.html" for i in range(1, 11)) and tu["bai"][0]["id"] == "B8", co  # B8 không ghi ngày đăng thì tính từ lúc máy thấy
    ten = lambda i: html.unescape(re.search("<title>(.*?)</title>", c.doc(f"kien-thuc/bai-{i}.html"))[1])
    assert ten(1) == "Kỹ thuật trồng tre Tứ Quý lấy măng (Chế biến măng)" and ten(7) == "Măng muối chua (Chăm sóc)" and {ten(5), ten(6)} == {"Tóm tắt giống nhau – Nông Trại Hạnh Phúc", "Tóm tắt giống nhau (Chế biến măng)"} and len(ten(4)) <= 100, [ten(i) for i in range(1, 10)]
    t = than(c, "kien-thuc/bai-2.html"); assert not re.search(r"<script|<iframe|<style|onclick|onmouseover|onerror=|javascript:|x\.vn", re.sub("&lt;.*?&gt;", "", t)) and "<h2>Một</h2>" in t and "<strong>không đóng</strong></p>" in t, t
    assert 'class="yt doc" data-vid="AAAAAAAAAAA"' in than(c, "kien-thuc/bai-4.html") and 'class="yt" data-vid="CCCCCCCCCCC"' in than(c, "kien-thuc/bai-5.html") and "<figure" not in than(c, "kien-thuc/bai-8.html") and 'data-vid="ZZZZZZZZZZZ"' in than(c, "kien-thuc/bai-9.html")
    loc = re.findall(r'data-slug="([^"]*)"', c.doc("kien-thuc/index.html")); assert loc == ["chon-giong", "ky-thuat-trong", "cham-soc", "thu-hoach", "dat-giong", "an-uong", "che-bien-mang"], loc
    c.luot(goc, bai=ds + hong); assert not c.moi, c.ra
    c.dep()

def bai_cu():
    """15 bài viết tay cũng sửa, ẩn được. Lưu lại không đổi chữ nào thì trang y nguyên. Sửa thì chỉ bài đó đổi, đứng chỗ cũ, giữ ngày đăng và các video sau.
    Ẩn thì trang và mọi link tới nó mất, hiện lại thì trở lại đúng như cũ. Bản sửa hỏng thì khách vẫn thấy bản cũ."""
    c = CuaHang(); sp_ = list(c.sp.values()); goc = lambda f: open(f"{c.t}/goc/{f}", encoding="utf-8").read(); T = lambda b: f"kien-thuc/{b['diaChi']}.html"
    luc = int((time.time() - 5 * 3600) * 1000); g = {b["diaChi"]: {**b, "dang": luc, "capNhat": luc} for b in json.loads(goc("assets/bai-cu.json"))}; thu_tu = lambda: [x["diaChi"] for x in json.loads(c.doc("assets/bai-viet.json"))]
    tra = lambda ds, *an: json.dumps({"ok": True, "tong": len(ds) + len(an), "an": ["CU-" + x for x in an], "posts": [b for b in ds if b["id"][3:] not in an]})
    than_goc = lambda b: re.search(r'<div class="wrap narrow post-body">(.*?)<div class="cta-box">', goc(T(b)), re.S)[1]
    link_toi = lambda x: [f for f in c.git("ls-files", "*.html").splitlines() if re.search(rf'href="[^"]*{x}\.html', c.doc(f))]
    assert len(g) == 15 and all(b["id"] == "CU-" + x and b["video"] and "../" not in b["html"] and "class=\"facts" not in b["html"] for x, b in g.items())
    c.luot(sp_, bai=tra(list(g.values()))); assert c.moi and c.git("diff", "--name-only", "HEAD~1").splitlines() == ["_src/bai_viet.json", "assets/bai-cu.json", "assets/bai-viet.json"] and "* Sửa" not in c.ra and c.doc("assets/bai-cu.json") == "[]\n", c.ra
    assert [(x["id"], x["luc"]) for x in json.loads(c.doc("assets/bai-viet.json"))] == [("CU-" + x, luc) for x in g]
    # sửa một bài: có ba ô số liệu, hai video, nằm trong chân trang và trang chủ
    h = g["cach-dao-ho-trong-tre"]; s = {**h, "tieuDe": "Đào hố trồng tre đúng cách", "nhom": "Chăm sóc", "html": h["html"] + "<p>Câu mới thêm.</p>", "capNhat": luc + 1000}
    c.luot(sp_, bai=tra([s])); t, m = c.doc(T(h)), goc(T(h)); ld = next(json.loads(x) for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', t) if '"Article"' in x)
    assert c.moi and "* Sửa bài viết Đào hố trồng tre đúng cách (kien-thuc/cach-dao-ho-trong-tre.html)" in c.ra and "Đào hố trồng tre đúng cách</h1>" in t and "Câu mới thêm." in t and '<li><strong><span class="nb">50–60 cm</span></strong>: độ sâu hố</li>' in t, c.ra
    pill = re.compile(r'<a class="pill" href="([^"]+)'); assert pill.findall(t) == pill.findall(m) and len(pill.findall(t)) == 2 and ld["datePublished"] == "2026-12-08T13:51:12+07:00" < ld["dateModified"] and ld["image"] == [f"{WEB}assets/img/{pill.findall(m)[0][-11:]}.webp"], ld
    assert thu_tu() == list(g) and all("Đào hố trồng tre đúng cách" in c.doc(f) and h["tieuDe"] not in c.doc(f) for f in ("index.html", "kien-thuc/index.html", "san-pham.html")) and all(than(c, T(b)) == than_goc(b) for b in g.values() if b != h)
    s2 = {**s, "video": "", "bia": DRIVE.format(ANH1), "capNhat": int(time.time() * 1000)}; c.luot(sp_, bai=tra([s2])); assert not c.moi and "chờ ảnh. Giữ bản đang có" in c.ra, c.ra  # bỏ video, thay bằng ảnh bìa
    c.anh(ANH1, 1600, 1000); c.luot(sp_, bai=tra([s2])); t = than(c, T(h)); assert c.moi and 'class="yt' not in t and "Xem video gốc" not in t and t.count("<img") == 1, c.ra
    # ẩn: bài đang được trang chủ, chân trang và bài khác dẫn tới. Máy chủ bản cũ không nói bài nào ẩn thì vẫn ẩn. Bài mới được dùng lại địa chỉ của bài đã ẩn
    A, B = "sai-lam-khi-chon-mua-giong-tre", "cach-thay-lua-tre"; assert len(link_toi(A)) > 9 and link_toi(B)
    c.luot(sp_, bai=tra(list(g.values()), A, B)); assert c.moi and not c.co(T(g[A])) and not c.that(T(g[A])) and not link_toi(A) and not link_toi(B) and A not in c.doc("sitemap.xml") and "* Gỡ bài viết: " + g[A]["tieuDe"] in c.ra and "13 bài" in c.doc("index.html") and g[A]["tieuDe"] not in c.doc("assets/bai-cu.json"), (link_toi(A), c.ra)
    bo_link = re.sub(rf'<a href="[^"]*(?:{A}|{B})\.html">(.*?)</a>', r"\1", than_goc(h)); assert bo_link != than_goc(h)  # bài này có link tới một bài đang ẩn: link thành chữ thường, câu giữ nguyên
    assert thu_tu() == [x for x in g if x not in (A, B)] and than(c, T(h)) == bo_link
    c.luot(sp_, bai=[b for x, b in g.items() if x not in (A, B)]); assert not c.moi, c.ra
    c.luot(sp_, bai=tra([bv("BV1", "Bài viết lại từ đầu", B, video="https://youtu.be/kQYGSiLfK2Q")], A, B)); assert c.moi and "Bài viết lại từ đầu</h1>" in c.doc(T(g[B])) and thu_tu()[0] == B and link_toi(B), c.ra
    c.luot(sp_, bai=tra(list(g.values()))); assert c.moi and c.doc(T(g[A])) == goc(T(g[A])) and than(c, T(g[B])) == than_goc(g[B]) and thu_tu() == list(g), c.ra  # hiện lại: giữ cả ngày cập nhật cũ
    # đổi địa chỉ thì không nhận, bản sửa không đạt bài kiểm tra thì khách vẫn thấy bản cũ
    c.sua("_src/thu/so-seo.py", "    for l in loi: print", """    loi.extend(f"{p}: link hỏng thu.html" for p in D if "XHỎNGX" in D[p]["chu"])\n    for l in loi: print"""); c.git("fetch", "-q", o="/web")
    c.luot(sp_, bai=tra([{**g[A], "diaChi": "dia-chi-khac"}, {**g[B], "html": "<p>XHỎNGX</p>", "capNhat": luc + 5}, *[b for x, b in g.items() if x not in (A, B, "cach-dao-ho-trong-tre")], {**s, "capNhat": luc + 9}]))
    assert c.moi and not c.co("kien-thuc/dia-chi-khac.html") and "địa chỉ khác với bài gốc" in c.ra and "XHỎNGX" not in c.doc(T(g[B])) and "Câu mới thêm." in c.doc(T(h)) and c.doc(T(g[A])).count(g[A]["tieuDe"]) > 1 and [x[1] for x in c.ghi()] == ["pages/builds", "issues"] and "“" + g[B]["tieuDe"] + "”" in c.ghi()[1][2]["body"], (c.goi, c.ra)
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
          sp("SP10", "Phân bón NaNo", image="khong-co-anh-nay", variants=[{"name": "Chai", "tiers": [{"min": 1, "price": 90000}, {"min": 10, "price": 80000}, {"min": 50, "price": 70000}]}, {"name": "Can 5 lít", "tiers": [{"min": 1, "price": 400000}]}]), sp("SP11", "Tre cảnh \ud83c")]
    c.luot(goc + ds); assert c.moi, c.ra
    tr = json.loads(c.doc("assets/sp-trang.json")); tu = json.loads(c.doc("_src/sp_tu_dong.json"))
    assert [tr[p["id"]] for p in ds] == ["phan-b-tre-b-script-script.html", "ruou-mang-rat-dai-rat-dai-rat-dai-rat-dai-rat-dai-rat-dai.html", "san-pham-sp03.html", "dat-tron.html", "dat-tron-sp05.html", "san-pham-google.html", "xo-dua.html", "hai-loai-trung-ten.html", "phan-bon-nano.html", "tre-canh.html"], tr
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
    c = CuaHang(); goc = list(c.sp.values()); moi = [sp("SP01", "Măng luộc")] + goc; ghi, sua = c.ghi, c.sua
    for hong in ("mat mang", "<html>lỗi</html>", '{"ok":false}', '{"ok":true,"products":[]}', [{"id": "A", "name": "Thiếu giá"}], goc + goc[:1]):
        c.luot(hong); assert not c.moi and "lượt sau thử lại: {'san_pham'" in c.ra and not c.goi, c.ra
    c.luot("mat mang", goc, 3, BAO_NGAY="1"); assert "Sản phẩm không đổi" in c.ra and "lượt sau thử lại" not in c.ra and not ghi(), c.ra  # 5 phút sau đọc được
    c.luot(moi, bo=["dung"]); assert not c.moi and "chưa cài được trình duyệt" in c.ra and not ghi(), c.ra
    c.luot(moi, bo=["doc", "dung"]); assert not c.moi and "chưa cài được phần mềm" in c.ra and not ghi(), c.ra
    c.luot("mat mang", BAO_NGAY="1"); assert [x[1] for x in ghi()] == ["issues"] and ghi()[0][2]["assignees"] == ["chu"] and "Khách vẫn xem" in ghi()[0][2]["body"], c.goi
    c.luot("mat mang", BAO_NGAY="1"); assert not ghi(), c.goi
    c.luot(goc); assert [x[:2] for x in ghi()] == [["POST", "issues/7/comments"], ["PATCH", "issues/7"]], c.goi
    # mã nguồn đã sửa mà chưa dựng lại web: không được lẳng lặng đưa lên cùng sản phẩm mới
    gop = lambda: sua("README.md", "# Website", "# Trang web"); c.luot(moi, giua=gop); assert "để lượt sau" in c.ra and not ghi() and not c.co("mang-luoc.html") and "# Trang web" in c.doc("README.md"), c.ra
    sua("_src/content.py", "Dễ trồng:", "Rất dễ trồng:"); c.luot(moi); assert not c.moi and "không khớp mã nguồn" in c.ra and [x[1] for x in ghi()] == ["issues"] and not c.co("mang-luoc.html"), c.ra
    # đã ghi vào main mà web thật chưa đổi: chờ 15 phút, lượt sau gọi Pages lại, vẫn không được thì báo một lần, được thì đóng
    sua("_src/content.py", "Rất dễ trồng:", "Dễ trồng:"); viec = lambda: [x[1] for x in ghi()]; TRE = "1000"
    c.luot(moi, HONG="github"); assert c.moi and "lượt sau thử lại: {'dua-len'" in c.ra and not c.that("mang-luoc.html"), c.ra
    c.luot(moi, HONG="pages"); assert not c.moi and viec() == ["issues/7/comments", "issues/7"], c.goi
    c.luot(moi, HONG="pages", TRE=TRE); assert viec() == ["pages/builds", "issues"] and "không đưa bản mới" in ghi()[1][2]["body"], c.goi
    c.luot(moi, HONG="web", TRE=TRE); assert viec() == ["pages/builds", "issues/7", "issues/7/comments"] and "Web không vào được, xem giúp" in ghi()[1][2]["body"] and "<details>" not in ghi()[1][2]["body"], c.goi  # chuyện khác thì viết lại thư
    c.luot(moi, HONG="web", TRE=TRE); assert viec() == ["pages/builds"] and "không mở được web thật" in c.ra, c.goi
    c.luot(moi, TRE=TRE); assert viec() == ["issues/7/comments", "issues/7"] and c.that("mang-luoc.html"), c.goi
    c.luot(moi, HONG="web", TRE=TRE); assert viec() == ["pages/builds", "issues"] and "Web không vào được, xem giúp" in ghi()[1][2]["body"] and "Khách vẫn" not in ghi()[1][2]["body"], c.goi
    # kho mã im ắng lâu: tự ghi một dòng để GitHub không tắt lịch chạy
    c.luot(moi, TRE=str(46 * 86400)); assert c.moi and c.co("_src/nhat-ky-may.json") and "vẫn chạy" in c.git("log", "-1", "--format=%s"), c.ra
    c.dep()

def tach_muc():
    """Một bài hay một sản phẩm không đạt bài kiểm tra: chỉ mục đó để nguyên như cũ, mọi thứ khác vẫn lên. Chủ web được báo đúng tên mục, sửa xong thì mục đó tự lên và thư báo tự đóng."""
    c = CuaHang(); goc = list(c.sp.values()); co = lambda *ds: [c.co(f"{x}.html") for x in ds]; than_thu = lambda: ghi()[0][2]["body"]; ghi = c.ghi
    # cho bài kiểm tra trượt ở trang nào có chữ XHỎNGX, và trượt đúng một lần khi có tệp chap_chon
    c.sua("_src/thu/so-seo.py", "    for l in loi: print", """    loi.extend(f"{p}: link hỏng thu.html" for p in D if "XHỎNGX" in D[p]["chu"])
    if os.path.exists(os.environ["GIA"] + "/chap_chon"): os.remove(os.environ["GIA"] + "/chap_chon"); loi.append("chập chờn")
    for l in loi: print""")
    s1, s2 = sp("SP01", "Măng luộc"), sp("SP02", "Dưa măng @ai <b>", desc="XHỎNGX"); b1, b2, b3 = bv("BV1", "Bài một để thử", "bai-1"), bv("BV2", "Bài hai để thử", "bai-2", "<p>XHỎNGX</p>"), bv("BV3", "Bài ba để thử", "bai-3")
    c.luot([s1, s2] + goc, bai=[b1, b2, b3]); assert c.moi and co("mang-luoc", "dua-mang-ai-b", "kien-thuc/bai-1", "kien-thuc/bai-2", "kien-thuc/bai-3") == [True, False, True, False, True] and "SP02" not in c.doc("_src/sp_snapshot.json"), c.ra
    assert c.that("mang-luoc.html") and "3 thay đổi" in c.git("log", "-1", "--format=%s") and "SP02" not in c.git("log", "-1", "--format=%b") and [x[1] for x in ghi()] == ["pages/builds", "issues"], (c.goi, c.ra)
    t = ghi()[1][2]["body"]; assert "- Sản phẩm “Dưa măng ai b”: có link tới trang không còn trên web.\n- Bài “Bài hai để thử”: có link" in t and "Bài một" not in t.split("<details>")[0] and "gửi câu này" not in t, t
    c.luot([s1, s2] + goc, bai=[b1, b2, b3]); assert not c.moi and not ghi() and "Chưa đạt, để nguyên như cũ: Sản phẩm “Dưa măng ai b”, Bài “Bài hai để thử”" in c.ra, (c.goi, c.ra)
    # sửa bài hai thì bài lên; bài một đang có trên web mà bản sửa hỏng thì khách vẫn thấy bản cũ
    b2["html"], b1x = "<p>Đã sửa.</p>", {**b1, "html": "<p>Bản sửa XHỎNGX</p>", "capNhat": b1["capNhat"] + 60000}
    c.luot([s1, s2] + goc, bai=[b1x, b2, b3]); assert c.moi and co("kien-thuc/bai-2") == [True] and "Bản sửa" not in c.doc("kien-thuc/bai-1.html") and [x[:2] for x in ghi()] == [["POST", "pages/builds"], ["PATCH", "issues/7"], ["POST", "issues/7/comments"]], (c.goi, c.ra)
    t = ghi()[1][2]["body"]; assert "“Bài một để thử”" in t and "Bài hai" not in t.split("<details>")[0] and "<details>" not in ghi()[2][2]["body"], t
    # ẩn bài một, sửa sản phẩm: hết chuyện thì thư báo tự đóng. Trượt một lần do máy chập chờn thì không phiền tới chủ web
    open(c.g + "/chap_chon", "w"); s2["desc"] = "Đã sửa."; c.luot([s1, s2] + goc, bai=[b2, b3])
    assert c.moi and "CẢ MẺ KHÔNG ĐẠT" in c.ra and co("dua-mang-ai-b", "kien-thuc/bai-1") == [True, False] and [x[:2] for x in ghi()][1:] == [["POST", "issues/7/comments"], ["PATCH", "issues/7"]], (c.goi, c.ra)
    # bài kiểm tra trượt cả với web đang chạy: lỗi ở máy, không đổ cho bài hay sản phẩm nào, chỉ báo nếu tới 7 giờ sáng vẫn chưa hết
    c.sua("_src/thu/so-seo.py", 'if os.path.exists(os.environ["GIA"] + "/chap_chon")', "if 1: loi.append('trượt hết')\n    if 0"); c.git("fetch", "-q", o="/web"); c.luot([s1] + goc, bai=[b3]); assert not c.moi and "lỗi ở máy chạy" in c.ra and not ghi(), (c.goi, c.ra)
    c.luot([s1] + goc, bai=[b3], BAO_NGAY="1"); assert not c.moi and [x[1] for x in ghi()] == ["issues"] and "không tự sửa được" in than_thu(), (c.goi, c.ra)
    c.dep()

def kenh_video():
    """Ngài đăng video lên YouTube: máy nhận ra video hợp với web hoặc theo danh sách phát Ngài chọn rồi hỏi, chưa lên web; Ngài bấm Có thì video vào đúng nhóm trên ba trang,
    bấm Không thì không lên; đổi nhóm, gỡ. Video không liên quan, video hội viên thì không hỏi. YouTube hoặc máy chủ trang quản lý hỏng thì web giữ nguyên."""
    c = CuaHang(); goc = list(c.sp.values()); K = {"VIDEO_LINK": "https://kenh.test/exec"}; A, B, C = "VVVVVVVVVV1", "VVVVVVVVVV2", "CCCCCCCCCCC"
    f = c.t + "/goc/_src/nhom_video.py"; t = open(f, encoding="utf-8").read(); m = {}
    exec(open(c.t + "/goc/_src/content.py", encoding="utf-8").read(), m); cu = {g["id"]: {"ten": "Tên trên YouTube", "dang": "2023-05-01T03:00:00Z"} for g in m["GALLERY"]}  # thư viện soạn tay
    exec(t, m); nhom = {n[0]: n[4] or "PLgia-" + n[0] for n in m["NHOM"]}
    for k, pl in nhom.items(): t = re.sub(rf'(\("{k}",.*)"[^"]*"\),', rf'\1"{pl}"),', t)
    t = re.sub(r'(KHONG_LEN_WEB = \(".*?", )".*?"', r'\1"PLgia-khong"', t); nhom["bo"] = "PLgia-khong"
    open(f, "w", encoding="utf-8").write(t); os.remove(c.t + "/goc/_src/video.json") if os.path.exists(c.t + "/goc/_src/video.json") else None
    subprocess.run([sys.executable, "_src/build.py", c.t + "/dung"], cwd=c.t + "/goc", check=True, capture_output=True); shutil.copytree(c.t + "/dung", c.t + "/goc", dirs_exist_ok=True)
    c.git("add", "-A", o="/goc"); c.git("commit", "-qm", "noi kenh", o="/goc"); c.git("push", "-q", c.g + "/kho.git", "main", o="/goc")
    for v in (A, B): c.anh(v + "-oar2", 1080, 1920)
    def kenh(video, **xep):
        v = lambda ten, **k: {"ten": ten, "dang": "2026-12-22T03:00:00Z", "kenh": m["KENH"], "trucTiep": "none", "trangThai": "public", "taiLen": "processed", "nhung": True, "dai": "PT50S", "tuoi": False, "rong": 405, "cao": 720, "congKhai": True, "hoiVien": False, **k}
        open(c.g + "/kenh", "w", encoding="utf-8").write(json.dumps({"ok": True, "kenh": m["KENH"], "tong": 9, "video": {k: v(**x) for k, x in {**cu, **video}.items()}, "nhom": [{"id": pl, "ten": k, "video": xep.get(k.replace("-", "_"), [])} for k, pl in nhom.items()]}))
    def tra_loi(**co): json.dump({"ok": True, "video": [{"id": k, "co": bool(n), "nhom": n or ""} for k, n in co.items()]}, open(c.g + "/tra_loi", "w"))
    trang = lambda: c.doc("kien-thuc/index.html") + c.doc("thu-vien.html") + c.doc("index.html"); hoi = lambda k="cho": [v["id"] for v in json.loads(c.doc("assets/video.json"))[k]]
    v = {A: {"ten": "CÁCH TỦ GỐC TRE <b>& giữ ẩm</b> #tretuquy"}, B: {"ten": "Giao 300 cây giống Tre Tứ Quý về Đắk Lắk"}, C: {"ten": "Nuôi dê dưới tán Tre Tứ Quý #tretuquy", "rong": 1280}}
    kenh(v); c.luot([sp("SP01", "Măng luộc")] + goc, **K); assert c.moi and c.co("mang-luoc.html") and "QuanLy.gs còn bản cũ" in c.ra and A not in trang() and not c.nhac, c.ra  # máy chủ trang quản lý bản cũ: chỉ phần video chờ
    truoc = open(c.t + "/goc/thu-vien.html", encoding="utf-8").read(); tra_loi(); kenh({}); c.luot(goc, **K); assert "KHÔNG ĐẠT" not in c.ra and c.doc("thu-vien.html") == truoc and truoc.count("data-vid=") == len(cu) and not c.nhac, c.ra  # vừa nối kênh: trang Vườn bà con y như cũ
    kenh(v, cham_soc=[A]); c.luot(goc, **K); t = trang()  # video mới: hỏi, chưa lên web
    assert c.moi and "* Chờ chủ web trả lời: Giao 300 cây giống Tre Tứ Quý về Đắk Lắk (Giao giống)" in c.ra and "* Không hỏi vì không hợp với web: Nuôi dê dưới tán Tre Tứ Quý (nói chuyện khác: nuôi)" in c.ra and "KHÔNG ĐẠT" not in c.ra and "Thêm video" not in c.ra, c.ra
    assert not any(x in t for x in (A, B, C)) and sorted(hoi()) == [A, B] and hoi("bo_qua") == [C] and not c.co(f"assets/img/{A}.webp") and [sorted(x) for x in c.nhac] == [[A, B]] and "Đã nhắn 2 video mới" in c.ra, (c.nhac, c.ra)
    assert "<b>" in c.doc("assets/video.json") and A not in c.doc("sitemap.xml") and c.doc("thu-vien.html") == truoc
    c.luot(goc, **K); assert not c.moi and "Video không đổi" in c.ra, c.ra
    tra_loi(**{A: "cham-soc", B: None}); c.luot(goc, **K); k, tv = c.doc("kien-thuc/index.html"), c.doc("thu-vien.html")  # Ngài bấm Có cho A, Không cho B
    assert c.moi and "* Thêm video: CÁCH TỦ GỐC TRE" in c.ra and "* Chủ web không đưa lên: Giao 300 cây giống Tre Tứ Quý về Đắk Lắk" in c.ra and not hoi() and not c.nhac and "Không có video nào đang chờ trả lời" in c.ra and "KHÔNG ĐẠT" not in c.ra, c.ra
    assert f'data-type="cham-soc" data-vid="{A}"' in k and A not in tv and B not in k + tv and C not in k + tv and "&lt;b&gt;" in k and "<b>&amp; giữ" not in k
    assert all(c.co(f"assets/img/{d}{A}.webp") for d in ("", "640/", "240/")) and not c.co(f"assets/img/{B}.webp") and c.that(f"assets/img/{A}.webp")
    tra_loi(**{A: "cham-soc", B: "delivery"}); c.luot(goc, **K); assert c.moi and f'data-type="delivery" data-vid="{B}"' in c.doc("thu-vien.html"), c.ra  # đổi ý thành Có
    S = "jOQgenXn_N0"; kenh(v, cham_soc=[A, S], delivery=[S]); c.luot(goc, **K); k, tv = c.doc("kien-thuc/index.html"), c.doc("thu-vien.html")
    assert f'data-type="cham-soc" data-vid="{S}"' in k and tv.count(f'data-vid="{S}"') == 1 and f'data-type="delivery" data-vid="{S}"' in tv and "Tên trên YouTube" not in k + tv, c.ra  # video có sẵn trong thư viện: đúng nhóm, giữ tên soạn tay, không lặp
    tra_loi(**{A: "thu-hoach", B: "delivery"}); c.luot(goc, **K); assert c.moi and "* Chuyển nhóm video" in c.ra and f'data-type="thu-hoach" data-vid="{A}"' in c.doc("kien-thuc/index.html"), c.ra  # nhóm Ngài chọn đè lên danh sách phát
    dung = trang()
    for hong in ("kenh", "tra_loi"):  # YouTube hoặc máy chủ trang quản lý hỏng: phần video giữ nguyên, sản phẩm mới vẫn lên
        giu = open(f"{c.g}/{hong}", encoding="utf-8").read(); open(f"{c.g}/{hong}", "w").write('{"ok":false,"loi":"quota"}'); c.luot([sp("SP01", "Măng luộc")] * (hong == "kenh") + goc, **K); open(f"{c.g}/{hong}", "w", encoding="utf-8").write(giu)
        assert c.moi and c.co("mang-luoc.html") == (hong == "kenh") and "lượt sau thử lại: {'video'" in c.ra and all(x in trang() for x in (A, B, S)), c.ra
    assert trang() == dung
    v[A]["hoiVien"] = True; tra_loi(**{A: "thu-hoach", B: None}); kenh(v, thu_hoach=[A], bo=[S]); c.luot([sp("SP01", "Măng luộc")] + goc, **K); t = trang(); assert c.moi and c.ra.count("* Gỡ video") == 3 and not any(x in t for x in (A, B, S)) and c.doc("thu-vien.html").count("data-vid=") == len(cu) - 1, c.ra
    q = json.loads(c.doc("assets/video.json")); assert list(q["vuong"]) == [A] and "hội viên" not in c.doc("assets/video.json") and "CÁCH TỦ" not in c.doc("assets/video.json"), q  # tệp công khai không nói vì sao khách chưa xem được
    # video cũ: để riêng ở "cu", không nhắn chủ web; bấm Có thì lên đúng nhóm. Video cũ đang riêng tư thì không một chữ nào lọt ra
    D, E = "DDDDDDDDDD4", "EEEEEEEEEE5"; c.anh(D + "-oar2", 1080, 1920); f = {"dang": "2024-05-01T03:00:00Z"}
    v = {D: {"ten": "Cách chăm sóc Tre Tứ Quý mùa khô", **f}, E: {"ten": "Chuyện riêng của nhà", "trangThai": "private", "congKhai": False, **f}}; kenh(v); tra_loi(); c.luot(goc, **K)
    assert c.moi and hoi("cu") == [D] and not hoi() and not c.nhac and D not in trang() and "chủ web muốn thì chọn: còn 1" in c.ra and "KHÔNG ĐẠT" not in c.ra and not any(x in c.doc("assets/video.json") + c.doc("_src/video.json") + c.ra for x in (E, "Chuyện riêng")), c.ra
    tra_loi(**{D: "cham-soc"}); c.luot(goc, **K); assert c.moi and not hoi("cu") and f'data-type="cham-soc" data-vid="{D}"' in c.doc("kien-thuc/index.html") and "* Thêm video: Cách chăm sóc Tre Tứ Quý mùa khô (Chăm sóc)" in c.ra and not c.nhac, c.ra
    c.dep()

if __name__ == "__main__":
    NHOM = {f.__name__: f for f in (doi_song, viet_tay, ten_la, bai_viet, bai_la, bai_cu, truc_trac, tach_muc, kenh_video)}
    with concurrent.futures.ThreadPoolExecutor() as ex:
        viec = {n: ex.submit(NHOM[n]) for n in sys.argv[1:] or NHOM}
        hong = 0
        for n, v in viec.items():
            e = v.exception(); hong += bool(e)
            dong = [x.lineno for x in traceback.extract_tb(e.__traceback__) if x.filename == __file__][-2:] if e else []
            print(n, "OK" if not e else f"KHÔNG ĐẠT, dòng {dong} {type(e).__name__}: {str(e)[-3000:]}", flush=True)
    sys.exit(bool(hong))
