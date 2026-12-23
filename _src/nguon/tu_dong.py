# -*- coding: utf-8 -*-
"""Máy tự cập nhật web. GitHub chạy theo lịch trong .github/workflows/tu-dong.yml, mỗi lượt ba bước:

  tu_dong.py doc      Chạy từng nguồn trong NGUON (sản phẩm, bài viết, video). Nguồn nào lỗi thì bỏ mọi thứ nguồn đó vừa ghi, các nguồn khác vẫn dùng.
  tu_dong.py dung     Có gì mới thì dựng lại web rồi kiểm tra. Không đạt thì bỏ hết, web thật giữ nguyên.
  tu_dong.py dua-len  Ghi vào main, nhờ GitHub Pages dựng lại, mở web thật xem đã đổi chưa. Cần chủ web biết thì mở một issue (GitHub gửi email).

Chỉ bước cuối được cầm khóa GitHub: hai bước trước chạy phần mềm của người khác (trình duyệt, thư viện ảnh) trên dữ liệu tải về.
Chạy ở thư mục mã nguồn sạch vừa lấy về: các tệp chưa ghi nhận (commit) sẽ bị bỏ."""
import base64, datetime, glob, json, os, re, shutil, subprocess, sys, tempfile, time, urllib.error, urllib.request
from chung import GOC, tai

NGUON = ["san_pham", "bai_viet", "video"]
WEB = "https://nongtraihanhphuc.com/"
NHANH = os.environ.get("NHANH", "main")  # nhánh khác main: chạy thử, không đụng web thật
KET_QUA = os.path.join(os.environ.get("RUNNER_TEMP") or tempfile.gettempdir(), "tu-dong.json")
# Máy chỉ được đổi trang, dữ liệu và ảnh. Mã nguồn, giao diện, phông chữ... đổi thì phải qua người xem
DUOC_DOI = re.compile(r"[\w-]+\.html|kien-thuc/[\w-]+\.html|sitemap\.xml|assets/(img/.+\.(webp|jpg)|[\w-]+\.json)|_src/[\w-]+\.json")
TIEU_DE = "Máy tự cập nhật web cần xem lại"
VN = datetime.timezone(datetime.timedelta(hours=7))
# Google, GitHub bận một lát thì không báo, để chủ web khỏi nhận email thừa. Chỉ các lượt từ 7 đến 8 giờ sáng mới báo, sau khi đã chờ 5 phút đọc lại.
# Dữ liệu mới làm bài kiểm tra không đạt, hoặc web thật không mở được, thì báo ngay
GIO_BAO = {"1": True, "0": False}.get(os.environ.get("BAO_NGAY"), datetime.datetime.now(VN).hour == 7)
CHO = float(os.environ.get("CHO_GIAY", 15))  # giây giữa hai lần xem web thật

def git(*a, **k):
    r = subprocess.run(["git", *a], cwd=k.pop("o", GOC), capture_output=True, text=True, encoding="utf-8", **k)
    if r.returncode: raise RuntimeError(f"git {a[0]}: {r.stderr.strip()[-600:]}")
    return r.stdout.strip()

