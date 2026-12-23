# -*- coding: utf-8 -*-
"""Nhóm chủ đề của video trên web và danh sách phát tương ứng trên kênh YouTube.

Video mới đăng: máy tự nhận ra có hợp với web không, thuộc nhóm nào, từ tên video (nguon/chu_de.py). Không hợp hoặc không chắc thì không lên web.
Ngài cho video vào danh sách phát nào dưới đây thì web theo đúng nhóm đó, máy không đoán nữa. Nằm trong nhiều danh sách thì hiện ở mọi nhóm đó.
Video cho vào danh sách KHONG_LEN_WEB thì không bao giờ hiện. Các danh sách phát khác trên kênh không ảnh hưởng gì tới web.
Web nhận danh sách phát theo mã (PL...), nên đổi tên danh sách trên YouTube cũng không sao."""

KENH = "UC8WLS9vGTtBq3DSKpabc6RA"   # Nông Trại Hạnh Phúc

# mã nhóm, tên nhóm trên web, trang hiện, tên danh sách phát, mã danh sách phát (rỗng: chưa nối)
NHOM = [
    ("visit",         "Thăm vườn",      "thu-vien",  "Tre Tứ Quý: Thăm vườn bà con", "PLUHvSZYZKxiM"),
    ("delivery",      "Giao giống",     "thu-vien",  "Tre Tứ Quý: Giao cây giống",   "PLH9KXN8sVOTQ"),
    ("harvest",       "Kết quả măng",   "thu-vien",  "Tre Tứ Quý: Kết quả măng",     "PLZmfIEjy80jo"),
    ("chon-giong",    "Chọn giống",     "kien-thuc", "Tre Tứ Quý: Chọn giống",       "PLK5tMBH-C0-o"),
    ("ky-thuat-trong", "Kỹ thuật trồng", "kien-thuc", "Tre Tứ Quý: Kỹ thuật trồng",   "PLYbM3Zth3rKs"),
    ("cham-soc",      "Chăm sóc",       "kien-thuc", "Tre Tứ Quý: Chăm sóc",         "PLLqRl8MdEeYk"),
    ("thu-hoach",     "Thu hoạch",      "kien-thuc", "Tre Tứ Quý: Thu hoạch",        "PLHriScYbvXDc"),
    ("dat-giong",     "Đặt giống",      "kien-thuc", "Tre Tứ Quý: Đặt giống",        "PLX1dTwyKsXWE"),
]
KHONG_LEN_WEB = ("Tre Tứ Quý: Không lên web", "PLV1x9B70Za4w")   # tên, mã danh sách phát. Để ở chế độ "Không công khai" trên kênh, khách không thấy
TEN = {n[0]: n[1] for n in NHOM}
THU_TU = [n[0] for n in NHOM]

def cua_trang(trang):
    return [n[0] for n in NHOM if n[2] == trang]
