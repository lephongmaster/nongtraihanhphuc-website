# Dữ liệu gợi ý địa chỉ (`_src/vn-dia-chi.json`)

- Nguồn: gói Python `vietnamadminunits` 1.0.4 (PyPI, giấy phép MIT, tác giả Tran Ngoc Minh Hieu),
  tệp `data/dataset.db` và `data/converter_2025.json`.
- Nội dung: 34 tỉnh/thành và 3.321 xã/phường/đặc khu theo địa giới có hiệu lực từ 01/07/2025
  (Nghị quyết 202/2025/QH15 và các nghị quyết sắp xếp ĐVHC cấp xã của UBTVQH), kèm 63 tỉnh,
  696 huyện và 10.035 xã cũ để khách gõ tên cũ vẫn được gợi ý tên mới.
- Tạo lại: `pip download vietnamadminunits==1.0.4`, giải nén, sửa đường dẫn `D` trong
  `build_addr.py`, rồi chạy `python3 build_addr.py _src/vn-dia-chi.json`.
