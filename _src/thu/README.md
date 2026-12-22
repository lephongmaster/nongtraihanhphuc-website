# Bộ kiểm thử

Chạy từ thư mục gốc của kho mã. Không lệnh nào gọi Google thật hay gửi đơn thật. Cần Node 22, Python 3; bài thử giao diện cần thêm Playwright và Chromium.

| Lệnh | Thử gì | Đạt khi |
|---|---|---|
| `node _src/thu/thu-may-chu.js` | Máy chủ quản lý (`QuanLy.gs`) và máy chủ nhận đơn (`Code.gs`) đọc chung một bảng tính giả lập | in `GAS OK`. Các dòng `Error: ...` in ra trước đó là lỗi cố ý gây ra để thử |
| `node _src/thu/thu-giao-dien.js` | Đăng, sửa, ẩn, sắp xếp, xóa, đặt hàng trên máy tính và điện thoại; đăng nhập và đăng ảnh ở tên miền thật; tự quay về máy chủ cũ khi máy chủ mới hỏng; khách mở link sản phẩm mới khi Google trả lời chậm, ảnh bìa video YouTube, dải ảnh nhỏ | in `prod OK`, `pc demo OK`, `dt demo OK`, `khach OK`. Hai dòng "ViewTransition opt-in disabled" là bình thường |
| `python3 _src/thu/so-seo.py <thư mục web đang chạy>` | Tiêu đề, mô tả, canonical, JSON-LD, H1, link, sitemap giống web đang chạy | không có dòng `title`, `meta`, `canon`, `ld`, `h1`, `links`; bốn tệp cuối đều `True` |

Thử trên Google thật: `_src/quan-ly/thu/ThuThat.gs`, chỉ chạy trên bản sao của bảng tính.
