# Website Măng Tre Tứ Quý – Nông Trại Hạnh Phúc

Trang web tĩnh tại https://nongtraihanhphuc.com (GitHub Pages).
Mã nguồn tạo trang: thư mục `_src` (chạy `python3 _src/build.py <thư mục ra>`).

Ảnh: `assets/img/<id>.webp` (1280px) và bản nhỏ `assets/img/640/<id>.webp` (dùng cho srcset trên điện thoại).
Khi thêm ảnh mới, tạo luôn bản 640px; build tự lấy kích thước ảnh để ghi width/height.
SEO: dữ liệu có cấu trúc (WebSite, Organization, Article, BreadcrumbList) sinh trong `_src/build.py`;
khi sửa nội dung lớn, đổi `SITE_UPDATED` để sitemap có `lastmod` đúng.
