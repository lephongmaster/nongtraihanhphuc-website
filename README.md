# Website Măng Tre Tứ Quý – Nông Trại Hạnh Phúc

Trang web tĩnh tại https://nongtraihanhphuc.com (GitHub Pages, lấy thẳng từ nhánh `main`: gộp vào `main` là web đổi ngay).
Mọi trang đều do máy dựng từ thư mục `_src`, **không sửa tay** các tệp HTML, `assets/*.js`, `assets/*.css` ở ngoài.

## Dựng lại web

```
git fetch origin main
git checkout origin/main -- _src/ngay-cap-nhat.json _src/sp_snapshot.json _src/sp_tu_dong.json _src/video.json
python3 _src/build.py /tmp/web && cp -a /tmp/web/. .
```

Cần Python 3 (Pillow), Node 22 và Playwright (Chromium): bước cuối `_src/tools/ve_san.js` mở trang bằng trình duyệt để vẽ sẵn sản phẩm vào HTML.
Bốn tệp ở dòng thứ hai do máy tự cập nhật ghi thẳng vào `main`, luôn lấy bản của `main`. Làm lại cả ba dòng ngay trước khi gộp: web trên `main` phải đúng bằng bản dựng từ mã nguồn trên `main`, lệch là máy tự cập nhật dừng và báo chủ web.

| Muốn đổi | Sửa ở đâu |
|---|---|
| Chữ, bài viết, nội dung sản phẩm | `_src/content.py`, các trang ở `_src/build.py` |
| Giá, sản phẩm | Trang `quan-ly.html` hoặc Google Sheet. Khách thấy ngay. Trang riêng của sản phẩm, giá trong HTML và cho Google do máy tự cập nhật, xem mục dưới |
| Ảnh | thêm `assets/img/<tên>.webp` rồi chạy `python3 _src/tools/anh_nho.py` (tạo bản 960, 640, 240) |
| Video mới | Đăng lên YouTube và chọn danh sách phát "Tre Tứ Quý: ...". `_src/nguon/video.py` tự lấy về, cách nối kênh ở `_src/nguon/youtube/HUONG-DAN.md`. Nhóm video: `_src/nhom_video.py` |
| Phông chữ | `_src/tools/cat_phong.py` |
| Trang quản lý sản phẩm | `_src/quan-ly/`, cách cài ở `HUONG-DAN-CAI-DAT.md` |

Mở web ở địa chỉ khác nongtraihanhphuc.com là bản xem thử: dữ liệu nằm trong trình duyệt, không gọi Google, không gửi đơn.

## Máy tự cập nhật

`.github/workflows/tu-dong.yml` chạy khoảng 10 phút một lần, miễn phí vì kho mã công khai. Lịch của GitHub hay trễ nhiều giờ, nên xong mỗi lượt máy tự hẹn lượt sau: lượt mới nằm ở bước `cho`, GitHub giữ đủ số phút đặt ở Settings > Environments > `cho-10-phut` > Wait timer rồi mới chạy. Lịch chỉ còn để nối lại khi chuỗi hẹn bị đứt. Chưa đặt Wait timer thì máy không tự hẹn. Đừng hứa đúng phút với chủ web.

1. **Đọc**: từng nguồn trong `_src/nguon` (sản phẩm: `san_pham.py`, video YouTube: `video.py`) đọc dữ liệu mới, ghi vào `_src/*.json`, chép ảnh về `assets/img`. Nguồn nào lỗi thì giữ dữ liệu cũ của nguồn đó.
2. **Dựng và kiểm tra**: dựng lại web từ dữ liệu cũ phải ra đúng web đang có, rồi mới dựng với dữ liệu mới, chạy `so-seo.py`, `thu-giao-dien.js trang chu` và `thu-video.js web`. Không đạt thì bỏ hết, web giữ nguyên.
3. **Đưa lên**: ghi vào `main`, gọi GitHub Pages dựng lại, mở web thật xem đã đổi chưa.

- Chạy ngay không chờ lịch: tab Actions > Tự cập nhật web > Run workflow. Chạy tay từng nguồn: `python3 _src/nguon/san_pham.py`. Thử cả quy trình không cần mạng: `python3 _src/thu/thu-may.py`.
- Cần người xem thì máy mở một issue "Máy tự cập nhật web cần xem lại" (GitHub gửi email cho chủ web), hết lỗi thì tự đóng. Báo ngay: dữ liệu mới không đạt bài kiểm tra, web không khớp mã nguồn, hoặc hơn 6 phút không mở được web thật. Google hay GitHub bận nhất thời thì lượt sau tự thử lại, chỉ báo nếu tới khoảng 7 giờ sáng vẫn chưa được.
- Sản phẩm chủ web tự đăng được máy đặt địa chỉ theo tên, giữ nguyên dù sau này đổi tên. Tiêu đề và mô tả cho Google theo quy tắc trong `_src/seo-chung.js`. Muốn viết riêng thì thêm vào `SP_SEO` (`content.py`) với `trang` đúng địa chỉ đang có trong `_src/sp_tu_dong.json`.
- Ẩn hoặc xóa sản phẩm thì trang của nó không còn, hiện lại thì trang trở lại địa chỉ cũ. Riêng `san-pham.html` luôn còn, báo tạm hết hàng.
- Thêm nguồn mới: viết `_src/nguon/<tên>.py` theo quy ước ở đầu `chung.py`, thêm tên vào `NGUON` trong `tu_dong.py`. Không thêm lịch chạy thứ hai.
- GitHub tắt lịch chạy khi kho mã 60 ngày không có thay đổi nào, nên sau 45 ngày yên ắng máy ghi một dòng vào `_src/nhat-ky-may.json`.

## SEO

- Ngày cập nhật (sitemap `lastmod`, "Cập nhật" trong bài viết) **tự động theo từng trang**: `_src/ngay.py` so nội dung với `_src/ngay-cap-nhat.json`, chỉ trang có chữ, link hay dữ liệu đổi mới có ngày mới. Dựng thử nhiều lần thì trả lại tệp này (`git checkout _src/ngay-cap-nhat.json`) rồi dựng lần cuối.
- Mỗi sản phẩm đang bán có trang tĩnh riêng. Sản phẩm có mục trong `SP_SEO` (`content.py`) thì trang viết riêng: `san-pham.html`, `mang-kho-tu-quy.html`… Chữ quanh bài mô tả nằm ở `SP_KHUNG`, bài mô tả soạn sẵn ở `SP_CHI_TIET`, đều khóa theo mã sản phẩm. Trong đó `{gia}`, `{gia:<phân loại>}`, `{toi_thieu}` do máy điền theo bảng giá, đừng viết số. `?loai=<tên phân loại bỏ dấu>` mở thẳng một phân loại. Sản phẩm vừa đăng, máy chưa kịp dựng trang thì mở ở `sp.html?id=<mã>`, tiêu đề và dữ liệu cho Google do `shop.js` ghi.
- Ảnh hiện khi gửi link qua Zalo, Facebook là bản JPG trong `assets/img/chia-se`, lúc dựng web tự tạo từ ảnh `.webp` cùng tên (sản phẩm: ảnh đại diện ở giữa, hai ảnh phụ hai bên) và tự bỏ bản không còn dùng.
- Trước khi gộp: `python3 _src/thu/so-seo.py` phải in `SEO OK`. Các bài kiểm tra khác ở `_src/thu/README.md`.
