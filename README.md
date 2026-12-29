# Website Măng Tre Tứ Quý – Nông Trại Hạnh Phúc

Trang web tĩnh tại https://nongtraihanhphuc.com (GitHub Pages, lấy thẳng từ nhánh `main`: gộp vào `main` là web đổi ngay).
Mọi trang đều do máy dựng từ thư mục `_src`, **không sửa tay** các tệp HTML, `assets/*.js`, `assets/*.css` ở ngoài.

## Dựng lại web

```
git fetch origin main
git checkout origin/main -- _src/ngay-cap-nhat.json _src/sp_snapshot.json _src/sp_tu_dong.json _src/bai_viet.json _src/video.json
python3 _src/build.py /tmp/web && cp -a /tmp/web/. .
```

Cần Python 3.12 trở lên (Pillow), Node 22 và Playwright (Chromium): bước cuối `_src/tools/ve_san.js` mở trang bằng trình duyệt để vẽ sẵn sản phẩm vào HTML.
Các tệp ở dòng thứ hai do máy tự cập nhật ghi thẳng vào `main`, luôn lấy bản của `main`. Làm lại cả ba dòng ngay trước khi gộp: web trên `main` phải đúng bằng bản dựng từ mã nguồn trên `main`, lệch là máy tự cập nhật dừng và báo chủ web.

| Muốn đổi | Sửa ở đâu |
|---|---|
| Chữ, nội dung sản phẩm | `_src/content.py`, các trang ở `_src/build.py` |
| Bài viết, kể cả 15 bài đầu tiên | Trang `quan-ly.html`, mục Bài viết. Máy tự cập nhật dựng trang, xem mục dưới |
| Giá, sản phẩm | Trang `quan-ly.html` hoặc Google Sheet. Khách thấy ngay. Trang riêng của sản phẩm, giá trong HTML và cho Google do máy tự cập nhật, xem mục dưới |
| Ảnh | thêm `assets/img/<tên>.webp` rồi chạy `python3 _src/tools/anh_nho.py` (tạo bản 960, 640, 240) |
| Trang Giới thiệu, Liên hệ | `build_gioi_thieu()`, `build_lien_he()` trong `_src/build.py`. Chỉ ghi điều chủ web đã xác nhận |
| Video mới | Đăng lên YouTube, rồi trang `quan-ly.html` hỏi "Đưa video này lên web không?" (có nhắn Telegram, email). Chủ web bấm Có thì lượt sau máy mới đưa lên, chưa bấm hoặc bấm Không thì không lên. Video không hợp với web thì không hỏi. Video cũ trên kênh chưa có trên web: mở `quan-ly.html#video-cu`, trả lời lúc nào cũng được. Gỡ, đổi nhóm: cũng ở mục Video. Cách chạy và cách nối kênh: `_src/nguon/youtube/HUONG-DAN.md` |
| Phông chữ | `_src/tools/cat_phong.py` |
| Trang quản lý sản phẩm | `_src/quan-ly/`, cách cài ở `HUONG-DAN-CAI-DAT.md` |

Mở web ở địa chỉ khác nongtraihanhphuc.com là bản xem thử: dữ liệu nằm trong trình duyệt, không gọi Google, không gửi đơn.

## Máy tự cập nhật

`.github/workflows/tu-dong.yml` đặt lịch 10 phút một lần, miễn phí vì kho mã công khai. GitHub giãn ra: đo ngày 23/12/2026 là 42–48 phút một lượt, có khi bỏ lượt. Nói với chủ web là “thường trong khoảng 1 giờ”, đừng hứa đúng phút.

1. **Đọc**: từng nguồn trong `_src/nguon` (sản phẩm: `san_pham.py`, bài viết: `bai_viet.py`, video YouTube: `video.py`) đọc dữ liệu mới, ghi vào `_src/*.json`, chép ảnh về `assets/img`. Nguồn nào lỗi thì giữ dữ liệu cũ của nguồn đó.
2. **Dựng và kiểm tra**: dựng lại web từ dữ liệu cũ phải ra đúng web đang có, rồi mới dựng với dữ liệu mới, chạy `so-seo.py`, `thu-giao-dien.js trang chu` và `thu-video.js web`. Không đạt thì thử lại từng sản phẩm, từng bài vừa đổi: mục hỏng giữ nguyên bản đang có trên web, các mục khác vẫn lên. Web đang có mà cũng không đạt thì bỏ hết, web giữ nguyên.
3. **Đưa lên**: ghi vào `main`, gọi GitHub Pages dựng lại, mở web thật xem đã đổi chưa.
4. **Nhắn chủ web** (`nhac.py`): có video mới đang chờ trả lời thì nhờ máy chủ trang quản lý nhắn Telegram và email, mỗi video một lần.

