/* Cửa hàng online – Nông Trại Hạnh Phúc
 * Sản phẩm lấy từ Google Sheets (qua Google Apps Script), giỏ hàng lưu trên máy khách,
 * đơn hàng gửi về Apps Script để ghi vào Sheets + báo email/Telegram cho chủ vườn.
 * Dùng chung cho 2 trang: dat-hang.html (#shop) và san-pham.html (#product).
 *
 * Giá kiểu Shopee: mỗi sản phẩm có thể có nhiều PHÂN LOẠI (variants), mỗi loại có
 * giá theo SỐ LƯỢNG (tiers: mua từ X thì đơn giá Y). Chưa chọn thì hiện khoảng giá
 * thấp nhất – cao nhất; chọn loại / số lượng thì hiện giá chính xác. */
(function () {
  var API = (window.SHOP_API || '').trim();
  var API_SP = (window.SHOP_ADMIN_API || '').trim(); // danh sách sản phẩm có thêm danh mục, giá gốc, hết hàng, nhãn
  var DEMO = window.SHOP_DEMO ? window.DEMO : null;  // bản xem thử: dữ liệu trong trình duyệt, không gọi Google
  var KEY_CART = 'nthp_cart_v1', KEY_SP = 'nthp_sp_v1', SEP = '||';
  var IMG_BASE = 'assets/img/', DEFAULT_IMG = 'cA5FNYY5RhE';

  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function vnd(n) { return Math.round(n).toLocaleString('vi-VN') + '\u00a0đ'; }
  function unitHtml(p) { return p.unit ? ' <small>/ ' + esc(p.unit) + '</small>' : ''; }

  /* ---------- Giá ---------- */
  function variantsOf(p) { return (p && p.variants && p.variants.length) ? p.variants : []; }
  // Có cần khách chọn phân loại không (nhiều loại, hoặc 1 loại có tên)
  function hasChoice(p) { return variantsOf(p).length > 1; }
  // Số lượng mua tối thiểu = mức "Mua từ" nhỏ nhất (ví dụ bảng giá bắt đầu từ 5 cây)
  function minQty(p, vname) {
    var vs = variantsOf(p); if (!vs.length) return 1;
    var v = findVariant(p, vname), list = v ? [v] : vs;
    return Math.max(1, Math.min.apply(null, list.map(function (x) { return x.tiers.length ? x.tiers[0].min : 1; })));
  }
  function minNote(p, vname) { var m = minQty(p, vname); return m > 1 ? 'Mua tối thiểu ' + m + (p.unit ? ' ' + p.unit : '') : ''; }
  function findVariant(p, name) {
    var vs = variantsOf(p), f = null;
    vs.forEach(function (v) { if (v.name === name) f = v; });
    if (!f && vs.length === 1) f = vs[0];
    return f;
  }
  function tierPrice(tiers, q) {
    var g = tiers.length ? tiers[0].price : 0;
    tiers.forEach(function (t) { if (q >= t.min) g = t.price; });
    return g;
  }
  // Đơn giá chính xác; 0 = chưa xác định (chưa chọn loại) hoặc giá liên hệ
  function unitPrice(p, vname, q) {
    if (!variantsOf(p).length) return p.price || 0;
    var v = findVariant(p, vname);
    return v ? tierPrice(v.tiers, q || 1) : 0;
  }
  function minMax(p) {
    var a = [];
    variantsOf(p).forEach(function (v) { v.tiers.forEach(function (t) { a.push(t.price); }); });
    if (!a.length) return [p.price || 0, p.priceMax || p.price || 0];
    return [Math.min.apply(null, a), Math.max.apply(null, a)];
  }
  function rangeText(p) {
    var m = minMax(p);
    if (!m[0]) return 'Giá liên hệ';
    return m[0] === m[1] ? vnd(m[0]) : vnd(m[0]) + ' – ' + vnd(m[1]);
  }
  function oldHtml(p) { return p.old > minMax(p)[1] && minMax(p)[0] ? ' <s class="old">' + vnd(p.old) + '</s>' : ''; }
  function rangeHtml(p) { var t = rangeText(p); return t === 'Giá liên hệ' ? t : t + unitHtml(p) + oldHtml(p); }
  function badgeHtml(p) { return p.soldOut ? '<span class="pbadge out">Hết hàng</span>' : p.badge ? '<span class="pbadge">' + esc(p.badge) + '</span>' : ''; }

  /* ---------- Ảnh, mô tả ---------- */
  // "Link ảnh" trong Sheets: 1 hoặc nhiều ảnh, cách nhau bằng dấu cách / xuống dòng / dấu phẩy.
  function imgUrl(v) {
    v = (v || '').trim();
    if (DEMO && /^demo:/.test(v)) return DEMO.img(v);
    var m = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?id=)([\w-]{20,})/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1200';
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[\w.-]+$/.test(v)) return IMG_BASE + v.replace(/\.webp$/, '') + '.webp';
    return IMG_BASE + DEFAULT_IMG + '.webp';
  }
  // Link YouTube (watch, youtu.be, shorts, embed) hoặc mã video -> mã video; không phải thì ''
  function ytId(v) {
    var m = String(v || '').match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : '';
  }
  function linkTokens(p) { return String(p.image || '').split(/[\s,]+/).filter(Boolean); }
  // Ảnh của sản phẩm (bỏ qua link video)
  // Ảnh đại diện soạn sẵn (SP_ANH_CHINH trong content.py) luôn đứng đầu: thẻ sản phẩm, giỏ hàng dùng ảnh này.
  function mainImg(p) { var m = ((window.SP_MEDIA || {})[p.id] || {}).main; return m ? { src: imgUrl(m[0]), alt: m[1] || p.name } : null; }
  function imgList(p) {
    var a = linkTokens(p).filter(function (t) { return !ytId(t); }).map(imgUrl), m = mainImg(p);
    if (m) a = [m.src].concat(a.filter(function (x) { return x !== m.src; }));
    return a.length ? a : [IMG_BASE + DEFAULT_IMG + '.webp'];
  }
  /* Thư viện kiểu Shopee: VIDEO đứng đầu, sau đó các ảnh.
   * - Video: link YouTube dán trong cột "Link ảnh" của Sheet; không có thì dùng video soạn sẵn (window.SP_MEDIA).
   * - Ảnh: ảnh trong Sheet trước, sau đó ảnh soạn sẵn cho sản phẩm (bỏ trùng). */
  function mediaList(p) {
    var def = (window.SP_MEDIA || {})[p.id] || {}, out = [], seen = {};
    var vids = linkTokens(p).map(ytId).filter(Boolean);
    var alts = {};
    (def.videos || []).forEach(function (x) { alts[x[0]] = x[1]; });
    if (!vids.length) vids = (def.videos || []).map(function (x) { return x[0]; });
    vids.forEach(function (v) {
      if (seen[v]) return; seen[v] = 1;
      out.push({ type: 'video', id: v, alt: alts[v] || ('Video ' + p.name) });
    });
    var imgs = linkTokens(p).filter(function (t) { return !ytId(t); }).map(function (t) { return { src: imgUrl(t), alt: p.name }; });
    var m = mainImg(p); if (m) imgs.unshift(m);
    (def.images || []).forEach(function (x) { imgs.push({ src: imgUrl(x[0]), alt: x[1] || p.name }); });
    imgs.forEach(function (x) { if (!seen[x.src]) { seen[x.src] = 1; out.push({ type: 'img', src: x.src, alt: x.alt }); } });
    if (!out.length) out.push({ type: 'img', src: IMG_BASE + DEFAULT_IMG + '.webp', alt: p.name });
    return out;
  }
  // Ảnh bìa video: ưu tiên ảnh có sẵn trên web (assets/img/<mã>.webp), lỗi thì lấy ảnh của YouTube
  function posterAttrs(v) { return 'src="' + IMG_BASE + v + '.webp" data-yt="' + v + '"'; }
  function posterHtml(v, alt, lazy) {
    return '<img ' + posterAttrs(v) + ' alt="' + esc(alt) + '"' + (lazy ? ' loading="lazy"' : '') + ' draggable="false">';
  }
  /* Không có ảnh trên web: lần lượt thử ảnh của YouTube, cuối cùng là ảnh mặc định của web. Ô ảnh hình vuông phải nét và kín khung, nên:
   * - oardefault, oar2: ảnh dọc 1080x1920 của Shorts. Nhiều Shorts không có oardefault nhưng có oar2.
   * - maxresdefault, hq720: ảnh ngang 1280x720 của video thường, cắt giữa vẫn nét.
   * - hqdefault chỉ là đường cùng: ảnh nhỏ, có dải đen; với Shorts còn bị mờ hai bên.
   * Lưu ý: YouTube KHÔNG báo lỗi khi thiếu ảnh mà trả về ảnh xám 120x90 (có hình nút play) -> phải kiểm tra kích thước ảnh.
   * Trang quản lý (quan-ly.js) thử theo cùng thứ tự này để bản xem trước giống web. */
  var YT_ANH = ['oardefault', 'oar2', 'maxresdefault', 'hq720', 'hqdefault'];
  function ytFallback(root) {
    root.querySelectorAll('img[data-yt]').forEach(function (im) {
      if (im.dataset.f) return; // đã gắn rồi, gắn lần nữa sẽ bỏ cách ảnh
      im.dataset.f = 0;
      function next() {
        var f = +im.dataset.f;
        im.dataset.f = f + 1;
        if (f < YT_ANH.length) im.src = 'https://i.ytimg.com/vi/' + im.getAttribute('data-yt') + '/' + YT_ANH[f] + '.jpg';
        else if (f === YT_ANH.length) im.src = IMG_BASE + DEFAULT_IMG + '.webp';
      }
      im.addEventListener('error', next);
      im.addEventListener('load', function () { if (/ytimg\.com/.test(im.src) && im.naturalWidth <= 120) next(); });
      if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) next(); // đã lỗi trước khi gắn sự kiện
    });
  }

  function galleryHtml(items) {
    var n = items.length;
    var slides = items.map(function (m, i) {
      var lazy = i > 1;
      if (m.type === 'video') {
        return '<div class="pg-slide is-video" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + n + '">' +
          '<button type="button" class="pg-play" data-vid="' + esc(m.id) + '" aria-label="Phát video">' + posterHtml(m.id, m.alt, lazy) +
          '<span class="play big" aria-hidden="true">▶</span><span class="pg-vtag">▶ Video</span></button></div>';
      }
      return '<div class="pg-slide" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + n + '">' +
        '<img data-fb' + (i === 0 ? ' id="pd-img"' : '') + ' src="' + esc(m.src) + '" alt="' + esc(m.alt) + '"' + (lazy ? ' loading="lazy"' : '') + ' draggable="false"></div>';
    }).join('');
    var thumbs = n > 1 ? '<div class="pd-thumbs">' + items.map(function (m, i) {
      var inner = m.type === 'video'
        ? posterHtml(m.id, '', true) + '<span class="pg-tplay" aria-hidden="true">▶</span>'
        : '<img data-fb loading="lazy" src="' + esc(m.src) + '" alt="" draggable="false">';
      return '<button type="button" class="' + (i ? '' : 'on') + '" data-i="' + i + '" aria-label="' + (m.type === 'video' ? 'Video' : 'Ảnh ' + (i + 1)) + '">' + inner + '</button>';
    }).join('') + '</div>' : '';
    var dots = n > 1 ? '<div class="pg-dots" aria-hidden="true">' + items.map(function (m, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('') + '</div>' : '';
    return '<div class="pg-stage' + (n > 1 ? '' : ' single') + '" aria-roledescription="carousel" aria-label="Hình ảnh và video sản phẩm">' +
        '<div class="pg-track" tabindex="0">' + slides + '</div>' +
        (n > 1 ? '<button type="button" class="pg-nav prev" aria-label="Ảnh trước">‹</button><button type="button" class="pg-nav next" aria-label="Ảnh sau">›</button>' +
          '<span class="pg-count" aria-live="polite"><b>1</b>/' + n + '</span>' : '') +
        '<button type="button" class="pg-close" aria-label="Đóng">✕</button>' +
      '</div>' + dots + thumbs;
  }

  // Vuốt ngang (cảm ứng: cuộn gốc của trình duyệt + scroll-snap; chuột: kéo), mũi tên, chấm, ảnh nhỏ, phóng to toàn màn hình.
  function setupGallery(root) {
    var stage = root.querySelector('.pg-stage'), track = root.querySelector('.pg-track');
    if (!stage || !track) return;
    var slides = track.children, n = slides.length, cur = 0, raf = 0, hovering = false, mx = -1, my = -1;
    var count = stage.querySelector('.pg-count b'), dots = root.querySelectorAll('.pg-dots i'), thumbs = root.querySelectorAll('.pd-thumbs button');
    var thumbBox = root.querySelector('.pd-thumbs');
    ytFallback(root);

    function stopVideo(sl) {
      var f = sl && sl.querySelector('iframe');
      if (!f) return;
      var v = sl.getAttribute('data-vid');
      sl.innerHTML = '<button type="button" class="pg-play" data-vid="' + v + '" aria-label="Phát video">' + posterHtml(v, sl.getAttribute('data-alt') || '', false) +
        '<span class="play big" aria-hidden="true">▶</span><span class="pg-vtag">▶ Video</span></button>';
      ytFallback(sl);
    }
    function mark(i) {
      if (i === cur) return;
      stopVideo(slides[cur]);
      cur = i;
      if (count) count.textContent = i + 1;
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      thumbs.forEach(function (b, k) { b.classList.toggle('on', k === i); });
      showThumb(i);
      stage.classList.toggle('at-start', i === 0);
      stage.classList.toggle('at-end', i === n - 1);
    }
    function showThumb(i) { // chỉ cuộn dải ảnh nhỏ, không cuộn cả trang; đang rê chuột trên dải thì đứng yên để khách bấm trúng
      var b = thumbs[i];
      if (!b || !thumbBox || hovering) return;
      var l = b.offsetLeft, w = thumbBox.clientWidth;
      if (l < thumbBox.scrollLeft || l + b.offsetWidth > thumbBox.scrollLeft + w) thumbBox.scrollTo({ left: l - (w - b.offsetWidth) / 2, behavior: 'smooth' });
    }
    function go(i, instant) {
      i = Math.max(0, Math.min(n - 1, i));
      track.scrollTo({ left: i * track.clientWidth, behavior: instant ? 'auto' : 'smooth' });
      mark(i);
    }
    stage.classList.add('at-start'); if (n < 2) stage.classList.add('at-end');
    track.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; if (!drag) mark(Math.round(track.scrollLeft / Math.max(1, track.clientWidth))); });
    }, { passive: true });
    stage.querySelector('.pg-nav.prev') && stage.querySelector('.pg-nav.prev').addEventListener('click', function () { go(cur - 1); });
    stage.querySelector('.pg-nav.next') && stage.querySelector('.pg-nav.next').addEventListener('click', function () { go(cur + 1); });
    thumbs.forEach(function (b) {
      b.addEventListener('click', function () { hovering = false; go(+b.getAttribute('data-i')); showThumb(cur); });
      b.addEventListener('mouseenter', function (e) {
        // Dải ảnh tự cuộn dưới con trỏ đứng yên cũng sinh ra mouseenter: chỉ nhận khi chuột thật sự di chuyển
        if (!matchMedia('(hover: hover)').matches || (e.clientX === mx && e.clientY === my)) return;
        hovering = true; go(+b.getAttribute('data-i'));
      });
    });
    if (thumbBox) {
      thumbBox.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; });
      thumbBox.addEventListener('mouseleave', function () { hovering = false; });
    }
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      else if (e.key === 'Escape') closeFull();
    });

    // Kéo bằng chuột trên máy tính (cảm ứng đã có vuốt gốc)
    var drag = null, moved = false;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0 || n < 2) return;
      drag = { x: e.clientX, left: track.scrollLeft }; moved = false;
      track.classList.add('dragging');
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) moved = true;
      track.scrollLeft = drag.left - dx;
    });
    window.addEventListener('pointerup', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, w = track.clientWidth, i = Math.round(drag.left / w);
      drag = null; track.classList.remove('dragging');
      if (Math.abs(dx) > w * 0.12) i += dx < 0 ? 1 : -1;
      go(i);
    });

    // Bấm video: phát ngay trong khung. Bấm ảnh: xem toàn màn hình.
    track.addEventListener('click', function (e) {
      if (moved) { moved = false; e.preventDefault(); return; }
      var pb = e.target.closest('.pg-play');
      if (pb) {
        var sl = pb.parentNode, v = pb.getAttribute('data-vid');
        sl.setAttribute('data-vid', v); sl.setAttribute('data-alt', (pb.querySelector('img') || {}).alt || '');
        sl.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v) + '?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video sản phẩm"></iframe>';
        return;
      }
      if (e.target.tagName === 'IMG' && !stage.classList.contains('full')) openFull();
    });
    function openFull() {
      var i = cur;
      stage.classList.add('full'); document.documentElement.classList.add('pg-lock');
      go(i, true); track.focus({ preventScroll: true });
    }
    function closeFull() {
      if (!stage.classList.contains('full')) return;
      var i = cur;
      stage.classList.remove('full'); document.documentElement.classList.remove('pg-lock');
      go(i, true);
    }
    stage.querySelector('.pg-close').addEventListener('click', closeFull);
    window.addEventListener('resize', function () { go(cur, true); });
  }
  // Thẻ sản phẩm, giỏ hàng: dùng bản 640px của ảnh trên web cho nhẹ; thiếu bản nhỏ thì tự lấy ảnh gốc
  function smallImg(src) { return 'src="' + esc(src.replace(/^assets\/img\/(?=[^/]+$)/, 'assets/img/640/')) + '" data-full="' + esc(src) + '"'; }
  // Ảnh đại diện ở thẻ sản phẩm, giỏ hàng, phần đặt hàng. Sản phẩm chỉ có video thì dùng ảnh bìa của video.
  function coverAttrs(p) {
    var v = linkTokens(p).map(ytId);
    return !mainImg(p) && v.length && v.every(Boolean) ? posterAttrs(v[0]) : 'data-fb ' + smallImg(imgList(p)[0]);
  }
  function fallbackImgs(root) {
    ytFallback(root);
    root.querySelectorAll('img[data-fb]').forEach(function (im) {
      im.addEventListener('error', function () { if (im.dataset.full && im.src.indexOf('/img/640/') > 0) { im.src = im.dataset.full; return; } if (!im.dataset.f) { im.dataset.f = 1; im.src = IMG_BASE + DEFAULT_IMG + '.webp'; } });
    });
  }
  function productUrl(p) { return 'san-pham.html?id=' + encodeURIComponent(p.id); }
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

  /* ---------- Giỏ hàng: khóa = "Mã SP" hoặc "Mã SP||Phân loại" ---------- */
  var cart = load(KEY_CART) || {};
  var fab = document.getElementById('cart-fab');
  function cartKey(id, v) { return v ? id + SEP + v : String(id); }
  function splitKey(k) { var i = k.indexOf(SEP); return i < 0 ? { id: k, v: '' } : { id: k.slice(0, i), v: k.slice(i + SEP.length) }; }
  function cartCount() { return Object.keys(cart).reduce(function (s, k) { return s + cart[k]; }, 0); }
  function saveCart() {
    save(KEY_CART, cart);
    var n = cartCount();
    if (fab) { fab.querySelector('b').textContent = n; fab.classList.toggle('on', n > 0); }
    document.querySelectorAll('[data-cart-n]').forEach(function (e) { e.textContent = n; e.hidden = !n; });
  }
  function addToCart(id, v, q) { var k = cartKey(id, v); cart[k] = (cart[k] || 0) + Math.max(1, q | 0); saveCart(); }

  // cb(danh sách, tạm): tạm = true là bản lưu sẵn, danh sách mới từ Google còn đang tải. onFail(lý do, đã có bản lưu sẵn)
  function loadProducts(cb, onFail) {
    if (DEMO) { cb(DEMO.visible(), false); return; }
    var cached = load(KEY_SP);
    /* Chưa có bản lưu trên máy (khách mới): dùng bản chụp nhúng sẵn trong trang để hiện sản phẩm ngay */
    if (!(cached && cached.length) && window.SP_SNAPSHOT && window.SP_SNAPSHOT.length) cached = window.SP_SNAPSHOT;
    if (cached && cached.length) cb(cached, true);
    if (!API) { onFail && onFail('noapi'); return; }
    function get(u) { return fetch(u).then(function (r) { return r.json(); }).then(function (r) { if (!r.ok) throw 0; return r; }); }
    // Trang quản lý gặp trục trặc thì quay về danh sách của dự án cửa hàng
    (API_SP ? get(API_SP).catch(function () { return get(API); }) : get(API))
      .then(function (r) { save(KEY_SP, r.products || []); cb(r.products || [], false); })
      .catch(function () { onFail && onFail('net', !!(cached && cached.length)); });
  }

  function qtyBox(cls, val) {
    return '<div class="qty ' + (cls || '') + '"><button type="button" data-d="-1" aria-label="Bớt">−</button>' +
      '<input type="number" min="1" value="' + (val || 1) + '" inputmode="numeric" aria-label="Số lượng">' +
      '<button type="button" data-d="1" aria-label="Thêm">+</button></div>';
  }
  function flash(btn, txt) { var o = btn.textContent; btn.textContent = txt; setTimeout(function () { btn.textContent = o; }, 1400); }

  /* ---------- Biểu mẫu đặt hàng (dùng chung 2 trang) ---------- */
  function normPhone(v) {
    var d = String(v || '').replace(/[^\d+]/g, '');
    if (/^\+84/.test(d) || (/^84/.test(d) && d.length >= 11)) d = '0' + d.replace(/^\+?84/, '');
    return d.replace(/\D/g, '');
  }
  // Di động VN (10 số): 03x, 05x, 07x, 08x, 09x. Máy bàn: 02x (11 số). Chấp nhận +84/84 ở đầu.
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

  /** opts: items() -> [{id,variant,qty}], notReady() -> '' hoặc câu nhắc, onDone(), TEL, PHONE */
  function setupOrderForm(form, opts) {
    var f = form.elements, btn = form.querySelector('button[type=submit]'), BTN_TXT = btn.textContent;
    var phoneErr = form.querySelector('.field-err'), hint = form.querySelector('.form-hint'), msg = form.querySelector('.order-msg');
    function nameOk() { return f.name.value.trim().length >= 2; }
    function addrOk() { return f.address.value.trim().length >= 5; }
    function update() {
      var wait = opts.notReady();
      var ok = !!(API && !wait && nameOk() && !phoneProblem(f.phone.value) && addrOk());
      btn.disabled = !ok;
      hint.textContent = ok ? '' : (!API ? 'Bà con vui lòng gọi hoặc nhắn Zalo để đặt hàng.' : wait || 'Điền đủ họ tên, số điện thoại đúng và địa chỉ để gửi đơn.');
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
      var v = f.phone.value.replace(/[^\d+ .]/g, '').replace(/(?!^)\+/g, '');
      if (v !== f.phone.value) f.phone.value = v;
      showPhone(false); update();
    });
    f.phone.addEventListener('blur', function () { showPhone(false); });
    [f.name, f.address].forEach(function (el) { el.addEventListener('input', update); });
    if (window.VNAddress) window.VNAddress.attach(f.address, update);

    function show(type, html) { msg.className = 'order-msg ' + type; msg.innerHTML = html; msg.hidden = false; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var items = opts.items(), wait = opts.notReady();
      if (wait || !items.length) { show('err', esc(wait || 'Bạn chưa chọn sản phẩm nào.')); return; }
      if (!nameOk()) { show('err', 'Vui lòng nhập họ tên.'); f.name.focus(); return; }
      if (phoneProblem(f.phone.value)) { showPhone(true); f.phone.focus(); return; }
      if (!addrOk()) { show('err', 'Vui lòng nhập địa chỉ nhận hàng.'); f.address.focus(); return; }
      btn.disabled = true; btn.textContent = 'Đang gửi đơn…';
      var data = { name: f.name.value, phone: normPhone(f.phone.value), address: f.address.value, note: f.note.value, website: f.website.value, items: items };
      // text/plain để trình duyệt không phải hỏi trước (CORS preflight) – Apps Script vẫn đọc được JSON.
      (DEMO ? Promise.resolve({ ok: true, orderId: DEMO.order(data) + ' (đơn thử, không gửi đi)' })
        : fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) }).then(function (r) { return r.json(); }))
        .then(function (r) {
          if (!r.ok) throw new Error(r.error || 'Lỗi');
          form.reset(); f.phone.classList.remove('good'); opts.onDone();
          show('ok', '<b>🎉 Đặt hàng thành công!</b> Mã đơn của bạn: <b>' + esc(r.orderId) + '</b>.<br>Nông trại sẽ gọi lại cho bạn sớm để xác nhận đơn và phí giao hàng.');
          msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
        })
        .catch(function (err) {
          show('err', esc(err && err.message && err.message !== 'Failed to fetch' ? err.message : 'Chưa gửi được đơn (mạng chập chờn).') +
            ' Bạn thử lại, hoặc gọi ngay <a href="tel:' + opts.TEL + '">' + opts.PHONE + '</a>.');
        })
        .then(function () { btn.textContent = BTN_TXT; update(); });
    });
    update();
    return update;
  }

  /* ================= TRANG CỬA HÀNG (dat-hang.html) ================= */
  var shop = document.getElementById('shop');
  if (shop) (function () {
    var $ = function (s) { return shop.querySelector(s); };
    var grid = $('#sp-grid'), cartBox = $('#cart-items'), totalEl = $('#cart-total'), form = $('#order-form');
    var products = [], byId = {};
    var TEL = shop.getAttribute('data-tel'), PHONE = shop.getAttribute('data-phone');
    var updateForm = function () {};

    function lineOk(k) { var s = splitKey(k), p = byId[s.id]; return p && !p.soldOut && (!variantsOf(p).length || !!findVariant(p, s.v)); }

    function cardPrice(card) {
      var p = byId[card.getAttribute('data-id')], sel = card.querySelector('select'), q = parseInt(card.querySelector('.qty input').value, 10) || 1;
      var el = card.querySelector('.price');
      if (!card.dataset.touched) { el.innerHTML = rangeHtml(p); return; }
      var g = unitPrice(p, sel ? sel.value : '', q);
      if (!g) { el.innerHTML = rangeHtml(p) + (sel && !sel.value ? '<em class="price-tip">Chọn phân loại để xem giá chính xác</em>' : ''); return; }
      el.innerHTML = vnd(g) + unitHtml(p) + (q > 1 ? '<em class="price-tip">' + q + ' × ' + vnd(g) + ' = <b>' + vnd(g * q) + '</b></em>' : '');
    }

    /* Tìm kiếm, danh mục, sắp xếp: chỉ hiện khi cửa hàng có từ 2 sản phẩm */
    var tools = $('#sp-tools'), view = { q: '', cat: '', sort: '' };
    function plain(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
    function renderTools() {
      tools.hidden = products.length < 2;
      var cats = []; products.forEach(function (p) { if (p.cat && cats.indexOf(p.cat) < 0) cats.push(p.cat); });
      if (cats.indexOf(view.cat) < 0) view.cat = '';
      tools.querySelector('.cats').innerHTML = cats.length < 2 ? '' : [''].concat(cats).map(function (c) {
        return '<button type="button" data-cat="' + esc(c) + '" aria-pressed="' + (c === view.cat) + '">' + esc(c || 'Tất cả') + '</button>'; }).join('');
    }
    function visibleProducts() {
      var words = plain(view.q).split(/\s+/).filter(Boolean);
      var list = products.filter(function (p) {
        var t = plain(p.name + ' ' + (p.cat || ''));
        return (!view.cat || p.cat === view.cat) && words.every(function (w) { return t.indexOf(w) >= 0; });
      });
      if (view.sort) list.sort(function (a, b) { return (minMax(a)[0] - minMax(b)[0]) * (view.sort === 'up' ? 1 : -1); });
      return list;
    }
    tools.addEventListener('input', function (e) {
      if (e.target.type === 'search') view.q = e.target.value; else view.sort = e.target.value;
      renderProducts();
    });
    tools.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      view.cat = b.getAttribute('data-cat'); renderProducts();
    });
    grid.addEventListener('click', function (e) {
      if (!e.target.hasAttribute('data-clear')) return;
      view = { q: '', cat: '', sort: view.sort }; tools.querySelector('input').value = ''; renderProducts();
    });

    function renderProducts() {
      byId = {};
      products.forEach(function (p) { byId[p.id] = p; });
      Object.keys(cart).forEach(function (k) { if (!lineOk(k)) delete cart[k]; });
      if (!products.length) {
        grid.innerHTML = '<p class="shop-note">Hiện chưa có sản phẩm nào được đăng bán. Bà con vui lòng gọi trực tiếp cho nông trại.</p>';
        renderCart(); return;
      }
      renderTools();
      var list = visibleProducts();
      grid.innerHTML = !list.length ? '<p class="shop-note">Không có sản phẩm nào khớp. <button type="button" class="linkbtn" data-clear>Xem tất cả sản phẩm</button></p>' : list.map(function (p, i) {
        var u = productUrl(p), vs = variantsOf(p);
        return '<article class="pcard' + (p.soldOut ? ' is-out' : '') + '" data-id="' + esc(p.id) + '">' +
          '<a class="pcard-img" href="' + u + '"><img' + (i ? ' loading="lazy"' : ' fetchpriority="high"') + ' ' + coverAttrs(p) + ' alt="' + esc(p.name) + '">' + badgeHtml(p) + '<span class="pcard-view">Xem chi tiết</span></a>' +
          '<div class="pcard-body"><h3><a href="' + u + '">' + esc(p.name) + '</a></h3>' +
          '<p class="price">' + rangeHtml(p) + '</p>' +
          (p.desc ? '<p class="desc">' + esc(p.desc.split('\n')[0]) + '</p>' : '') +
          '<a class="more-link" href="' + u + '">Xem thông tin sản phẩm →</a>' +
          (p.soldOut ? '<p class="min-note">Tạm hết hàng. Gọi nông trại để đặt trước.</p></div></article>' : (hasChoice(p) ? '<label class="vsel">Phân loại<select><option value="">-- Chọn phân loại --</option>' +
            vs.map(function (v) { return '<option>' + esc(v.name) + '</option>'; }).join('') + '</select></label>' : '') +
          (minQty(p) > 1 ? '<p class="min-note">' + esc(minNote(p)) + '</p>' : '') +
          '<div class="buy">' + qtyBox('', minQty(p)) + '<button type="button" class="btn add">Thêm vào giỏ</button></div></div></article>');
      }).join('');
      fallbackImgs(grid);
      renderCart();
    }
    grid.addEventListener('click', function (e) {
      var card = e.target.closest('.pcard'); if (!card) return;
      var d = e.target.getAttribute('data-d');
      if (d) {
        var inp = card.querySelector('.qty input'), cs = card.querySelector('select');
        inp.value = Math.max(minQty(byId[card.getAttribute('data-id')], cs ? cs.value : ''), (parseInt(inp.value, 10) || 1) + +d);
        card.dataset.touched = 1; cardPrice(card); return;
      }
      if (!e.target.classList.contains('add')) return;
      var p = byId[card.getAttribute('data-id')], sel = card.querySelector('select');
      if (sel && !findVariant(p, sel.value)) { sel.classList.add('need'); sel.focus(); flash(e.target, 'Chọn phân loại'); return; }
      var q = card.querySelector('.qty input'), vn = sel ? sel.value : (variantsOf(p)[0] || {}).name || '';
      q.value = Math.max(minQty(p, vn), parseInt(q.value, 10) || 1);
      addToCart(p.id, vn, +q.value);
      renderCart(); flash(e.target, '✓ Đã thêm');
    });
    function onCardEdit(e) {
      var card = e.target.closest('.pcard'); if (!card) return;
      if (e.target.tagName === 'SELECT') e.target.classList.remove('need');
      var cp = byId[card.getAttribute('data-id')], cs = card.querySelector('select'), cm = minQty(cp, cs ? cs.value : '');
      var qi = card.querySelector('.qty input');
      if (e.type === 'change' && !((parseInt(qi.value, 10) || 0) >= cm)) qi.value = cm;
      var mn = card.querySelector('.min-note'); if (mn) mn.textContent = minNote(cp, cs ? cs.value : '');
      card.dataset.touched = 1; cardPrice(card);
    }
    grid.addEventListener('change', onCardEdit);
    grid.addEventListener('input', onCardEdit);

    function renderCart() {
      saveCart();
      var keys = Object.keys(cart).filter(lineOk), total = 0, lienHe = false;
      if (!keys.length) {
        cartBox.innerHTML = '<p class="empty">Giỏ hàng trống. Chọn sản phẩm và bấm “Thêm vào giỏ”.</p>';
      } else {
        cartBox.innerHTML = keys.map(function (k) {
          var s = splitKey(k), p = byId[s.id], q = cart[k], g = unitPrice(p, s.v, q);
          if (g) total += g * q; else lienHe = true;
          return '<div class="ci" data-k="' + esc(k) + '"><img ' + coverAttrs(p) + ' alt=""><div><b><a href="' + productUrl(p) + '">' + esc(p.name) + '</a></b>' +
            (s.v && hasChoice(p) ? '<i class="ci-v">Phân loại: ' + esc(s.v) + '</i>' : '') + '<span>' +
            (g ? vnd(g) + ' × ' + q + ' = ' + vnd(g * q) : 'Giá liên hệ') + '</span></div>' +
            '<div class="qty sm"><button type="button" data-c="-1" aria-label="Bớt">−</button><input type="number" min="1" value="' + q + '" aria-label="Số lượng"><button type="button" data-c="1" aria-label="Thêm">+</button></div>' +
            '<button type="button" class="rm" aria-label="Xóa">×</button></div>';
        }).join('');
        fallbackImgs(cartBox);
      }
      totalEl.innerHTML = keys.length ? 'Tạm tính: <b>' + vnd(total) + '</b>' + (lienHe ? '<small> + sản phẩm giá liên hệ</small>' : '') + '<small>Chưa gồm phí vận chuyển. Nông trại sẽ gọi xác nhận giá và phí giao hàng.</small>' : '';
      updateForm();
    }
    cartBox.addEventListener('click', function (e) {
      var row = e.target.closest('.ci'); if (!row) return;
      var k = row.getAttribute('data-k');
      if (e.target.classList.contains('rm')) delete cart[k];
      var c = e.target.getAttribute('data-c');
      if (c) { var sk = splitKey(k), m = minQty(byId[sk.id], sk.v); cart[k] = Math.max(m, (cart[k] || 1) + +c); }
      renderCart();
    });
    cartBox.addEventListener('change', function (e) {
      var row = e.target.closest('.ci'); if (!row) return;
      var q = parseInt(e.target.value, 10), k = row.getAttribute('data-k');
      var sk = splitKey(k), m = minQty(byId[sk.id], sk.v);
      if (q >= 1) cart[k] = Math.max(m, q); else delete cart[k];
      renderCart();
    });

    if (fab && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { fab.classList.toggle('seen', es[0].isIntersecting); }).observe(document.getElementById('gio-hang'));
    }

    updateForm = setupOrderForm(form, {
      TEL: TEL, PHONE: PHONE,
      items: function () { return Object.keys(cart).filter(lineOk).map(function (k) { var s = splitKey(k); return { id: s.id, variant: s.v, qty: cart[k] }; }); },
      notReady: function () { return Object.keys(cart).filter(lineOk).length ? '' : 'Chọn sản phẩm vào giỏ trước khi gửi đơn.'; },
      onDone: function () { cart = {}; renderCart(); }
    });

    if (!API) {
      grid.innerHTML = '<p class="shop-note">Cửa hàng online đang được chuẩn bị. Bà con vui lòng gọi hoặc nhắn Zalo cho nông trại để đặt hàng.</p>';
      cart = {}; renderCart(); return;
    }
    renderCart();
    loadProducts(function (list) { products = list; renderProducts(); }, function (why, daCo) {
      if (daCo) return;
      grid.innerHTML = '<p class="shop-note">Chưa tải được danh sách sản phẩm. Bạn tải lại trang, hoặc gọi <a href="tel:' + TEL + '">' + PHONE + '</a>.</p>';
    });
  })();

  /* ================= TRANG THÔNG TIN SẢN PHẨM (san-pham.html) ================= */
  var pd = document.getElementById('product');
  if (pd) (function () {
    var id = new URLSearchParams(location.search).get('id') || '';
    var TEL = pd.getAttribute('data-tel'), PHONE = pd.getAttribute('data-phone');
    var main = pd.querySelector('#pd-main'), rel = document.getElementById('pd-related'), bar = document.getElementById('pd-bar');
    var orderSec = document.getElementById('dat-hang-ngay'), orderForm = document.getElementById('pd-order-form');
    var shown = false, P = null;
    // Lựa chọn hiện tại (dùng chung cho phần đầu trang và phần đặt hàng cuối trang)
    var st = { v: '', q: 1, touched: false };
    var updateForm = function () {};

    function needVariant() { return hasChoice(P) && !findVariant(P, st.v); }

    function chipsHtml() {
      if (!hasChoice(P)) return '';
      return '<div class="pd-var"><p class="pd-lbl">Phân loại</p><div class="chips">' + variantsOf(P).map(function (v) {
        var m = minMax({ variants: [v] });
        return '<button type="button" class="chip" data-v="' + esc(v.name) + '">' + esc(v.name || 'Mặc định') +
          '<small>' + (m[0] === m[1] ? vnd(m[0]) : vnd(m[0]) + ' – ' + vnd(m[1])) + '</small></button>';
      }).join('') + '</div></div>';
    }
    function ctlHtml(big) {
      return chipsHtml() + '<div class="pd-qrow"><p class="pd-lbl">Số lượng' + (P.unit ? ' (' + esc(P.unit) + ')' : '') + '</p>' + qtyBox(big ? 'lg' : '', st.q) + '<p class="min-note"></p></div>';
    }
    function tiersHtml() {
      var v = findVariant(P, st.v);
      var src = v ? [v] : (hasChoice(P) ? [] : variantsOf(P));
      var t = src.length ? src[0].tiers : [];
      if (t.length < 2) return '';
      return '<div class="pd-tiers"><p class="pd-lbl">🏷 Mua nhiều giá tốt hơn' + (v && v.name && hasChoice(P) ? ' <small>(' + esc(v.name) + ')</small>' : '') + '</p><div class="tier-list">' +
        t.map(function (x, i) {
          var to = t[i + 1] ? t[i + 1].min - 1 : 0;
          var n = function (k) { return k.toLocaleString('vi-VN'); };
          var lbl = to ? (x.min === to ? n(x.min) : n(x.min) + '–' + n(to)) : '≥ ' + n(x.min);
          var on = st.q >= x.min && (!t[i + 1] || st.q < t[i + 1].min);
          return '<div class="tier' + (on ? ' on' : '') + '"><span>' + lbl + (P.unit ? ' ' + esc(P.unit) : '') + '</span><b>' + vnd(x.price) + '</b></div>';
        }).join('') + '</div></div>';
    }
    // Giá hiển thị: khoảng giá cho tới khi khách chọn loại / số lượng
    function priceBlock() {
      var g = unitPrice(P, st.v, st.q), exact = st.touched && g && !needVariant();
      if (!exact) {
        return '<p class="pd-price">' + rangeHtml(P) + '</p>' +
          (minMax(P)[0] && minMax(P)[0] !== minMax(P)[1] ? '<p class="pd-price-note">' + (hasChoice(P) ? 'Chọn phân loại và số lượng để xem giá chính xác' : 'Chọn số lượng để xem giá chính xác') + '</p>' : '');
      }
      return '<p class="pd-price exact">' + vnd(g) + unitHtml(P) + '</p>' +
        '<p class="pd-total">Thành tiền: <b>' + vnd(g * st.q) + '</b> <small>(' + st.q + ' × ' + vnd(g) + ', chưa gồm phí giao)</small></p>';
    }

    function refresh() {
      pd.querySelectorAll('.pd-pricebox').forEach(function (el) { el.innerHTML = priceBlock(); });
      pd.querySelectorAll('.pd-tierbox').forEach(function (el) { el.innerHTML = tiersHtml(); });
      pd.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', !!findVariant(P, st.v) && c.getAttribute('data-v') === findVariant(P, st.v).name && hasChoice(P) && st.v === c.getAttribute('data-v')); });
      pd.querySelectorAll('.pd-ctl .qty input').forEach(function (i) { if (document.activeElement !== i) i.value = st.q; });
      pd.querySelectorAll('.pd-ctl .min-note').forEach(function (n) { n.textContent = minNote(P, st.v); });
      if (bar) {
        var g = unitPrice(P, st.v, st.q);
        bar.querySelector('span').innerHTML = (st.touched && g && !needVariant()) ? vnd(g * st.q) + ' <small>(' + st.q + ' ' + esc(P.unit || '') + ')</small>' : rangeHtml(P);
      }
      updateForm();
    }

    pd.addEventListener('click', function (e) {
      var c = e.target.closest('.chip');
      if (c) { st.v = c.getAttribute('data-v'); st.q = Math.max(st.q, minQty(P, st.v)); st.touched = true; pd.querySelectorAll('.pd-var').forEach(function (x) { x.classList.remove('need'); }); refresh(); return; }
      var d = e.target.getAttribute && e.target.getAttribute('data-d');
      if (d && e.target.closest('.pd-ctl')) { st.q = Math.max(minQty(P, st.v), st.q + +d); st.touched = true; refresh(); }
    });
    pd.addEventListener('input', function (e) {
      if (!e.target.closest('.pd-ctl .qty')) return;
      var q = parseInt(e.target.value, 10);
      if (q >= minQty(P, st.v)) { st.q = Math.min(q, 100000); st.touched = true; refresh(); }
    });
    pd.addEventListener('change', function (e) {
      if (!e.target.closest('.pd-ctl .qty')) return;
      var q = parseInt(e.target.value, 10) || 0;
      st.q = Math.min(Math.max(q, minQty(P, st.v)), 100000); st.touched = true; e.target.value = st.q; refresh();
    });

    function askVariant() {
      pd.querySelectorAll('.pd-var').forEach(function (x) { x.classList.add('need'); });
      var first = main.querySelector('.pd-var');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function render(list, tam) {
      var p = null;
      list.forEach(function (x) { if (String(x.id) === id) p = x; });
      if (!p && !id && list.length) p = list[0];
      if (!p) {
        // Sản phẩm mới đăng chưa có trong bản lưu sẵn: giữ khung chờ, đợi danh sách mới rồi mới kết luận là không có
        if (!shown && !tam) main.innerHTML = '<div class="pd-missing"><h1>Không tìm thấy sản phẩm</h1><p>Sản phẩm này có thể đã ngừng bán. Bà con xem các sản phẩm khác tại cửa hàng.</p><a class="btn" href="dat-hang.html">Về cửa hàng</a></div>';
        return;
      }
      shown = true; P = p;
      if (st.v && !findVariant(P, st.v)) st.v = '';
      st.q = Math.max(st.q, minQty(P, st.v));
      if (!document.querySelector('.pd-extra[data-sp="' + String(p.id).replace(/"/g, '') + '"]')) document.title = p.name + ' – Nông Trại Hạnh Phúc'; // SP có nội dung SEO soạn sẵn thì giữ tiêu đề SEO
      document.body.classList.toggle('pd-other', !/t[ứu] qu[ýy]|tre|m[ăa]ng|gi[ốo]ng/i.test(p.name + ' ' + (p.desc || '')));
      var media = mediaList(p), gsig = JSON.stringify(media);
      // Dữ liệu mới tải về mà ảnh/video không đổi thì giữ nguyên thư viện (không cắt ngang video đang xem)
      var oldGal = main.querySelector('.pd-gallery'), keepGal = oldGal && oldGal.getAttribute('data-sig') === gsig ? oldGal : null;
      var firstLine = (p.desc || '').split('\n')[0];
      main.innerHTML =
        '<div class="pd-gallery" data-sig="' + esc(gsig) + '">' + galleryHtml(media) + '</div>' +
        '<div class="pd-info">' +
          '<a class="pd-crumb" href="dat-hang.html">← Cửa hàng</a>' +
          badgeHtml(p) + '<h1>' + esc(p.name) + '</h1>' +
          '<div class="pd-badges"><span>✅ Tuyển chọn tại vườn</span><span>🚚 Giao toàn quốc</span><span>📞 Tư vấn miễn phí</span></div>' +
          '<div class="pd-pricebox"></div>' +
          (firstLine ? '<p class="pd-lead">' + esc(firstLine) + '</p>' : '') +
          (p.soldOut ? '<p class="pd-out">Sản phẩm tạm hết hàng. Bà con gọi hoặc nhắn Zalo để đặt trước.</p>' : '<div class="pd-ctl">' + ctlHtml(true) + '</div>' +
          '<div class="pd-tierbox"></div>' +
          '<div class="pd-buy"><button type="button" class="btn ghost dark pd-add">🛒 Thêm vào giỏ</button>' +
          '<button type="button" class="btn pd-now">Đặt mua ngay</button></div>') +
          '<div class="pd-contact"><a class="c-tel" href="tel:' + TEL + '"><span class="ic">📞</span>Gọi ' + PHONE + '</a><a class="c-zalo" href="https://zalo.me/' + TEL + '" target="_blank" rel="noopener"><span class="ic zalo-ic" aria-hidden="true"></span>Nhắn Zalo</a></div>' +
          '<ul class="pd-trust"><li><b>Đặt mua cây giống nhanh, uy tín.</b> Nông trại gọi lại xác nhận đơn, giá và phí giao.</li><li><b>Giao bằng xe khách, nhà xe</b> hoặc tận vườn với đơn lớn.</li><li><b>Hướng dẫn kỹ thuật</b> từ lúc trồng đến khi thu hoạch.</li></ul>' +
        '</div>';
      var descBox = document.getElementById('pd-desc');
      var extra = null;
      document.querySelectorAll('.pd-extra').forEach(function (x) { var on = x.getAttribute('data-sp') === String(p.id); x.hidden = !on; if (on) extra = x; });
      if (descBox) descBox.innerHTML = descHtml(p.desc) || (extra ? '' : '<p>Liên hệ nông trại để được tư vấn chi tiết.</p>');
      fallbackImgs(main);

      // Phần đặt hàng cuối trang
      if (orderSec) {
        orderSec.hidden = !!p.soldOut;
        orderSec.querySelector('.od-prod').innerHTML =
          '<div class="od-head"><img ' + coverAttrs(p) + ' alt=""><div><b>' + esc(p.name) + '</b><span>' + rangeHtml(p) + '</span></div></div>' +
          '<div class="pd-ctl">' + ctlHtml(false) + '</div><div class="pd-tierbox"></div><div class="pd-pricebox"></div>';
        fallbackImgs(orderSec);
      }

      if (keepGal) main.replaceChild(keepGal, main.querySelector('.pd-gallery'));
      else setupGallery(main.querySelector('.pd-gallery'));
      function goOrder() {
        if (orderSec && orderForm) { orderSec.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
        if (needVariant()) { askVariant(); return; }
        addToCart(P.id, (findVariant(P, st.v) || {}).name || '', st.q); location.href = 'dat-hang.html#gio-hang';
      }
      if (!p.soldOut) main.querySelector('.pd-add').addEventListener('click', function (e) {
        if (needVariant()) { askVariant(); flash(e.target, 'Chọn phân loại trước'); return; }
        addToCart(P.id, (findVariant(P, st.v) || {}).name || '', st.q); flash(e.target, '✓ Đã thêm vào giỏ');
      });
      if (!p.soldOut) main.querySelector('.pd-now').addEventListener('click', goOrder);

      if (bar && p.soldOut) { bar.innerHTML = '<span></span>'; bar.classList.remove('on'); }
      else if (bar) {
        bar.innerHTML = '<div><b>' + esc(p.name) + '</b><span></span></div><button type="button" class="btn">Đặt mua ngay</button>';
        bar.querySelector('button').addEventListener('click', goOrder);
        if ('IntersectionObserver' in window) {
          var vis = { now: true, form: false };
          var upd = function () { bar.classList.toggle('on', !vis.now && !vis.form && main.querySelector('.pd-now').getBoundingClientRect().top < 0); };
          new IntersectionObserver(function (es) { vis.now = es[0].isIntersecting; upd(); }).observe(main.querySelector('.pd-now'));
          if (orderSec) new IntersectionObserver(function (es) { vis.form = es[0].isIntersecting; upd(); }).observe(orderSec);
        }
      }

      var others = list.filter(function (x) { return x.id !== p.id; }).slice(0, 4);
      if (rel) {
        rel.hidden = !others.length;
        rel.querySelector('.pgrid').innerHTML = others.map(function (x) {
          return '<a class="pcard mini" href="' + productUrl(x) + '"><div class="pcard-img"><img loading="lazy" ' + coverAttrs(x) + ' alt="' + esc(x.name) + '">' + badgeHtml(x) + '</div><div class="pcard-body"><h3>' + esc(x.name) + '</h3><p class="price">' + rangeHtml(x) + '</p></div></a>';
        }).join('');
        fallbackImgs(rel);
      }
      refresh();
    }

    if (orderForm) {
      updateForm = setupOrderForm(orderForm, {
        TEL: TEL, PHONE: PHONE,
        items: function () { return P ? [{ id: P.id, variant: (findVariant(P, st.v) || {}).name || '', qty: st.q }] : []; },
        notReady: function () { return !P ? 'Đang tải sản phẩm…' : P.soldOut ? 'Sản phẩm tạm hết hàng.' : needVariant() ? 'Chọn phân loại sản phẩm ở trên trước khi gửi đơn.' : ''; },
        onDone: function () { st.q = minQty(P, st.v); refresh(); }
      });
    }

    loadProducts(render, function () {
      if (!shown) main.innerHTML = '<div class="pd-missing"><h1>Chưa tải được thông tin sản phẩm</h1><p>Bạn tải lại trang, hoặc gọi <a href="tel:' + TEL + '">' + PHONE + '</a> để được tư vấn.</p></div>';
    });
    saveCart();
  })();
})();
