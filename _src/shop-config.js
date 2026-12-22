/* Link "Ứng dụng web" (Web app) của Google Apps Script quản lý cửa hàng (nhận đơn).
 * Dạng: https://script.google.com/macros/s/XXXXXXXX/exec
 * Để trống "" thì trang Đặt mua chỉ hiện số điện thoại/Zalo. */
window.SHOP_API = "https://script.google.com/macros/s/AKfycbwJN3ccJqfiOXUTbJgGE_jjsJExDuKknjimTu2vcUELj2gbKzMyFWc0jwldSjMtr19L/exec";
/* Link /exec của dự án "Quản lý sản phẩm" (_src/quan-ly/QuanLy.gs).
 * Để trống "" thì website đọc sản phẩm từ SHOP_API như cũ và trang quan-ly.html báo chưa cài. */
window.SHOP_ADMIN_API = "https://script.google.com/macros/s/AKfycbxKNyV779eMbXkACViGDfiNn4P5vKXk7G7AhjA4FfVn2ASyVqNbHn9tXvcINi4MOCw9/exec";
/* Bản xem thử: chạy ở bất kỳ địa chỉ nào KHÔNG phải nongtraihanhphuc.com.
 * Dữ liệu chỉ nằm trong trình duyệt, không gọi Google, không gửi đơn thật. */
window.SHOP_DEMO = !/(^|\.)nongtraihanhphuc\.com$/.test(location.hostname);
