# -*- coding: utf-8 -*-
"""Có video mới đang chờ Ngài trả lời thì nhờ máy chủ trang quản lý nhắn Ngài qua Telegram và email (hàm nhacVideo_ trong quan-ly/QuanLy.gs).
Đây là bước cuối của mỗi lượt máy tự cập nhật. Chờ web thật có danh sách mới rồi mới gọi, để Ngài mở link trong tin là thấy câu hỏi ngay.
Máy chủ tự đọc danh sách ở web thật và tự nhớ video nào đã nhắn, nên gọi bao nhiêu lần Ngài cũng chỉ nhận mỗi video một tin.
Hỏng ở bước này thì web không sao, trang quản lý vẫn hỏi, lượt sau máy thử nhắn lại."""
import json, os, sys, time
from chung import GOC, SRC, link_quan_ly, loi_nguon, tai

WEB = "https://nongtraihanhphuc.com/"
CHO = 15                                     # giây giữa hai lần xem web thật đã đổi chưa, thử nhiều nhất 20 lần (5 phút)


def main():
    if not json.load(open(os.path.join(SRC, "video.json"), encoding="utf-8")).get("cho"): return print("Không có video nào đang chờ trả lời")
    moi = open(os.path.join(GOC, "assets", "video.json"), "rb").read()
    try:
        for lan in range(20):
            if tai(f"{WEB}assets/video.json?{time.time_ns()}")[0] == moi: break
            time.sleep(CHO)
        else: return print("Web thật chưa có danh sách mới, lượt sau nhắn")
        d = json.loads(tai(link_quan_ly() + "?nhac=1")[0])
    except (OSError, ValueError) as e: loi_nguon(f"chưa nhắn được: {type(e).__name__}: {e}")
    if d.get("ok") is not True or "nhan" not in d: loi_nguon(f"chưa nhắn được: {d.get('error') or 'máy chủ trang quản lý còn bản cũ'}")
    print(f"Đã nhắn {d['nhan']} video mới" if d["nhan"] else "Các video đang chờ đều đã nhắn rồi")


if __name__ == "__main__": main()
