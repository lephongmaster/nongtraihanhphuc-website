# -*- coding: utf-8 -*-
"""Nguồn sản phẩm: đọc danh sách đang bán trong trang quản lý (link /exec công khai, chỉ đọc) rồi ghi
- _src/sp_snapshot.json: danh sách và giá để dựng trang,
- _src/sp_tu_dong.json: địa chỉ trang của sản phẩm tự đăng ("trang") và tên ảnh đã chép về web ("anh"),
- assets/img: ảnh và ảnh bìa video của sản phẩm.
Sản phẩm bị ẩn hoặc xóa thì trang của nó không còn (khách mở link cũ thấy trang 404 dẫn về cửa hàng), hiện lại thì trang trở lại đúng địa chỉ cũ.
Riêng sản phẩm chính (san-pham.html) cả web dẫn link tới nên bị ẩn thì trang vẫn còn, báo tạm hết hàng.
Chạy tay: python3 _src/nguon/san_pham.py"""
import glob, json, os, re, sys, time
from chung import GOC, SRC, de_nguyen, doc_json, ghi, khoa_anh, link_quan_ly, loi_nguon, ma_video, seo_chung, tai_json
sys.path.insert(0, SRC)
from content import SP_TRANG

TRANG_CHINH = "san-pham.html"

def tai_ds():
    """Danh sách sản phẩm đang bán, bỏ các trường trống để so được với bản đang có."""
    try: d = tai_json(link_quan_ly())
    except (OSError, ValueError) as e: loi_nguon(f"không đọc được danh sách sản phẩm: {e}")
    ds = d.get("products") if isinstance(d, dict) and d.get("ok") else None
    if not isinstance(ds, list) or not ds: loi_nguon("danh sách sản phẩm trống hoặc máy chủ báo lỗi")
    ra = []
    for p in ds:
        try:
            vs = [{"name": str(v["name"]), "tiers": [{"min": int(t["min"]), "price": int(t["price"])} for t in v["tiers"]]} for v in p.get("variants") or []]
            o = {"id": str(p["id"]), "name": str(p["name"]), "price": int(p["price"]), "priceMax": int(p["priceMax"]), "variants": vs,
                 "unit": str(p.get("unit") or ""), "desc": str(p.get("desc") or ""), "image": str(p.get("image") or "")}
            o.update({k: p[k] for k in ("cat", "old", "soldOut", "badge") if p.get(k)})
            if not o["id"] or not o["name"].strip() or o["price"] < 0 or any(t["price"] <= 0 or t["min"] < 1 for v in vs for t in v["tiers"]): raise ValueError("thiếu mã, tên hoặc giá sai")
        except (KeyError, TypeError, ValueError) as e: loi_nguon(f"sản phẩm có dữ liệu lạ ({e}): {json.dumps(p, ensure_ascii=False)[:300]}")
        ra.append(o)
    if len({p["id"] for p in ra}) < len(ra): loi_nguon("hai sản phẩm trùng mã")
    return ra

def dat_dia_chi(ds, trang):
    """Sản phẩm mới có địa chỉ theo tên, giữ nguyên mãi dù sau này đổi tên. Dòng gõ thẳng vào Sheet không có mã thì máy chủ gọi là DONG<số dòng>,
    chèn dòng là mã đổi, nên phải xem lại theo tên."""
    for p in ds:
        ma = p["id"]
        if ma in SP_TRANG or ma in trang and not re.fullmatch(r"DONG\d+", ma): continue
        co = {t[:-5] for k, t in trang.items() if k != ma} | {os.path.basename(f)[:-5] for f in glob.glob(GOC + "/*.html")} | {t[:-5] for t in SP_TRANG.values()}
        co.discard(trang.get(ma, "")[:-5])
        moi = seo_chung(["diaChi", p["name"], ma, sorted(co)])[0] + ".html"
        if trang.get(ma) != moi: trang[ma] = moi

def chep_anh(ds, trang, anh):
    """Ảnh chưa có trên web thì chép về. Chép hỏng thì trang tạm dùng link gốc, lượt sau thử lại."""
    cu = dict(anh); anh.clear()
    for p in ds:
        for t in filter(None, re.split(r"[\s,]+", p["image"])):
            import anh as A  # chỉ cần Pillow khi có ảnh
            k, vid = khoa_anh(t), ma_video(t)
            try:
                if vid: A.bia_video(vid)
                elif k and k not in anh:
                    ten = cu.get(k) or A.dat_ten((SP_TRANG.get(p["id"]) or trang[p["id"]])[:-5], k)
                    if not A.co_san(ten): A.chep(k, ten)
                    anh[k] = ten
            except Exception as e: print(f"Chưa chép được ảnh {t} của {p['id']}: {e}")
    for k in set(cu) - set(anh):
        import anh as A
        if cu[k] not in anh.values(): A.xoa(cu[k])

def ke(cu, moi, trang):
    """Kể thay đổi bằng lời, thành ghi chú trong lịch sử của web."""
    a, b = ({p["id"]: p for p in x} for x in (cu, moi))
    for ma, p in b.items():
        ten = f"{p['name']} ({SP_TRANG.get(ma) or trang[ma]})"
        if ma not in a: print("* Thêm sản phẩm", ten); continue
        doi = [chu for chu, k in (("tên", ["name"]), ("giá", ["price", "priceMax", "variants", "old", "unit"]), ("mô tả", ["desc"]), ("ảnh", ["image"]),
               ("hết hàng hay còn hàng", ["soldOut"]), ("danh mục, nhãn", ["cat", "badge"])) if any(p.get(x) != a[ma].get(x) for x in k)]
        if doi: print("* Đổi", ", ".join(doi) + ":", ten)
    for ma in a.keys() - b.keys(): print("* Thôi bán:", a[ma]["name"])
    if [x for x in a if x in b] != [x for x in b if x in a]: print("* Đổi thứ tự sản phẩm")

def main():
    cu, tu = doc_json("sp_snapshot.json")["products"], doc_json("sp_tu_dong.json", {"trang": {}, "anh": {}})
    trang, anh, truoc = dict(tu["trang"]), dict(tu["anh"]), json.dumps(tu, sort_keys=True)
    def du(ds):
        return ds + [{**p, "soldOut": True, "an": True} for p in cu if SP_TRANG.get(p["id"]) == TRANG_CHINH and p["id"] not in {x["id"] for x in ds}]
    moi = tai_ds()
    if du(moi) != cu:
        time.sleep(float(os.environ.get("CHO_GIAY", 20)))
        if tai_ds() != moi: return print("Chủ web đang sửa dở, để lượt sau")
    moi, giu, truoc_do = du(moi), de_nguyen(), {p["id"]: p for p in cu}
    if giu: moi = [p for p in (truoc_do.get(p["id"]) if p["id"] in giu else p for p in moi) if p] + [p for p in cu if p["id"] in giu - {x["id"] for x in moi}]
    dat_dia_chi(moi, trang); chep_anh(moi, trang, anh)
    if moi == cu and json.dumps({"trang": trang, "anh": anh}, sort_keys=True) == truoc: return print("Sản phẩm không đổi")
    ke(cu, moi, trang)
    ghi("sp_snapshot.json", '{"ok":true,"products":[\n' + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in moi) + "\n]}\n")
    ghi("sp_tu_dong.json", json.dumps({"trang": trang, "anh": anh}, ensure_ascii=False, indent=1) + "\n")

if __name__ == "__main__": main()