def chay(*a, o=GOC, phut=8):
    """Chạy một lệnh, vừa in ra vừa giữ lại phần cuối để báo lỗi."""
    r = subprocess.run(a, cwd=o, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", timeout=phut * 60)
    print(r.stdout, end="", flush=True)
    return r.returncode, r.stdout

def luu(kq):
    with open(KET_QUA, "w", encoding="utf-8") as f: json.dump(kq, f, ensure_ascii=False)

def doc_kq():
    """Kết quả bước trước. Không có tệp nghĩa là bước đọc chưa chạy được (thường do lúc đó không tải được phần mềm)."""
    if not os.path.exists(KET_QUA): return {"loi_doc": {"may": "chưa cài được phần mềm cần dùng"}, "loi_dung": "", "ghi_chu": [], "doi": False, "dat": False}
    with open(KET_QUA, encoding="utf-8") as f: return json.load(f)

def bo_het():
    git("reset", "-q", "--hard"); git("clean", "-fdq")

# ---------------- 1. Đọc ----------------
def doc():
    if git("status", "--porcelain"): sys.exit("Thư mục đang có thay đổi chưa ghi nhận, không chạy để khỏi mất.")
    kq = {"loi_doc": {}, "loi_dung": "", "ghi_chu": [], "doi": False, "dat": False}  # doi: có dữ liệu mới. dat: đã dựng xong và đạt mọi bài kiểm tra
    for n in NGUON:
        f = os.path.join(os.path.dirname(os.path.abspath(__file__)), n + ".py")
        if not os.path.exists(f): continue
        for lan in range(2 if GIO_BAO else 1):
            if lan: time.sleep(300)
            print("==", n, flush=True)
            try: ma, chu = chay(sys.executable, f)
            except subprocess.TimeoutExpired: ma, chu = 1, "chạy quá lâu"
            if not ma: break
            git("checkout", "-q", "--", "."); git("clean", "-fdq")  # trả lại đúng như trước khi nguồn này chạy, giữ phần của các nguồn đã xong
        if ma: kq["loi_doc"][n] = chu.strip()[-1500:]
        else: git("add", "-A"); kq["ghi_chu"] += [x[2:] for x in chu.splitlines() if x.startswith("* ")]
    kq["doi"] = bool(git("diff", "--cached", "--name-only"))
    luu(kq)
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f: f.write(f"doi={str(kq['doi']).lower()}\n")
    print("Có dữ liệu mới" if kq["doi"] else "Không có gì mới")

# ---------------- 2. Dựng và kiểm tra ----------------
def dung_web(goc):
    """Dựng web trong thư mục goc, chép đè lên bản cũ, bỏ các trang không còn."""
    with tempfile.TemporaryDirectory() as t:
        ma, chu = chay(sys.executable, "_src/build.py", t + "/web", o=goc)
        if ma: raise RuntimeError("build.py: " + chu.strip()[-1500:])
        bo = [f for k in ("*.html", "kien-thuc/*.html") for f in glob.glob(k, root_dir=goc)
              if not os.path.exists(f"{t}/web/{f}") and not f.startswith("google")]  # google*.html là tệp xác minh của Search Console
        shutil.copytree(t + "/web", goc, dirs_exist_ok=True)
    for f in bo: os.remove(os.path.join(goc, f))
    return bo

def dung():
    kq = doc_kq()
    if not kq["doi"]: return
    try:
        # Dựng lại từ dữ liệu cũ phải ra đúng web đang có. Khác nghĩa là mã nguồn đã sửa mà chưa ai dựng lại web, hoặc máy đổi phiên bản:
        # không được lẳng lặng đưa phần đó lên cùng dữ liệu mới
        with tempfile.TemporaryDirectory() as t:
            git("worktree", "add", "-q", "--detach", t + "/cu", "HEAD")
            try:
                dung_web(t + "/cu"); khac = git("status", "--porcelain", o=t + "/cu")
            finally: git("worktree", "remove", "--force", t + "/cu")
        if khac: raise RuntimeError("web đang có không khớp mã nguồn, cần dựng lại và gộp trước:\n" + khac[:600])
        trang_cu = len(glob.glob("*.html", root_dir=GOC) + glob.glob("kien-thuc/*.html", root_dir=GOC))
        bo = dung_web(GOC); git("add", "-A")
        if len(bo) > max(5, trang_cu // 2): raise RuntimeError(f"mất quá nửa số trang một lúc: {bo}")
        la = [f for f in git("-c", "core.quotepath=off", "diff", "--cached", "--name-only").splitlines() if not DUOC_DOI.fullmatch(f)]
        if la: raise RuntimeError(f"đụng tới tệp máy không được sửa: {la[:10]}")
        for lenh in ([sys.executable, "_src/thu/so-seo.py"], ["node", "_src/thu/thu-giao-dien.js", "trang", "chu"], ["node", "_src/thu/thu-video.js", "web"]):
            ma, chu = chay(*lenh)
            if ma: raise RuntimeError(f"{lenh[1]} không đạt:\n{chu.strip()[-1500:]}")
        if git("diff", "--name-only"): raise RuntimeError("bài kiểm tra làm đổi tệp")
        kq["dat"] = True
    except Exception as e:
        print("KHÔNG ĐẠT", e); bo_het()
        kq["loi_dung"] = str(e)
    luu(kq)

# ---------------- 3. Đưa lên ----------------
def api(cach, duong, **than):
    """Gọi GitHub. duong tính từ kho mã này."""
    q = urllib.request.Request(f'{os.environ.get("GITHUB_API_URL", "https://api.github.com")}/repos/{os.environ["GITHUB_REPOSITORY"]}/{duong}', method=cach,
        data=json.dumps(than).encode() if than else None, headers={"Authorization": "Bearer " + os.environ["GH_TOKEN"], "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"})
    with urllib.request.urlopen(q, timeout=60) as r: return json.loads(r.read() or "null")

def day(ghi_chu):
    """Ghi vào nhánh. Trả False nếu vừa có người gộp thay đổi khác: lượt sau làm lại từ bản mới."""
    git("-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit", "-q", "-F", "-", input=ghi_chu)
    khoa = base64.b64encode(("x-access-token:" + os.environ["GH_TOKEN"]).encode()).decode()
    mt = {**os.environ, "GIT_CONFIG_COUNT": "1", "GIT_CONFIG_KEY_0": "http.extraheader", "GIT_CONFIG_VALUE_0": "Authorization: Basic " + khoa}  # không để khóa trong dòng lệnh
    try: git("push", "-q", "origin", "HEAD:" + NHANH, env=mt)
    except RuntimeError as e:
        if not re.search(r"rejected|fetch first|non-fast-forward", str(e)): raise
        print("Vừa có thay đổi khác được gộp, để lượt sau"); return False
    print("Đã ghi vào", NHANH, git("rev-parse", "--short", "HEAD")); return True

def khop(ds):
    """Web thật có đúng là bản đang có trong kho mã không. Không mở được web thì trả None."""
    for f in ds:
        try:
            if tai(f"{WEB}{f}?{int(time.time())}")[0] != open(os.path.join(GOC, f), "rb").read(): return False
        except OSError as e: return False if isinstance(e, urllib.error.HTTPError) and e.code == 404 else None
    return True

def len_song(moi_day, trang_moi):
    """Commit do máy đẩy thì GitHub Pages không tự dựng lại, phải gọi (docs.github.com, "Configuring a publishing source"), rồi chờ tới khi web thật đổi.
    Lượt nào cũng xem web thật có khớp kho mã không. Trả câu báo lỗi, hoặc "" nếu ổn."""
    ds = trang_moi + ["sitemap.xml", "assets/video.json"]  # sitemap ghi ngày của từng trang, nội dung đổi là tệp này đổi; video.json là các câu trang quản lý đang hỏi
    if not moi_day and (khop(ds) or time.time() - int(git("log", "-1", "--format=%ct")) < 900): return ""  # vừa có người gộp thì GitHub đang tự dựng
    try: api("POST", "pages/builds")
    except urllib.error.HTTPError as e:
        if e.code not in (409, 422): raise
        print("GitHub đang dựng dở một bản khác", e.code)
    for _ in range(24):
        ket = khop(ds)
        if ket:
            for t in trang_moi: print("Web thật đã có", WEB + t)
            return ""
        time.sleep(CHO)
        if api("GET", "commits/" + NHANH)["sha"] != git("rev-parse", "HEAD"): return ""  # đã có bản mới hơn
    if moi_day: print("GitHub Pages chưa dựng xong, lượt sau xem lại"); return ""
    return HONG_WEB if ket is None else "GitHub Pages không đưa bản mới lên web thật"

HONG_WEB = "không mở được web thật"

def bao(loi):
    """Lỗi cần người xem thì mở một issue, đang mở rồi thì thôi; hết lỗi thì tự đóng."""
    mo = [x for x in api("GET", "issues?state=open&creator=github-actions%5Bbot%5D&per_page=50") if x["title"] == TIEU_DE]
    luc = f"Thưa Ngài, lúc {datetime.datetime.now(VN):%H:%M ngày %d/%m/%Y}"
    if loi == HONG_WEB: than = f"""{luc} máy mở thử {WEB} hơn 6 phút mà không vào được.

Ngài mở thử web trên điện thoại. Nếu cũng không vào được, Ngài mở Claude và gửi câu này: **"Web không vào được, xem giúp"**."""
    else: than = f"""{luc} máy tự cập nhật web gặp trục trặc nên tạm giữ nguyên web cũ. **Khách vẫn xem và đặt hàng bình thường**, giá mới vẫn hiện đúng.

Sản phẩm, bài viết hoặc video mới đăng sẽ chưa có trang riêng cho tới khi sửa xong. Ngài mở Claude và gửi câu này: **"Máy tự cập nhật web báo lỗi, xem giúp"**.

<details><summary>Chi tiết cho người sửa</summary>

```
{loi[:3000]}
```
</details>"""
    if loi and not mo:
        api("POST", "issues", title=TIEU_DE, assignees=[os.environ["GITHUB_REPOSITORY"].split("/")[0]], body=than)
        print("Đã mở issue báo lỗi")
    if not loi:
        for x in mo:
            api("POST", f"issues/{x['number']}/comments", body="Máy đã chạy lại bình thường, web đã cập nhật xong. Ngài không cần làm gì thêm.")
            api("PATCH", f"issues/{x['number']}", state="closed")

def dua_len():
    kq = doc_kq(); loi, cho = kq["loi_dung"], kq["loi_doc"]; moi_day = False  # loi: báo ngay. cho: có thể tự hết ở lượt sau
    if kq["doi"] and not kq["dat"]:
        bo_het()
        if not loi: cho["may"] = "có dữ liệu mới nhưng chưa cài được trình duyệt để dựng web"
    try:
        if kq["dat"]:
            ds = kq["ghi_chu"] or ["Cập nhật dữ liệu"]
            moi_day = day((ds[0] if len(ds) == 1 else f"Tự cập nhật: {len(ds)} thay đổi")[:200] + "\n\n" + "\n".join("- " + x for x in ds) + "\n")
        elif not loi and not cho and time.time() - int(git("log", "-1", "--format=%ct")) > 45 * 86400:
            # GitHub tắt lịch chạy khi kho mã 60 ngày không có hoạt động (docs.github.com, "Disable and enable workflows")
            with open(os.path.join(GOC, "_src", "nhat-ky-may.json"), "w", encoding="utf-8") as f: f.write(json.dumps({"doi_chieu_lan_cuoi": f"{datetime.datetime.now(VN):%Y-%m-%d}"}) + "\n")
            git("add", "-A"); day("Máy tự cập nhật vẫn chạy, dữ liệu trên web khớp trang quản lý\n")
        if NHANH != "main": return print("Chạy thử ở nhánh", NHANH, "nên dừng ở đây. Lỗi:", loi or cho or "không có")
        trang_moi = sorted({m for x in kq["ghi_chu"] for m in re.findall(r"\(([\w/-]+\.html)\)", x) if os.path.exists(os.path.join(GOC, m))}) if moi_day else []
        loi = loi or len_song(moi_day, trang_moi)
    except Exception as e: cho["dua-len"] = f"{type(e).__name__}: {e}"
    if cho: print("Chưa xong, lượt sau thử lại:", cho)
    if not loi and GIO_BAO: loi = "\n".join(f"{n}: {c}" for n, c in cho.items())
    print("LỖI: " + loi if loi else "Xong")
    if loi or not cho:
        try: bao(loi)
        except OSError as e:
            if isinstance(e, urllib.error.HTTPError) and e.code < 500: raise
            print("GitHub đang bận, chưa báo được:", e)

if __name__ == "__main__": {"doc": doc, "dung": dung, "dua-len": dua_len}[sys.argv[1]]()
