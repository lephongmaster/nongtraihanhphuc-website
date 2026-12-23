# Nối kênh YouTube với website

Ngài đăng video và chọn danh sách phát "Tre Tứ Quý: ..." nào thì web xếp video vào nhóm đó. Miễn phí, chỉ cần quyền **xem** YouTube.

## Cách chạy

1. `DocKenh.gs` (một dự án Apps Script riêng) đọc kênh bằng YouTube Data API v3 và trả về link `/exec`. Mỗi lần đọc tốn khoảng 20 trong 10.000 đơn vị miễn phí mỗi ngày.
2. `_src/nguon/video.py` đọc link đó, bỏ video khách chưa xem được, làm ảnh bìa, ghi `_src/video.json`.
3. `_src/build.py` dựng các ô video ở trang chủ, trang Kỹ thuật, trang Vườn bà con.

Máy tự cập nhật (`_src/nguon/tu_dong.py`) chạy `video.py` ở mỗi lượt. Dòng có dấu `*` ở đầu là thay đổi khách thấy trên web: "* Thêm video", "* Chuyển nhóm video", "* Gỡ video". Đọc lỗi, thiếu, sai dạng thì thoát mã 1 và không ghi gì.

Ảnh bìa cắt từ chính video, tránh chữ và không cắt ngang mặt người (`_src/nguon/anh_bia.py`). Gói đọc chữ trong ảnh (`requirements-anh.txt`) tự cài khi có video mới. Mọi thứ chạy tại chỗ, không gửi ảnh đi đâu.

## Nối lần đầu (Ngài đăng nhập tài khoản Google giữ kênh)

1. Trên kênh, tạo 8 danh sách phát **công khai** đúng tên trong `_src/nhom_video.py`, xếp video vào.
2. Vào script.google.com, tạo **Dự án mới**, đặt tên "Đọc kênh YouTube". Dán `DocKenh.gs`. Trong **Cài đặt dự án**, tích "Hiển thị tệp kê khai appsscript.json" rồi dán `appsscript.json`.
3. Chạy hàm `thu` một lần, bấm cho phép xem YouTube. Nhật ký phải kể đủ 8 danh sách phát và số video dành cho hội viên đúng như trên kênh.
4. **Triển khai > Ứng dụng web**: thực thi dưới danh nghĩa **Tôi**, quyền truy cập **Bất kỳ ai**. Chép link `/exec` vào `LINK` trong `video.py`.
5. Mở link `/exec`, chép mã từng danh sách phát (`PL...`) vào `_src/nhom_video.py`.
6. Chạy `python3 _src/nguon/video.py`, rồi so với kênh: video hội viên và video riêng tư không được có trong `_src/video.json`.

## Hay gặp

- **Đăng rồi mà web chưa có:** chưa chọn danh sách phát, video đang dành cho hội viên, hoặc YouTube chưa xử lý xong. `video.py` in rõ lý do từng video.
- **Đổi tên danh sách phát:** được, web nhận theo mã. **Xóa** một danh sách phát thì `video.py` báo lỗi và web giữ nguyên, tới khi bỏ dòng đó trong `_src/nhom_video.py`.
- **Ảnh bìa chưa ưng:** thay `assets/img/<mã video>.webp`, xóa các bản nhỏ cùng tên trong `640`, `240`, `960` rồi chạy `python3 _src/tools/anh_nho.py`. Máy không ghi đè ảnh đã có.
- **"Ảnh bìa còn dính chữ":** cả ba khung hình của video đều kín chữ. Video vẫn lên web, thay ảnh bìa như trên nếu muốn.
- **Gỡ một video khỏi web:** bỏ video khỏi danh sách phát, khoảng 15 phút sau lượt đọc kế tiếp sẽ gỡ.

Ngắt nối: để trống `LINK` trong `video.py`. Web giữ nguyên các video đang có.
