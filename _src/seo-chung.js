/* Địa chỉ trang, tiêu đề và mô tả trên Google của sản phẩm chủ web tự đăng (sản phẩm không có mục viết tay trong SP_SEO của content.py).
 * Một chỗ duy nhất đặt quy tắc: build.py và nguon/san_pham.py gọi qua Node, bảng chấm SEO trong trang quản lý gọi thẳng trong trình duyệt,
 * nên cái chủ web xem trước đúng là cái Google sẽ đọc.
 * Theo hướng dẫn của Google: https://developers.google.com/search/docs/appearance/title-link, .../snippet, /crawling-indexing/url-structure */
(function (goc, tao) {
  var S = tao();
  if (typeof module === 'object' && module.exports) module.exports = S; else goc.SEO_CHUNG = S;
})(typeof window === 'object' ? window : this, function () {
  var WEB = 'Nông Trại Hạnh Phúc', GOI = 'Gọi 0979.978.394.';
  // Tên tệp đã có người dùng ở thư mục gốc của web, sản phẩm không được trùng
  var DA_DUNG = ['index', '404', 'dat-hang', 'san-pham', 'sp', 'thu-vien', 'quan-ly', 'kien-thuc', 'assets', 'sitemap', 'robots'];

  function gon(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }
  function boDau(t) { return gon(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  // Cắt ở ranh giới từ cho vừa n ký tự
  function cat(t, n) {
    if (t.length <= n) return t;
    var c = t.slice(0, n + 1), k = c.lastIndexOf(' ');
    return (k > n / 2 ? c.slice(0, k) : t.slice(0, n)).replace(/[\ud800-\udbff]$/, '').replace(/[\s,;:.–-]+$/, ''); // chỗ cắt rơi vào giữa một biểu tượng (🎋 là hai nửa) thì bỏ nửa còn sót
  }

  /** Địa chỉ trang, chưa có ".html". daCo: các địa chỉ đã có trang khác dùng. Bỏ phần trong ngoặc cho ngắn, trùng thì thêm lại phần đó, vẫn trùng thì thêm mã. */
  function diaChi(ten, ma, daCo) {
    ten = gon(ten).replace(/\s*\(bản sao\)/gi, '');
    var ngan = function (t) { return t.length <= 60 ? t : t.slice(0, 61).replace(/-[^-]*$/, ''); };
    // Tên một chữ, toàn ký hiệu, hoặc bắt đầu bằng "google" (dành cho tệp xác minh của Google) thì thêm "san-pham-" ở đầu
    var ds = [boDau(ten.replace(/\([^)]*\)/g, ' ')), boDau(ten)].map(ngan).filter(function (t) { return t.indexOf('-') > 0 && !/^google/.test(t); });
    if (!ds.length) ds = [ngan(boDau('sản phẩm ' + ten))];
    ds.push(ds[0] + '-' + (boDau(ma) || 'sp'));
    var ban = function (t) { return DA_DUNG.indexOf(t) >= 0 || (daCo || []).indexOf(t) >= 0; };
    for (var i = 0; i < ds.length; i++) if (!ban(ds[i])) return ds[i];
    for (var n = 2; ; n++) if (!ban(ds[ds.length - 1] + '-' + n)) return ds[ds.length - 1] + '-' + n;
  }

  /** Tiêu đề trên Google: tên sản phẩm và tên nông trại; tên dài thì chỉ để tên, dài quá 100 ký tự thì cắt. */
  function tieuDe(ten) {
    ten = gon(ten);
    var du = ten + ' – ' + WEB;
    return du.length <= 60 || ten.length < 15 ? du : ten.length <= 100 ? ten : cat(ten, 99) + '…';
  }

  /** Mô tả trên Google, tối đa 155 ký tự: tên, đoạn đầu của bài mô tả, giá, số điện thoại. gia: chữ như "45.000đ" hoặc "35.000–72.000đ",
   *  để trống nếu giá liên hệ. donVi: "kg", không bắt buộc. giuCho = true: để dấu {gia} ở chỗ giá, trang tự điền giá mới khi chủ web đổi giá. */
  function moTa(ten, mo, gia, donVi, giuCho) {
    ten = gon(ten);
    var dau = gon(String(mo || '').split(/\n/).map(function (d) { return d.replace(/^\s*[-•+*]\s*/, ''); }).filter(gon)[0]);
    donVi = gon(donVi);
    var viet = function (g) { return (gia ? 'Giá ' + g + (donVi ? '/' + donVi : '') + '. ' : '') + GOI; }, con = 155 - viet(gia).length - 1;
    var them = 'Nông trại giao khắp cả nước, gọi lại xác nhận trước khi gửi hàng.', chu;
    // Đoạn đầu đã nhắc tên sản phẩm thì thôi nhắc lại
    if (dau && boDau(dau).indexOf(boDau(ten)) >= 0) chu = dau;
    else { ten = cat(ten, 80); chu = dau && con - ten.length > 40 ? ten + ': ' + dau : dau || 'Mua ' + ten + ' tại ' + WEB; }
    chu = chu.length > con ? cat(chu, con - 1) + '…' : /[.!?…]$/.test(chu) ? chu : chu + '.';
    if (chu.length + them.length + 1 <= con && chu.length < 70) chu += ' ' + them;
    return chu + ' ' + viet(giuCho ? '{gia}' : gia);
  }

  return { diaChi: diaChi, tieuDe: tieuDe, moTa: moTa };
});

// Python gọi: node _src/seo-chung.js, đưa vào [["tên hàm", tham số...], ...], nhận lại danh sách kết quả
if (typeof require === 'function' && typeof module === 'object' && require.main === module) {
  var viec = JSON.parse(require('fs').readFileSync(0, 'utf8'));
  process.stdout.write(JSON.stringify(viec.map(function (v) { return module.exports[v[0]].apply(null, v.slice(1)); })));
}