- Chạy ngay không chờ lịch: tab Actions > Tự cập nhật web > Run workflow. Chạy tay từng nguồn: `python3 _src/nguon/san_pham.py`. Thử cả quy trình không cần mạng: `python3 _src/thu/thu-may.py`.
- Cần người xem thì máy mở một issue "Máy tự cập nhật web cần xem lại" (GitHub gửi email cho chủ web), hết lỗi thì tự đóng. Báo ngay: có mục không đạt bài kiểm tra (ghi rõ mục nào, vì sao, sửa thế nào), web không khớp mã nguồn, hoặc hơn 6 phút không mở được web thật. Google hay GitHub bận nhất thời thì lượt sau tự thử lại, chỉ báo nếu tới khoảng 7 giờ sáng vẫn chưa được.
- Trang quản lý có dòng tình trạng (`_src/quan-ly/tinh-trang.js`): máy chạy lần cuối lúc nào, hoặc phần chữ phía trên `<details>` của issue đó, hoặc cách cho máy chạy lại khi máy nghỉ hơn 5 giờ. Đọc thông tin công khai của GitHub, không cần khóa. Vì vậy phần chữ này phải viết cho chủ web hiểu, chi tiết cho người sửa để trong `<details>`.
- Sản phẩm chủ web tự đăng được máy đặt địa chỉ theo tên, giữ nguyên dù sau này đổi tên. Tiêu đề và mô tả cho Google theo quy tắc trong `_src/seo-chung.js`. Muốn viết riêng thì thêm vào `SP_SEO` (`content.py`) với `trang` đúng địa chỉ đang có trong `_src/sp_tu_dong.json`.
- Ẩn hoặc xóa sản phẩm thì trang của nó không còn, hiện lại thì trang trở lại địa chỉ cũ. Riêng `san-pham.html` luôn còn, báo tạm hết hàng.
- Bài viết chủ web đăng nằm ở trang tính BaiViet, máy đọc qua link `/exec?bai=1`, chép ảnh về web rồi ghi `_src/bai_viet.json`. Bài lên cùng kiểu trang với 15 bài đầu, đứng trước các bài đó. Ẩn hoặc xóa thì trang không còn, link ở bài khác đang trỏ tới nó tự thành chữ thường. Ảnh chưa chép được thì bài chờ, quá một giờ thì lên trước, có ảnh thì thêm vào sau.
- 15 bài đầu tiên viết sẵn trong `ARTICLES` (`_src/content.py`). Chủ web sửa hoặc ẩn bài nào thì bài đó có một dòng trong BaiViet, mã `CU-<địa chỉ>`, và từ lúc đó web dùng bản trong BaiViet: sửa bài đó trong `content.py` không còn tác dụng. Lưu lại mà không đổi chữ nào thì trang giữ nguyên từng byte. Bài chưa sửa, chưa ẩn lần nào thì khung soạn mở bản gốc trong `assets/bai-cu.json` (do `build.py` ghi, bài đã ẩn không còn nằm trong đó). Đừng đổi `slug` của các bài này.
- Bài viết có tự lên web theo lịch hay không là do chủ web cho phép: `BAI_VIET_TU_LEN` trong `_src/content.py`, đang là `True` (chủ web chọn ngày 24/12/2026): bấm "Đăng lên web" là bài tự lên, bài lưu nháp thì không. Đổi thành `False` thì bài mới, bài sửa, bài ẩn đều chờ tới khi có người chạy tay và đánh dấu "Đưa cả bài viết trong trang quản lý lên web" (qua API: `-f 'inputs[bai_viet]=true'`), và trang quản lý nhắc chủ web như vậy. Đổi giá trị này thì dựng lại web.
- Khung soạn bài (`_src/quan-ly/soan.js`) và `bai_viet.py` cùng nhận một danh sách kiểu chữ, thứ khác thì bỏ, giữ lại chữ. Thêm kiểu mới (bảng, trích dẫn...) thì sửa cả hai, `thu-giao-dien.js bai` so hai bên với nhau.
- Thêm nguồn mới: viết `_src/nguon/<tên>.py` theo quy ước ở đầu `chung.py`, thêm tên vào `NGUON` trong `tu_dong.py`. Không thêm lịch chạy thứ hai.
- GitHub tắt lịch chạy khi kho mã 60 ngày không có thay đổi nào, nên sau 45 ngày yên ắng máy ghi một dòng vào `_src/nhat-ky-may.json`.

## Trang quản lý

- Trang hay được mở sẵn trên nhiều máy cùng lúc. `lamMoi()` (`_src/quan-ly/quan-ly.js`) hỏi lại máy chủ khi quay lại trang, chuyển mục, hay gõ tiếp sau một lúc nghỉ; câu trả lời tới sau một cú bấm thì bỏ, hỏi lại. Thêm lệnh ghi mới thì gọi qua `lanLuot(mã, việc)` để các lệnh của cùng một món tới Google đúng thứ tự đã bấm. Thêm lệnh chỉ đọc thì kể tên nó cạnh `ds`, `docBai` trong `api()`.
- Bản đang soạn dở nằm trong trình duyệt của từng máy (`nhap.js`): mỗi món, mỗi bài đang sửa một bản riêng, thứ đang viết mới một bản. Món hay bài đã được lưu ở máy khác thì khung soạn báo trước khi bị lưu đè.

