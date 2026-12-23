# -*- coding: utf-8 -*-
"""Nhóm chủ đề của video trên web và danh sách phát tương ứng trên kênh YouTube.

Ngài đăng video rồi chọn danh sách phát nào thì web xếp video vào đúng nhóm đó. Máy không đoán nhóm từ tiêu đề.
Một video nằm trong nhiều danh sách thì hiện ở mọi nhóm đó. Không nằm trong danh sách nào ở đây thì không lên web.
Web nhận danh sách phát theo mã (PL...), nên đổi tên danh sách trên YouTube cũng không sao."""

KENH = "UC8WLS9vGTtBq3DSKpabc6RA"   # Nông Trại Hạnh Phúc

# mã nhóm, tên nhóm trên web, trang hiện, tên danh sách phát, mã danh sách phát (rỗng: chưa nối)
NHOM = [
    ("visit",         "Thăm vườn",      "thu-vien",  "Tre Tứ Quý: Thăm vườn bà con", ""),
    ("delivery",      "Giao giống",     "thu-vien",  "Tre Tứ Quý: Giao cây giống",   ""),
    ("harvest",       "Kết quả măng",   "thu-vien",  "Tre Tứ Quý: Kết quả măng",     ""),
    ("chon-giong",    "Chọn giống",     "kien-thuc", "Tre Tứ Quý: Chọn giống",       ""),
    ("ky-thuat-trong", "Kỹ thuật trồng", "kien-thuc", "Tre Tứ Quý: Kỹ thuật trồng",   ""),
    ("cham-soc",      "Chăm sóc",       "kien-thuc", "Tre Tứ Quý: Chăm sóc",         ""),
    ("thu-hoach",     "Thu hoạch",      "kien-thuc", "Tre Tứ Quý: Thu hoạch",        ""),
    ("dat-giong",     "Đặt giống",      "kien-thuc", "Tre Tứ Quý: Đặt giống",        ""),
]
TEN = {n[0]: n[1] for n in NHOM}
THU_TU = [n[0] for n in NHOM]

def cua_trang(trang):
    return [n[0] for n in NHOM if n[2] == trang]
