/* Trang quản lý: sản phẩm và đơn hàng ở đây, bài viết ở bai-viet.js, video ở video.js. Máy chủ: _src/quan-ly/QuanLy.gs. Bản xem thử (SHOP_DEMO) lưu trong trình duyệt qua demo.js. */
(function () {
  'use strict';
  var API = (window.SHOP_ADMIN_API || '').trim(), DEMO = window.SHOP_DEMO ? window.DEMO : null, MEDIA = window.SP_MEDIA || {};
  var K_TOKEN = 'nthp_ql_phien', K_MAY = 'nthp_ql_may', K_DRAFT = 'nthp_ql_nhap', K_CUM = 'nthp_ql_cum'; // K_MAY: phiên cũ đã hết quyền vào, để máy chủ nhận ra máy quen. K_CUM: cụm khách hay tìm đã gõ cho từng sản phẩm
  var TT = ['Mới', 'Đã gọi khách', 'Đã giao', 'Hủy'], DON_VI = ['cây', 'kg', 'bao', 'gói', 'hũ', 'cái'], NHAN = ['Mới', 'Bán chạy', 'Giảm giá'];
  var app = document.getElementById('app'), toastEl = document.getElementById('toast');
  var S = { products: [], orders: [], filter: 'all', q: '', ofilter: '', ready: false };
  var E = null, bang = null, co = {}; // E: sản phẩm đang soạn; bang: bảng Chuẩn SEO của nó; co: cỡ thật của từng ảnh
  if (!DEMO && window.top !== window.self) { // trang khác nhúng trang này vào khung để phủ lớp giả lên, lừa chủ web bấm
    app.innerHTML = '<div class="empty"><h2>Mở trang quản lý ở cửa sổ riêng</h2><a class="btn" href="quan-ly.html" target="_blank" rel="noopener">Mở trang quản lý</a></div>';
    return;
  }

  /* ---------- tiện ích ---------- */
  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { return Number(String(v).replace(/[^\d]/g, '')) || 0; }
  function dots(n) { return n ? num(n).toLocaleString('vi-VN') : ''; }
  function vnd(n) { return Math.round(n).toLocaleString('vi-VN') + '\u00a0đ'; }
  function plain(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
  function find(id) { return S.products.filter(function (p) { return p.id === id; })[0]; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function $(s, r) { return (r || app).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || app).querySelectorAll(s)); }
  var ARROW = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';

  var toastT;
  function toast(msg, label, fn) {
    clearTimeout(toastT);
    toastEl.innerHTML = '<span>' + esc(msg) + '</span>' + (label ? '<button type="button">' + esc(label) + '</button>' : '');
    toastEl.hidden = false;
    if (label) toastEl.querySelector('button').onclick = function () { toastEl.hidden = true; fn(); };
    toastT = setTimeout(function () { toastEl.hidden = true; }, Math.max(label ? 8000 : 4000, msg.length * 90)); // câu dài thì để lâu hơn cho kịp đọc
  }
  function fail(e) { toast(e.message || 'Có lỗi, vui lòng thử lại.'); }

  function ytId(v) {
    var m = String(v || '').match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : '';
  }
  var vuaTai = {}; // link Google Drive -> ảnh trên máy này. Ảnh vừa gửi lên có khi vài giây sau Google mới hiện được
  function imgUrl(v) {
    if (vuaTai[v]) return vuaTai[v];
    if (DEMO && /^demo:/.test(v)) return DEMO.img(v);
    var m = String(v).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?id=)([\w-]{20,})/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1200';
    if (/^https?:\/\//i.test(v)) return v;
    return 'assets/img/' + v.replace(/\.webp$/, '') + '.webp';
  }
  function tokens(p) { return String(p.image || '').split(/[\s,]+/).filter(Boolean); }
  function coverOf(id, images) {
    var m = (MEDIA[id] || {}).main, a = images.filter(function (t) { return !ytId(t); });
    return m ? imgUrl(m[0]) : a.length ? imgUrl(a[0]) : '';
  }
  // Ảnh bìa video, thử theo cùng thứ tự với shop.js. YouTube trả ảnh xám 120x90 khi thiếu nên phải xem cả kích thước.
  var YT_ANH = ['oardefault', 'oar2', 'maxresdefault', 'hq720', 'hqdefault'], ytOk = {}; // ytOk: ảnh đã tìm được, để bản xem trước không dò lại mỗi lần gõ chữ
  function ytImg(v, k) { return '<img src="' + (ytOk[v] || (k >= 0 ? anhYt(v, k) : 'assets/img/' + v + '.webp')) + '" data-yt="' + v + '" data-f="' + (k >= 0 ? k + 1 : 0) + '" alt="">'; } // k: bỏ qua ảnh trên web, thử từ ảnh thứ k của YouTube
  function anhYt(v, k) { return 'https://i.ytimg.com/vi/' + v + '/' + YT_ANH[k] + '.jpg'; }
  function ytNext(e) {
    var im = e.target, f = +(im.dataset.f || 0);
    if (!im.dataset.yt || f > YT_ANH.length) return;
    if (e.type === 'load' && im.naturalWidth > 120) { ytOk[im.dataset.yt] = im.getAttribute('src'); return; }
    im.dataset.f = f + 1;
    im.src = f < YT_ANH.length ? anhYt(im.dataset.yt, f) : 'assets/logo-mark.png';
  }
  app.addEventListener('load', ytNext, true);
  app.addEventListener('error', ytNext, true);
  function thumb(p) {
    var t = tokens(p), c = coverOf(p.id, t), v = t.map(ytId).filter(Boolean)[0];
    return c ? '<img src="' + esc(c) + '" alt="" loading="lazy">' : v ? ytImg(v) : '<img alt="" src="assets/logo-mark.png">';
  }
  function priceText(p) { return !p.price ? 'Giá liên hệ' : (p.price === p.priceMax || !p.priceMax ? vnd(p.price) : vnd(p.price) + ' – ' + vnd(p.priceMax)) + (p.unit ? ' / ' + p.unit : ''); }
  // Trang riêng của từng sản phẩm. Đăng xong một lúc máy mới dựng trang (_src/nguon/tu_dong.py), nên hỏi lại danh sách khi mở trang quản lý và mỗi lần mở menu
  var TRANG = window.SP_TRANG || {};
  function hoiTrang() {
    if (!DEMO) fetch('assets/sp-trang.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (t) { TRANG = t; }).catch(function () {});
  }
  hoiTrang();
  function linkOf(p) { return new URL(TRANG[p.id] || 'sp.html?id=' + encodeURIComponent(p.id), location.href).href; } // giống productUrl trong shop.js

  /* ---------- máy chủ ---------- */
  var ghi = 0, dangGhi = 0, cuoi = Object.create(null); // số lệnh ghi đã gửi, số lệnh ghi chưa có trả lời, việc sau cùng của từng món
  function api(action, data) {
    var p = goi(action, data);
    if (action !== 'ds' && action !== 'docBai') { ghi++; dangGhi++; p.then(xong, function () { S.luc = 0; xong(); }); } // ghi hỏng thì không chắc máy chủ đã nhận hay chưa, phải hỏi lại
    return p;
  }
  function xong() { if (!--dangGhi && !S.luc) lamMoi(); }
  function lanLuot(k, viec) { // việc của cùng một món, một bài, một đơn làm lần lượt: bấm liền hai cái thì cái sau chờ cái trước xong, kẻo máy chủ làm ngược thứ tự
    ghi++; dangGhi++; // đếm từ lúc xếp hàng, kẻo lấy lại dữ liệu lúc còn việc chờ gửi
    var p = (cuoi[k] || Promise.resolve()).then(viec); cuoi[k] = p.catch(function () {}); p.then(xong, xong); return p;
  }
  function goi(action, data) {
    if (DEMO) return demoApi(action, data || {});
    var body = Object.assign({ action: action, token: get(K_TOKEN) }, data || {});
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }, function () { throw new Error('Không kết nối được. Kiểm tra mạng rồi thử lại.'); })
      .then(function (r) {
        if (r.auth) roiTrang();
        if (!r.ok) throw new Error(r.error || 'Có lỗi, vui lòng thử lại.');
        return r;
      });
  }
  function demoApi(a, d) {
    return new Promise(function (ok, no) {
      var db = DEMO.read(), p = db.products.filter(function (x) { return x.id === d.id; })[0], r = {};
      if (a === 'ds') r = copy(db);
      else if (a === 'luu') {
        var n = d.product, v = n.variants, g = [];
        v.forEach(function (x) { x.tiers.forEach(function (t) { g.push(t.price); }); });
        var o = Object.assign({}, n, { image: n.images.join(' '), price: g.length ? Math.min.apply(null, g) : n.basePrice, priceMax: g.length ? Math.max.apply(null, g) : n.basePrice, deleted: false });
        delete o.images;
        if (d.isNew) db.products.unshift(o); else db.products = db.products.map(function (x) { return x.id === o.id ? o : x; });
        r = { product: o };
      }
      else if (a === 'hien') p.show = d.value;
      else if (a === 'hetHang') p.soldOut = d.value;
      else if (a === 'xoa') { p.deleted = d.value; if (d.value) p.show = false; }
      else if (a === 'sapXep') db.products.sort(function (x, y) { return d.ids.indexOf(x.id) - d.ids.indexOf(y.id); });
      else if (a === 'don') db.orders.forEach(function (o) { if (o.id === d.id) o.status = d.status; });
      else if (/^(?:docBai|luuBai|hienBai|xoaBai)$/.test(a)) {
        var id = d.id || d.post.id, b = db.posts.filter(function (x) { return x.id === id; })[0];
        if (!b && a !== 'luuBai') { no(new Error('Không tìm thấy bài này trong Sheet.')); return; }
        if (a === 'luuBai') { if (!b) db.posts.unshift(b = { dang: 0 }); Object.assign(b, d.post, { capNhat: Date.now(), deleted: false }); }
        else if (a === 'hienBai') {
          if (d.value && !(b.tieuDe.length > 7 && b.nhom && b.tomTat.length > 49 && b.html && b.diaChi && (b.bia || b.video))) { no(new Error('Bài chưa viết đủ. Mở bài ra điền rồi đăng.')); return; }
          b.show = d.value;
        }
        else if (a === 'xoaBai') { b.deleted = d.value; b.show = false; }
        if (b.show && !b.dang) b.dang = Date.now();
        r = { post: copy(b) }; if (a !== 'docBai') delete r.post.html;
      }
      else if (a === 'video') {
        r = { video: { id: d.id, ten: d.ten, co: d.co, nhom: d.nhom, luc: d.co === null ? 0 : Date.now() } };
        db.videos = db.videos.filter(function (x) { return x.id !== d.id; }).concat(r.video);
      }
      try {
        if (a === 'anh') r = { url: DEMO.saveImg('data:' + d.type + ';base64,' + d.data) };
        else DEMO.write(db);
      } catch (e) { no(new Error('Bộ nhớ bản xem thử đã đầy. Bấm “Làm lại từ đầu” để thử tiếp.')); return; }
      setTimeout(function () { ok(r); }, 120);
    });
  }
  function nhan(r) { S.products = r.products; S.orders = r.orders; S.posts = r.posts; S.videos = r.videos; S.ready = true; badge(); }
  function load() { S.luc = Date.now(); return api('ds').then(nhan); }
  // Trang này hay được để mở sẵn cả ngày, trong lúc đó chủ web sửa ở máy khác. Quay lại trang, chuyển mục, hay gõ tiếp sau một lúc nghỉ thì lấy lại dữ liệu, kẻo xem giá cũ rồi lưu đè lên giá mới
  function lamMoi(tuoi) { // tuoi: dữ liệu cũ hơn chừng này mili giây thì mới hỏi lại. S.luc = 0: phải hỏi lại, càng sớm càng tốt
    if (document.hidden || !S.ready || Date.now() - S.luc < (tuoi || 6e4)) return;
    if (dangGhi) { S.luc = 0; return; } // chờ lưu xong, lúc đó xong() gọi lại
    var truoc = ghi; S.luc = Date.now();
    api('ds').then(function (r) {
      if (!S.ready) return;
      if (truoc !== ghi) { S.luc = 0; lamMoi(); return; } // vừa bấm gì đó trong lúc chờ: câu trả lời này đã cũ
      if ($('.row.drag,.menu-pop,select:focus')) { S.luc = 0; return; } // đang kéo, đang mở menu hay ô chọn: vẽ lại là mất
      nhan(r);
      if (E) soBan(); else if (location.hash === '#don-hang') viewOrders(); else if (document.getElementById('bv') || !$('.rows')) bai.lamMoi(); else if (!document.getElementById('vd')) { rows(); TINH_TRANG(app, esc); }
      vid.tai();
    }).catch(function (e) { if (location.hash === '#don-hang') fail(e); });
  }
  ['visibilitychange', 'focus'].forEach(function (n) { (n === 'focus' ? window : document).addEventListener(n, function () { lamMoi(); }); });
  function badge() {
    var n = S.orders.filter(function (o) { return o.status === 'Mới'; }).length, b = document.getElementById('ql-new');
    b.textContent = n; b.hidden = !n;
  }

  /* ---------- đăng nhập ---------- */
  function roiTrang() {
    if (get(K_TOKEN)) set(K_MAY, get(K_TOKEN));
    localStorage.removeItem(K_TOKEN); S.ready = false; viewLogin();
  }
  function viewLogin() {
    document.getElementById('ql-nav').hidden = document.getElementById('ql-out').hidden = true;
    app.innerHTML = '<form class="login"><h1>Vào trang quản lý</h1><p>Mã đăng nhập sẽ được gửi vào Telegram và email nhận đơn hàng của nông trại. Không cần nhớ mật khẩu.</p>' +
      '<button class="btn" type="submit">Gửi mã cho tôi</button><span class="err" role="alert"></span></form>';
    var f = $('.login'), sent = false, so = 6, may = get(K_MAY) || '';
    var yc = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); // mã gửi về chỉ dùng được ở đúng trang này
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = $('.btn', f), er = $('.err', f), t = b.textContent, code = sent ? $('.code', f).value.replace(/\D/g, '') : '';
      if (b.disabled) return;
      er.textContent = '';
      if (sent && code.length !== so) { er.textContent = 'Mã có ' + so + ' chữ số.'; return; }
      b.disabled = true; b.textContent = sent ? 'Đang vào…' : 'Đang gửi mã…';
      api(sent ? 'dangNhap' : 'xinMa', { yc: yc, may: may, code: code }).then(function (r) {
        if (sent) { set(K_TOKEN, r.token); start(); return; }
        sent = true; so = r.so || 6;
        f.innerHTML = '<h1>Nhập mã ' + so + ' số</h1><p>Mã đã gửi qua ' + esc(r.via.join(' và ')) + ', dùng được trong 10 phút.</p>' +
          '<label class="f">Mã đăng nhập<input class="in code" inputmode="numeric" autocomplete="one-time-code"></label>' +
          '<button class="btn" type="submit">Vào quản lý</button><span class="err" role="alert"></span><p><button type="button" class="linkbtn">Gửi lại mã</button></p>';
        $('.code', f).focus();
        $('.code', f).addEventListener('input', function () { // dán cả tin nhắn cũng nhận ra mã
          var m = this.value.match(new RegExp('(?:\\d ?){' + so + '}'));
          if (m) { this.value = m[0].replace(/\D/g, ''); f.requestSubmit(); }
        });
        $('.linkbtn', f).onclick = viewLogin;
      }).catch(function (x) { er.textContent = x.message; b.disabled = false; b.textContent = t; });
    });
  }

  /* ---------- danh sách sản phẩm ---------- */
  var FILTERS = [['all', 'Tất cả', function (p) { return !p.deleted; }], ['on', 'Đang hiện', function (p) { return p.show && !p.deleted; }],
    ['off', 'Đang ẩn', function (p) { return !p.show && !p.deleted; }], ['out', 'Hết hàng', function (p) { return p.soldOut && !p.deleted; }], ['del', 'Đã xóa', function (p) { return p.deleted; }]];

  function viewList() {
    app.innerHTML = '<section id="hoi"></section><div class="ql-head"><div><h1>Sản phẩm</h1><p id="sum"></p></div><a class="btn" href="#moi">Đăng sản phẩm mới</a></div>' +
      '<div id="dodang"></div><div class="ql-tools"><label class="sp-search"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" placeholder="Tìm theo tên, mã, danh mục" aria-label="Tìm sản phẩm" value="' + esc(S.q) + '"></label>' +
      '<div class="cats" role="group" aria-label="Lọc sản phẩm"></div></div><ul class="rows"></ul>';
    nhap.ve(document.getElementById('dodang'), 'Có bản đang soạn dở', 'name', 'Soạn tiếp', function (e) { return e.isNew ? 'moi' : 'sua=' + encodeURIComponent(e.id); });
    $('input[type=search]').addEventListener('input', function () { S.q = this.value; rows(); });
    $('.cats').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { S.filter = b.dataset.f; rows(); } });
    var ul = $('.rows');
    ul.addEventListener('click', onRow);
    ul.addEventListener('change', function (e) {
      if (e.target.type !== 'checkbox') return;
      var p = find(e.target.closest('.row').dataset.id), v = e.target.checked;
      flag(p, 'hien', 'show', v, v ? 'Đã hiện trên web.' : 'Đã ẩn khỏi web.');
    });
    dragSort(ul);
    rows(); TINH_TRANG(app, esc);
  }
  function rows() {
    var ul = $('.rows'); if (!ul) return;
    var live = S.products.filter(FILTERS[0][2]);
    document.getElementById('sum').textContent = live.length + ' sản phẩm, ' + live.filter(function (p) { return p.show; }).length + ' đang hiện trên web';
    $('.cats').innerHTML = FILTERS.map(function (f) {
      var n = S.products.filter(f[2]).length;
      return f[0] !== 'all' && !n && S.filter !== f[0] ? '' : '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (S.filter === f[0]) + '">' + f[1] + '<span>' + n + '</span></button>';
    }).join('');
    var words = plain(S.q).split(/\s+/).filter(Boolean), cur = FILTERS.filter(function (f) { return f[0] === S.filter; })[0];
    var list = S.products.filter(cur[2]).filter(function (p) { var t = plain(p.name + ' ' + p.id + ' ' + p.cat); return words.every(function (w) { return t.indexOf(w) >= 0; }); });
    var drag = S.filter === 'all' && !words.length && list.length > 1;
    ul.innerHTML = list.length ? list.map(function (p) {
      var bits = [p.cat ? esc(p.cat) : '', esc(p.id), p.soldOut ? '<i>Hết hàng</i>' : '', p.deleted ? '<i>Đã xóa</i>' : p.show ? '' : '<i>Đang ẩn</i>'].filter(Boolean).join(' · ');
      return '<li class="row' + (p.show ? '' : ' off') + (drag ? '' : ' nodrag') + '" data-id="' + esc(p.id) + '">' +
        (drag ? '<button type="button" class="grip" aria-label="Đổi vị trí ' + esc(p.name) + ', kéo hoặc dùng phím mũi tên"><svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="6" cy="3" r="1.6"/><circle cx="12" cy="3" r="1.6"/><circle cx="6" cy="9" r="1.6"/><circle cx="12" cy="9" r="1.6"/><circle cx="6" cy="15" r="1.6"/><circle cx="12" cy="15" r="1.6"/></svg></button>' : '') +
        thumb(p) + '<button type="button" class="row-t" data-a="sua"><b>' + esc(p.name) + '</b><span>' + esc(priceText(p)) + '</span><small>' + bits + '</small></button>' +
        '<div class="side">' + (p.deleted ? '<button type="button" class="linkbtn" data-a="phuc">Khôi phục</button>' :
          '<label class="sw"><input type="checkbox" role="switch"' + (p.show ? ' checked' : '') + ' aria-label="Hiện trên web"></label><button type="button" class="more-b" data-a="menu" aria-label="Thao tác khác" aria-haspopup="true">⋯</button>') + '</div></li>';
    }).join('') : '<li class="empty"><h2>' + (words.length ? 'Không tìm thấy sản phẩm' : S.filter === 'all' ? 'Chưa có sản phẩm nào' : 'Không có sản phẩm trong mục này') + '</h2><p>' +
      (words.length ? 'Thử gõ ngắn hơn hoặc xóa ô tìm kiếm.' : 'Bấm “Đăng sản phẩm mới”, chọn ảnh, điền tên và giá là xong.') + '</p></li>';
  }
  function dat(viec, p, v) { return lanLuot(p.id, function () { return api(viec, { id: p.id, value: v }); }); }
  function flag(p, act, key, v, msg, undoMsg) {
    p = find(p.id) || p; p[key] = v; rows();
    return dat(act, p, v).then(function () {
      toast(msg, 'Hoàn tác', function () { flag(p, act, key, !v, undoMsg || 'Đã hoàn tác.'); });
    }).catch(function (e) { p[key] = !v; rows(); fail(e); });
  }
  function closeMenu() { var m = document.querySelector('.menu-pop'); if (m) m.remove(); }
  document.addEventListener('click', function (e) { if (!e.target.closest('.menu-pop') && !e.target.closest('[data-a=menu]')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  function onRow(e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var li = b.closest('.row'), p = find(li.dataset.id), a = b.dataset.a;
    if (a === 'menu') {
      var had = $('.menu-pop', li); closeMenu(); if (had) return;
      hoiTrang();
      var m = document.createElement('div'); m.className = 'menu-pop' + (li.getBoundingClientRect().bottom > innerHeight - 330 && li.getBoundingClientRect().top > 400 ? ' up' : '');
      m.innerHTML = '<button type="button" data-a="sua">Sửa sản phẩm</button><button type="button" data-a="nhan">Nhân bản</button>' +
        '<button type="button" data-a="het">' + (p.soldOut ? 'Có hàng trở lại' : 'Báo hết hàng') + '</button>' +
        (p.show ? '<a href="' + esc(linkOf(p)) + '" target="_blank" rel="noopener">Xem trên web</a><button type="button" data-a="chia">Chia sẻ link</button>' : '') +
        '<button type="button" class="del" data-a="xoa">Xóa</button>';
      li.appendChild(m); m.firstChild.focus({ preventScroll: true }); return;
    }
    closeMenu();
    if (a === 'sua' && !p.deleted) location.hash = 'sua=' + encodeURIComponent(p.id);
    else if (a === 'nhan') {
      if (nhap.tim('')) { toast('Còn một sản phẩm mới đang soạn dở. Soạn tiếp hoặc bỏ bản đó rồi hãy nhân bản.'); return; }
      var c = copy(p); c.id = ''; c.name += ' (bản sao)'; c.show = false; S.clone = c; location.hash = 'moi';
    }
    else if (a === 'het') flag(p, 'hetHang', 'soldOut', !p.soldOut, p.soldOut ? 'Đã báo còn hàng.' : 'Đã báo hết hàng.');
    else if (a === 'chia') share(p);
    else if (a === 'xoa') {
      var was = p.show; p.show = false;
      p.deleted = true; rows();
      dat('xoa', p, true).then(function () {
        toast('Đã xóa “' + p.name + '”.', 'Hoàn tác', function () {
          p = find(p.id) || p; dat('xoa', p, false).then(function () { p.deleted = false; rows(); if (was) return dat('hien', p, true).then(function () { p.show = true; rows(); }); }).catch(fail);
        });
      }).catch(function (x) { p.deleted = false; p.show = was; rows(); fail(x); });
    }
    else if (a === 'phuc') dat('xoa', p, false).then(function () { p.deleted = false; rows(); toast('Đã khôi phục, đang ở trạng thái ẩn.'); }).catch(fail);
  }
  function share(p, luon) {
    if (!DEMO && !TRANG[p.id] && !luon) {
      toast('Trang riêng của sản phẩm này đang được tạo, thường xong trong khoảng 1 giờ sau khi đăng. Gửi link lúc này thì Zalo, Facebook chưa hiện ảnh và tên sản phẩm.', 'Vẫn gửi', function () { share(p, true); });
      return;
    }
    guiLink(p.name, p.name + ' – ' + priceText(p), linkOf(p));
  }
  function guiLink(ten, chu, u) {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { navigator.share({ title: ten, text: chu, url: u }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast('Đã chép link. Dán vào Zalo hoặc Facebook để gửi khách.'); }, function () { prompt('Link để gửi khách:', u); });
  }
  /* Kéo thả bằng chuột, ngón tay hoặc phím mũi tên */
  function dragSort(ul) {
    var row = null, before = '';
    function ids() { return $$('.row', ul).map(function (r) { return r.dataset.id; }); }
    function commit() {
      var a = ids(); if (a.join() === before) return;
      var old = S.products.slice();
      var all = a.concat(S.products.filter(function (p) { return a.indexOf(p.id) < 0; }).map(function (p) { return p.id; }));
      S.products.sort(function (x, y) { return all.indexOf(x.id) - all.indexOf(y.id); });
      lanLuot('sapXep', function () { return api('sapXep', { ids: all }); }).then(function () { toast('Đã lưu thứ tự mới.'); }).catch(function (e) { S.products = old; rows(); fail(e); });
    }
    ul.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('.grip'); if (!g) return;
      e.preventDefault(); row = g.closest('.row'); before = ids().join(); row.classList.add('drag'); ul.setPointerCapture(e.pointerId);
    });
    ul.addEventListener('pointermove', function (e) {
      if (!row) return;
      if (e.clientY < 110) scrollBy(0, -12); else if (e.clientY > innerHeight - 60) scrollBy(0, 12);
      var others = $$('.row', ul).filter(function (r) { return r !== row; });
      // danh sách một cột: so theo chiều dọc; lưới nhiều cột: so theo thứ tự đọc
      var luoi = getComputedStyle(ul).gridTemplateColumns.split(' ').length > 1;
      var next = others.filter(function (r) { var b = r.getBoundingClientRect(); return luoi ? e.clientY < b.top || (e.clientY < b.bottom && e.clientX < b.left + b.width / 2) : e.clientY < b.top + b.height / 2; })[0] || null;
      if (next !== row.nextElementSibling) ul.insertBefore(row, next);
    });
    function end() { if (!row) return; row.classList.remove('drag'); row = null; commit(); }
    ul.addEventListener('pointerup', end); ul.addEventListener('pointercancel', end);
    ul.addEventListener('keydown', function (e) {
      var g = e.target.closest('.grip'); if (!g || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault(); before = ids().join(); var r = g.closest('.row');
      if (e.key === 'ArrowUp' && r.previousElementSibling) ul.insertBefore(r, r.previousElementSibling);
      else if (e.key === 'ArrowDown' && r.nextElementSibling) ul.insertBefore(r.nextElementSibling, r);
      g.focus(); commit();
    });
  }

  /* ---------- soạn sản phẩm ---------- */
  function nextId() {
    var m = 0; S.products.forEach(function (p) { var x = /^SP(\d+)$/i.exec(p.id); if (x) m = Math.max(m, +x[1]); });
    return 'SP' + String(m + 1).padStart(2, '0');
  }
  function toEdit(p, isNew) {
    var vs = copy((p && p.variants) || []), im = p ? tokens(p) : [];
    return { isNew: isNew, id: isNew ? nextId() : p.id, name: p ? p.name : '', cat: p ? p.cat : '', unit: p ? p.unit : '', desc: p ? p.desc : '',
      photos: im.filter(function (t) { return !ytId(t); }), video: im.filter(ytId).join(' '), basePrice: p ? p.basePrice || (vs.length ? 0 : p.price) : 0,
      mode: vs.length > 1 ? 'var' : vs.length ? 'qty' : 'one', variants: vs.length ? vs : [{ name: '', tiers: [{ min: 1, price: 0 }] }],
      old: p ? p.old : 0, badge: p ? p.badge : '', soldOut: p ? p.soldOut : false, show: p ? p.show : true, goc: isNew ? '' : dau(p) };
  }
  function dau(p) { return JSON.stringify([p.name, p.cat, p.unit, p.desc, p.image, p.variants, p.basePrice, p.price, p.old, p.badge, p.soldOut]); } // để biết sản phẩm có bị sửa ở nơi khác trong lúc soạn không
  function soBan() { var p = !E.isNew && find(E.id), id = E.id; if (p && E.goc && E.goc !== dau(p)) nhap.cu(E, 'Sản phẩm này', function () { viewEdit(id); }); }
  function images() { return E.photos.concat(E.video.split(/[\s,]+/).filter(ytId)); }
  function keep() { E.touched = true; nhap.giu(E); nghi(); var s = $('.bar .state'); if (s) s.textContent = 'Bản đang soạn được giữ trên máy này'; }

  function viewEdit(id) {
    var isNew = id === null, draft = nhap.tim(isNew ? '' : id), src = isNew ? S.clone : find(id);
    S.clone = null;
    if (!isNew && !src) { location.hash = 'san-pham'; toast('Không tìm thấy sản phẩm này.'); return; }
    E = draft && !(isNew && src) ? draft : toEdit(src, isNew);
    if (isNew && find(E.id)) E.id = nextId();
    if (!isNew) E.show = src.show;
    if (E.cum === undefined) E.cum = (get(K_CUM) || {})[E.id] || '';
    var cats = ['Cây giống', 'Măng', 'Phân bón', 'Dụng cụ'];
    S.products.forEach(function (p) { if (p.cat && cats.indexOf(p.cat) < 0) cats.push(p.cat); });
    var units = DON_VI.concat(E.unit && DON_VI.indexOf(E.unit) < 0 ? [E.unit] : []);
    function picks(key, arr) { return '<div class="picks" data-k="' + key + '">' + arr.map(function (x) { return '<button type="button" class="pick" data-v="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>'; }
    app.innerHTML = '<div class="ed-head"><a class="back" href="#san-pham" aria-label="Quay lại danh sách">' + ARROW + '</a><h1>' + (isNew ? 'Đăng sản phẩm mới' : 'Sửa sản phẩm') + '</h1></div>' +
      '<form class="ed" novalidate><div class="ed-l">' +
      '<section class="box"><h2>Ảnh và video</h2>' + (MEDIA[E.id] && !isNew ? '<p class="note">Sản phẩm này có ảnh bìa, video và bài mô tả dài được soạn sẵn trên web. Ảnh thêm ở đây sẽ hiện sau ảnh bìa đó.</p>' : '') +
        '<div class="imgs"></div><span class="err" data-e="photos" role="alert"></span>' +
        '<label class="f" style="margin-top:1.1rem">Link video YouTube<input class="in" name="video" inputmode="url" placeholder="Dán link video nếu có" value="' + esc(E.video) + '"><span class="err" data-e="video"></span></label></section>' +
      '<section class="box"><h2>Thông tin</h2><label class="f">Tên sản phẩm<input class="in" name="name" maxlength="150" placeholder="Ví dụ: Cây giống tre Tứ Quý 45 ngày" value="' + esc(E.name) + '"><span class="err" data-e="name" role="alert"></span></label>' +
        '<div class="two"><div class="f"><label for="cat">Danh mục</label><input class="in" id="cat" name="cat" maxlength="40" placeholder="Chọn hoặc tự gõ" value="' + esc(E.cat) + '">' + picks('cat', cats) + '</div>' +
        '<div class="f"><label for="unit">Đơn vị bán</label><input class="in" id="unit" name="unit" maxlength="20" placeholder="Chọn hoặc tự gõ" value="' + esc(E.unit) + '">' + picks('unit', units) + '</div></div>' +
        '<div class="f"><label for="desc">Mô tả</label><textarea class="in" id="desc" name="desc" maxlength="5000" placeholder="Dòng đầu nên là câu giới thiệu ngắn, sẽ hiện ngay dưới tên sản phẩm.">' + esc(E.desc) + '</textarea><span class="err" data-e="desc" role="alert"></span><button type="button" class="plus" data-a="bullet">Thêm gạch đầu dòng</button></div></section>' +
      '<section class="box"><h2>Giá bán</h2><div class="seg" role="group" aria-label="Cách tính giá"><button type="button" data-m="one">Một giá</button><button type="button" data-m="qty">Giá theo số lượng</button><button type="button" data-m="var">Nhiều phân loại</button></div><div id="gia"></div>' +
        '<label class="f" style="margin-top:1.1rem">Giá gốc để gạch ngang<span class="money"><input class="in" name="old" inputmode="numeric" placeholder="Bỏ trống nếu không giảm giá" value="' + dots(E.old) + '"></span><span class="err" data-e="old" role="alert"></span></label></section>' +
      '<section class="box"><h2>Trạng thái</h2><div class="f">Nhãn nổi bật trên ảnh' + picks('badge', NHAN) + '</div>' +
        '<label class="sw"><input type="checkbox" role="switch" name="soldOut"' + (E.soldOut ? ' checked' : '') + '><span>Tạm hết hàng<small>Khách vẫn xem được nhưng không đặt được</small></span></label>' +
        '<details class="adv"><summary>Mã sản phẩm: ' + esc(E.id) + '</summary><label class="f">Mã sản phẩm<input class="in" name="id" maxlength="20" value="' + esc(E.id) + '"' + (isNew ? '' : ' readonly') + '><small>' + (isNew ? 'Web tự đặt mã. Chỉ đổi nếu nông trại có mã riêng.' : 'Mã không đổi được vì các đơn cũ và link đã gửi khách đang dùng mã này.') + '</small></label></details><span class="err" data-e="id" role="alert"></span></section>' +
      '<section class="box seo"></section>' +
      '<div class="bar"><button type="button" class="seo-nut"></button><span class="state">' + (E.touched ? 'Đã mở lại bản đang soạn dở' : '') + '</span>' +
        (E.show && !isNew ? '<button type="button" class="btn ghost dark" data-save="0">Lưu và ẩn</button><button type="submit" class="btn" data-save="1">Lưu thay đổi</button>'
          : '<button type="button" class="btn ghost dark" data-save="0">Lưu, chưa đăng</button><button type="submit" class="btn" data-save="1">Đăng lên web</button>') + '</div>' +
      '</div><aside class="pv"><h2>Khách sẽ thấy như thế này</h2><div id="pv"></div></aside></form>';
    bang = SEO_BANG({ hop: $('.seo'), nut: $('.seo-nut'), hoi: 'Khách gõ gì trên Google để tìm sản phẩm này?', cum: E.cum, lay: chamSeo, dat: datO, toi: toiO, giu: giuBan, bao: toast,
      sua: function (o, loi) { datO(o, SEO.suaChinhTa(E[o].trim(), loi)); } });
    drawImgs(); drawPrice(); paint(); if (E.touched) soBan();
    var f = $('form');
    f.addEventListener('input', function (e) {
      var n = e.target.name, v = e.target.value;
      if (e.target.dataset.money !== undefined || n === 'old') { var c = dots(v); if (c !== v) e.target.value = c; }
      if (n === 'old') E.old = num(v);
      else if (n === 'soldOut') E.soldOut = e.target.checked;
      else if (n === 'basePrice') E.basePrice = num(v);
      else if (n === 'tmin' || n === 'tprice') { var t = E.variants[+e.target.dataset.i].tiers[+e.target.dataset.j]; t[n === 'tmin' ? 'min' : 'price'] = num(v); }
      else if (n === 'vname') E.variants[+e.target.dataset.i].name = v;
      else if (n) E[n] = v; else return;
      var er = e.target.closest('.f'); er = er && er.querySelector('.err'); if (er) er.textContent = '';
      keep(); paint();
    });
    f.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('pick')) {
        var k = b.parentNode.dataset.k; E[k] = E[k] === b.dataset.v ? '' : b.dataset.v;
        if (f.elements[k]) f.elements[k].value = E[k];
      } else if (b.dataset.m) {
        E.mode = b.dataset.m;
        if (E.mode === 'var' && E.variants.length < 2) { if (!E.variants[0].name) E.variants[0].name = ''; E.variants.push({ name: '', tiers: [{ min: 1, price: 0 }] }); }
        if (E.mode === 'one' && !E.basePrice) E.basePrice = E.variants[0].tiers[0].price;
        if (E.mode === 'qty' && E.variants[0].tiers.length < 2) { var t0 = E.variants[0].tiers[0]; if (!t0.price) t0.price = E.basePrice; E.variants[0].tiers.push({ min: 0, price: 0 }); }
        drawPrice();
      } else if (b.dataset.a === 'bullet') {
        var ta = f.elements.desc, s = ta.selectionStart, pre = ta.value.slice(0, s), ins = (pre && !/\n$/.test(pre) ? '\n' : '') + '- ';
        ta.setRangeText(ins, s, s, 'end'); ta.focus(); E.desc = ta.value;
      } else if (b.dataset.a === 'addt') { var ts = E.variants[+b.dataset.i].tiers; ts.push({ min: 0, price: 0 }); drawPrice(); var mm = $$('[name=tmin][data-i="' + b.dataset.i + '"]'); mm[mm.length - 1].focus(); }
      else if (b.dataset.a === 'delt') { E.variants[+b.dataset.i].tiers.splice(+b.dataset.j, 1); drawPrice(); }
      else if (b.dataset.a === 'addv') { E.variants.push({ name: '', tiers: [{ min: 1, price: 0 }] }); drawPrice(); var vn = $$('[name=vname]'); vn[vn.length - 1].focus(); }
      else if (b.dataset.a === 'delv') { E.variants.splice(+b.dataset.i, 1); drawPrice(); }
      else if (b.dataset.im) {
        var i = +b.dataset.i, o = b.dataset.im;
        if (o === 'x') E.photos.splice(i, 1); else { var j = i + (o === 'l' ? -1 : 1), tmp = E.photos[i]; E.photos[i] = E.photos[j]; E.photos[j] = tmp; }
        drawImgs();
      } else if (b.dataset.save === '0') { save(false); return; }
      else return;
      keep(); paint();
    });
    f.addEventListener('submit', function (e) { e.preventDefault(); save(true); });
    var box = $('.imgs');
    box.addEventListener('change', function (e) { if (e.target.type === 'file') { upload(Array.from(e.target.files)); e.target.value = ''; } });
    ['load', 'error'].forEach(function (n) { box.addEventListener(n, function (e) { co[e.target.dataset.t] = { w: e.target.naturalWidth, h: e.target.naturalHeight }; bang.cham(); }, true); });
    ['dragover', 'dragleave', 'drop'].forEach(function (n) {
      box.addEventListener(n, function (e) { e.preventDefault(); box.classList.toggle('over', n === 'dragover'); if (n === 'drop') upload(Array.from(e.dataTransfer.files)); });
    });
    f.addEventListener('paste', function (e) { var fs = Array.from(e.clipboardData.files); if (fs.length) { e.preventDefault(); upload(fs); } });
  }

  var uploading = 0;
  function drawImgs() {
    var box = $('.imgs'); if (!box) return;
    var n = E.photos.length;
    box.classList.toggle('first', !n && !uploading);
    box.innerHTML = E.photos.map(function (t, i) {
      return '<div class="im"><img src="' + esc(imgUrl(t)) + '" data-t="' + esc(t) + '" alt="Ảnh ' + (i + 1) + '">' + (i === 0 && !(MEDIA[E.id] || {}).main ? '<span class="cover">Ảnh bìa</span>' : '') +
        '<button type="button" class="x" data-im="x" data-i="' + i + '" aria-label="Bỏ ảnh ' + (i + 1) + '">×</button><div class="mv">' +
        (i ? '<button type="button" data-im="l" data-i="' + i + '" aria-label="Đưa ảnh lên trước">‹</button>' : '<span></span>') +
        (i < n - 1 ? '<button type="button" data-im="r" data-i="' + i + '" aria-label="Đưa ảnh ra sau">›</button>' : '') + '</div></div>';
    }).join('') + new Array(uploading + 1).join('<div class="im up"></div>') +
      (n + uploading < 12 ? '<label class="add-im"><input type="file" accept="image/jpeg,image/png,image/webp" multiple><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>' + (n || uploading ? 'Thêm ảnh' : 'Chọn ảnh từ máy, chọn được nhiều ảnh') + '</span></label>' : '');
  }
  function shrink(file, max) { // thu nhỏ ngay trên máy để tải lên nhanh và khách xem mượt
    return createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (b) {
      var k = Math.min(1, (max || (DEMO ? 900 : 1400)) / Math.max(b.width, b.height)), c = document.createElement('canvas');
      c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', DEMO ? .72 : .84).split(',')[1];
    }, function () { throw new Error('Không đọc được ảnh “' + file.name + '”. Hãy dùng ảnh JPG, PNG hoặc WebP.'); });
  }
  function taiAnh(file, max) { // gửi ảnh lên, trả link
    return shrink(file, max).then(function (d) {
      return api('anh', { type: 'image/jpeg', data: d }).then(function (r) { if (!DEMO) vuaTai[r.url] = 'data:image/jpeg;base64,' + d; return r.url; });
    });
  }
  function upload(files) {
    var me = E, room = 12 - E.photos.length - uploading, list = files.filter(function (f) { return /^image\//.test(f.type); });
    if (list.length > room) toast('Mỗi sản phẩm tối đa 12 ảnh.');
    list = list.slice(0, Math.max(0, room)); if (!list.length) return;
    uploading += list.length; drawImgs();
    $('[data-e=photos]').textContent = '';
    // lần lượt từng ảnh để giữ đúng thứ tự đã chọn
    list.reduce(function (q, f) {
      return q.then(function () { return taiAnh(f); }).then(function (u) { me.photos.push(u); if (E === me) keep(); }).catch(fail)
        .then(function () { uploading--; if (E === me) { drawImgs(); paint(); } });
    }, Promise.resolve());
  }

  function drawPrice() {
    $$('.seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m === E.mode); });
    function tiers(v, i) {
      return '<div class="tiers">' + v.tiers.map(function (t, j) {
        return '<div class="tr"><label>Mua từ<input class="in" name="tmin" data-money data-i="' + i + '" data-j="' + j + '" inputmode="numeric" value="' + dots(t.min) + '" placeholder="10"></label>' +
          '<label>Giá mỗi ' + esc(E.unit || 'đơn vị') + '<span class="money"><input class="in" name="tprice" data-money data-i="' + i + '" data-j="' + j + '" inputmode="numeric" value="' + dots(t.price) + '" placeholder="0"></span></label>' +
          (v.tiers.length > 1 ? '<button type="button" class="xs" data-a="delt" data-i="' + i + '" data-j="' + j + '" aria-label="Bỏ mức giá này">×</button>' : '') + '</div>';
      }).join('') + '</div><button type="button" class="plus" data-a="addt" data-i="' + i + '">Thêm mức số lượng</button>';
    }
    $('#gia').innerHTML = (E.mode === 'one'
      ? '<label class="f">Giá bán<span class="money"><input class="in" name="basePrice" data-money inputmode="numeric" placeholder="Bỏ trống thì web ghi “Giá liên hệ”" value="' + dots(E.basePrice) + '"></span></label>'
      : E.mode === 'qty' ? '<p class="hint" style="margin:0 0 .8rem">Mua càng nhiều giá càng tốt. Mức đầu tiên là số lượng mua tối thiểu.</p>' + tiers(E.variants[0], 0)
      : '<p class="hint" style="margin:0 0 .8rem">Dùng khi một sản phẩm có nhiều loại, ví dụ bầu nhỏ và bầu lớn. Khách phải chọn loại trước khi đặt.</p>' + E.variants.map(function (v, i) {
        return '<div class="va"><div class="va-h"><label class="f">Tên phân loại<input class="in" name="vname" data-i="' + i + '" maxlength="60" value="' + esc(v.name) + '" placeholder="Ví dụ: Bầu nhỏ"></label>' +
          (E.variants.length > 2 ? '<button type="button" class="xs" data-a="delv" data-i="' + i + '" aria-label="Bỏ phân loại này">×</button>' : '') + '</div>' + tiers(v, i) + '</div>';
      }).join('') + '<button type="button" class="plus" data-a="addv">Thêm phân loại</button>') + '<span class="err" data-e="gia" role="alert"></span>';
  }
  function cleanVariants() {
    if (E.mode === 'one') return [];
    return (E.mode === 'qty' ? E.variants.slice(0, 1) : E.variants).map(function (v) {
      return { name: v.name.trim(), tiers: v.tiers.filter(function (t) { return t.price > 0; }).map(function (t) { return { min: Math.max(1, t.min), price: t.price }; }).sort(function (a, b) { return a.min - b.min; }) };
    });
  }
  function range() {
    var g = []; cleanVariants().forEach(function (v) { v.tiers.forEach(function (t) { g.push(t.price); }); });
    return E.mode === 'one' ? [E.basePrice, E.basePrice] : g.length ? [Math.min.apply(null, g), Math.max.apply(null, g)] : [0, 0];
  }
  function paint() {
    $$('.picks').forEach(function (w) { $$('.pick', w).forEach(function (b) { b.setAttribute('aria-pressed', E[w.dataset.k] === b.dataset.v); }); });
    var r = range(), c = coverOf(E.isNew ? '' : E.id, E.photos), yt = images().map(ytId).filter(Boolean)[0];
    var tag = E.soldOut ? '<span class="pbadge out">Hết hàng</span>' : E.badge ? '<span class="pbadge">' + esc(E.badge) + '</span>' : '';
    var line = E.desc.split('\n')[0];
    $('#pv').innerHTML = '<article class="pcard' + (E.soldOut ? ' is-out' : '') + '"><div class="pcard-img">' + (c ? '<img src="' + esc(c) + '" alt="">' : yt ? ytImg(yt) : '<div class="noimg">Chưa có ảnh</div>') + tag + '</div><div class="pcard-body"><h3>' + esc(E.name || 'Tên sản phẩm') + '</h3>' +
      '<p class="price">' + (r[0] ? vnd(r[0]) + (r[1] > r[0] ? ' – ' + vnd(r[1]) : '') + (E.unit ? ' <small>/ ' + esc(E.unit) + '</small>' : '') + (E.old > r[1] ? ' <s class="old">' + vnd(E.old) + '</s>' : '') : 'Giá liên hệ') + '</p>' + (line ? '<p class="desc">' + esc(line) + '</p>' : '') + '</div></article>';
    bang.cham();
  }

  /* Phần nối với bảng Chuẩn SEO */
  function chamSeo(bo) {
    var r = range(), ten = E.name.trim(), mo = E.desc.trim(), san = !!MEDIA[E.id] && !E.isNew;
    return {
      trong: !ten && !mo,
      ket: SEO.sanPham({ name: ten, desc: mo, cat: E.cat, unit: E.unit, gia: r[0], loai: E.mode === 'var' ? E.variants.map(function (v) { return v.name; }) : [], video: images().some(ytId), soanSan: san, cum: E.cum, bo: bo,
        anh: E.photos.map(function (t) { return co[t] || {}; }), khac: S.products.filter(function (p) { return !p.deleted && (E.isNew || p.id !== E.id); }) }),
      // cùng quy tắc với trang riêng của sản phẩm (_src/seo-chung.js)
      xem: san ? null : { ten: SEO.catTieuDe(SEO_CHUNG.tieuDe(ten || 'Tên sản phẩm')), duong: 'https://nongtraihanhphuc.com › ' + (TRANG[E.id] || SEO_CHUNG.diaChi(ten, E.id, Object.keys(TRANG).map(function (k) { return TRANG[k].replace('.html', ''); }))).replace('.html', ''),
        mo: SEO_CHUNG.moTa(ten || 'Tên sản phẩm', mo, r[0] ? dots(r[0]) + (r[1] > r[0] ? '–' + dots(r[1]) : '') + 'đ' : '', E.unit), gia: r[0] ? 'Giá ' + (r[1] > r[0] ? 'từ ' : '') + vnd(r[0]) + ' · ' + (E.soldOut ? 'Hết hàng' : 'Còn hàng') : '' },
      ghi: san ? 'Trang của sản phẩm này có tiêu đề và bài giới thiệu được viết riêng cho Google, không lấy từ ô Tên và Mô tả. Bảng này chấm phần chữ và ảnh ở khung soạn.' : '',
      trang: !DEMO && !E.isNew && E.show ? linkOf(E) : ''
    };
  }
  function datO(o, v) { E[o] = v; $('form').elements[o].value = v; $('[data-e=' + o + ']').textContent = ''; keep(); paint(); }
  function giuBan() { var me = E, n = E.name, d = E.desc; return function () { if (E === me) { datO('name', n); datO('desc', d); } }; }
  function toiO(o, loi) { if (loi) E[o] = SEO.nfc(E[o]); boiO($('form').elements[o] || $(o === 'photos' ? '.imgs input' : '#gia input'), loi); }
  function boiO(i, loi) { // đưa tới ô cần sửa; có loi thì bôi sẵn đúng chữ đó
    var y = 0;
    if (loi) {
      var t = SEO.nfc(i.value), dau = t.length - t.trimStart().length;
      i.value = t.slice(0, dau + loi.tu); y = i.scrollHeight; // chữ đó nằm thấp chừng nào trong ô: mô tả dài cao hơn cả màn hình
      i.value = t; i.setSelectionRange(dau + loi.tu, dau + loi.den);
    }
    i.focus({ preventScroll: true }); i.scrollTop = y - i.clientHeight / 2;
    scrollTo({ top: scrollY + i.getBoundingClientRect().top + Math.min(y, i.clientHeight) - innerHeight / 2 });
  }

  function check() {
    var er = {}, vs = cleanVariants(), r = range();
    if (E.name.trim().length < 2) er.name = 'Nhập tên sản phẩm.';
    var trong = SEO.conTrong(E.desc)[0];
    if (trong) er.desc = 'Thay ' + trong.sai + ' bằng thông tin thật, hoặc xóa đi.'; // mẫu câu chưa điền, không để lọt lên web
    if (E.video.trim() && E.video.trim().split(/[\s,]+/).some(function (x) { return !ytId(x); })) er.video = 'Link này không phải link video YouTube.';
    if (E.mode !== 'one') {
      if (vs.some(function (v) { return !v.tiers.length; })) er.gia = E.mode === 'var' ? 'Mỗi phân loại cần ít nhất một mức giá.' : 'Nhập ít nhất một mức giá.';
      else if (vs.some(function (v) { return v.tiers.some(function (t, i) { return i && t.min === v.tiers[i - 1].min; }); })) er.gia = 'Có hai mức cùng số lượng. Sửa lại cho khác nhau.';
      else if (E.mode === 'var' && vs.some(function (v) { return !v.name; })) er.gia = 'Đặt tên cho từng phân loại.';
      else if (E.mode === 'var' && vs.some(function (v, i) { return vs.some(function (w, j) { return j < i && w.name === v.name; }); })) er.gia = 'Tên các phân loại phải khác nhau.';
    }
    if (E.old && E.old <= r[1]) er.old = 'Giá gốc phải cao hơn giá bán' + (r[1] ? ' (' + vnd(r[1]) + ')' : '') + '.';
    if (E.isNew && !/^[A-Za-z][\w-]{1,19}$/.test(E.id.trim())) er.id = 'Mã bắt đầu bằng chữ, chỉ gồm chữ không dấu và số.';
    else if (E.isNew && find(E.id.trim())) er.id = 'Mã này đã dùng cho sản phẩm khác.';
    return er;
  }
  function save(show) {
    if (uploading) { toast('Ảnh đang tải lên, chờ một chút rồi bấm lại.'); return; }
    var er = check(), first = null;
    if (show && !images().length && !(MEDIA[E.id] || {}).main) er.photos = 'Thêm ít nhất 1 ảnh trước khi đăng.';
    $$('[data-e]').forEach(function (s) { s.textContent = er[s.dataset.e] || ''; if (er[s.dataset.e] && !first) first = s; });
    if (first) { (first.closest('.f') || first).scrollIntoView({ block: 'center' }); return; }
    var me = E, btn = $('[data-save="' + (show ? 1 : 0) + '"]'), txt = btn.textContent;
    if (show && E.isNew && !E.nhac && bang.con()) { E.nhac = true; keep(); bang.nhac(txt); return; } // món mới còn mục chưa chuẩn: nhắc đúng một lần, không chặn
    $$('[data-save]').forEach(function (b) { b.disabled = true; }); btn.textContent = 'Đang lưu…';
    var p = { id: E.id.trim(), name: SEO.nfc(E.name).trim(), cat: E.cat.trim(), unit: E.unit.trim(), desc: SEO.nfc(E.desc).trim(), images: images(), basePrice: E.mode === 'one' ? E.basePrice : 0,
      variants: cleanVariants(), old: E.old, badge: E.badge, soldOut: E.soldOut, show: show };
    lanLuot(p.id, function () { return api('luu', { product: p, isNew: me.isNew }); }).then(function (r) {
      if (me.isNew) S.products.unshift(r.product); else S.products = S.products.map(function (x) { return x.id === r.product.id ? r.product : x; });
      var cum = get(K_CUM) || {}; cum[p.id] = me.cum || undefined; set(K_CUM, cum);
      nhap.bo(me); if (E === me) { E = null; S.filter = 'all'; S.q = ''; location.hash = 'san-pham'; }
      toast(show ? (me.isNew ? 'Đã đăng lên web.' : 'Đã lưu, web đã cập nhật.') : 'Đã lưu, chưa hiện trên web.', show ? 'Chia sẻ' : '', function () { share(r.product); });
    }).catch(function (x) { fail(x); $$('[data-save]').forEach(function (b) { b.disabled = false; }); btn.textContent = txt; });
  }

  /* ---------- đơn hàng ---------- */
  function viewOrders() {
    var list = S.orders.filter(function (o) { return !S.ofilter || o.status === S.ofilter; });
    app.innerHTML = '<div class="ql-head"><div><h1>Đơn hàng</h1><p>' + (S.orders.length ? '200 đơn gần nhất, đơn mới ở trên cùng' : '') + '</p></div></div><div class="cats" role="group" aria-label="Lọc đơn hàng">' + [''].concat(TT).map(function (t) {
      return '<button type="button" data-t="' + t + '" aria-pressed="' + (S.ofilter === t) + '">' + (t || 'Tất cả') + '<span>' + S.orders.filter(function (o) { return !t || o.status === t; }).length + '</span></button>'; }).join('') + '</div><ul class="rows">' +
      (list.length ? list.map(function (o) {
        var tel = o.phone.replace(/[^\d+]/g, '');
        return '<li class="od" data-id="' + esc(o.id) + '" data-s="' + esc(o.status) + '"><div class="od-top"><div><b>' + esc(o.name) + '</b><small>' + esc(o.id) + (o.time ? ' · ' + new Date(o.time).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '') + '</small></div><span class="sum">' + (o.total ? vnd(o.total) : 'Giá liên hệ') + '</span></div>' +
          '<p class="addr">' + esc(o.address) + '</p><pre>' + esc(o.items) + (o.note ? '\n\nGhi chú: ' + esc(o.note) : '') + '</pre>' +
          '<div class="od-act"><a class="btn" href="tel:' + esc(tel) + '">Gọi ' + esc(o.phone) + '</a><a class="btn btn-zalo" href="https://zalo.me/' + esc(tel.replace(/^\+?84/, '0')) + '" target="_blank" rel="noopener">Nhắn Zalo</a>' +
          '<select class="in" aria-label="Trạng thái đơn">' + (TT.indexOf(o.status) < 0 ? [o.status] : []).concat(TT).map(function (t) { return '<option' + (t === o.status ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div></li>';
      }).join('') : '<li class="empty"><h2>Chưa có đơn nào</h2><p>Khi khách đặt hàng trên web, đơn sẽ hiện ở đây.</p></li>') + '</ul>';
    $('.cats').onclick = function (e) { var b = e.target.closest('button'); if (b) { S.ofilter = b.dataset.t; viewOrders(); } };
    $('.rows').onchange = function (e) {
      var id = e.target.closest('.od').dataset.id, o = S.orders.filter(function (x) { return x.id === id; })[0], old = o.status;
      o.status = e.target.value; badge(); viewOrders();
      var moi = o.status; lanLuot(id, function () { return api('don', { id: id, status: moi }); }).then(function () { toast('Đơn ' + id + ': ' + moi + '.'); }).catch(function (x) { o.status = old; badge(); viewOrders(); fail(x); });
    };
  }

  /* ---------- điều hướng ---------- */
  var goLuc = Date.now();
  function nghi() { var t = Date.now(); if (t - goLuc > 6e4) lamMoi(); goLuc = t; } // gọi mỗi lần gõ: nghỉ tay hơn một phút rồi gõ tiếp thì xem có bản mới không
  var nhap = BAN_NHAP({ $: $, esc: esc, get: get, set: set, toast: toast }, K_DRAFT);
  var bai = BAI_VIET({ S: S, app: app, $: $, esc: esc, get: get, set: set, plain: plain, api: api, lanLuot: lanLuot, toast: toast, nghi: nghi, fail: fail, imgUrl: imgUrl, ytId: ytId, ytImg: ytImg, taiAnh: taiAnh, boiO: boiO, closeMenu: closeMenu, guiLink: guiLink, DEMO: DEMO,
    trangCua: function (id) { return TRANG[id]; } });
  var vid = VIDEO({ S: S, app: app, $: $, esc: esc, plain: plain, api: function (viec, d) { return lanLuot('video', function () { return api(viec, d); }); }, toast: toast, fail: fail, ytImg: ytImg, closeMenu: closeMenu, DEMO: DEMO }); // trả lời liền mấy chục video thì gửi lần lượt: gửi cùng lúc thì máy chủ báo bận
  function route() {
    if (!S.ready) return;
    closeMenu();
    var h = location.hash.slice(1), od = h === 'don-hang', bv = !!S.posts && /^(?:bai-viet|viet-bai|sua-bai=)/.test(h), vd = !!S.videos && /^video(?:-cu)?$/.test(h);
    var nav = document.getElementById('ql-nav'); nav.hidden = false; nav.children[1].hidden = !S.posts; nav.children[2].hidden = !S.videos; // máy chủ bản cũ chưa có phần bài viết, phần video
    document.getElementById('ql-out').hidden = !!DEMO;
    [!od && !bv && !vd, bv, vd, od].forEach(function (on, i) { if (on) nav.children[i].setAttribute('aria-current', 'page'); else nav.children[i].removeAttribute('aria-current'); });
    if (h === 'moi') viewEdit(null);
    else if (h.indexOf('sua=') === 0) viewEdit(decodeURIComponent(h.slice(4)));
    else {
      E = null;
      if (bv) { if (h === 'bai-viet') bai.ds(); else bai.mo(h === 'viet-bai' ? null : decodeURIComponent(h.slice(8))); }
      else if (vd) vid.ds(h === 'video-cu' && 'cu');
      else if (od) viewOrders(); else { viewList(); vid.ve(); }
    }
    vid.tai(); // có video mới đang chờ trả lời thì hỏi
    lamMoi(od && 5e3); // vào mục Đơn hàng thì luôn lấy đơn mới nhất
    scrollTo({ top: 0, behavior: 'instant' });
  }
  function start() {
    app.innerHTML = '<p class="ql-load">Đang tải sản phẩm và đơn hàng…</p>';
    load().then(route).catch(function (e) {
      if (!DEMO && !get(K_TOKEN)) return; // đã chuyển sang màn hình đăng nhập
      app.innerHTML = '<div class="empty"><h2>Chưa tải được dữ liệu</h2><p>' + esc(e.message) + '</p><button type="button" class="btn">Thử lại</button></div>'; $('.btn').onclick = start;
    });
  }
  window.addEventListener('hashchange', route);
  document.getElementById('ql-out').onclick = function (e) {
    var b = e.target.closest('button'), khac = !!b && b.dataset.a === 'khac';
    if (b) api('dangXuat', { mayKhac: khac }).then(function () { if (khac) toast('Đã đăng xuất các máy khác. Máy này vẫn dùng tiếp.'); else roiTrang(); }).catch(fail);
  };
  if (DEMO) {
    document.getElementById('ql-demo').hidden = false;
    document.getElementById('ql-reset').onclick = function () { DEMO.reset(); localStorage.removeItem(K_DRAFT); localStorage.removeItem('nthp_ql_nhap_bai'); location.hash = 'san-pham'; start(); };
    start();
  } else if (!API) app.innerHTML = '<div class="empty"><h2>Trang quản lý chưa được bật</h2><p>Phần kết nối với Google Sheets chưa cài xong.</p></div>';
  else if (get(K_TOKEN)) start(); else viewLogin();
})();
