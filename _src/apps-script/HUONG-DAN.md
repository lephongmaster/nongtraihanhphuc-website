# Hướng dẫn bật cửa hàng online (miễn phí 100%)

Trang **Đặt mua** (`nongtraihanhphuc.com/dat-hang.html`) lấy danh sách sản phẩm từ một file **Google Sheets** của anh/chị. Khi khách đặt hàng, đơn được ghi vào chính file đó và anh/chị nhận **email (Gmail)** và **tin nhắn Telegram** ngay trên điện thoại.

Chỉ cần làm **1 lần**, khoảng 15 phút, trên máy tính (dễ hơn điện thoại). Cần một tài khoản Gmail.

---

## Phần A. Tạo file Google Sheets quản lý cửa hàng

1. Vào **https://sheets.new** (đăng nhập Gmail của nông trại). Một bảng tính trống hiện ra.
2. Bấm vào chữ **"Bảng tính không có tiêu đề"** ở góc trên trái, đặt tên: `Cửa hàng Nông Trại Hạnh Phúc`.
3. Trên thanh menu bấm **Tiện ích mở rộng** (Extensions) → **Apps Script**. Một tab mới mở ra.
4. Trong tab Apps Script: xóa hết chữ có sẵn trong khung soạn thảo (`function myFunction() {...}`).
5. Mở file mã: **https://github.com/lephongmaster/nongtraihanhphuc-website/blob/main/_src/apps-script/Code.gs**, bấm nút **Copy raw file** (biểu tượng 2 ô vuông ở góc phải trên khung mã), rồi quay lại tab Apps Script và **dán** vào (Ctrl+V).
6. Bấm biểu tượng **💾 Lưu** (hoặc Ctrl+S).
7. Ở thanh trên, ô chọn hàm (cạnh nút **▷ Chạy**), chọn **`caiDat`**, rồi bấm **▷ Chạy**.
8. Google hỏi cấp quyền:
   - Bấm **Xem xét quyền** (Review permissions) → chọn tài khoản Gmail của anh/chị.
   - Nếu hiện **"Google chưa xác minh ứng dụng này"**: bấm **Nâng cao** (Advanced) → **Đi tới … (không an toàn)**. *(Đây là bình thường: mã do chính anh/chị tạo, chỉ chạy trên tài khoản của anh/chị.)*
   - Bấm **Cho phép** (Allow).
9. Quay lại tab Google Sheets: đã có 3 trang tính **SanPham**, **DonHang**, **CaiDat**. Tải lại trang (F5) sẽ thấy menu mới **🛒 Cửa hàng**.

## Phần B. Đưa lên mạng (để website đọc được)

1. Trong tab Apps Script, bấm nút xanh **Triển khai** (Deploy) → **Tùy chọn triển khai mới** (New deployment).
2. Bấm bánh răng ⚙ cạnh "Chọn loại" → chọn **Ứng dụng web** (Web app).
3. Điền:
   - Mô tả: `Cửa hàng`
   - **Thực thi dưới dạng** (Execute as): **Tôi** (Me)
   - **Người có quyền truy cập** (Who has access): **Bất kỳ ai** (Anyone)
4. Bấm **Triển khai**. Copy **URL ứng dụng web** (dạng `https://script.google.com/macros/s/..../exec`).
5. **Gửi đường link đó cho Claude** trong luồng chat dự án. Claude sẽ gắn vào website. *(Hoặc tự dán vào file `_src/shop-config.js` và `assets/shop-config.js` trên GitHub, giữa hai dấu ngoặc kép.)*

> Khách chỉ thấy tên, giá, mô tả, ảnh sản phẩm. Họ **không** xem được file Sheets hay danh sách đơn.

## Phần C. Nhận thông báo đơn hàng

### Email (đã bật sẵn)
Trang tính **CaiDat**, ô B2 đã điền sẵn Gmail của anh/chị. Muốn gửi cho thêm người, ghi thêm email, cách nhau bằng dấu phẩy. Cài ứng dụng **Gmail** trên điện thoại và bật thông báo để nhận "ting" ngay khi có đơn.

