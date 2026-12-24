# Cài phần máy chủ cho trang quản lý sản phẩm, bài viết và video

Phần này là một dự án Apps Script riêng. Dự án cửa hàng đang nhận đơn (`_src/apps-script/Code.gs`) vẫn chạy riêng.

1. Vào script.google.com bằng tài khoản Gmail của nông trại (chủ của file Google Sheets cửa hàng), tạo **Dự án mới**, đặt tên "Quản lý sản phẩm".
2. Dán toàn bộ `QuanLy.gs` vào. Trong **Cài đặt dự án**, tích "Hiển thị tệp kê khai appsscript.json", rồi dán nội dung `appsscript.json` vào tệp cùng tên. Tệp này giới hạn quyền cần xin: Google Sheets, gửi email, gọi Telegram, và chỉ những tệp Drive do chính phần này tạo ra.
3. **Cài đặt dự án > Thuộc tính tập lệnh**: thêm `SHEET_ID` = mã của file Google Sheets cửa hàng (đoạn giữa `/d/` và `/edit` trên thanh địa chỉ).
4. Nên sao lưu trước: trong Google Sheets chọn **Tệp > Tạo bản sao**.
5. Chạy hàm `caiDatQuanLy` một lần và bấm cho phép. Hàm này chỉ thêm tiêu đề cột H–N vào trang SanPham và tạo thư mục ảnh trong Drive. Trang tính BaiViet tự có khi lưu bài viết đầu tiên, DuyetVideo tự có khi trả lời hoặc được nhắn về video đầu tiên.
6. **Triển khai > Ứng dụng web**: thực thi dưới danh nghĩa **Tôi**, quyền truy cập **Bất kỳ ai**. Chép link `/exec`.
7. Dán link vào `SHOP_ADMIN_API` trong `_src/shop-config.js`, dựng lại web.

## Khi `QuanLy.gs` có bản mới

Mở dự án "Quản lý sản phẩm", thay toàn bộ mã bằng bản mới, lưu lại. Vào **Triển khai > Quản lý các tùy chọn triển khai**, bấm hình bút chì ở bản đang chạy, chọn **Phiên bản mới** rồi **Triển khai**: link `/exec` giữ nguyên, không phải đổi gì trên web. Đừng tạo thêm một lần triển khai khác vì sẽ ra link khác.
Thử xem được chưa: mở link `/exec?bai=1`, thấy chữ `"posts"` là máy chủ đã có phần bài viết; `/exec?video=1` có chữ `"video"` là đã có phần hỏi video. Đừng mở `/exec?nhac=1` để thử: link đó nhắn Telegram và email thật cho chủ web nếu đang có video chờ. Máy chủ còn bản cũ thì mục Bài viết, mục Video tự ẩn, phần sản phẩm và đơn hàng vẫn chạy bình thường. Luôn đưa máy chủ bản mới lên trước, web bản mới sau.

## Đăng nhập

- Mã gồm 8 số, dùng một lần trong 10 phút, chỉ dùng được ở đúng trình duyệt vừa xin. Đăng nhập một lần thì máy nhớ 30 ngày.
- Máy từng đăng nhập trong một năm qua xin được 6 mã mỗi giờ. Mọi máy lạ cộng lại chỉ xin được 4 mã mỗi giờ, 10 mã mỗi ngày, để người lạ không dò được mã và không làm ngập tin nhắn. Người lạ có phá thì máy đã quen vẫn vào được.
- Cần vào bằng máy mới mà trang báo "Hôm nay có quá nhiều lượt xin mã từ máy lạ": mở dự án "Quản lý sản phẩm", chọn hàm `moKhoaMayLa`, bấm **Chạy**, rồi xin mã lại.
- Mất điện thoại, cho người khác mượn máy: vào bằng máy khác rồi bấm "Đăng xuất các máy khác" ở cuối trang.

Gỡ bỏ: xóa giá trị `SHOP_ADMIN_API`. Website tự quay lại đọc sản phẩm từ dự án cửa hàng như cũ.
