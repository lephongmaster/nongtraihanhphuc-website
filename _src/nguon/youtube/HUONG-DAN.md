# Nối kênh YouTube với website

Đăng video lên YouTube như bình thường. Máy đọc tên video, thấy hợp với web thì trang quản lý hỏi "Đưa video này lên web không?", kèm một tin Telegram và email. **Chủ web bấm Có thì video mới lên web.** Chưa bấm, hoặc bấm Không, thì không lên. Miễn phí, chỉ cần quyền **xem** YouTube.

## Máy hỏi video nào

1. Video khách chưa xem được (riêng tư, không công khai, cho hội viên, đang phát trực tiếp, không cho xem ở trang khác) thì không bao giờ có trên web, cũng không nhắc tên trong trang quản lý. Mở công khai thì hỏi.
2. Video nằm trong danh sách phát **"Tre Tứ Quý: Không lên web"** thì không hỏi, đang có trên web thì gỡ ngay.
3. Video nằm trong một trong 8 danh sách phát "Tre Tứ Quý: ..." thì hỏi, nhóm chọn sẵn theo danh sách đó, kể cả video cũ.
4. Còn lại, video đăng sau `TU_NGAY` (trong `video.py`) thì máy đọc tên (`_src/nguon/chu_de.py`). Tên phải nói tới tre hoặc măng, có chữ Tứ Quý hoặc #tretuquy, không có chữ nào của chuyện khác (nuôi dê, cây vả, món ăn, đồ tre...). Rõ nhóm thì chọn sẵn nhóm, chưa rõ thì chủ web chọn.
5. Mọi video công khai cũ hơn, chưa có trên web, nằm ở nút lọc **"Video cũ về trồng tre"** và **"Video cũ khác"** trong mục Video (link thẳng: `quan-ly.html#video-cu`). Chủ web mở ra thì hỏi từng cái, có nhóm chọn sẵn (`CU` trong `_src/nhom_video.py`, hoặc máy đọc tên). Không nhắn Telegram, email, không cần trả lời hết: chưa bấm Có thì không lên web.

Video mới mà máy không hỏi vẫn được kể ở cuối mục Video của trang quản lý (20 video gần nhất, cũ hơn thì xếp vào "Video cũ khác"), kèm lý do và nút "Đưa lên", phòng khi máy hiểu nhầm. Các danh sách phát khác trên kênh không ảnh hưởng gì tới web. Máy không đọc phần mô tả, vì gần như video nào trên kênh cũng dán sẵn đoạn giới thiệu tre Tứ Quý.

Nhóm của video trên web: nhóm chủ web chọn trong trang quản lý, chưa chọn thì theo danh sách phát, rồi tới tên video. 64 video có trên web từ trước khi có phần hỏi thì ở lại, tới khi chủ web tắt, cho vào danh sách "Không lên web", hoặc khách không xem được nữa.

Máy bỏ sót hoặc xếp nhầm một kiểu tên: thêm tên đó cùng nhóm đúng vào `_src/thu/ten-video.tsv`, sửa `chu_de.py`, chạy `python3 _src/thu/thu-video.py`. Không phải đụng tới Google.

## Cách chạy

1. `DocKenh.gs` (một dự án Apps Script riêng) đọc kênh bằng YouTube Data API v3 và trả về link `/exec`. Mỗi lần đọc tốn khoảng 25 trong 10.000 đơn vị miễn phí mỗi ngày.
2. `_src/nguon/video.py` đọc link đó và câu trả lời của chủ web (`QuanLy.gs`, link `/exec?video=1`, trang tính DuyetVideo), làm ảnh bìa cho video được đưa lên, ghi `_src/video.json`.
3. `_src/build.py` dựng các ô video ở trang chủ, trang Kỹ thuật, trang Vườn bà con, và ghi `assets/video.json` cho trang quản lý đọc: video đang có, đang chờ hỏi, không hỏi, video cũ. Tệp này ai cũng mở được, nên không bao giờ có video chưa công khai trong đó.
4. `_src/nguon/nhac.py` chạy sau cùng: web thật đã có danh sách mới thì gọi `/exec?nhac=1`. Máy chủ tự đọc `assets/video.json` trên web, tự nhớ video nào đã nhắn, nên mỗi video chỉ nhắn một lần dù ai gọi bao nhiêu lần.

Máy tự cập nhật (`_src/nguon/tu_dong.py`) chạy `video.py` ở mỗi lượt. Dòng có dấu `*` ở đầu là thay đổi thấy được trên web hoặc trong trang quản lý: "* Chờ chủ web trả lời", "* Thêm video", "* Chủ web không đưa lên", "* Chuyển nhóm video", "* Gỡ video", "* Không hỏi vì không hợp với web", "* Video cũ chưa có trên web" (chỉ kể số). Đọc lỗi, thiếu, sai dạng (cả hai link) thì thoát mã 1 và không ghi gì.