### Telegram (khuyên dùng, báo nhanh hơn)
1. Cài **Telegram** trên điện thoại, đăng ký bằng số điện thoại.
2. Trong Telegram, tìm **@BotFather** (có dấu tích xanh) → bấm **Bắt đầu / Start**.
3. Gõ `/newbot` và gửi. BotFather hỏi:
   - Tên bot: ví dụ `Đơn hàng Nông Trại`
   - Tên đăng nhập bot (phải kết thúc bằng `bot`): ví dụ `donhang_nongtrai_bot` (nếu trùng thì thêm số).
4. BotFather trả về một **mã token** dạng `123456789:ABCdef...`. Copy mã này. **Không chia sẻ mã này cho ai.**
5. Dán token vào trang tính **CaiDat**, ô **B3**.
6. Trong Telegram, bấm vào đường link bot mà BotFather gửi (`t.me/ten_bot_cua_ban`) → bấm **Bắt đầu / Start** → gửi chữ `xin chào`.
7. Quay lại Google Sheets, bấm menu **🛒 Cửa hàng → 2. Lấy Telegram Chat ID**. Ô B4 tự điền số.
8. Bấm **🛒 Cửa hàng → 3. Gửi thông báo thử**. Điện thoại sẽ nhận email và tin Telegram thử. ✅

## Phần D. Thêm / sửa sản phẩm (làm thường xuyên)

Mở file Google Sheets (trên máy tính hoặc ứng dụng **Google Trang tính** trên điện thoại), trang tính **SanPham**. Mỗi dòng là một sản phẩm:

| Cột | Ý nghĩa |
|---|---|
| **Mã SP** | Mã ngắn, không trùng, ví dụ `TQ01`, `MANG01`. Đã đặt thì đừng đổi. |
| **Tên sản phẩm** | Tên hiện trên web. |
| **Giá bán (đồng)** | Chỉ ghi số, ví dụ `150000`. **Để trống** = hiện "Giá liên hệ". |
| **Đơn vị** | cây, kg, bó… |
| **Mô tả** | Vài dòng giới thiệu. |
| **Link ảnh** | Xem bên dưới. Để trống = dùng ảnh vườn tre mặc định. |
| **Hiện trên web** | Tích ☑ để bán, bỏ tích để tạm ẩn. |

Sửa xong là **website tự cập nhật** khi khách tải lại trang, không cần làm gì thêm.

**Cách thêm ảnh sản phẩm:**
1. Tải ảnh lên **Google Drive** (cùng tài khoản).
2. Bấm chuột phải vào ảnh → **Chia sẻ** → phần "Quyền truy cập chung" chọn **Bất kỳ ai có đường liên kết** → **Sao chép đường liên kết**.
3. Dán link vào cột **Link ảnh**.

*(Cũng có thể dán link ảnh từ trang khác, hoặc tên ảnh có sẵn trên website như `spare_dUtX`.)*

## Phần E. Xử lý đơn hàng

- Mọi đơn nằm ở trang tính **DonHang** (mới nhất ở dưới cùng).
- Cột **Trạng thái**: chọn *Mới → Đã gọi khách → Đã giao* (hoặc *Hủy*) để theo dõi.
- Giá trên đơn là **tạm tính**, chưa gồm phí vận chuyển; anh/chị gọi lại khách để chốt.

## Lưu ý

- **Không xóa / đổi tên** 3 trang tính, không đổi thứ tự các cột.
- Nếu sau này sửa mã trong Apps Script: **Triển khai → Quản lý các bản triển khai → ✏ Chỉnh sửa → Phiên bản: Phiên bản mới → Triển khai**. Giữ nguyên link, không cần báo lại.
- Giới hạn miễn phí của Google cho tài khoản Gmail thường: **100 email/ngày**, **20.000 lần gửi Telegram/ngày** (UrlFetch). Thừa sức cho một cửa hàng nhỏ. Nếu một ngày quá 100 đơn, email sẽ dừng nhưng đơn vẫn được ghi và Telegram vẫn báo.
- Khách chỉ gửi được 1 đơn / 30 giây với cùng số điện thoại (chống bấm trùng). Có sẵn bẫy chống robot spam.
