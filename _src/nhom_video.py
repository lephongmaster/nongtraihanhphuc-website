# -*- coding: utf-8 -*-
"""Nhóm chủ đề của video trên web và danh sách phát tương ứng trên kênh YouTube.

Video mới đăng: máy đọc tên (nguon/chu_de.py), thấy hợp thì trang quản lý hỏi Ngài, Ngài bấm "Có" mới lên web (nguon/video.py).
Ngài cho video vào danh sách phát nào dưới đây thì câu hỏi chọn sẵn đúng nhóm đó, máy không đoán nữa. Nằm trong nhiều danh sách thì hiện ở mọi nhóm đó.
Video cho vào danh sách KHONG_LEN_WEB thì không hỏi, đang có trên web thì gỡ. Các danh sách phát khác trên kênh không ảnh hưởng gì tới web.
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
# Video cũ (đăng trước khi có phần hỏi) mà máy đọc tên không ra nhóm, hoặc tên thiếu chữ "Tứ Quý": đã xem từng video và xếp nhóm sẵn, để lúc được hỏi
# Ngài chỉ việc bấm "Có". Ngài chọn nhóm khác thì theo Ngài.
CU = {ma: nhom for nhom, ds in {
    "chon-giong":     "XO2OwJ1zznk w74uDs3htlc EK9oSemvnpU rOM0995MKWs RLWKfIYyNxk NDq_bStp7K4 eMAZ6E3vtl0 9AXBerP2YOQ swQnV5Twjo8 NILfPqVKMUo JFTIVLTatqE MtUimVL_4L4",
    "ky-thuat-trong": "gS7StSgtSEI hsb7XNTuNKg q-F5hd3-A6g 3TaVl7V5Fbw 8Sf4jJX-Y98 9BzUwSjvBLA 6Yf8imwWzmU tYjoSJEcGLA",
    "cham-soc":       "dQKtF7emJGs kQYGSiLfK2Q 5-pAD2ybqX0 Cj2-TVRKjdg Pnu3O_K0LrI IhghDgqTxhI",
    "thu-hoach":      "cLszPkl43w4 N_YReG-uEOw u-vROoN0QrA epZwR-oEhFE YzzhHUtcMKU iefK_BIggYY",
    "harvest":        "5LjGK8Lyi5k",
    "dat-giong":      "OWN_OFU76Sw 0VKLHYGmVP0",
}.items() for ma in ds.split()}
TEN = {n[0]: n[1] for n in NHOM}
THU_TU = [n[0] for n in NHOM]

def cua_trang(trang):
    return [n[0] for n in NHOM if n[2] == trang]
