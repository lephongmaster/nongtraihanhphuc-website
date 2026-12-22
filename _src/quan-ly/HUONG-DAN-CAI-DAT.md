# Cài phần máy chủ cho trang quản lý sản phẩm

Phần này là một dự án Apps Script riêng. Dự án cửa hàng đang nhận đơn (`_src/apps-script/Code.gs`) không phải sửa.

1. Vào script.google.com bằng tài khoản Gmail của nông trại (chủ của file Google Sheets cửa hàng), tạo **Dự án mới**, đặt tên "Quản lý sản phẩm".
2. Dán toàn bộ `QuanLy.gs` vào. Trong **Cài đặt dự án**, tích "Hiển thị tệp kê khai appsscript.json", rồi dán nội dung `appsscript.json` vào tệp cùng tên. Tệp này giới hạn quyền cần xin: Google Sheets, gửi email, gọi Telegram, và chỉ những tệp Drive do chính phần này tạo ra.
3. **Cài đặt dự án > Thuộc tính tập lệnh**: thêm `SHEET_ID` = mã của file Google Sheets cửa hàng (đoạn giữa `/d/` và `/edit` trên thanh địa chỉ).
4. Nên sao lưu trước: trong Google Sheets chọn **Tệp > Tạo bản sao**.
5. Chạy hàm `caiDatQuanLy` một lần và bấm cho phép. Hàm này chỉ thêm tiêu đề cột H–N vào trang SanPham và tạo thư mục ảnh trong Drive.
6. **Triển khai > Ứng dụng web**: thực thi dưới danh nghĩa **Tôi**, quyền truy cập **Bất kỳ ai**. Chép link `/exec`.
7. Dán link vào `SHOP_ADMIN_API` trong `_src/shop-config.js`, dựng lại web.

Gỡ bỏ: xóa giá trị `SHOP_ADMIN_API`. Website tự quay lại đọc sản phẩm từ dự án cửa hàng như cũ.
