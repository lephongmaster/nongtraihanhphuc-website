/* Mục "Video" của trang quản lý: hỏi chủ web có đưa video mới trên kênh YouTube lên web không, và bật tắt từng video đang có. quan-ly.js gọi VIDEO(q).
 * Video cũ chưa có trên web cũng hỏi từng cái, nhưng để riêng ở nút lọc "Video cũ", chủ web mở ra mới hỏi.
 * Danh sách video do máy đọc kênh ghi vào assets/video.json (_src/nguon/video.py). Câu trả lời lưu trong Google Sheets (trang DuyetVideo), lượt sau máy
 * đọc lại rồi mới đưa lên hay gỡ xuống. Chưa có câu "Có" thì video không lên web. */
(function () {
  'use strict';
  window.VIDEO = function (q) {
    var S = q.S, app = q.app, $ = q.$, esc = q.esc, NHOM = window.VIDEO_NHOM || [], DAI = 30, HOI = 12; // NHOM: [mã nhóm, tên, trang hiện]. DAI, HOI: số dòng, số câu hỏi video cũ hiện lúc đầu và thêm mỗi lần bấm
    var TRANG = { 'thu-vien': ['Trang Vườn bà con', function () { return 'thu-vien.html'; }], 'kien-thuc': ['Trang Kỹ thuật', function (n) { return 'kien-thuc/#' + n; }] };
    var LOC = [['all', 'Tất cả'], ['hien', 'Đang hiện'], ['cho', 'Đang chờ'], ['khong', 'Không lên web'], ['cu', 'Video cũ về trồng tre'], ['khac', 'Video cũ khác']];
    // kho: assets/video.json, rỗng khi chưa tải xong. them: video máy không hỏi mà chủ web muốn đưa lên. chon: nhóm đang chọn dở ở từng câu hỏi
    // dangLuu: số câu trả lời đang gửi đi. vuaBam: lúc vừa trả lời một câu
    var kho = null, them = [], chon = Object.create(null), loc = 'all', tu = '', het = DAI, dangLuu = 0, vuaBam = 0;

    function tai() {
      return fetch('assets/video.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (k) { kho = q.DEMO ? q.DEMO.video(k) : k; kho.cu = kho.cu || []; ve(); }).catch(function () {
        var o = document.getElementById('vd');
        if (o && !kho) o.innerHTML = '<li class="empty"><h2>Chưa tải được danh sách video</h2><p>Kiểm tra mạng rồi thử lại.</p><button type="button" class="btn" data-a="tai">Thử lại</button></li>';
      });
    }
    function tim(ds, id) { return ds.filter(function (v) { return v.id === id; })[0]; }
    function traLoi(id) { var t = tim(S.videos, id); return t && t.co !== null ? t : null; }
    function nhomCua(v) { var t = tim(S.videos, v.id); return t && t.nhom || (v.nhom || []).join(','); }
    function tenNhom(n) { return NHOM.filter(function (x) { return n.split(',').indexOf(x[0]) >= 0; }).map(function (x) { return x[1]; }).join(', '); }
    function bat(v) { var t = traLoi(v.id); return t ? t.co : !!tim(kho.web, v.id); }
    function ngay(d) { return d ? new Date(d).toLocaleDateString('vi-VN') : ''; }
    function yt(id) { return 'https://www.youtube.com/watch?v=' + encodeURIComponent(id); }
    function anh(v, k) { return q.ytImg(esc(v.id), k).replace('<img ', '<img loading="lazy" '); }
    function daNhan(viec) { return 'Đã nhận. ' + (q.DEMO ? 'Đây là bản xem thử, web thật không đổi.' : viec + ', thường trong khoảng 1 giờ.'); }
    function tenNgan(v) { var t = v.t.split(' | ')[0]; return '“' + (t.length > 38 ? t.slice(0, 36).replace(/\s+\S*$/, '') + '…' : t) + '”'; }
    function chuaHoi(v) { return !traLoi(v.id) && !tim(them, v.id); }
    function dangHoi() { return them.concat(kho.cho.filter(chuaHoi)); }
    function videoCu(k) { return kho.cu.filter(function (v) { return (v.ly_do ? 'khac' : 'cu') === k && chuaHoi(v) && !tim(kho.web, v.id); }); }

    /** Lưu câu trả lời. co: true là có, false là không, null là để hỏi lại. Không lưu được thì trả lại như cũ. */
    function gui(v, co, nhom, chu) {
      var cu = tim(S.videos, v.id) || { co: null, nhom: '' }, hoi = tim(them, v.id);
      function dat(t) { S.videos = S.videos.filter(function (x) { return x.id !== v.id; }).concat(Object.assign({}, t, { id: v.id })); }
      them = them.filter(function (x) { return x !== hoi; });
      dat({ ten: v.t, co: co, nhom: nhom, luc: Date.now() }); ve();
      if (++dangLuu > 1) q.toast('Đang lưu ' + dangLuu + ' câu trả lời, khoan đóng trang này.');
      return q.api('video', { id: v.id, ten: v.t, co: co, nhom: nhom }).then(function (r) {
        delete chon[v.id]; dangLuu--; dat(r.video);
        if (r.video.co !== co || r.video.nhom !== nhom) ve(); // giống lúc bấm thì khỏi vẽ lại: Google trả lời sau vài giây, lúc đó có thể đang chọn dở ở video khác
        q.toast(chu + (dangLuu ? ' Còn ' + dangLuu + ' câu đang lưu.' : ''), 'Hoàn tác', function () { if (hoi) them.unshift(hoi); gui(v, cu.co, cu.nhom, 'Đã hoàn tác.'); });
      }).catch(function (e) { dangLuu--; if (hoi) them.unshift(hoi); dat(cu); ve(); q.fail(e); });
    }

    /* ---------- câu hỏi ---------- */
    function oNhom(n) { // n: mã nhóm đang chọn. Video thuộc hai nhóm thì "a,b"
      return '<select class="in" data-nhom>' + (n ? '' : '<option value="">Chọn nhóm</option>') + (n.indexOf(',') > 0 ? '<option value="' + esc(n) + '" selected>' + esc(tenNhom(n)) + '</option>' : '') +
        Object.keys(TRANG).map(function (t) {
          return '<optgroup label="' + TRANG[t][0] + '">' + NHOM.filter(function (x) { return x[2] === t; }).map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === n ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</optgroup>';
        }).join('') + '</select>';
    }
    function cauHoi(v) {
      var cu = !!tim(kho.cu, v.id), dau = function (x) { return q.plain(x.t.split(' | ')[0]); }; // video cũ chưa có ảnh bìa trên web: lấy ngay ảnh của YouTube, đúng ảnh chủ web thấy trên kênh
      return '<li class="hoi" data-id="' + esc(v.id) + '"><a class="hoi-a' + (v.ngang ? ' ng' : '') + '" href="' + yt(v.id) + '" target="_blank" rel="noopener" aria-label="Xem video này trên YouTube">' + (cu ? anh(v, v.ngang ? 2 : 0) : q.ytImg(esc(v.id))) + '<span aria-hidden="true">▶</span></a>' +
        '<div><small>Đăng ngày ' + ngay(v.d) + (cu && v.ly_do ? ' · ' + esc(v.ly_do) : '') + '</small><h3>' + esc(v.t) + '</h3>' + (kho.web.some(function (w) { return w.id !== v.id && dau(w) === dau(v); }) ? '<p>Trên web đã có một video cùng tên.</p>' : '') +
        '<label class="f">Nhóm trên web' + oNhom(chon[v.id] === undefined ? nhomCua(v) : chon[v.id]) + '<span class="err" role="alert"></span></label></div>' +
        '<div class="hoi-n"><b>Đưa video này lên web không?</b><button type="button" class="btn" data-a="co">Có, đưa lên web</button><button type="button" class="btn ghost dark" data-a="khong">Không</button></div></li>';
    }
    /** Vẽ lại số trên menu, câu hỏi (ở mục này thì hỏi hết, ở trang đầu chỉ hỏi video mới nhất) và danh sách. */
    function ve() {
      if (!S.videos || !kho) return;
      var cho = dangHoi(), o = document.getElementById('hoi'), so = document.getElementById('ql-video'), day = !!document.getElementById('vd');
      so.textContent = cho.length; so.hidden = !cho.length;
      if (o) {
        o.innerHTML = !cho.length ? '' : '<h2>' + (them.length ? 'Đưa video lên web' : 'Kênh có ' + (cho.length > 1 ? cho.length + ' ' : '') + 'video mới') + '</h2><ul>' + cho.slice(0, day ? cho.length : 1).map(cauHoi).join('') + '</ul>' +
          (day || cho.length < 2 ? '' : '<p><a href="#video">Xem cả ' + cho.length + ' video</a></p>');
        o.onclick = bamHoi; o.onchange = doiHoi;
      }
      if (day) hang();
    }
    function doiHoi(e) { var li = e.target.closest('.hoi'); chon[li.dataset.id] = e.target.value; $('.err', li).textContent = ''; }
    function bamHoi(e) {
      var b = e.target.closest('button'); if (!b || Date.now() - vuaBam < 500) return; // trả lời xong thì câu sau trượt lên đúng chỗ ngón tay: bấm đúp không được tính là trả lời luôn câu sau
      var li = b.closest('.hoi'), v = tim(dangHoi().concat(kho.cu), li.dataset.id), o = $('select', li), co = b.dataset.a === 'co';
      if (co && !o.value) { $('.err', li).textContent = 'Chọn nhóm cho video này trước.'; o.focus(); return; }
      vuaBam = Date.now(); gui(v, co, o.value, co ? daNhan(tenNgan(v) + ' sẽ lên web') : 'Đã nhận. ' + tenNgan(v) + ' không lên web.');
    }
    function hoiThem(v) { them = [v].concat(them.filter(function (x) { return x.id !== v.id; })); ve(); $('#hoi select').focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'smooth' }); }

    /* ---------- danh sách ---------- */
    function tinhTrang(v) { // [loại để lọc, chữ hiện ra]
      var t = traLoi(v.id), w = tim(kho.web, v.id);
      if (!bat(v)) return w ? ['cho', 'Đang chờ gỡ khỏi web'] : ['khong', 'Không đưa lên web'];
      if (!w) return ['cho', Object.prototype.hasOwnProperty.call(kho.vuong, v.id) ? 'Chưa lên được: ' + kho.vuong[v.id] : 'Đang chờ lên web'];
      return t && t.nhom && t.nhom !== w.nhom.join(',') ? ['cho', 'Đang hiện, đang chờ đổi nhóm'] : ['hien', 'Đang hiện trên web'];
    }
    function tatCa() { // video đang có trên web và video đã trả lời, mới nhất đứng đầu
      return kho.web.concat(S.videos.filter(function (t) { return t.co !== null && !tim(kho.web, t.id); }).map(function (t) {
        var v = tim(kho.cho, t.id) || tim(kho.bo_qua, t.id) || tim(kho.cu, t.id); return { id: t.id, t: v ? v.t : t.ten || t.id, d: v ? v.d : '', nhom: v && v.nhom || [], luc: new Date(t.luc).toISOString() };
      })).sort(function (a, b) { var x = a.d || a.luc || '', y = b.d || b.luc || ''; return x < y ? 1 : x > y ? -1 : 0; });
    }
    /** Mở mục Video. l: mở sẵn một phần trong LOC. */
    function ds(l) {
      loc = l || loc; het = DAI;
      app.innerHTML = '<div class="ql-head"><div><h1>Video</h1><p id="sum"></p></div></div><section id="hoi"></section><div id="vd-cu"></div>' +
        '<div class="ql-tools vd-tools"><label class="sp-search"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" placeholder="Tìm theo tên video, nhóm" aria-label="Tìm video" value="' + esc(tu) + '"></label>' +
        '<div class="cats" role="group" aria-label="Lọc video"></div></div><ul class="rows" id="vd"></ul><div id="vd-them"></div><div id="vd-bo"></div>';
      $('input[type=search]').addEventListener('input', function () { tu = this.value; het = DAI; if (kho) hang(); });
      ['.cats', '#vd-cu', '#vd-them'].forEach(function (o) { $(o).addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (b) { loc = b.dataset.f; het = DAI; hang(); } }); });
      document.getElementById('vd').addEventListener('click', bamHang);
      document.getElementById('vd').addEventListener('change', doiHang);
      document.getElementById('vd-them').addEventListener('click', function (e) { if (e.target.closest('[data-them]')) { het += DAI; hang(); } });
      document.getElementById('vd-bo').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) hoiThem(tim(kho.bo_qua, b.closest('.row').dataset.id)); });
      ve();
    }
    function hang() {
      var moi = tatCa(), chu = tu.toLowerCase().normalize('NFC').split(/\s+/).filter(Boolean), hoi = loc === 'cu' || loc === 'khac', so = { all: moi.length, hien: 0, cho: 0, khong: 0, cu: videoCu('cu').length, khac: videoCu('khac').length };
      function khop(v) { // gõ không dấu thì tìm không dấu, gõ có dấu thì phải đúng dấu: "dê" không ra "đẹp", "để"
        var t = (v.t + ' ' + tenNhom(nhomCua(v))).toLowerCase().normalize('NFC'), k = q.plain(t); return chu.every(function (w) { return (q.plain(w) === w ? k : t).indexOf(w) >= 0; });
      }
      moi = moi.map(function (v) { var t = tinhTrang(v); so[t[0]]++; return Object.assign({ loai: t[0], tt: t[1], ten: tenNhom(nhomCua(v)), bat: bat(v) }, v); });
      document.getElementById('sum').textContent = kho.web.length + ' video đang hiện trên web';
      $('.cats').innerHTML = LOC.map(function (l) { return l[0] !== 'all' && !so[l[0]] && loc !== l[0] ? '' : '<button type="button" data-f="' + l[0] + '" aria-pressed="' + (loc === l[0]) + '">' + l[1] + '<span>' + so[l[0]] + '</span></button>'; }).join('');
      var c = $('.cats'), n = $('[aria-pressed=true]', c).getBoundingClientRect(), k = c.getBoundingClientRect(); c.scrollLeft += n.left - k.left - (k.width - n.width) / 2; // điện thoại: các nút lọc dài hơn màn hình, kéo nút đang chọn ra giữa
      document.getElementById('vd-cu').innerHTML = loc === 'cu' ? '<p class="note">Máy đã chọn sẵn nhóm cho từng video, chưa đúng thì đổi lại rồi bấm Có. Video nào chưa bấm Có thì không lên web.</p>'
        : loc === 'khac' ? '<p class="note">Máy đọc tên, thấy các video này kể chuyện khác, không phải cách trồng tre Tứ Quý. Không cần trả lời hết: video nào chưa bấm Có thì không lên web.</p>'
        : so.cu ? '<div class="note"><p>Kênh còn <b>' + so.cu + ' video cũ về trồng tre</b> chưa có trên web. Video nào bấm Có thì mới lên.</p><button type="button" class="btn" data-f="cu">Xem từng video</button></div>' : '';
      var ra = hoi ? videoCu(loc).filter(khop) : moi.filter(function (v) { return (loc === 'all' || v.loai === loc) && khop(v); }), o = document.getElementById('vd'), dau = hoi ? het / DAI * HOI : het;
      if (hoi && ra.length) xepHoi(o, ra.slice(0, dau));
      else o.innerHTML = ra.slice(0, dau).map(function (v) {
        return '<li class="row nodrag' + (v.bat ? '' : ' off') + '" data-id="' + esc(v.id) + '">' + anh(v) + '<button type="button" class="row-t" data-a="menu"><b>' + esc(v.t) + '</b><span>' + esc(v.tt) + '</span><small>' + [esc(v.ten), ngay(v.d)].filter(Boolean).join(' · ') + '</small></button>' +
          '<div class="side"><label class="sw"><input type="checkbox" role="switch"' + (v.bat ? ' checked' : '') + ' aria-label="Hiện trên web"></label><button type="button" class="more-b" data-a="menu" aria-label="Thao tác khác" aria-haspopup="true">⋯</button></div></li>';
      }).join('') || '<li class="empty"><h2>' + (chu.length ? 'Không tìm thấy video nào' : hoi ? 'Đã trả lời hết' : 'Không có video trong mục này') + '</h2><p>' +
        (chu.length ? 'Thử gõ ngắn hơn hoặc xóa ô tìm kiếm.' : hoi ? 'Không còn video nào chờ hỏi ở phần này.' : 'Có video mới trên kênh YouTube thì trang này sẽ hỏi.') + '</p></li>';
      document.getElementById('vd-them').innerHTML = (ra.length > dau ? '<button type="button" class="plus" data-them>Xem thêm ' + Math.min(hoi ? HOI : DAI, ra.length - dau) + ' video</button>' : '') +
        (chu.length ? LOC.slice(4).map(function (l) { // đang tìm mà video nằm ở phần video cũ thì chỉ sang đó
          var n = l[0] === loc ? 0 : videoCu(l[0]).filter(khop).length; return n ? '<button type="button" class="plus" data-f="' + l[0] + '">Xem ' + n + ' video ở “' + l[1] + '”</button>' : '';
        }).join('') : '');
      var bo = kho.bo_qua.filter(chuaHoi), mo = !!$('#vd-bo details[open]');
      document.getElementById('vd-bo').innerHTML = bo.length && !hoi ? '<details class="adv"' + (mo ? ' open' : '') + '><summary>Video mới máy không hỏi (' + bo.length + ')</summary><p>Máy đọc tên video, thấy không hợp với các nhóm trên web nên không hỏi. Máy hiểu nhầm video nào thì bấm “Đưa lên”.</p><ul class="rows">' + bo.map(function (v) {
        return '<li class="row nodrag" data-id="' + esc(v.id) + '">' + anh(v) + '<a class="row-t" href="' + yt(v.id) + '" target="_blank" rel="noopener"><b>' + esc(v.t) + '</b><small>' + esc(v.ly_do) + ' · ' + ngay(v.d) + '</small></a><button type="button" class="plus">Đưa lên</button></li>';
      }).join('') + '</ul></details>' : '';
    }
    /** Vẽ các câu hỏi video cũ, giữ nguyên thẻ đang có: trả lời một câu thì các câu còn lại không nháy ảnh, không mất nhóm đang chọn dở. */
    function xepHoi(o, ds) {
      var co = Object.create(null), t = document.createElement('ul');
      Array.prototype.slice.call(o.children).forEach(function (li) { if (li.classList.contains('hoi')) co[li.dataset.id] = li; });
      ds.forEach(function (v, i) {
        if (!co[v.id]) { t.innerHTML = cauHoi(v); co[v.id] = t.firstChild; }
        if (o.children[i] !== co[v.id]) o.insertBefore(co[v.id], o.children[i] || null);
      });
      while (o.children.length > ds.length) o.removeChild(o.lastChild);
    }
    function doiHang(e) {
      if (e.target.closest('.hoi')) { doiHoi(e); return; }
      var v = tim(tatCa(), e.target.closest('.row').dataset.id), co = bat(v), w = tim(kho.web, v.id);
      if (e.target.dataset.nhom !== undefined) { q.closeMenu(); gui(v, co, e.target.value, co ? daNhan('Web sẽ đổi nhóm của video này') : 'Đã đổi nhóm.'); return; }
      co = e.target.checked;
      if (co && !nhomCua(v)) hoiThem(v); // chưa biết để ở nhóm nào thì hỏi
      else gui(v, co, nhomCua(v), co ? w ? 'Đã nhận. Video vẫn ở trên web.' : daNhan('Video sẽ lên web') : w ? daNhan('Web sẽ gỡ video này') : 'Đã nhận. Video này không lên web.');
    }
    function bamHang(e) {
      if (e.target.closest('.hoi')) { bamHoi(e); return; }
      var nut = e.target.closest('[data-a]'); if (!nut) return;
      if (nut.dataset.a === 'tai') { tai(); return; }
      var li = nut.closest('.row'), v = tim(tatCa(), li.dataset.id), dangMo = $('.menu-pop', li), w = tim(kho.web, v.id), x = w && NHOM.filter(function (n) { return w.nhom.indexOf(n[0]) >= 0; })[0];
      q.closeMenu(); if (dangMo) return;
      var m = document.createElement('div'), r = li.getBoundingClientRect(); m.className = 'menu-pop' + (r.bottom > innerHeight - 260 && r.top > 320 ? ' up' : '');
      m.innerHTML = (x ? '<a href="' + TRANG[x[2]][1](x[0]) + '" target="_blank" rel="noopener">Xem trên web</a>' : '') + '<a href="' + yt(v.id) + '" target="_blank" rel="noopener">Xem trên YouTube</a><label class="f">Nhóm trên web' + oNhom(nhomCua(v)) + '</label>';
      li.appendChild(m); m.firstChild.focus({ preventScroll: true });
    }
    return { ds: ds, ve: ve, tai: tai };
  };
})();