Ảnh bìa cắt từ chính video, tránh chữ và không cắt ngang mặt người (`_src/nguon/anh_bia.py`). Gói đọc chữ trong ảnh (`requirements-anh.txt`) tự cài khi có video mới. Mọi thứ chạy tại chỗ, không gửi ảnh đi đâu. Các video cũ có ô cắt chọn sẵn, đã nhìn từng ảnh, trong `_src/nguon/khung_chon.json`: đồng ý cả trăm video thì lượt sau lên hết. Video không có trong đó thì mỗi lượt làm 15 ảnh.

## Nối lần đầu (Ngài đăng nhập tài khoản Google giữ kênh)

Đã nối xong ngày 24/12/2026, đọc đủ 265 video công khai, 2 video dành cho hội viên không lọt ra. Các bước dưới đây để dành khi phải nối lại từ đầu, ví dụ đổi tài khoản Google.

1. Trên kênh, tạo 8 danh sách phát **công khai** đúng tên trong `_src/nhom_video.py`, xếp các video đang có trên web vào. Tạo thêm danh sách "Tre Tứ Quý: Không lên web", để **không công khai**, để trống. Chép mã từng danh sách (`PL...`, ngắn hay dài đều được) vào `_src/nhom_video.py`.
2. Vào script.google.com, tạo **Dự án mới**, đặt tên "Đọc kênh YouTube". Trong **Cài đặt dự án**, tích "Hiển thị tệp kê khai appsscript.json", rồi thêm **Thuộc tính của tập lệnh** tên `DANH_SACH`, giá trị là mã của cả 9 danh sách phát, cách nhau một dấu cách (YouTube chỉ kể danh sách không công khai cho đúng chủ kênh, có mã thì luôn hỏi được). Dán `DocKenh.gs` và `appsscript.json`.
3. Chọn hàm `thu`, bấm **Chạy**, rồi **Xem lại quyền**, chọn tài khoản, qua trang "chưa xác minh" (**Nâng cao**, đi tới Đọc kênh YouTube), bấm cho phép xem YouTube. Người phải tự bấm: trình duyệt trong app Claude chặn cửa sổ cấp quyền do Claude mở. Nhật ký phải kể đủ 9 danh sách phát và số video dành cho hội viên đúng như trên kênh.
4. **Triển khai > Tùy chọn triển khai mới > Ứng dụng web**: thực thi dưới danh nghĩa **Tôi**, quyền truy cập **Bất kỳ ai**. Chép link `/exec`. Thử link trước khi nối: `python3 _src/nguon/youtube/thu-link.py <link> <mã các video đang dành cho hội viên>` phải in `LINK OK`. Có dòng `SAI` thì dừng, chưa điền `LINK`.
5. Điền link vào `LINK` trong `video.py`, chạy `python3 _src/nguon/video.py`. Video hội viên và video riêng tư không được có trong `_src/video.json`.
6. `QuanLy.gs` bản có phần video phải chạy trước (link `/exec?video=1` có chữ `"video"`), rồi dựng lại web, chạy các bài kiểm tra, hỏi Ngài trước khi gộp.

## Hay gặp

- **Đăng rồi mà không thấy hỏi:** máy thấy tên không hợp (xem "Video mới máy không hỏi" ở cuối mục Video), video đang dành cho hội viên, YouTube chưa xử lý xong, hoặc chưa tới lượt chạy (thường trong khoảng 1 giờ). `thu-link.py <link>` in rõ lý do từng video mà không ghi gì.
- **Bấm Có rồi mà chưa lên:** chờ lượt sau. Quá lâu thì mục Video ghi rõ "Chưa lên được" vì sao: khách chưa xem được trên YouTube, chưa chọn nhóm, hoặc video đang nằm trong danh sách phát "Không lên web".
- **Tìm một video cũ để đưa lên:** mục Video, gõ tên vào ô tìm. Không thấy ở danh sách đang mở thì ngay bên dưới có nút "Xem ... video ở “Video cũ ...”".
- **Video ở nhầm nhóm, không muốn hiện nữa:** trang quản lý, mục Video, bấm ⋯ để đổi nhóm, gạt công tắc để gỡ. Bấm "Hoàn tác" sau khi bấm Có thì video quay về hàng chờ hỏi, video cũ thì về lại "Video cũ".
- **Đổi tên danh sách phát:** được, web nhận theo mã. **Xóa** một danh sách phát thì `video.py` báo lỗi và web giữ nguyên, tới khi bỏ dòng đó trong `_src/nhom_video.py`.
- **Mở công khai video hội viên cuối cùng:** chậm một ngày mới hỏi. Danh sách hội viên bỗng trống thì `DocKenh.gs` chờ một ngày cho chắc, để video hội viên không lọt lên web khi YouTube trục trặc.
- **Ảnh bìa chưa ưng:** thay `assets/img/<mã video>.webp`, xóa các bản nhỏ cùng tên trong `640`, `240`, `960` rồi chạy `python3 _src/tools/anh_nho.py`. Máy không ghi đè ảnh đã có.
- **"Ảnh bìa còn dính chữ":** cả ba khung hình của video đều kín chữ. Video vẫn lên web nếu chủ web đã bấm Có, thay ảnh bìa như trên nếu muốn.

Ngắt nối: để trống `LINK` trong `video.py`. Web giữ nguyên các video đang có.
