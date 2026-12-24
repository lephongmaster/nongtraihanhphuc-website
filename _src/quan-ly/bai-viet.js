/* Mục "Bài viết" của trang quản lý: danh sách bài và khung đăng bài. quan-ly.js gọi BAI_VIET(q), q là các tiện ích dùng chung.
 * Bài đăng ở đây nằm trong Google Sheets (trang BaiViet). Máy đọc theo lịch rồi dựng thành kien-thuc/<địa chỉ>.html: _src/nguon/bai_viet.py, _src/build.py.
 * Bài viết sẵn trong _src/content.py (mã CU-<địa chỉ>) cũng sửa, ẩn được: lần đầu sửa thì bài được chép vào Google Sheets, từ đó web dùng bản này. */
(function () {
  'use strict';
  var K_NHAP = 'nthp_ql_nhap_bai', K_CUM = 'nthp_ql_cum', WEB = 'https://nongtraihanhphuc.com/', HTML_DAI = 45000; // một ô Google Sheets chứa tối đa 50.000 ký tự
  var NHOM = ['Chọn giống', 'Kỹ thuật trồng', 'Chăm sóc', 'Thu hoạch', 'Đặt giống', 'Chế biến măng'];

  window.BAI_VIET = function (q) {
    var S = q.S, app = q.app, $ = q.$, esc = q.esc;
    // BAI_TU_LEN: chủ web có cho máy tự đưa bài lên web theo lịch không (BAI_VIET_TU_LEN trong _src/content.py)
    var tuLen = q.DEMO || window.BAI_TU_LEN, WEB_DOI = q.DEMO ? 'Đây là bản xem thử, web thật không đổi.' : tuLen ? 'Web sẽ đổi theo, thường trong khoảng 1 giờ.' : 'Nhắn Claude “Đưa bài viết mới lên web” thì web mới đổi.';
    var ban = BAN_NHAP(q, K_NHAP), E = null, soan = null, bang = null, co = {}, goc = null, web = [], loc = 'all', tu = '', dangTai = false; // E: bài đang soạn; web: các bài đang có trên web; goc: bản gốc các bài viết sẵn; co: cỡ thật của ảnh bìa

    function taiWeb() { return fetch('assets/bai-viet.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (a) { web = a; }).catch(function () {}); }
    function tim(id) { return S.posts.filter(function (b) { return b.id === id; })[0]; }
    function maCua(w) { return w.id || w.ma; } // ma: bài viết sẵn, chủ web chưa sửa lần nào
    function laGoc(id) { return /^CU-/.test(id); }
    function tren(b) { return web.filter(function (w) { return maCua(w) === b.id; })[0]; } // bản của bài này đang nằm trên web
    function moiBai() { // bài trong Google Sheets, rồi tới bài viết sẵn chưa sửa lần nào
      return S.posts.concat(web.filter(function (w) { return w.ma && !tim(w.ma); }).map(function (w) { return { id: w.ma, tieuDe: w.tieuDe, nhom: w.nhom, tomTat: w.tomTat, diaChi: w.diaChi, anh: w.anh, show: true }; }));
    }
    function layGoc(id) {
      return (goc ? Promise.resolve(goc) : fetch('assets/bai-cu.json', { cache: 'no-store' }).then(function (r) { return r.json(); })).then(function (a) {
        goc = a; return Object.assign({ show: true }, a.filter(function (b) { return b.id === id; })[0]);
      }, function () { throw new Error('Chưa mở được bài. Vui lòng kiểm tra mạng rồi thử lại.'); });
    }
    function thieu(x) { return /^Không tìm thấy bài này trong Sheet/.test(x.message); } // máy chủ (QuanLy.gs) báo bài chưa có trong Google Sheets
    function doi(viec, b, v) { // ẩn, hiện, xóa một bài. Bài viết sẵn chưa có trong Google Sheets thì chép vào đó trước
      var la = !tim(b.id), goi = function () { return q.api(viec, { id: b.id, value: v }); };
      if (la) S.posts.push(b);
      return q.lanLuot(b.id, function () {
        return goi().catch(function (x) { if (!laGoc(b.id) || !thieu(x)) throw x; return layGoc(b.id).then(function (g) { return q.api('luuBai', { post: g }); }).then(goi); });
      }).then(function (r) { if (!tim(b.id)) S.posts.push(b); return r; }, function (x) { if (la) S.posts = S.posts.filter(function (y) { return y !== b; }); throw x; });
    }
    function linkOf(diaChi) { return WEB + 'kien-thuc/' + diaChi + '.html'; }
    function anhBia(b) { return b.bia ? '<img src="' + esc(q.imgUrl(b.bia)) + '" data-co="' + esc(b.bia) + '" alt="">' : b.anh ? '<img src="assets/img/240/' + esc(b.anh) + '.webp" alt="" loading="lazy">' : q.ytId(b.video) ? q.ytImg(q.ytId(b.video)) : ''; }

    /* ---------- danh sách ---------- */
    function lech(b) { var w = tren(b); return !q.DEMO && (b.show && !b.deleted ? !w || w.luc !== b.capNhat : !!w); } // web chưa giống bản đã lưu ở đây
    function tinhTrang(b) { // [loại để lọc, chữ hiện ra]
      if (b.deleted) return ['xoa', lech(b) ? 'Đã xóa, trang đang chờ gỡ' : 'Đã xóa'];
      if (!b.show) return ['an', lech(b) ? 'Đang ẩn, trang đang chờ gỡ' : b.dang || laGoc(b.id) ? 'Đang ẩn' : 'Chưa đăng'];
      return ['hien', !lech(b) ? 'Đang hiện trên web' : tren(b) ? 'Đang hiện, bản sửa đang chờ lên' : 'Đang chờ lên web'];
    }
    var LOC = [['all', 'Tất cả'], ['hien', 'Đã đăng'], ['an', 'Chưa đăng, đang ẩn'], ['xoa', 'Đã xóa']];

    function ds() {
      E = null;
      app.innerHTML = '<div class="ql-head"><div><h1>Bài viết</h1><p id="sum"></p></div><a class="btn" href="#viet-bai">Viết bài mới</a></div>' +
        '<div id="dodang"></div><div id="cho"></div><div class="ql-tools"><label class="sp-search"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" placeholder="Tìm theo tiêu đề, nhóm bài" aria-label="Tìm bài viết" value="' + esc(tu) + '"></label>' +
        '<div class="cats" role="group" aria-label="Lọc bài viết"></div></div><ul class="rows" id="bv"></ul>';
      ban.ve(document.getElementById('dodang'), 'Có bài đang viết dở', 'tieuDe', 'Viết tiếp', function (e) { return e.moi ? 'viet-bai' : 'sua-bai=' + encodeURIComponent(e.id); });
      $('input[type=search]').addEventListener('input', function () { tu = this.value; hang(); });
      $('.cats').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { loc = b.dataset.f; hang(); } });
      $('.rows').addEventListener('click', bam);
      $('.rows').addEventListener('change', function (e) {
        if (e.target.type !== 'checkbox') return;
        var b = cuaHang(e.target), v = e.target.checked;
        hien(b, v, (!v ? 'Đã ẩn. ' : tuLen ? 'Đã đăng. ' : 'Đã lưu. ') + WEB_DOI);
      });
      hang(); TINH_TRANG(app, esc);
      taiWeb().then(hang);
    }
    setInterval(function () { // có bài đang chờ thì thỉnh thoảng xem lại, máy đưa lên xong là chữ "Đang chờ" tự đổi
      if (document.hidden || !document.getElementById('bv')) return;
      var cho = S.posts.filter(lech); if (!cho.length) return;
      taiWeb().then(function () { var len = cho.filter(function (b) { return !lech(b); }); if (len.length) { hang(); q.toast(len.length > 1 ? 'Web đã cập nhật ' + len.length + ' bài.' : len[0].show ? 'Bài “' + len[0].tieuDe + '” đã lên web.' : 'Bài “' + len[0].tieuDe + '” đã gỡ khỏi web.'); } });
    }, 9e4);
    function hang() {
      var ul = document.getElementById('bv'); if (!ul) return;
      var chu = q.plain(tu).split(/\s+/).filter(Boolean), het = moiBai(), song = het.filter(function (b) { return !b.deleted; }), hienRa = song.filter(function (b) { return b.show; }).length, cho = S.posts.filter(lech).length;
      function khop(b) { var t = q.plain(b.tieuDe + ' ' + b.nhom); return chu.every(function (w) { return t.indexOf(w) >= 0; }); }
      function moc(b) { var i = web.indexOf(tren(b)); return laGoc(b.id) ? i < 0 ? -1e9 : -i : b.dang || b.capNhat; } // mới nhất đứng đầu, bài viết sẵn nằm sau, đúng thứ tự trên web
      document.getElementById('sum').textContent = hienRa + ' bài đang hiện' + (song.length > hienRa ? ', ' + (song.length - hienRa) + ' bài chưa hiện' : '');
      document.getElementById('cho').innerHTML = cho && web.length && !tuLen ? '<p class="note">' + cho + ' bài đang chờ. ' + WEB_DOI + '</p>' : '';
      $('.cats').innerHTML = LOC.map(function (l) {
        var n = l[0] === 'all' ? song.length : het.filter(function (b) { return tinhTrang(b)[0] === l[0]; }).length;
        return l[0] !== 'all' && !n && loc !== l[0] ? '' : '<button type="button" data-f="' + l[0] + '" aria-pressed="' + (loc === l[0]) + '">' + l[1] + '<span>' + n + '</span></button>';
      }).join('');
      var ra = het.filter(function (b) { return (loc === 'all' ? !b.deleted : tinhTrang(b)[0] === loc) && khop(b); }).sort(function (a, b) { return moc(b) - moc(a); });
      ul.innerHTML = ra.map(function (b) {
        return '<li class="row nodrag' + (b.show ? '' : ' off') + '" data-id="' + esc(b.id) + '">' + (anhBia(b) || '<img alt="" src="assets/logo-mark.png">') +
          '<button type="button" class="row-t" data-a="sua"><b>' + esc(b.tieuDe || 'Chưa có tiêu đề') + '</b><span>' + esc(tinhTrang(b)[1]) + '</span><small>' + [esc(b.nhom), b.capNhat && new Date(!laGoc(b.id) && b.dang || b.capNhat).toLocaleDateString('vi-VN')].filter(Boolean).join(' · ') + '</small></button>' +
          '<div class="side">' + (b.deleted ? '<button type="button" class="linkbtn" data-a="phuc">Khôi phục</button>' :
            '<label class="sw"><input type="checkbox" role="switch"' + (b.show ? ' checked' : '') + ' aria-label="Hiện trên web"></label><button type="button" class="more-b" data-a="menu" aria-label="Thao tác khác" aria-haspopup="true">⋯</button>') + '</div></li>';
      }).join('') || (web.length || chu.length ? '<li class="empty"><h2>' + (chu.length ? 'Không tìm thấy bài nào' : 'Không có bài trong mục này') + '</h2><p>' + (chu.length ? 'Thử gõ ngắn hơn hoặc xóa ô tìm kiếm.' : 'Bấm “Viết bài mới”, viết hoặc dán bài vào, chọn ảnh bìa là xong.') + '</p></li>' : '');
    }
    function cuaHang(e) { var id = e.closest('.row').dataset.id; return moiBai().filter(function (b) { return b.id === id; })[0]; }
    function hien(b, v, chu) {
      b = tim(b.id) || b; var p = doi('hienBai', b, v); b.show = v; hang();
      return p.then(function (r) { Object.assign(tim(b.id) || b, r.post); hang(); q.toast(chu, 'Hoàn tác', function () { hien(b, !v, 'Đã hoàn tác.'); }); })
        .catch(function (e) { b.show = !v; hang(); q.fail(e); });
    }
    function bam(e) {
      var nut = e.target.closest('[data-a]'); if (!nut) return;
      var li = nut.closest('.row'), b = cuaHang(nut), a = nut.dataset.a;
      if (a === 'menu') {
        var dangMo = $('.menu-pop', li); q.closeMenu(); if (dangMo) return;
        var m = document.createElement('div'), r = li.getBoundingClientRect(); m.className = 'menu-pop' + (r.bottom > innerHeight - 250 && r.top > 320 ? ' up' : '');
        m.innerHTML = '<button type="button" data-a="sua">Sửa bài</button>' + (tren(b) ? '<a href="kien-thuc/' + esc(b.diaChi) + '.html" target="_blank" rel="noopener">Xem trên web</a>' : '') +
          (b.show ? '<button type="button" data-a="chia">Chia sẻ link</button>' : '') + '<button type="button" class="del" data-a="xoa">Xóa</button>';
        li.appendChild(m); m.firstChild.focus({ preventScroll: true }); return;
      }
      q.closeMenu();
      if (a === 'sua' && !b.deleted) location.hash = 'sua-bai=' + encodeURIComponent(b.id);
      else if (a === 'chia') chia(b);
      else if (a === 'xoa') xoa(b, true, b.show);
      else if (a === 'phuc') xoa(b, false);
    }
    function xoa(b, v, hienLai) {
      b = tim(b.id) || b; var p = doi('xoaBai', b, v); b.deleted = v; b.show = false; hang();
      p.then(function (r) {
        Object.assign(tim(b.id) || b, r.post); hang();
        if (v) q.toast('Đã xóa “' + b.tieuDe + '”.', 'Hoàn tác', function () { b = tim(b.id) || b; b.deleted = false; hang(); doi('xoaBai', b, false).then(function () { if (hienLai) return hien(b, true, 'Đã đăng lại.'); }).catch(q.fail); });
        else q.toast('Đã khôi phục, bài đang ẩn.');
      }).catch(function (x) { b.deleted = !v; b.show = !!hienLai; hang(); q.fail(x); });
    }
    function chia(b) {
      taiWeb().then(function () {
        if (!tren(b)) return q.toast('Bài chưa lên web. ' + WEB_DOI + (q.DEMO ? '' : ' Lên rồi hãy gửi link, kẻo khách mở ra trang trống.'));
        q.guiLink(b.tieuDe, b.tieuDe, linkOf(b.diaChi));
      });
    }

    /* ---------- soạn bài ---------- */
    function mo(id) { // id = null: bài mới
      var moi = id === null, nhap = ban.tim(moi ? '' : id), b = moi ? null : tim(id), noi = location.hash, sanCo = !moi && !b && laGoc(id);
      E = null; taiWeb().then(function () { if (E && bang) bang.cham(); });
      if (!moi && !b && !sanCo) { location.hash = 'bai-viet'; q.toast('Không tìm thấy bài này.'); return; }
      if (nhap) { E = nhap; if (b) E.show = b.show; ve(); return soBan(); }
      if (moi) { E = { moi: true, id: 'BV' + Date.now().toString(36).toUpperCase(), tieuDe: '', nhom: '', tomTat: '', diaChi: '', html: '', bia: '', video: '', show: true, dang: 0 }; return ve(); }
      app.innerHTML = '<p class="ql-load">Đang mở bài…</p>';
      q.api('docBai', { id: id }).then(function (r) { return r.post; }, function (x) { if (!sanCo || !thieu(x)) throw x; return layGoc(id); }).then(function (p) {
        if (location.hash !== noi) return;
        if (!p.id) throw new Error('Không tìm thấy bài này.');
        E = Object.assign({}, p, { moi: false, tuDat: true, dang: p.dang || (laGoc(id) ? 1 : 0) }); ve(); // bài viết sẵn đã lên web từ lâu nên cũng giữ nguyên địa chỉ
      })
        .catch(function (x) { q.fail(x); if (location.hash === noi) location.hash = 'bai-viet'; });
    }
    function soBan() { // bài đang soạn có bị lưu ở nơi khác sau khi mở ra ở đây không. Bài viết sẵn chưa sửa lần nào thì chưa có capNhat
      var b = E && !E.moi && tim(E.id), id = E && E.id; if (b && b.capNhat > (E.capNhat || 0)) ban.cu(E, 'Bài này', function () { mo(id); });
    }
    function lamMoi() { if (document.getElementById('bv')) { taiWeb().then(hang); TINH_TRANG(app, esc); } else soBan(); } // quan-ly.js vừa lấy lại dữ liệu từ máy chủ
    function khac() { // mọi bài khác: tiêu đề, tóm tắt, địa chỉ không được trùng
      var toi = E.id; return S.posts.filter(function (b) { return b.id !== toi && !b.deleted; }).concat(web.filter(function (w) { return maCua(w) !== toi && !tim(maCua(w)); }));
    }
    function datDiaChi() { // địa chỉ tự theo tiêu đề tới khi chủ web tự gõ hoặc bài đã lên web
      if (E.tuDat || E.dang) return;
      var goc = SEO.diaChi(E.tieuDe), co = khac().map(function (b) { return b.diaChi; }).concat('index'), s = goc, n = 2;
      while (goc && co.indexOf(s) >= 0) s = goc + '-' + n++;
      E.diaChi = s; $('form').elements.diaChi.value = s; $('[data-e=diaChi]').textContent = '';
    }
    function trang() { // các trang có thể dẫn link tới, sản phẩm đứng trước
      return S.products.filter(function (p) { return p.show && !p.deleted; }).map(function (p) { return { ten: p.name, den: WEB + (q.trangCua(p.id) || 'sp.html?id=' + encodeURIComponent(p.id)), loai: 'Sản phẩm' }; })
        .concat([['Cửa hàng, tất cả sản phẩm', 'dat-hang.html'], ['Vườn tre của bà con và kết quả măng', 'thu-vien.html'], ['Tất cả bài kỹ thuật', 'kien-thuc/'], ['Trang chủ', '']].map(function (t) { return { ten: t[0], den: WEB + t[1], loai: 'Trang của web' }; }))
        .concat(khac().filter(function (b) { return b.show !== false; }).map(function (b) { return { ten: b.tieuDe, den: linkOf(b.diaChi), loai: 'Bài viết' }; }));
    }

    function giu() { E.touched = true; q.nghi(); var ok = ban.giu(E), s = $('.bar .state'); if (s) s.textContent = ok ? 'Bài đang viết được giữ trên máy này' : 'Máy này hết chỗ giữ bài viết dở'; }
    var hen = 0;
    function henGiu() { clearTimeout(hen); var toi = E, khung = soan; hen = setTimeout(function () { if (E !== toi) return; E.html = khung.html(); giu(); }, 400); }
    addEventListener('pagehide', function () { if (E && E.touched && soan) { E.html = soan.html(); ban.giu(E); } });

    function ve() {
      var nhom = NHOM.slice(); S.posts.forEach(function (b) { if (b.nhom && nhom.indexOf(b.nhom) < 0) nhom.push(b.nhom); });
      if (E.cum === undefined) E.cum = (q.get(K_CUM) || {})[E.id] || '';
      app.innerHTML = '<div class="ed-head"><a class="back" href="#bai-viet" aria-label="Quay lại danh sách"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></a><h1>' + (E.moi ? 'Viết bài mới' : 'Sửa bài viết') + '</h1></div>' +
        '<form class="ed" novalidate><div class="ed-l">' +
        '<section class="box"><label class="f">Tiêu đề<input class="in" name="tieuDe" maxlength="110" autocomplete="off" placeholder="Ví dụ: Cách ngâm măng khô nhanh mềm" value="' + esc(E.tieuDe) + '"><span class="err" data-e="tieuDe" role="alert"></span></label>' +
          '<div class="f"><span>Nội dung</span><div id="soan"></div><span class="err" data-e="html" role="alert"></span></div></section>' +
        '<section class="box"><h2>Ảnh bìa</h2><div class="imgs bia"></div><label class="f" style="margin-top:1.1rem">Link video YouTube<input class="in" name="video" inputmode="url" autocomplete="off" placeholder="Dán link video nếu có" value="' + esc(E.video) + '"><small>Có video thì đầu bài hiện video. Không chọn ảnh bìa thì web lấy ảnh từ video.</small></label><span class="err" data-e="bia" role="alert"></span></section>' +
        '<section class="box"><h2>Hiện ở danh sách bài và trên Google</h2><label class="f">Tóm tắt<textarea class="in tt" name="tomTat" maxlength="200" placeholder="1–2 câu nói bài này trả lời được gì cho khách.">' + esc(E.tomTat) + '</textarea><small id="dem"></small><span class="err" data-e="tomTat" role="alert"></span></label>' +
          '<div class="f"><label for="nhom">Nhóm bài</label><input class="in" id="nhom" name="nhom" maxlength="30" autocomplete="off" placeholder="Chọn hoặc tự gõ" value="' + esc(E.nhom) + '"><div class="picks">' + nhom.map(function (x) { return '<button type="button" class="pick" data-v="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div><span class="err" data-e="nhom" role="alert"></span></div>' +
          '<label class="f">Địa chỉ trang<input class="in" name="diaChi" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(E.diaChi) + '"' + (E.dang ? ' readonly' : '') + '><small>' + (E.dang ? 'Không đổi được nữa vì Google và khách đã lưu link này.' : 'Tự đặt theo tiêu đề. Trang của bài sẽ là nongtraihanhphuc.com/kien-thuc/…') + '</small><span class="err" data-e="diaChi" role="alert"></span></label></section>' +
        '<section class="box seo"></section>' +
        '<div class="bar"><button type="button" class="seo-nut"></button><span class="state">' + (E.touched ? 'Đã mở lại bài đang viết dở' : '') + '</span>' +
          (E.show && !E.moi ? '<button type="button" class="btn ghost dark" data-save="0">Lưu và ẩn</button><button type="submit" class="btn" data-save="1">Lưu thay đổi</button>'
            : '<button type="button" class="btn ghost dark" data-save="0">Lưu, chưa đăng</button><button type="submit" class="btn" data-save="1">Đăng lên web</button>') + '</div>' +
        '</div><aside class="pv"><h2>Khách sẽ thấy như thế này ở trang Kỹ thuật</h2><div id="pv"></div></aside></form>';
      bang = null;
      soan = SOAN({ hop: document.getElementById('soan'), html: E.html, xem: q.imgUrl, bao: q.toast, trang: trang,
        tai: function (f) { return q.taiAnh(f, q.DEMO ? 1000 : 1600); },
        doi: function () { if (!bang) return; henGiu(); $('[data-e=html]').textContent = ''; bang.cham(); } });
      bang = SEO_BANG({ hop: $('.seo'), nut: $('.seo-nut'), hoi: 'Khách gõ gì trên Google để tìm bài này?', cum: E.cum, lay: cham, dat: datO, toi: toiO, giu: giuBan, bao: q.toast,
        sua: function (o, loi) { if (o === 'html') soan.sua(loi); else datO(o, SEO.suaChinhTa(E[o].trim(), loi)); } });
      veBia(); son();
      var f = $('form');
      f.addEventListener('input', function (e) {
        var n = e.target.name; if (!n || e.target.type === 'file') return;
        E[n] = e.target.value;
        if (n === 'tieuDe') datDiaChi(); else if (n === 'diaChi') E.tuDat = !!E.diaChi;
        var er = e.target.closest('.f'); er = er && er.querySelector('.err'); if (er) er.textContent = '';
        if (n === 'video') $('[data-e=bia]').textContent = '';
        henGiu(); son();
      });
      f.addEventListener('focusout', function (e) { // gõ có dấu, có dấu cách vào ô địa chỉ thì đổi giúp
        if (e.target.name !== 'diaChi' || E.dang) return;
        E.tuDat = !!E.diaChi.trim(); E.diaChi = SEO.diaChi(E.diaChi); if (E.tuDat) e.target.value = E.diaChi; else datDiaChi(); bang.cham();
      });
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList.contains('in') && e.target.nodeName === 'INPUT') { e.preventDefault(); if (e.target.name === 'tieuDe') $('.so-b').focus(); } }); // Enter không phải là bấm Đăng
      f.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('pick')) { E.nhom = E.nhom === b.dataset.v ? '' : b.dataset.v; f.elements.nhom.value = E.nhom; $('[data-e=nhom]').textContent = ''; }
        else if (b.dataset.a === 'bobia') { E.bia = ''; veBia(); }
        else { if (b.dataset.save === '0') luu(false); return; }
        henGiu(); son();
      });
      f.addEventListener('submit', function (e) { e.preventDefault(); luu(true); });
      var h = $('.bia');
      h.addEventListener('change', function (e) { if (e.target.type === 'file') { taiBia(e.target.files[0]); e.target.value = ''; } });
      ['dragover', 'dragleave', 'drop'].forEach(function (n) { h.addEventListener(n, function (e) { e.preventDefault(); h.classList.toggle('over', n === 'dragover'); if (n === 'drop') taiBia(e.dataTransfer.files[0]); }); });
      ['load', 'error'].forEach(function (n) { // đo cỡ thật của ảnh bìa; ảnh YouTube còn đang dò (120 điểm ảnh trở xuống là ảnh báo thiếu) thì chờ
        $('#pv').addEventListener(n, function (e) { var i = e.target, k = i.dataset.co || i.dataset.yt; if (!k || (i.dataset.yt && i.naturalWidth <= 120)) return; co[k] = { w: i.naturalWidth, h: i.naturalHeight }; bang.cham(); }, true);
      });
    }

    function veBia() {
      var h = $('.bia'); if (!h) return;
      h.classList.toggle('first', !E.bia && !dangTai);
      h.innerHTML = dangTai ? '<div class="im up"></div>' : E.bia ? '<div class="im"><img src="' + esc(q.imgUrl(E.bia)) + '" alt="Ảnh bìa"><button type="button" class="x" data-a="bobia" aria-label="Bỏ ảnh bìa">×</button></div>' :
        '<label class="add-im"><input type="file" accept="image/jpeg,image/png,image/webp"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Chọn ảnh bìa từ máy, nên là ảnh ngang</span></label>';
    }
    function taiBia(f) {
      if (!f || !/^image\//.test(f.type) || dangTai) return;
      var toi = E; dangTai = true; veBia(); $('[data-e=bia]').textContent = '';
      q.taiAnh(f, q.DEMO ? 1280 : 1600).then(function (u) { toi.bia = u; if (E === toi) giu(); }).catch(q.fail)
        .then(function () { dangTai = false; if (E === toi) { veBia(); son(); } });
    }
    function son() { // xem trước thẻ bài, đúng như ở trang Kỹ thuật
      app.querySelectorAll('.pick').forEach(function (b) { b.setAttribute('aria-pressed', E.nhom === b.dataset.v); });
      var n = Array.from(E.tomTat.trim()).length, pv = $('#pv'), moi = anhBia(E) || '<div class="noimg">Chưa có ảnh bìa</div>';
      $('#dem').textContent = n ? n + ' ký tự. Google thường hiện khoảng 155.' : 'Khoảng 70–155 ký tự là vừa.';
      if (!pv.firstChild) pv.innerHTML = '<div class="acard"><div class="acard-img"><div></div><span class="tag"></span></div><div class="acard-body"><h3></h3><p></p><span class="more">Đọc bài →</span></div></div>';
      var khung = $('.acard-img>div', pv); if (khung.dataset.anh !== moi) { khung.dataset.anh = moi; khung.innerHTML = moi; } // ảnh không đổi thì đừng tải lại mỗi lần gõ chữ
      $('.tag', pv).textContent = E.nhom.trim(); $('.tag', pv).hidden = !E.nhom.trim(); $('h3', pv).textContent = E.tieuDe.trim() || 'Tiêu đề bài viết'; $('p', pv).textContent = E.tomTat.trim();
      bang.cham();
    }

    /* Phần nối với bảng Chuẩn SEO */
    function goiLink() { // cụm đã có trong bài, trùng tên một trang của web: bấm một cái là thành link
      var ra = [];
      trang().some(function (t) {
        var c = t.loai !== 'Trang của web' && SEO.cacCum(t.ten, t.loai === 'Bài viết').filter(soan.coCum)[0];
        if (c && !ra.some(function (x) { return x.gia.cum === c; })) ra.push({ nhan: 'Gắn link vào “' + c + '”', o: 'html', gia: { cum: c, den: t.den } });
        return ra.length > 2;
      });
      return ra.length ? ra : ganNhat().map(function (t) {
        return { nhan: 'Thêm dòng “Xem thêm: ' + SEO.catChu(t.ten, 45) + '” vào cuối bài', o: 'html', gia: { them: '<p>Xem thêm: <a href="' + esc(t.den) + '">' + esc(t.ten) + '</a></p>' } };
      });
    }
    function ganNhat() { // hai trang gần với bài nhất: tên có nhiều chữ mà bài cũng nói tới, chữ càng ít trang có thì càng đáng kể
      var ds = trang().filter(function (t) { return t.loai !== 'Trang của web'; }), dem = Object.create(null), co = Object.create(null), tach = function (s) { return q.plain(s).split(/[^a-z0-9]+/).filter(function (w, i, a) { return w.length > 1 && a.indexOf(w) === i; }); };
      ds.forEach(function (t) { t.tu = tach(t.ten); t.tu.forEach(function (w) { dem[w] = (dem[w] || 0) + 1; }); });
      tach(SEO.docBai(E.html).chu).forEach(function (w) { co[w] = 1; }); tach(E.tieuDe).forEach(function (w) { co[w] = 3; });
      ds.forEach(function (t) { t.diem = t.tu.reduce(function (s, w) { return s + (co[w] || 0) / dem[w]; }, 0) / Math.sqrt(t.tu.length || 1); });
      return ds.sort(function (a, b) { return b.diem - a.diem; }).slice(0, 2);
    }
    function cham(bo) {
      E.html = soan.html();
      var ten = E.tieuDe.trim(), tt = E.tomTat.trim(), yt = q.ytId(E.video), ket = SEO.baiViet({ tieuDe: ten, tomTat: tt, diaChi: E.diaChi, html: E.html, bia: E.bia || yt ? co[E.bia || yt] || {} : null, video: yt, khac: khac(), cum: E.cum, bo: bo });
      ket.muc.forEach(function (m) { if (m.ma === 'link' && !m.dat) m.nut = goiLink(); });
      return { trong: !ten && !tt && !E.html, ket: ket, trang: !q.DEMO && !E.moi && tren(E) ? linkOf(E.diaChi) : '',
        xem: { ten: SEO.catTieuDe(SEO_CHUNG.tieuDe(ten || 'Tiêu đề bài viết')), duong: 'https://nongtraihanhphuc.com › kien-thuc' + (E.diaChi ? ' › ' + E.diaChi : ''), mo: SEO.catChu(tt || SEO.docBai(E.html).chu.replace(/\n/g, ' '), 155) } };
    }
    function datO(o, v) {
      if (o === 'html') { if (typeof v === 'function') soan.doiChu(v); else if (v.cum) soan.ganLink(v.cum, v.den); else soan.dat(v.them ? soan.html() + v.them : v.html); return; }
      E[o] = v; $('form').elements[o].value = v; $('[data-e=' + o + ']').textContent = ''; if (o === 'tieuDe') datDiaChi(); else if (o === 'diaChi') E.tuDat = true;
      giu(); son();
    }
    function giuBan() {
      var toi = E, cu = { tieuDe: E.tieuDe, tomTat: E.tomTat, diaChi: E.diaChi }, tuDat = E.tuDat, h = soan.html();
      return function () { if (E !== toi) return; Object.keys(cu).forEach(function (o) { if (E[o] !== cu[o]) datO(o, cu[o]); }); E.tuDat = tuDat; if (soan.html() !== h) datO('html', { html: h }); };
    }
    function toiO(o, loi) {
      if (o === 'html') soan.toi(loi);
      else { if (loi) E[o] = SEO.nfc(E[o]); q.boiO(o === 'bia' ? $('.bia input') || $('[name=video]') : $('form').elements[o], loi); }
    }

    /* ---------- lưu ---------- */
    function kiem(dang) { // dang: sắp hiện trên web nên phải đủ; lưu nháp thì chỉ cần có tiêu đề
      var er = {}, ten = E.tieuDe.trim(), tt = E.tomTat.trim(), k = khac(), n = Array.from(tt).length, ds = SEO.docBai(E.html);
      function trung(o, v) { return v && k.some(function (b) { return SEO.nfc(b[o]).trim().toLowerCase() === SEO.nfc(v).toLowerCase(); }); }
      if (ten.length < (dang ? 8 : 2)) er.tieuDe = ten ? 'Tiêu đề ngắn quá, khách chưa biết bài nói gì.' : 'Nhập tiêu đề bài viết.';
      else if (dang && trung('tieuDe', ten)) er.tieuDe = 'Đã có bài khác mang tiêu đề này.';
      if (E.html.length > HTML_DAI) er.html = 'Bài dài quá, máy chủ không giữ hết. Hãy tách thành hai bài.';
      if (E.video.trim() && !q.ytId(E.video)) er.bia = 'Link này không phải link video YouTube.';
      if (E.diaChi && trung('diaChi', E.diaChi)) er.diaChi = 'Địa chỉ này đã có bài khác dùng.';
      if (!dang) return er;
      var trong = SEO.conTrong(ds.chu)[0];
      if (!ds.chu) er.html = 'Chưa có nội dung bài.'; else if (trong) er.html = 'Thay ' + trong.sai + ' bằng thông tin thật, hoặc xóa đi.';
      if (!E.bia && !E.video.trim()) er.bia = 'Chọn ảnh bìa hoặc dán link video.';
      if (n < 50) er.tomTat = n ? 'Tóm tắt mới có ' + n + ' ký tự, viết thêm cho đủ 50.' : 'Viết 1–2 câu tóm tắt bài.'; else if (trung('tomTat', tt)) er.tomTat = 'Đang giống hệt tóm tắt của bài khác.';
      if (!E.nhom.trim()) er.nhom = 'Chọn nhóm cho bài.';
      if (ten && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(E.diaChi) || E.diaChi === 'index')) er.diaChi = 'Địa chỉ chỉ gồm chữ thường không dấu, số và gạch nối.';
      return er;
    }
    function luu(dang) {
      if (dangTai || soan.dangTai()) { q.toast('Ảnh đang tải lên, chờ một chút rồi bấm lại.'); return; }
      E.html = soan.html();
      var er = kiem(dang), dau = null, toi = E, nut = $('[data-save="' + (dang ? 1 : 0) + '"]'), chu = nut.textContent, tat = app.querySelectorAll('[data-save]');
      app.querySelectorAll('[data-e]').forEach(function (s) { s.textContent = er[s.dataset.e] || ''; if (er[s.dataset.e] && !dau) dau = s; });
      if (dau) { (dau.dataset.e === 'html' ? dau : dau.closest('.f') || dau).scrollIntoView({ block: 'center' }); return; }
      if (dang && !E.dang && !E.nhac && bang.con()) { E.nhac = true; giu(); bang.nhac(chu); return; } // bài mới còn mục chưa chuẩn: nhắc đúng một lần, không chặn
      tat.forEach(function (b) { b.disabled = true; }); nut.textContent = 'Đang lưu…';
      var bai = { id: E.id, tieuDe: SEO.nfc(E.tieuDe).trim(), nhom: SEO.nfc(E.nhom).trim(), tomTat: SEO.nfc(E.tomTat).trim(), diaChi: E.diaChi, html: E.html, bia: E.bia, video: E.video.trim(), show: dang };
      q.lanLuot(E.id, function () { return q.api('luuBai', { post: bai }); }).then(function (r) {
        var truoc = tim(toi.id), cum = q.get(K_CUM) || {}; if (truoc) Object.assign(truoc, r.post, { anh: '' }); else S.posts.unshift(r.post);
        cum[toi.id] = toi.cum || undefined; q.set(K_CUM, cum);
        clearTimeout(hen); ban.bo(toi); if (E === toi) { E = null; loc = 'all'; tu = ''; location.hash = 'bai-viet'; }
        q.toast(!dang ? (toi.show && !toi.moi ? 'Đã lưu và ẩn. ' + WEB_DOI : 'Đã lưu, chưa hiện trên web.') : (tuLen && !toi.dang ? 'Đã đăng. ' : 'Đã lưu. ') + WEB_DOI);
      }).catch(function (x) { q.fail(x); tat.forEach(function (b) { b.disabled = false; }); nut.textContent = chu; });
    }
    return { ds: ds, mo: mo, lamMoi: lamMoi };
  };
})();
