/* Mục "Video" của trang quản lý: hỏi chủ web có đưa video mới trên kênh YouTube lên web không, và bật tắt từng video đang có. quan-ly.js gọi VIDEO(q).
 * Danh sách video do máy đọc kênh ghi vào assets/video.json (_src/nguon/video.py). Câu trả lời lưu trong Google Sheets (trang DuyetVideo), lượt sau máy
 * đọc lại rồi mới đưa lên hay gỡ xuống. Chưa có câu "Có" thì video không lên web. */
(function () {
  'use strict';
  window.VIDEO = function (q) {
    var S = q.S, app = q.app, $ = q.$, esc = q.esc, NHOM = window.VIDEO_NHOM || [], DAI = 30; // NHOM: [mã nhóm, tên, trang hiện]. DAI: số dòng hiện lúc đầu và thêm mỗi lần bấm
    var TRANG = { 'thu-vien': ['Trang Vườn bà con', function () { return 'thu-vien.html'; }], 'kien-thuc': ['Trang Kỹ thuật', function (n) { return 'kien-thuc/#' + n; }] };
    var LOC = [['all', 'Tất cả'], ['hien', 'Đang hiện'], ['cho', 'Đang chờ'], ['khong', 'Không lên web']];
    // kho: assets/video.json, rỗng khi chưa tải xong. them: video máy không hỏi mà chủ web muốn đưa lên. chon: nhóm đang chọn dở ở từng câu hỏi
    var kho = null, them = [], chon = Object.create(null), loc = 'all', tu = '', het = DAI;

    function tai() {
      return fetch('assets/video.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (k) { kho = q.DEMO ? q.DEMO.video(k) : k; ve(); }).catch(function () {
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
    function anh(v) { return q.ytImg(esc(v.id)).replace('<img ', '<img loading="lazy" '); }
    function daNhan(viec) { return 'Đã nhận. ' + (q.DEMO ? 'Đây là bản xem thử, web thật không đổi.' : viec + ', thường trong khoảng 1 giờ.'); }
    function dangHoi() { return them.concat(kho.cho.filter(function (v) { return !traLoi(v.id) && !tim(them, v.id); })); }

    /** Lưu câu trả lời. co: true là có, false là không, null là để hỏi lại. Không lưu được thì trả lại như cũ. */
    function gui(v, co, nhom, chu) {
      var cu = tim(S.videos, v.id) || { co: null, nhom: '' }, hoi = tim(them, v.id);
      function dat(t) { S.videos = S.videos.filter(function (x) { return x.id !== v.id; }).concat(Object.assign({}, t, { id: v.id })); }
      them = them.filter(function (x) { return x !== hoi; });
      dat({ ten: v.t, co: co, nhom: nhom, luc: Date.now() }); ve();
      return q.api('video', { id: v.id, ten: v.t, co: co, nhom: nhom }).then(function (r) {
        delete chon[v.id]; dat(r.video);
        if (r.video.co !== co || r.video.nhom !== nhom) ve(); // giống lúc bấm thì khỏi vẽ lại: Google trả lời sau vài giây, lúc đó có thể đang chọn dở ở video khác
        q.toast(chu, 'Hoàn tác', function () { if (hoi) them.unshift(hoi); gui(v, cu.co, cu.nhom, 'Đã hoàn tác.'); });
      }).catch(function (e) { if (hoi) them.unshift(hoi); dat(cu); ve(); q.fail(e); });
    }

    /* ---------- câu hỏi ---------- */
    function oNhom(n) { // n: mã nhóm đang chọn. Video thuộc hai nhóm thì "a,b"
      return '<select class="in" data-nhom>' + (n ? '' : '<option value="">Chọn nhóm</option>') + (n.indexOf(',') > 0 ? '<option value="' + esc(n) + '" selected>' + esc(tenNhom(n)) + '</option>' : '') +
        Object.keys(TRANG).map(function (t) {
          return '<optgroup label="' + TRANG[t][0] + '">' + NHOM.filter(function (x) { return x[2] === t; }).map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === n ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</optgroup>';
        }).join('') + '</select>';
    }
    function cauHoi(v) {
      return '<li class="hoi" data-id="' + esc(v.id) + '"><a class="hoi-a" href="' + yt(v.id) + '" target="_blank" rel="noopener" aria-label="Xem video này trên YouTube">' + q.ytImg(esc(v.id)) + '<span aria-hidden="true">▶</span></a>' +
        '<div><small>Đăng ngày ' + ngay(v.d) + '</small><h3>' + esc(v.t) + '</h3><label class="f">Nhóm trên web' + oNhom(chon[v.id] === undefined ? nhomCua(v) : chon[v.id]) + '<span class="err" role="alert"></span></label></div>' +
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
      var b = e.target.closest('button'); if (!b) return;
      var li = b.closest('.hoi'), v = tim(dangHoi(), li.dataset.id), o = $('select', li);
      if (b.dataset.a === 'khong') gui(v, false, o.value, 'Đã nhận. Video này không lên web.');
      else if (o.value) gui(v, true, o.value, daNhan('Video sẽ lên web'));
      else { $('.err', li).textContent = 'Chọn nhóm cho video này trước.'; o.focus(); }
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
        var v = tim(kho.cho, t.id) || tim(kho.bo_qua, t.id); return { id: t.id, t: v ? v.t : t.ten || t.id, d: v ? v.d : '', nhom: v && v.nhom || [], luc: new Date(t.luc).toISOString() };
      })).sort(function (a, b) { var x = a.d || a.luc || '', y = b.d || b.luc || ''; return x < y ? 1 : x > y ? -1 : 0; });
    }
    function ds() {
      het = DAI;
      app.innerHTML = '<div class="ql-head"><div><h1>Video</h1><p id="sum"></p></div></div><section id="hoi"></section>' +
        '<div class="ql-tools"><label class="sp-search"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" placeholder="Tìm theo tên video, nhóm" aria-label="Tìm video" value="' + esc(tu) + '"></label>' +
        '<div class="cats" role="group" aria-label="Lọc video"></div></div><ul class="rows" id="vd"></ul><div id="vd-them"></div><div id="vd-bo"></div>';
      $('input[type=search]').addEventListener('input', function () { tu = this.value; het = DAI; if (kho) hang(); });
      $('.cats').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { loc = b.dataset.f; het = DAI; hang(); } });
      document.getElementById('vd').addEventListener('click', bamHang);
      document.getElementById('vd').addEventListener('change', doiHang);
      document.getElementById('vd-them').addEventListener('click', function (e) { if (e.target.closest('button')) { het += DAI; hang(); } });
      document.getElementById('vd-bo').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) hoiThem(tim(kho.bo_qua, b.closest('.row').dataset.id)); });
      ve();
    }
    function hang() {
      var moi = tatCa(), chu = q.plain(tu).split(/\s+/).filter(Boolean), so = { all: moi.length, hien: 0, cho: 0, khong: 0 };
      moi = moi.map(function (v) { var t = tinhTrang(v); so[t[0]]++; return Object.assign({ loai: t[0], tt: t[1], ten: tenNhom(nhomCua(v)), bat: bat(v) }, v); });
      document.getElementById('sum').textContent = kho.web.length + ' video đang hiện trên web';
      $('.cats').innerHTML = LOC.map(function (l) { return l[0] !== 'all' && !so[l[0]] && loc !== l[0] ? '' : '<button type="button" data-f="' + l[0] + '" aria-pressed="' + (loc === l[0]) + '">' + l[1] + '<span>' + so[l[0]] + '</span></button>'; }).join('');
      var ra = moi.filter(function (v) { var t = q.plain(v.t + ' ' + v.ten); return (loc === 'all' || v.loai === loc) && chu.every(function (w) { return t.indexOf(w) >= 0; }); });
      document.getElementById('vd').innerHTML = ra.slice(0, het).map(function (v) {
        return '<li class="row nodrag' + (v.bat ? '' : ' off') + '" data-id="' + esc(v.id) + '">' + anh(v) + '<button type="button" class="row-t" data-a="menu"><b>' + esc(v.t) + '</b><span>' + esc(v.tt) + '</span><small>' + [esc(v.ten), ngay(v.d)].filter(Boolean).join(' · ') + '</small></button>' +
          '<div class="side"><label class="sw"><input type="checkbox" role="switch"' + (v.bat ? ' checked' : '') + ' aria-label="Hiện trên web"></label><button type="button" class="more-b" data-a="menu" aria-label="Thao tác khác" aria-haspopup="true">⋯</button></div></li>';
      }).join('') || '<li class="empty"><h2>' + (chu.length ? 'Không tìm thấy video nào' : 'Không có video trong mục này') + '</h2><p>' + (chu.length ? 'Thử gõ ngắn hơn hoặc xóa ô tìm kiếm.' : 'Có video mới trên kênh YouTube thì trang này sẽ hỏi.') + '</p></li>';
      document.getElementById('vd-them').innerHTML = ra.length > het ? '<button type="button" class="plus">Xem thêm ' + Math.min(DAI, ra.length - het) + ' video</button>' : '';
      var o = document.getElementById('vd-bo'), mo = !!$('details[open]', o), bo = kho.bo_qua.filter(function (v) { return !traLoi(v.id) && !tim(them, v.id); });
      o.innerHTML = bo.length ? '<details class="adv"' + (mo ? ' open' : '') + '><summary>Video mới máy không hỏi (' + bo.length + ')</summary><p>Máy đọc tên video, thấy không hợp với các nhóm trên web nên không hỏi. Máy hiểu nhầm video nào thì bấm “Đưa lên”.</p><ul class="rows">' + bo.map(function (v) {
        return '<li class="row nodrag" data-id="' + esc(v.id) + '">' + anh(v) + '<a class="row-t" href="' + yt(v.id) + '" target="_blank" rel="noopener"><b>' + esc(v.t) + '</b><small>' + esc(v.ly_do) + ' · ' + ngay(v.d) + '</small></a><button type="button" class="plus">Đưa lên</button></li>';
      }).join('') + '</ul></details>' : '';
    }
    function doiHang(e) {
      var v = tim(tatCa(), e.target.closest('.row').dataset.id), co = bat(v), w = tim(kho.web, v.id);
      if (e.target.dataset.nhom !== undefined) { q.closeMenu(); gui(v, co, e.target.value, co ? daNhan('Web sẽ đổi nhóm của video này') : 'Đã đổi nhóm.'); return; }
      co = e.target.checked;
      if (co && !nhomCua(v)) hoiThem(v); // chưa biết để ở nhóm nào thì hỏi
      else gui(v, co, nhomCua(v), co ? w ? 'Đã nhận. Video vẫn ở trên web.' : daNhan('Video sẽ lên web') : w ? daNhan('Web sẽ gỡ video này') : 'Đã nhận. Video này không lên web.');
    }
    function bamHang(e) {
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
