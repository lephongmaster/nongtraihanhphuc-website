/* Kho dữ liệu của BẢN XEM THỬ (window.SHOP_DEMO). Trên nongtraihanhphuc.com file này không làm gì.
 * Mọi thứ lưu trong trình duyệt của người xem: không gọi Google Sheets, không gửi đơn hàng. */
(function () {
  if (!window.SHOP_DEMO) return;
  var KEY = 'nthp_demo_v1', IMG = 'nthp_demo_img_';
  function seed() {
    var list = (window.SP_SNAPSHOT || []).map(function (p) {
      return Object.assign({ basePrice: 0, show: true, old: 0, soldOut: false, deleted: false }, p.id === 'TQ01' ? { cat: 'Cây giống', badge: 'Bán chạy' } : { cat: '', badge: '' }, p);
    });
    function mau(id, name, cat, price, unit, image, desc, more) {
      return Object.assign({ id: id, name: name + ' (hàng mẫu)', basePrice: price, price: price, priceMax: price, variants: [], unit: unit, image: image,
        desc: 'Sản phẩm mẫu để xem thử, không bán thật.\n' + desc, cat: cat, old: 0, soldOut: false, badge: '', show: true, deleted: false }, more || {});
    }
    list.push(
      mau('MAU1', 'Măng tre tươi', 'Măng', 25000, 'kg', 'rIlSxRzvY7k spare_L9US_shoots', '- Dòng gạch đầu dòng mẫu', { old: 30000, badge: 'Mới' }),
      mau('MAU2', 'Măng luộc sẵn', 'Măng', 45000, 'kg', 'rY_yhNt1w0I', '', { soldOut: true }),
      mau('MAU3', 'Cây giống bầu lớn', 'Cây giống', 90000, 'cây', 'wiHeYPH8TF0', '', { show: false }));
    return { products: list, orders: [{ id: 'DON-MAU', time: Date.now() - 36e5, name: 'Khách mẫu', phone: '0900000000', address: 'Địa chỉ mẫu', items: '• Măng tre tươi (hàng mẫu) × 5 kg', total: 125000, note: 'Đơn mẫu để xem thử', status: 'Mới' }] };
  }
  // Bài mẫu cố ý viết dở, còn vài lỗi để bảng Chuẩn SEO có cái mà chỉ
  function baiMau() {
    return [{ id: 'BVMAU', tieuDe: 'Cách ngâm măng khô (bài mẫu)', nhom: 'Chế biến măng', tomTat: '', diaChi: 'cach-ngam-mang-kho-bai-mau', bia: '', video: 'https://www.youtube.com/watch?v=rY_yhNt1w0I', show: false, deleted: false, dang: 0, capNhat: Date.now(),
      html: '<p>Bài mẫu để xem thử, không lên web thật.</p><p>Măng khô nên ngâm nước qua đêm cho mềm. Rửa sạch trươc khi ngâm ,thay nước vài lần. Sau đó luộc nhiều lần, mở nắp nồi và đổ nước sau mỗi lần luộc.</p>' }];
  }
  function read() {
    var d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!d || !d.products) d = seed();
    if (!d.posts) d.posts = baiMau();
    if (!d.videos) d.videos = [];
    return d;
  }
  // Mượn ba video đang có trên web làm video mới, để thử phần hỏi có đưa lên web không. k: assets/video.json
  function videoMau(k) {
    var lay = function (id, them) { return k.web.filter(function (v) { return v.id === id; }).map(function (v) { return Object.assign({}, v, { t: v.t + ' (video mẫu)' }, them); }); };
    return { web: k.web.filter(function (v) { return !/^(?:rY_yhNt1w0I|wiHeYPH8TF0|rIlSxRzvY7k)$/.test(v.id); }), cho: lay('rY_yhNt1w0I').concat(lay('wiHeYPH8TF0', { nhom: [] })), bo_qua: lay('rIlSxRzvY7k', { ly_do: 'nói chuyện khác' }), cu: k.cu, vuong: {} };
  }
  function write(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
  function vnd(n) { return Math.round(n).toLocaleString('vi-VN') + ' đ'; }
  window.DEMO = {
    read: read, write: write, video: videoMau,
    reset: function () { Object.keys(localStorage).forEach(function (k) { if (k === KEY || k.indexOf(IMG) === 0) localStorage.removeItem(k); }); },
    img: function (t) { return localStorage.getItem(IMG + t.slice(5)) || ''; },
    saveImg: function (dataUrl) { var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); localStorage.setItem(IMG + id, dataUrl); return 'demo:' + id; },
    visible: function () { return read().products.filter(function (p) { return p.show && !p.deleted; }); },
    order: function (o) {
      var d = read(), total = 0, id = 'THU-' + ('000' + (d.orders.length + 1)).slice(-4);
      var lines = o.items.map(function (it) {
        var p = d.products.filter(function (x) { return x.id === it.id; })[0]; if (!p) return '';
        var v = (p.variants || []).filter(function (x) { return x.name === it.variant; })[0] || (p.variants || [])[0], g = p.price;
        if (v) { g = v.tiers[0].price; v.tiers.forEach(function (t) { if (it.qty >= t.min) g = t.price; }); }
        total += g * it.qty;
        return '• ' + p.name + (v && v.name ? ' – ' + v.name : '') + ' × ' + it.qty + ' ' + p.unit + (g ? ' = ' + vnd(g * it.qty) : ' (giá liên hệ)');
      });
      d.orders.unshift({ id: id, time: Date.now(), name: o.name, phone: o.phone, address: o.address, items: lines.join('\n'), total: total, note: o.note, status: 'Mới' });
      write(d);
      return id;
    }
  };
})();
