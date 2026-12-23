# Website Măng Tre Tứ Quý – Nông Trại Hạnh Phúc

Trang web tĩnh tại https://nongtraihanhphuc.com (GitHub Pages, lấy thẳng từ nhánh `main`: gộp vào `main` là web đổi ngay).
Mọi trang đều do máy dựng từ thư mục `_src`, **không sửa tay** các tệp HTML, `assets/*.js`, `assets/*.css` ở ngoài.

## Dựng lại web

```
python3 _src/build.py /tmp/web && cp -a /tmp/web/. .
```

Cần Python 3 (Pillow), Node 22 và Playwright (Chromium): bước cuối `_src/tools/ve_san.js` mở trang bằng trình duyệt để vẽ sẵn sản phẩm vào HTML.

| Muốn đổi | Sửa ở đâu |
|---|---|
| Chữ, bài viết, nội dung sản phẩm | `_src/content.py`, các trang ở `_src/build.py` |
| Giá, sản phẩm | Google Sheet hoặc trang `quan-ly.html`. Khách thấy giá mới ngay. Sau đó chép kết quả link `/exec` (`_src/shop-config.js`) vào `_src/sp_snapshot.json` rồi dựng lại để HTML và Google cũng có giá mới |
| Ảnh | thêm `assets/img/<tên>.webp` rồi chạy `python3 _src/tools/anh_nho.py` (tạo bản 960, 640, 240) |
| Phông chữ | `_src/tools/cat_phong.py` |
| Trang quản lý sản phẩm | `_src/quan-ly/`, cách cài ở `HUONG-DAN-CAI-DAT.md` |

Mở web ở địa chỉ khác nongtraihanhphuc.com là bản xem thử: dữ liệu nằm trong trình duyệt, không gọi Google, không gửi đơn.

## SEO

- Ngày cập nhật (sitemap `lastmod`, "Cập nhật" trong bài viết) **tự động theo từng trang**: `_src/ngay.py` so nội dung với `_src/ngay-cap-nhat.json`, chỉ trang có chữ, link hay dữ liệu đổi mới có ngày mới. Dựng thử nhiều lần thì trả lại tệp này (`git checkout _src/ngay-cap-nhat.json`) rồi dựng lần cuối.
- Sản phẩm có mục trong `SP_SEO` (`content.py`) và đang có trong `sp_snapshot.json` thì có trang tĩnh riêng: `san-pham.html`, `mang-kho-tu-quy.html`… Chữ quanh bài mô tả nằm ở `SP_KHUNG`, bài mô tả soạn sẵn ở `SP_CHI_TIET`, đều khóa theo mã sản phẩm. Trong đó `{gia}`, `{gia:<phân loại>}`, `{toi_thieu}` do máy điền theo bảng giá, đừng viết số. `?loai=<tên phân loại bỏ dấu>` mở thẳng một phân loại. Sản phẩm chưa có trang mở ở `sp.html?id=<mã>`, tiêu đề và dữ liệu cho Google do `shop.js` ghi.
- Ảnh hiện khi gửi link qua Zalo, Facebook là bản JPG trong `assets/img/chia-se`, lúc dựng web tự tạo từ ảnh `.webp` cùng tên (sản phẩm: ảnh đại diện ở giữa, hai ảnh phụ hai bên) và tự bỏ bản không còn dùng.
- Bảng "Chuẩn SEO" trong khung đăng sản phẩm: luật chấm ở `_src/quan-ly/seo.js`, phần vẽ ở `seo-bang.js`, chạy ngay trong trình duyệt, không gửi gì ra ngoài. Mỗi mục phải có căn cứ (link tới tài liệu Google hoặc Luật Quảng cáo), con số nào Google không công bố thì ghi là ước lượng. Thêm luật thì chạy `node _src/thu/thu-seo.js`: 15 bài đang có trên web không được bị báo nhầm chỗ nào.
- Trước khi gộp: `python3 _src/thu/so-seo.py` phải in `SEO OK`. Các bài kiểm tra khác ở `_src/thu/README.md`.
