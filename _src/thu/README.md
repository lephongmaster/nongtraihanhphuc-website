# Bộ kiểm thử

Chạy từ thư mục gốc của kho mã. Không lệnh nào gọi Google thật hay gửi đơn thật. Cần Node 22, Python 3; bài thử giao diện cần thêm Playwright và Chromium.

| Lệnh | Thử gì | Đạt khi |
|---|---|---|
| `node _src/thu/thu-may-chu.js` | Máy chủ quản lý (`QuanLy.gs`) và máy chủ nhận đơn (`Code.gs`) đọc chung một bảng tính giả lập | in `GAS OK`. Các dòng `Error: ...` in ra trước đó là lỗi cố ý gây ra để thử |
| `node _src/thu/thu-giao-dien.js` | Đăng, sửa, ẩn, sắp xếp, xóa, đặt hàng trên máy tính và điện thoại; đăng nhập và đăng ảnh ở tên miền thật; tự quay về máy chủ cũ khi máy chủ mới hỏng; khách mở link sản phẩm mới khi Google trả lời chậm, ảnh bìa video YouTube, dải ảnh nhỏ; từng trang sản phẩm có HTML vẽ sẵn giống hệt bản `shop.js` vẽ, giá đổi thì mọi chỗ đổi theo, địa chỉ `?loai=` mở đúng phân loại, câu nhắc ở biểu mẫu; khoảng số được giữ trên một dòng không đổi cỡ, màu chữ; chữ trong ô phân loại, ô sắp xếp không bị che | in `prod OK`, `pc demo OK`, `dt demo OK`, `khach OK`, `seo OK`, `chu OK`. Dòng cuối phải là `Lỗi trên trang: []` |
| `python3 _src/thu/so-seo.py` | Từng trang theo hướng dẫn của Google: tiêu đề, mô tả, địa chỉ chính, H1, ảnh, link, dữ liệu có cấu trúc, ngày trong sitemap; ảnh hiện khi gửi link. Thêm thư mục web đang chạy (`git worktree add ../web-cu origin/main`, rồi `so-seo.py ../web-cu`) thì in cả chỗ khác nhau | in `SEO OK`. Dòng khác nhau nào cũng phải là thay đổi có chủ ý |
| `python3 _src/thu/thu-video.py` | Video YouTube tự lên web: vào đúng nhóm, tên gọn, đổi tên, đổi nhóm, gỡ; video hội viên, riêng tư, đang phát trực tiếp không lên; nguồn hỏng 12 kiểu thì web giữ nguyên. | in `VIDEO OK` |
| `node _src/thu/thu-video.js` | Phần đọc kênh (`DocKenh.gs`) với YouTube giả lập, không lộ video chưa công khai; ô video trên ba trang: lọc nhóm, xem thêm, mở video, ảnh đủ nét | in `KENH OK`, `O VIDEO pc OK`, `O VIDEO dt OK` |

Thử trên Google thật: `_src/quan-ly/thu/ThuThat.gs`, chỉ chạy trên bản sao của bảng tính.
