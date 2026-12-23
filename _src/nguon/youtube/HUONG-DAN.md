# Nối kênh YouTube với website

Đăng video lên YouTube là đủ. Web tự đọc tên video để biết có hợp với các chủ đề đang có không, thuộc nhóm nào. Video không liên quan, hoặc máy không chắc, thì không hiện. Miễn phí, chỉ cần quyền **xem** YouTube.

## Web chọn video thế nào

Theo thứ tự:

1. Video khách chưa xem được (riêng tư, cho hội viên, đang phát trực tiếp, không cho xem ở trang khác) thì không lên.
2. Video nằm trong danh sách phát **"Tre Tứ Quý: Không lên web"** thì không lên, đang có thì gỡ ngay.
3. Video nằm trong một trong 8 danh sách phát "Tre Tứ Quý: ..." thì vào đúng nhóm đó, máy không đoán nữa.
4. Còn lại, video đăng sau `TU_NGAY` (trong `video.py`) thì máy tự xếp theo tên (`_src/nguon/chu_de.py`). Tên phải nói tới tre hoặc măng, có chữ Tứ Quý hoặc #tretuquy, không có chữ nào của chuyện khác (nuôi dê, cây vả, món ăn, đồ tre...), và có dấu hiệu của đúng một nhóm.

Các danh sách phát khác trên kênh không ảnh hưởng gì tới web. Máy không đọc phần mô tả, vì gần như video nào trên kênh cũng dán sẵn đoạn giới thiệu tre Tứ Quý.

Máy xếp nhầm hoặc bỏ sót một kiểu tên: thêm tên đó cùng nhóm đúng vào `_src/thu/ten-video.tsv`, sửa `chu_de.py`, chạy `python3 _src/thu/thu-video.py`. Không phải đụng tới Google.

## Cách chạy

1. `DocKenh.gs` (một dự án Apps Script riêng) đọc kênh bằng YouTube Data API v3 và trả về link `/exec`. Mỗi lần đọc tốn khoảng 25 trong 10.000 đơn vị miễn phí mỗi ngày.
2. `_src/nguon/video.py` đọc link đó, chọn video như trên, làm ảnh bìa, ghi `_src/video.json`.
3. `_src/build.py` dựng các ô video ở trang chủ, trang Kỹ thuật, trang Vườn bà con.

Máy tự cập nhật (`_src/nguon/tu_dong.py`) chạy `video.py` ở mỗi lượt. Dòng có dấu `*` ở đầu là thay đổi khách thấy trên web: "* Thêm video", "* Chuyển nhóm video", "* Gỡ video". Dòng "Không lên web" ghi rõ vì sao. Đọc lỗi, thiếu, sai dạng thì thoát mã 1 và không ghi gì.

Ảnh bìa cắt từ chính video, tránh chữ và không cắt ngang mặt người (`_src/nguon/anh_bia.py`). Gói đọc chữ trong ảnh (`requirements-anh.txt`) tự cài khi có video mới. Mọi thứ chạy tại chỗ, không gửi ảnh đi đâu.

## Nối lần đầu (Ngài đăng nhập tài khoản Google giữ kênh)

1. Trên kênh, tạo 8 danh sách phát **công khai** đúng tên trong `_src/nhom_video.py`, xếp các video đang có trên web vào. Tạo thêm danh sách "Tre Tứ Quý: Không lên web", để **không công khai**, để trống.
2. Vào script.google.com, tạo **Dự án mới**, đặt tên "Đọc kênh YouTube". Dán `DocKenh.gs`. Trong **Cài đặt dự án**, tích "Hiển thị tệp kê khai appsscript.json" rồi dán `appsscript.json`.
3. Chạy hàm `thu` một lần, bấm cho phép xem YouTube. Nhật ký phải kể đủ 9 danh sách phát và số video dành cho hội viên đúng như trên kênh. Thiếu danh sách "Không lên web" (YouTube chỉ kể danh sách không công khai cho đúng chủ kênh) thì vào **Cài đặt dự án > Thuộc tính tập lệnh**, thêm mã `PL...` của nó vào cuối `DANH_SACH`, cách một dấu cách, rồi chạy lại `thu`.
4. **Triển khai > Ứng dụng web**: thực thi dưới danh nghĩa **Tôi**, quyền truy cập **Bất kỳ ai**. Chép link `/exec` vào `LINK` trong `video.py`.
5. Mở link `/exec`, chép mã từng danh sách phát (`PL...`) vào `_src/nhom_video.py`.
6. Chạy `python3 _src/nguon/video.py`, rồi so với kênh: video hội viên và video riêng tư không được có trong `_src/video.json`.

## Hay gặp

- **Đăng rồi mà web chưa có:** tên không đủ rõ để máy chắc, video đang dành cho hội viên, hoặc YouTube chưa xử lý xong. `video.py` in rõ lý do từng video. Cho video vào danh sách phát của nhóm là lên.
- **Video lên nhầm nhóm:** cho vào danh sách phát đúng. **Không muốn hiện:** cho vào "Tre Tứ Quý: Không lên web". Chỉ bỏ ra khỏi danh sách phát của nhóm thì máy lại tự xếp theo tên.
- **Đổi tên danh sách phát:** được, web nhận theo mã. **Xóa** một danh sách phát thì `video.py` báo lỗi và web giữ nguyên, tới khi bỏ dòng đó trong `_src/nhom_video.py`.
- **Mở công khai video hội viên cuối cùng:** video đó lên web chậm một ngày. Danh sách hội viên bỗng trống thì `DocKenh.gs` chờ một ngày cho chắc, để video hội viên không lọt lên web khi YouTube trục trặc.
- **Ảnh bìa chưa ưng:** thay `assets/img/<mã video>.webp`, xóa các bản nhỏ cùng tên trong `640`, `240`, `960` rồi chạy `python3 _src/tools/anh_nho.py`. Máy không ghi đè ảnh đã có.
- **"Ảnh bìa còn dính chữ":** cả ba khung hình của video đều kín chữ. Video vẫn lên web, thay ảnh bìa như trên nếu muốn.

Ngắt nối: để trống `LINK` trong `video.py`. Web giữ nguyên các video đang có.
