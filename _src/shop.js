/* Cửa hàng online – Nông Trại Hạnh Phúc
 * Sản phẩm lấy từ Google Sheets (qua Google Apps Script), giỏ hàng lưu trên máy khách,
 * đơn hàng gửi về Apps Script để ghi vào Sheets + báo email/Telegram cho chủ vườn.
 * Dùng chung cho 2 trang: dat-hang.html (#shop) và san-pham.html (#product). */
(function () {
  var API = (window.SHOP_API || '').trim();
  var KEY_CART = 'nthp_cart_v1', KEY_SP = 'nthp_sp_v1';
  var IMG_BASE = 'assets/img/', DEFAULT_IMG = 'cA5FNYY5RhE';

  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function vnd(n) { return Math.round(n).toLocaleString('vi-VN') + ' đ'; }
  function priceHtml(p) { return p.price ? vnd(p.price) + (p.unit ? ' <small>/ ' + esc(p.unit) + '</small>' : '') : 'Giá liên hệ'; }

  // "Link ảnh" trong Sheets: 1 hoặc nhiều ảnh, cách nhau bằng dấu cách / xuống dòng / dấu phẩy.
  // Mỗi ảnh: link Google Drive, link ảnh bất kỳ, hoặc tên ảnh có sẵn trên web.
  function imgUrl(v) {
    v = (v || '').trim();
    var m = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?id=)([\w-]{20,})/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1200';
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[\w.-]+$/.test(v)) return IMG_BASE + v.replace(/\.webp$/, '') + '.webp';
    return IMG_BASE + DEFAULT_IMG + '.webp';
  }
  function imgList(p) {
    var a = String(p.image || '').split(/[\s,]+/).filter(Boolean).map(imgUrl);
    return a.length ? a : [IMG_BASE + DEFAULT_IMG + '.webp'];
  }
  function fallbackImgs(root) {
    root.querySelectorAll('img[data-fb]').forEach(function (im) {
      im.addEventListener('error', function () { if (!im.dataset.f) { im.dataset.f = 1; im.src = IMG_BASE + DEFAULT_IMG + '.webp'; } });
    });
  }
  function productUrl(p) { return 'san-pham.html?id=' + encodeURIComponent(p.id); }

  // Mô tả: dòng bắt đầu bằng "-", "•", "+" hoặc "*" thành danh sách gạch đầu dòng.
  function descHtml(t) {
    var out = '', list = [];
    function flush() { if (list.length) { out += '<ul class="pd-bullets">' + list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; list = []; } }
    String(t || '').split(/\n/).forEach(function (line) {
      var m = line.match(/^\s*[-•+*]\s*(.+)/);
      if (m) list.push(m[1]); else { flush(); if (line.trim()) out += '<p>' + esc(line.trim()) + '</p>'; }
    });
    flush();
    return out;
  }

  var cart = load(KEY_CART) || {};
  var fab = document.getElementById('cart-fab');
  function cartCount() { return Object.keys(cart).reduce(function (s, k) { return s + cart[k]; }, 0); }
  function saveCart() {
    save(KEY_CART, cart);
    var n = cartCount();
    if (fab) { fab.querySelector('b').textContent = n; fab.classList.toggle('on', n > 0); }
  }
  function addToCart(id, q) { cart[id] = (cart[id] || 0) + Math.max(1, q | 0); saveCart(); }

  // Tải sản phẩm: dùng ngay bản đã lưu (nếu có), rồi cập nhật bản mới nhất.
  function loadProducts(cb, onFail) {
    var cached = load(KEY_SP);
    if (cached && cached.length) cb(cached, true);
    if (!API) { onFail && onFail('noapi'); return; }
    fetch(API).then(function (r) { return r.json(); })
      .then(function (r) { if (!r.ok) throw 0; save(KEY_SP, r.products || []); cb(r.products || [], false); })
      .catch(function () { if (!(cached && cached.length)) onFail && onFail('net'); });
  }

  function qtyBox(cls) {
    return '<div class="qty ' + (cls || '') + '"><button type="button" data-d="-1" aria-label="Bớt">−</button>' +
      '<input type="number" min="1" value="1" inputmode="numeric" aria-label="Số lượng">' +
      '<button type="button" data-d="1" aria-label="Thêm">+</button></div>';
  }
  function bindQty(root) {
    root.addEventListener('click', function (e) {
      var d = e.target.getAttribute && e.target.getAttribute('data-d'); if (!d) return;
      var inp = e.target.parentNode.querySelector('input');
      inp.value = Math.max(1, (parseInt(inp.value, 10) || 1) + +d);
    });
  }
  function flash(btn, txt) { var o = btn.textContent; btn.textContent = txt; setTimeout(function () { btn.textContent = o; }, 1400); }

  /* ================= TRANG CỬA HÀNG (dat-hang.html) ================= */
  var shop = document.getElementById('shop');
  if (shop) (function () {
    var $ = function (s) { return shop.querySelector(s); };
    var grid = $('#sp-grid'), cartBox = $('#cart-items'), totalEl = $('#cart-total'),
        form = $('#order-form'), msg = $('#order-msg');
    var products = [], byId = {};
    var TEL = shop.getAttribute('data-tel'), PHONE = shop.getAttribute('data-phone');

    function renderProducts() {
      byId = {};
      products.forEach(function (p) { byId[p.id] = p; });
      Object.keys(cart).forEach(function (id) { if (!byId[id]) delete cart[id]; });
      if (!products.length) {
        grid.innerHTML = '<p class="shop-note">Hiện chưa có sản phẩm nào được đăng bán. Bà con vui lòng gọi trực tiếp cho nông trại.</p>';
        renderCart(); return;
      }
      grid.innerHTML = products.map(function (p) {
        var u = productUrl(p);
        return '<article class="pcard" data-id="' + esc(p.id) + '">' +
          '<a class="pcard-img" href="' + u + '"><img data-fb loading="lazy" src="' + esc(imgList(p)[0]) + '" alt="' + esc(p.name) + '"><span class="pcard-view">Xem chi tiết</span></a>' +
          '<div class="pcard-body"><h3><a href="' + u + '">' + esc(p.name) + '</a></h3>' +
          '<p class="price">' + priceHtml(p) + '</p>' +
          (p.desc ? '<p class="desc">' + esc(p.desc.split('\n')[0]) + '</p>' : '') +
          '<a class="more-link" href="' + u + '">Xem thông tin sản phẩm →</a>' +
          '<div class="buy">' + qtyBox() + '<button type="button" class="btn add">Thêm vào giỏ</button></div></div></article>';
      }).join('');
      fallbackImgs(grid);
      renderCart();
    }
    bindQty(grid);
    grid.addEventListener('click', function (e) {
      if (!e.target.classList.contains('add')) return;
      var card = e.target.closest('.pcard'), inp = card.querySelector('input');
      addToCart(card.getAttribute('data-id'), parseInt(inp.value, 10) || 1);
      inp.value = 1; renderCart(); flash(e.target, '✓ Đã thêm');
    });

    function renderCart() {
      saveCart();
      var ids = Object.keys(cart).filter(function (id) { return byId[id]; }), total = 0, lienHe = false;
      if (!ids.length) {
        cartBox.innerHTML = '<p class="empty">Giỏ hàng trống. Chọn sản phẩm và bấm “Thêm vào giỏ”.</p>';
      } else {
        cartBox.innerHTML = ids.map(function (id) {
          var p = byId[id], q = cart[id];
          if (p.price) total += p.price * q; else lienHe = true;
          return '<div class="ci" data-id="' + esc(id) + '"><img data-fb src="' + esc(imgList(p)[0]) + '" alt=""><div><b><a href="' + productUrl(p) + '">' + esc(p.name) + '</a></b><span>' +
            (p.price ? vnd(p.price) + ' × ' + q + ' = ' + vnd(p.price * q) : 'Giá liên hệ') + '</span></div>' +
            '<div class="qty sm"><button type="button" data-c="-1" aria-label="Bớt">−</button><input type="number" min="1" value="' + q + '" aria-label="Số lượng"><button type="button" data-c="1" aria-label="Thêm">+</button></div>' +
            '<button type="button" class="rm" aria-label="Xóa">×</button></div>';
        }).join('');
        fallbackImgs(cartBox);
      }
      totalEl.innerHTML = ids.length ? 'Tạm tính: <b>' + vnd(total) + '</b>' + (lienHe ? '<small> + sản phẩm giá liên hệ</small>' : '') + '<small>Chưa gồm phí vận chuyển. Nông trại sẽ gọi xác nhận giá và phí giao hàng.</small>' : '';
      updateSubmit();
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

    if (fab && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { fab.classList.toggle('seen', es[0].isIntersecting); }).observe(document.getElementById('gio-hang'));
    }

    /* ---- Kiểm tra số điện thoại ---- */
    var f = form.elements, btn = form.querySelector('button[type=submit]');
    var phoneErr = $('#phone-err');
    // Di động VN (10 số): 03x, 05x, 07x, 08x, 09x. Máy bàn: 02x (11 số). Chấp nhận +84/84 ở đầu.
    function normPhone(v) {
      var d = String(v || '').replace(/[^\d+]/g, '');
      if (/^\+84/.test(d) || (/^84/.test(d) && d.length >= 11)) d = '0' + d.replace(/^\+?84/, '');
      return d.replace(/\D/g, '');
    }
    function phoneProblem(v) {
      var d = normPhone(v);
      if (!d) return 'Vui lòng nhập số điện thoại.';
      if (d[0] !== '0') return 'Số điện thoại phải bắt đầu bằng 0 (hoặc +84).';
      if (/^0[35789]/.test(d)) {
        if (d.length !== 10) return 'Số di động phải có đúng 10 chữ số (bạn đang nhập ' + d.length + ' số).';
        if (!/^0(3[2-9]|5[25689]|7[06-9]|8[1-9]|9\d)\d{7}$/.test(d)) return 'Đầu số này không phải số di động Việt Nam.';
        return '';
      }
      if (/^02/.test(d)) return d.length === 11 ? '' : 'Số máy bàn phải có 11 chữ số.';
      return 'Đầu số không hợp lệ. Ví dụ đúng: 0912 345 678.';
    }
    function nameOk() { return f.name.value.trim().length >= 2; }
    function addrOk() { return f.address.value.trim().length >= 5; }
    function updateSubmit() {
      var ok = !!(API && Object.keys(cart).length && nameOk() && !phoneProblem(f.phone.value) && addrOk());
      btn.disabled = !ok;
      $('#form-hint').textContent = ok ? '' : (!Object.keys(cart).length ? 'Chọn sản phẩm vào giỏ trước khi gửi đơn.' : 'Điền đủ họ tên, số điện thoại đúng và địa chỉ để gửi đơn.');
    }
    function showPhone(force) {
      var p = phoneProblem(f.phone.value), started = f.phone.value.trim() !== '';
      var show = p && (force || (started && document.activeElement !== f.phone) || normPhone(f.phone.value).length >= 10);
      phoneErr.textContent = show ? p : '';
      f.phone.classList.toggle('bad', !!show);
      f.phone.classList.toggle('good', !p);
      f.phone.setAttribute('aria-invalid', p ? 'true' : 'false');
    }
    f.phone.addEventListener('input', function () {
      // chỉ giữ số, dấu cách, dấu chấm, và dấu + ở đầu
      var v = f.phone.value.replace(/[^\d+ .]/g, '').replace(/(?!^)\+/g, '');
      if (v !== f.phone.value) f.phone.value = v;
      showPhone(false); updateSubmit();
    });
    f.phone.addEventListener('blur', function () { showPhone(false); });
    [f.name, f.address].forEach(function (el) { el.addEventListener('input', updateSubmit); });

    if (window.VNAddress) window.VNAddress.attach(f.address, updateSubmit);

    function show(type, html) { msg.className = 'order-msg ' + type; msg.innerHTML = html; msg.hidden = false; }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var items = Object.keys(cart).map(function (id) { return { id: id, qty: cart[id] }; });
      if (!items.length) { show('err', 'Bạn chưa chọn sản phẩm nào.'); return; }
      if (!nameOk()) { show('err', 'Vui lòng nhập họ tên.'); f.name.focus(); return; }
      if (phoneProblem(f.phone.value)) { showPhone(true); f.phone.focus(); return; }
      if (!addrOk()) { show('err', 'Vui lòng nhập địa chỉ nhận hàng.'); f.address.focus(); return; }
      btn.disabled = true; btn.textContent = 'Đang gửi đơn…';
      var data = { name: f.name.value, phone: normPhone(f.phone.value), address: f.address.value, note: f.note.value, website: f.website.value, items: items };
      // text/plain để trình duyệt không phải hỏi trước (CORS preflight) – Apps Script vẫn đọc được JSON.
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (!r.ok) throw new Error(r.error || 'Lỗi');
          cart = {}; form.reset(); f.phone.classList.remove('good'); renderCart();
          show('ok', '<b>🎉 Đặt hàng thành công!</b> Mã đơn của bạn: <b>' + esc(r.orderId) + '</b>.<br>Nông trại sẽ gọi lại cho bạn sớm để xác nhận đơn và phí giao hàng.');
          msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
        })
        .catch(function (err) {
          show('err', esc(err && err.message && err.message !== 'Failed to fetch' ? err.message : 'Chưa gửi được đơn (mạng chập chờn).') +
            ' Bạn thử lại, hoặc gọi ngay <a href="tel:' + TEL + '">' + PHONE + '</a>.');
        })
        .then(function () { btn.textContent = 'Gửi đơn đặt hàng'; updateSubmit(); });
    });

    if (!API) {
      grid.innerHTML = '<p class="shop-note">Cửa hàng online đang được chuẩn bị. Bà con vui lòng gọi hoặc nhắn Zalo cho nông trại để đặt hàng.</p>';
      cart = {}; renderCart(); return;
    }
    renderCart();
    loadProducts(function (list) { products = list; renderProducts(); }, function () {
      grid.innerHTML = '<p class="shop-note">Chưa tải được danh sách sản phẩm. Bạn tải lại trang, hoặc gọi <a href="tel:' + TEL + '">' + PHONE + '</a>.</p>';
    });
  })();

  /* ================= TRANG THÔNG TIN SẢN PHẨM (san-pham.html) ================= */
  var pd = document.getElementById('product');
  if (pd) (function () {
    var id = new URLSearchParams(location.search).get('id') || '';
    var TEL = pd.getAttribute('data-tel'), PHONE = pd.getAttribute('data-phone');
    var main = pd.querySelector('#pd-main'), rel = document.getElementById('pd-related'), bar = document.getElementById('pd-bar');
    var shown = false;

    function render(list) {
      var p = null;
      list.forEach(function (x) { if (String(x.id) === id) p = x; });
      if (!p && !id && list.length) p = list[0];
      if (!p) {
        if (!shown) main.innerHTML = '<div class="pd-missing"><h1>Không tìm thấy sản phẩm</h1><p>Sản phẩm này có thể đã ngừng bán. Bà con xem các sản phẩm khác tại cửa hàng.</p><a class="btn" href="dat-hang.html">Về cửa hàng</a></div>';
        return;
      }
      shown = true;
      document.title = p.name + ' – Nông Trại Hạnh Phúc';
      // Các phần giới thiệu giống tre chỉ hiện với sản phẩm cây giống/tre
      document.body.classList.toggle('pd-other', !/t[ứu] qu[ýy]|tre|m[ăa]ng|gi[ốo]ng/i.test(p.name + ' ' + (p.desc || '')));
      var imgs = imgList(p);
      var firstLine = (p.desc || '').split('\n')[0];
      main.innerHTML =
        '<div class="pd-gallery">' +
          '<div class="pd-main-img"><img data-fb id="pd-img" src="' + esc(imgs[0]) + '" alt="' + esc(p.name) + '"></div>' +
          (imgs.length > 1 ? '<div class="pd-thumbs">' + imgs.map(function (u, i) { return '<button type="button" class="' + (i ? '' : 'on') + '" data-src="' + esc(u) + '" aria-label="Ảnh ' + (i + 1) + '"><img data-fb loading="lazy" src="' + esc(u) + '" alt=""></button>'; }).join('') + '</div>' : '') +
        '</div>' +
        '<div class="pd-info">' +
          '<a class="pd-crumb" href="dat-hang.html">← Cửa hàng</a>' +
          '<h1>' + esc(p.name) + '</h1>' +
          '<div class="pd-badges"><span>✅ Tuyển chọn tại vườn</span><span>🚚 Giao toàn quốc</span><span>📞 Tư vấn miễn phí</span></div>' +
          '<p class="pd-price">' + priceHtml(p) + '</p>' +
          (firstLine ? '<p class="pd-lead">' + esc(firstLine) + '</p>' : '') +
          '<div class="pd-buy">' + qtyBox('lg') +
            '<button type="button" class="btn ghost dark pd-add">🛒 Thêm vào giỏ</button></div>' +
          '<button type="button" class="btn pd-now">Đặt mua ngay</button>' +
          '<div class="pd-contact"><a href="tel:' + TEL + '">☎ Gọi ' + PHONE + '</a><a href="https://zalo.me/' + TEL + '" target="_blank" rel="noopener">💬 Nhắn Zalo</a></div>' +
          '<ul class="pd-trust"><li><b>Không cần trả tiền trước.</b> Nông trại gọi lại xác nhận đơn, giá và phí giao.</li><li><b>Giao bằng xe khách, nhà xe</b> hoặc tận vườn với đơn lớn.</li><li><b>Hướng dẫn kỹ thuật</b> từ lúc trồng đến khi thu hoạch.</li></ul>' +
        '</div>';
      var descBox = document.getElementById('pd-desc');
      if (descBox) descBox.innerHTML = descHtml(p.desc) || '<p>Liên hệ nông trại để được tư vấn chi tiết.</p>';
      fallbackImgs(main);

      var big = main.querySelector('#pd-img');
      main.querySelectorAll('.pd-thumbs button').forEach(function (b) {
        b.addEventListener('click', function () {
          big.src = b.getAttribute('data-src');
          main.querySelectorAll('.pd-thumbs button').forEach(function (x) { x.classList.toggle('on', x === b); });
        });
      });
      bindQty(main);
      function qty() { return parseInt(main.querySelector('.pd-buy input').value, 10) || 1; }
      function buyNow() { addToCart(p.id, qty()); location.href = 'dat-hang.html#gio-hang'; }
      main.querySelector('.pd-add').addEventListener('click', function (e) { addToCart(p.id, qty()); flash(e.target, '✓ Đã thêm vào giỏ'); });
      main.querySelector('.pd-now').addEventListener('click', buyNow);

      if (bar) {
        bar.innerHTML = '<div><b>' + esc(p.name) + '</b><span>' + priceHtml(p) + '</span></div><button type="button" class="btn">Đặt mua ngay</button>';
        bar.querySelector('button').addEventListener('click', buyNow);
        if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { bar.classList.toggle('on', !es[0].isIntersecting && es[0].boundingClientRect.top < 0); }).observe(main.querySelector('.pd-now'));
      }

      var others = list.filter(function (x) { return x.id !== p.id; }).slice(0, 4);
      if (rel) {
        rel.hidden = !others.length;
        rel.querySelector('.pgrid').innerHTML = others.map(function (x) {
          return '<a class="pcard mini" href="' + productUrl(x) + '"><div class="pcard-img"><img data-fb loading="lazy" src="' + esc(imgList(x)[0]) + '" alt="' + esc(x.name) + '"></div><div class="pcard-body"><h3>' + esc(x.name) + '</h3><p class="price">' + priceHtml(x) + '</p></div></a>';
        }).join('');
        fallbackImgs(rel);
      }
    }
    loadProducts(render, function () {
      if (!shown) main.innerHTML = '<div class="pd-missing"><h1>Chưa tải được thông tin sản phẩm</h1><p>Bạn tải lại trang, hoặc gọi <a href="tel:' + TEL + '">' + PHONE + '</a> để được tư vấn.</p></div>';
    });
    saveCart();
  })();
})();
