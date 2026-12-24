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
9. Quay lại tab Google Sheets: đã có 4 trang tính **SanPham**, **DonHang**, **CaiDat**, **BangGia**. Tải lại trang (F5) sẽ thấy menu mới **🛒 Cửa hàng**.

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
6. Trong Telegram, bấm vào đường link bot mà BotFather gửi (`t.me/ten_bot_cua_ban`) → bấm **Bắt đầu / Start**.
7. Quay lại Google Sheets, bấm menu **🛒 Cửa hàng → 2. Lấy Telegram Chat ID**. Bảng tính hiện một số có 6 chữ số: gửi đúng số đó cho bot, xong bấm **OK**. Ô B4 tự điền. *(Ai cũng nhắn cho bot được, nhờ số này bảng tính chỉ nhận đúng Telegram của anh/chị, không gửi nhầm đơn hàng cho người lạ.)*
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

### Giá theo phân loại và số lượng (giống Shopee) – trang tính **BangGia**

Dùng khi một sản phẩm có **nhiều loại** (ví dụ cây 45 ngày, cây 3 tháng) hoặc **mua nhiều được giá rẻ hơn**. Mỗi dòng là **một mức giá**:

| Mã SP | Phân loại | Mua từ (số lượng) | Đơn giá (đồng) |
|---|---|---|---|
| TQ01 | Cây 45 ngày | 1 | 35000 |
| TQ01 | Cây 45 ngày | 100 | 32000 |
| TQ01 | Cây 45 ngày | 500 | 30000 |
| TQ01 | Cây 3 tháng | 1 | 50000 |

Nghĩa là: cây 45 ngày mua 1–99 cây giá 35.000 đ/cây, 100–499 cây giá 32.000 đ, từ 500 cây giá 30.000 đ; cây 3 tháng giá 50.000 đ.

- **Mã SP** phải giống hệt mã ở trang SanPham.
- **Phân loại** để trống nếu sản phẩm chỉ có 1 loại (chỉ giảm giá theo số lượng).
- **Mua từ**: số lượng tối thiểu để được giá đó. Luôn có 1 dòng "Mua từ = 1" cho giá lẻ.
- Trên web: chưa chọn thì hiện giá **thấp nhất – cao nhất** (ví dụ 30.000 đ – 50.000 đ); khách chọn loại và số lượng thì hiện **giá chính xác** và **thành tiền**.
- Sản phẩm **không có dòng nào** trong BangGia thì dùng cột **Giá bán** ở trang SanPham như cũ.
- Các dòng mã `VIDU` là ví dụ mẫu, không hiện lên web. Xóa đi hoặc sửa thành mã thật.

Sửa xong là **website tự cập nhật** khi khách tải lại trang, không cần làm gì thêm.

**Cách thêm ảnh sản phẩm:**
1. Tải ảnh lên **Google Drive** (cùng tài khoản).
2. Bấm chuột phải vào ảnh → **Chia sẻ** → phần "Quyền truy cập chung" chọn **Bất kỳ ai có đường liên kết** → **Sao chép đường liên kết**.
3. Dán link vào cột **Link ảnh**.

*(Cũng có thể dán link ảnh từ trang khác, hoặc tên ảnh có sẵn trên website như `spare_dUtX`.)*

**Thêm video (hiện đầu tiên, vuốt ngang qua ảnh giống Shopee):** dán link video YouTube vào cùng ô **Link ảnh**, cách các ảnh bằng dấu cách. Ví dụ:
`https://youtube.com/shorts/xKRsfC1aQUk spare_dUtX https://drive.google.com/file/d/.../view`
Video luôn đứng đầu, dù dán ở vị trí nào. Không dán video thì web dùng video soạn sẵn cho sản phẩm (nếu có).

## Phần E. Xử lý đơn hàng

- Mọi đơn nằm ở trang tính **DonHang** (mới nhất ở dưới cùng).
- Cột **Trạng thái**: chọn *Mới → Đã gọi khách → Đã giao* (hoặc *Hủy*) để theo dõi.
- Giá trên đơn là **tạm tính**, chưa gồm phí vận chuyển; anh/chị gọi lại khách để chốt.

## Lưu ý

- **Không xóa / đổi tên** 4 trang tính (SanPham, DonHang, CaiDat, BangGia), không đổi thứ tự các cột.
- Nếu sau này sửa mã trong Apps Script: **Triển khai → Quản lý các bản triển khai → ✏ Chỉnh sửa → Phiên bản: Phiên bản mới → Triển khai**. Giữ nguyên link, không cần báo lại.
- Giới hạn miễn phí của Google cho tài khoản Gmail thường: **100 email/ngày**, **20.000 lần gửi Telegram/ngày** (UrlFetch). Thừa sức cho một cửa hàng nhỏ. Khi trong ngày chỉ còn gửi được 20 email thì email báo đơn dừng, để dành cho mã đăng nhập trang quản lý; đơn vẫn được ghi và Telegram vẫn báo.
- Khách chỉ gửi được 1 đơn / 30 giây với cùng số điện thoại (chống bấm trùng). Có sẵn bẫy chống robot spam.
- Chống người phá: trong 1 giờ có hơn 30 đơn thì đơn vẫn ghi đủ nhưng thôi nhắn từng đơn, hơn 200 đơn thì thôi ghi và mời khách gọi điện. Có lúc bán chạy hơn mức đó thì đổi `NHAN_TOI_DA`, `GHI_TOI_DA` ở đầu `Code.gs`.
- Tin báo đơn ghi "có kèm link lạ" thì đừng mở link, gọi hỏi khách trước. Link trong tin đã bị tách ra cho khỏi bấm nhầm.

## Cập nhật lên bản có giá theo phân loại / số lượng (tháng 12/2026)

Nếu cửa hàng đã chạy từ trước, làm 1 lần:
1. Mở file Sheets → **Tiện ích mở rộng → Apps Script**. Xóa hết mã cũ, dán mã mới từ link `Code.gs` ở Phần A bước 5, bấm 💾 Lưu.
2. Chọn hàm **`caiDat`** → **▷ Chạy** (chỉ thêm trang tính **BangGia**, không mất dữ liệu cũ).
3. **Triển khai → Quản lý các bản triển khai → ✏ Chỉnh sửa → Phiên bản: Phiên bản mới → Triển khai**. Giữ nguyên link, không cần sửa website.
4. Điền giá vào trang tính **BangGia** như hướng dẫn ở Phần D.
