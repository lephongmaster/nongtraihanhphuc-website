# -*- coding: utf-8 -*-
"""Thử link /exec của dự án "Đọc kênh YouTube": trước khi điền vào LINK trong video.py, hoặc khi muốn biết vì sao trang quản lý chưa hỏi một video.
Chỉ đọc rồi in ra, không ghi gì, không nhắn ai. Có chỗ không ổn thì kể từng dòng "SAI" và thoát mã 1. Ổn cả thì dòng cuối là "LINK OK".

Chạy: python3 _src/nguon/youtube/thu-link.py <link /exec> [mã những video khách không được thấy: đang dành cho hội viên, riêng tư]"""
import datetime, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import video as V
import nhom_video as N

if len(sys.argv) < 2: sys.exit(__doc__)
link, kin, sai = sys.argv[1], sys.argv[2:], []
nhom, (ten_bo, bo) = [n for n in N.NHOM if n[4]], N.KHONG_LEN_WEB
tay = {g["id"]: g["type"] for g in V.GALLERY}
kho = json.load(open(V.TEP, encoding="utf-8"))
try:
    d = V.doc(link)
    co = V.soat(d, nhom, bo)
except V.LoiNguon as e: sys.exit(f"SAI {e}")

for n in nhom: print(f"{n[3]}: {len(co[n[4]])} video")
if bo: print(f"{ten_bo}: {len(co[bo])} video")
xem = {ma for ma, v in d["video"].items() if V.vi_sao_chua(v) is None}
print(f"Khách xem được {len(xem)} video, đang dành cho hội viên: {d.get('hoiVien')}")

for ma in kin:
    if ma in xem: sai.append(f"{ma} không được để khách thấy mà link báo ai cũng xem được: {d['video'][ma]['ten']}")
try: tl = V.tra_loi(V.link_quan_ly() + "?video=1")
except V.LoiNguon as e: tl = {}; print(f"Coi như Ngài chưa trả lời video nào: {e}")
for ma in dict.fromkeys([v["id"] for v in kho["video"]] + list(tay)):
    if ma not in xem and ma not in co.get(bo, []) and tl.get(ma, {}).get("co") is not False:
        sai.append(f"{ma} đang có trên web mà link báo khách không xem được ({V.vi_sao_chua(d['video'][ma]) if ma in d['video'] else 'không thấy trên kênh'})")

moi, ql, ke = V.tinh(d, nhom, kho, tl, datetime.datetime.now(datetime.timezone.utc), bo=bo, tay=tay)
dang_co = {v["id"] for v in kho["video"]} | set(tay)
print("\nNếu chạy video.py lúc này:")
print("\n".join([f"* Thêm video: {v['t']} ({V.ten_nhom(v)}) {v['id']}" for v in moi if v["id"] not in dang_co] + ke) or "Khách không thấy gì khác")
print(f"Đang chờ Ngài trả lời: {len(ql['cho'])} video. Máy không hỏi: {len(ql['bo_qua'])} video gần nhất. Ngài đồng ý mà chưa lên được: {ql['vuong'] or 'không có'}")
print("\n" + ("\n".join("SAI " + s for s in sai) or "LINK OK"))
sys.exit(bool(sai))