## Chống phá

- Kho mã này ai cũng đọc được. Không ghi vào đây mật khẩu, mã bot, Chat ID, dữ liệu khách. Tìm ra chỗ yếu thì vá cho web và máy chủ thật xong rồi mới ghi vào đây.
- Trình duyệt chỉ chạy mã của chính web: `chan_ma_la()` trong `build.py` ghi luật đó (Content-Security-Policy) vào từng trang. Đoạn mã viết thẳng trong trang phải mang dấu `KY`, không có dấu thì `build.py` dừng. Đừng viết `onclick="..."`, trình duyệt sẽ không chạy. Dùng thêm dịch vụ ngoài (đo lượt xem, khung chat, bản đồ...) thì phải thêm địa chỉ vào luật.
- Chữ khách và chủ web gõ không bao giờ được thành mã: vào trang thì qua `E()`, `nhung()` (`build.py`), `esc()` (các tệp `.js`), bài viết qua bộ lọc của `bai_viet.py`, vào Google Sheets thì qua `an_()`.
- Gói phần mềm mà máy tự cập nhật cài đều có dấu niêm phong (hash) trong `_src/nguon/requirements*.txt` và `_src/nguon/nut/package-lock.json`, tệp tải về khác là không cài. Đổi phiên bản thì đổi cả dấu.
- Sửa máy chủ, trang quản lý hay cách dựng trang thì chạy thêm `thu-an-ninh.js`, `thu-ma-doc.js`, `thu-chu-doc.py` và `thu-giao-dien.js khoa`.

## SEO

- Ngày cập nhật (sitemap `lastmod`, "Cập nhật" trong bài viết) **tự động theo từng trang**: `_src/ngay.py` so nội dung với `_src/ngay-cap-nhat.json`, chỉ trang có chữ, link hay dữ liệu đổi mới có ngày mới. Dựng thử nhiều lần thì trả lại tệp này (`git checkout _src/ngay-cap-nhat.json`) rồi dựng lần cuối.
- Mỗi sản phẩm đang bán có trang tĩnh riêng. Sản phẩm có mục trong `SP_SEO` (`content.py`) thì trang viết riêng: `san-pham.html`, `mang-kho-tu-quy.html`… Chữ quanh bài mô tả nằm ở `SP_KHUNG`, bài mô tả soạn sẵn ở `SP_CHI_TIET`, đều khóa theo mã sản phẩm. Trong đó `{gia}`, `{gia:<phân loại>}`, `{toi_thieu}` do máy điền theo bảng giá, đừng viết số. `?loai=<tên phân loại bỏ dấu>` mở thẳng một phân loại. Sản phẩm vừa đăng, máy chưa kịp dựng trang thì mở ở `sp.html?id=<mã>`, tiêu đề và dữ liệu cho Google do `shop.js` ghi.
- Ảnh hiện khi gửi link qua Zalo, Facebook là bản JPG trong `assets/img/chia-se`, lúc dựng web tự tạo từ ảnh `.webp` cùng tên (sản phẩm: ảnh đại diện ở giữa, hai ảnh phụ hai bên) và tự bỏ bản không còn dùng.
- Bảng "Chuẩn SEO" trong khung đăng sản phẩm và bài viết: luật chấm ở `_src/quan-ly/seo.js`, phần vẽ ở `seo-bang.js`, chạy ngay trong trình duyệt, không gửi gì ra ngoài. Mỗi mục phải có căn cứ (link tới tài liệu Google hoặc Luật Quảng cáo), con số nào Google không công bố thì ghi là ước lượng. Thêm luật thì chạy `node _src/thu/thu-seo.js`: 15 bài đang có trên web không được bị báo nhầm chỗ nào.
- Soi chính tả trong bảng đó ở `_src/quan-ly/chinh-ta.js`, không dùng dịch vụ ngoài: chữ không có trong tiếng Việt, và hai chữ đứng cạnh nhau nghe giống một cụm viết đúng ("dao hàng" → "giao hàng"). Máy không hiểu nghĩa cả câu nên còn sót khoảng một hai phần mười lỗi gõ lẫn. Báo nhầm hay bắt sót chữ nào thì sửa theo hướng dẫn ở đầu tệp, rồi chạy `node _src/thu/thu-chinh-ta.js`.
- Trước khi gộp: `python3 _src/thu/so-seo.py` phải in `SEO OK`. Các bài kiểm tra khác ở `_src/thu/README.md`.
