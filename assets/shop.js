/* Cửa hàng online – Nông Trại Hạnh Phúc
 * Sản phẩm lấy từ Google Sheets (qua Google Apps Script), giỏ hàng lưu trên máy khách,
 * đơn hàng gửi về Apps Script để ghi vào Sheets + báo email/Telegram cho chủ vườn. */
(function () {
  var API = (window.SHOP_API || '').trim();
  var root = document.getElementById('shop');
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var grid = $('#sp-grid'), cartBox = $('#cart-items'), totalEl = $('#cart-total'),
      form = $('#order-form'), msg = $('#order-msg'), fab = document.getElementById('cart-fab');
  var IMG_BASE = root.getAttribute('data-img-base') || 'assets/img/';
  var KEY_CART = 'nthp_cart_v1', KEY_SP = 'nthp_sp_v1';
  var products = [], byId = {}, cart = load(KEY_CART) || {};

  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function vnd(n) { return Math.round(n).toLocaleString('vi-VN') + ' đ'; }

  // "Link ảnh" trong Sheets: link Google Drive, link ảnh bất kỳ, hoặc tên ảnh có sẵn trên web.
  function imgUrl(v) {
    v = (v || '').trim();
    if (!v) return IMG_BASE + 'spare_dUtX.webp';
    var m = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{20,})/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w800';
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[\w.-]+$/.test(v)) return IMG_BASE + v.replace(/\.webp$/, '') + '.webp';
    return IMG_BASE + 'spare_dUtX.webp';
  }

  function renderProducts() {
    byId = {};
    products.forEach(function (p) { byId[p.id] = p; });
    Object.keys(cart).forEach(function (id) { if (!byId[id]) delete cart[id]; });
    if (!products.length) {
      grid.innerHTML = '<p class="shop-note">Hiện chưa có sản phẩm nào được đăng bán. Bà con vui lòng gọi trực tiếp cho nông trại.</p>';
      renderCart(); return;
    }
    grid.innerHTML = products.map(function (p) {
      return '<article class="pcard" data-id="' + esc(p.id) + '">' +
        '<div class="pcard-img"><img loading="lazy" src="' + esc(imgUrl(p.image)) + '" alt="' + esc(p.name) + '"></div>' +
        '<div class="pcard-body"><h3>' + esc(p.name) + '</h3>' +
        '<p class="price">' + (p.price ? vnd(p.price) + (p.unit ? ' <small>/ ' + esc(p.unit) + '</small>' : '') : 'Giá liên hệ') + '</p>' +
        (p.desc ? '<p class="desc">' + esc(p.desc).replace(/\n/g, '<br>') + '</p>' : '') +
        '<div class="buy"><div class="qty"><button type="button" data-d="-1" aria-label="Bớt">−</button>' +
        '<input type="number" min="1" value="1" inputmode="numeric" aria-label="Số lượng">' +
        '<button type="button" data-d="1" aria-label="Thêm">+</button></div>' +
        '<button type="button" class="btn add">Thêm vào giỏ</button></div></div></article>';
    }).join('');
    grid.querySelectorAll('.pcard img').forEach(function (im) {
      im.addEventListener('error', function () { if (!im.dataset.f) { im.dataset.f = 1; im.src = IMG_BASE + 'spare_dUtX.webp'; } });
    });
    renderCart();
  }

  grid.addEventListener('click', function (e) {
    var card = e.target.closest('.pcard'); if (!card) return;
    var inp = card.querySelector('input');
    var d = e.target.getAttribute('data-d');
    if (d) { inp.value = Math.max(1, (parseInt(inp.value, 10) || 1) + +d); return; }
    if (e.target.classList.contains('add')) {
      var id = card.getAttribute('data-id');
      cart[id] = (cart[id] || 0) + Math.max(1, parseInt(inp.value, 10) || 1);
      inp.value = 1;
      renderCart();
      e.target.textContent = '✓ Đã thêm';
      setTimeout(function () { e.target.textContent = 'Thêm vào giỏ'; }, 1400);
    }
  });

  function renderCart() {
    save(KEY_CART, cart);
    var ids = Object.keys(cart), total = 0, count = 0, lienHe = false;
    if (!ids.length) {
      cartBox.innerHTML = '<p class="empty">Giỏ hàng trống. Chọn sản phẩm bên cạnh và bấm “Thêm vào giỏ”.</p>';
    } else {
      cartBox.innerHTML = ids.map(function (id) {
        var p = byId[id], q = cart[id]; count += q;
        if (p.price) total += p.price * q; else lienHe = true;
        return '<div class="ci" data-id="' + esc(id) + '"><div><b>' + esc(p.name) + '</b><span>' +
          (p.price ? vnd(p.price) + ' × ' + q + ' = ' + vnd(p.price * q) : 'Giá liên hệ') + '</span></div>' +
          '<div class="qty sm"><button type="button" data-c="-1" aria-label="Bớt">−</button><input type="number" min="1" value="' + q + '" aria-label="Số lượng"><button type="button" data-c="1" aria-label="Thêm">+</button></div>' +
          '<button type="button" class="rm" aria-label="Xóa">×</button></div>';
      }).join('');
    }
    totalEl.innerHTML = ids.length ? 'Tạm tính: <b>' + vnd(total) + '</b>' + (lienHe ? '<small> + sản phẩm giá liên hệ</small>' : '') + '<small>Chưa gồm phí vận chuyển. Nông trại sẽ gọi xác nhận giá và phí giao hàng.</small>' : '';
    if (fab) { fab.querySelector('b').textContent = count; fab.classList.toggle('on', count > 0); }
  }

  cartBox.addEventListener('click', function (e) {
    var row = e.target.closest('.ci'); if (!row) return;
    var id = row.getAttribute('data-id');
    if (e.target.classList.contains('rm')) delete cart[id];
    var c = e.target.getAttribute('data-c');
    if (c) { cart[id] = (cart[id] || 1) + +c; if (cart[id] < 1) delete cart[id]; }
    renderCart();
  });
  cartBox.addEventListener('change', function (e) {
    var row = e.target.closest('.ci'); if (!row) return;
    var q = parseInt(e.target.value, 10);
    if (q >= 1) cart[row.getAttribute('data-id')] = q; else delete cart[row.getAttribute('data-id')];
    renderCart();
  });

  // Ẩn nút giỏ hàng nổi khi khách đang nhìn thấy giỏ hàng
  if (fab && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { fab.classList.toggle('seen', es[0].isIntersecting); }).observe(document.getElementById('gio-hang'));
  }

  function show(type, html) { msg.className = 'order-msg ' + type; msg.innerHTML = html; msg.hidden = false; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var items = Object.keys(cart).map(function (id) { return { id: id, qty: cart[id] }; });
    if (!items.length) { show('err', 'Bạn chưa chọn sản phẩm nào.'); return; }
    var f = form.elements;
    var phone = f.phone.value.replace(/[^\d+]/g, '');
    if (!/^(\+?84|0)\d{8,10}$/.test(phone)) { show('err', 'Số điện thoại chưa đúng, bạn kiểm tra lại giúp nhé.'); f.phone.focus(); return; }
    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Đang gửi đơn…';
    var data = { name: f.name.value, phone: phone, address: f.address.value, note: f.note.value, website: f.website.value, items: items };
    // text/plain để trình duyệt không phải hỏi trước (CORS preflight) – Apps Script vẫn đọc được JSON.
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r.ok) throw new Error(r.error || 'Lỗi');
        cart = {}; renderCart(); form.reset();
        show('ok', '<b>🎉 Đặt hàng thành công!</b> Mã đơn của bạn: <b>' + esc(r.orderId) + '</b>.<br>Nông trại sẽ gọi lại cho bạn sớm để xác nhận đơn và phí giao hàng.');
        msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
      })
      .catch(function (err) {
        show('err', esc(err && err.message && err.message !== 'Failed to fetch' ? err.message : 'Chưa gửi được đơn (mạng chập chờn).') +
          ' Bạn thử lại, hoặc gọi ngay <a href="tel:' + root.getAttribute('data-tel') + '">' + root.getAttribute('data-phone') + '</a>.');
      })
      .then(function () { btn.disabled = false; btn.textContent = 'Gửi đơn đặt hàng'; });
  });

  // Tải sản phẩm: hiện ngay bản đã lưu (nếu có), rồi cập nhật bản mới nhất từ Sheets.
  if (!API) {
    grid.innerHTML = '<p class="shop-note">Cửa hàng online đang được chuẩn bị. Bà con vui lòng gọi hoặc nhắn Zalo cho nông trại để đặt hàng.</p>';
    form.querySelector('button[type=submit]').disabled = true;
    cart = {}; renderCart(); return;
  }
  var cached = load(KEY_SP);
  if (cached && cached.length) { products = cached; renderProducts(); }
  fetch(API)
    .then(function (r) { return r.json(); })
    .then(function (r) { if (!r.ok) throw 0; products = r.products || []; save(KEY_SP, products); renderProducts(); })
    .catch(function () {
      if (!products.length) grid.innerHTML = '<p class="shop-note">Chưa tải được danh sách sản phẩm. Bạn tải lại trang, hoặc gọi <a href="tel:' + root.getAttribute('data-tel') + '">' + root.getAttribute('data-phone') + '</a>.</p>';
    });
})();
