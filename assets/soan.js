/* Khung soạn bài kiểu Word cho trang quản lý (dùng ở bai-viet.js).
 * Bài chỉ gồm: đoạn văn, tiêu đề phụ, tiêu đề nhỏ, gạch đầu dòng, đánh số, ô lưu ý, chữ đậm, link và ảnh có lời mô tả.
 * Dán từ Word, Google Docs, Facebook hay ChatGPT đều được đưa về đúng các kiểu đó. Hoàn tác tự giữ, vì nút sửa của bảng Chuẩn SEO cũng sửa vào đây. */
(function () {
  'use strict';
  var KHOI = /^(?:ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|CENTER|DD|DIV|DL|DT|FIGURE|FOOTER|FORM|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|TBODY|TFOOT|THEAD|UL)$/;
  var BO = /^(?:SCRIPT|STYLE|META|LINK|TITLE|HEAD|NOSCRIPT|TEMPLATE|IFRAME|OBJECT|SVG|BUTTON|INPUT|SELECT|TEXTAREA|VIDEO|AUDIO|CANVAS|FIGCAPTION|CAPTION)$/i;
  var ANH = /^(?:demo:\w+|https:\/\/drive\.google\.com\/thumbnail\?id=[\w-]{20,}(?:&sz=w\d+)?)$/; // chỉ ảnh do trang quản lý tải lên
  var DAU_DONG = /^(?:[-–—*+•·●○◦▪►➤➢✓✔✅☑👉]\uFE0F?|(\d{1,2})[.)])\s+/u;
  var NUT = [['h2', 'Tiêu đề phụ'], ['anh', 'Thêm ảnh'], ['a', 'Thêm link'], ['ul', 'Gạch đầu dòng'], ['ol', 'Đánh số'], ['b', 'Đậm'], ['note', 'Ô lưu ý'], ['h3', 'Tiêu đề nhỏ'], ['z', 'Hoàn tác']];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mang(x) { return Array.prototype.slice.call(x); }
  function motDong(t) { return SEO.nfc(t).replace(/\s+/g, ' ').trim(); }
  function linkSach(u) { // link dùng được, không thì ''
    u = String(u || '').trim();
    if (/^(?:www\.)?[\w-]+(?:\.[\w-]+)+(?:[/?#]\S*)?$/.test(u) && !/@/.test(u)) u = 'https://' + u;
    return /^(?:https?:\/\/[^\s"<>]+|tel:\+?[\d.\s-]+|mailto:[^\s"<>]+)$/i.test(u) ? u : '';
  }

  /* ---------- đọc HTML bất kỳ -> danh sách đoạn -> HTML sạch ---------- */
  /** Mỗi đoạn: { the: 'p' | 'h2' | 'h3' | 'ul' | 'ol', luuY, manh: [{ chu, b, a }] } hoặc { the: 'figure', src, alt }. ra.boAnh: số ảnh không dán theo được */
  function docKhoi(goc) {
    var ra = [], k = null; ra.boAnh = 0;
    function dong() { if (k && gon(k)) ra.push(k); k = null; }
    function ghi(t, d) { if (!k) k = { the: d.the, luuY: d.luuY, manh: [] }; k.manh.push({ chu: t, b: d.b, a: d.a }); }
    (function di(n, d) {
      mang(n.childNodes).forEach(function (x) {
        var ten = x.nodeName, c = Object.assign({}, d), li = /l$/.test(d.the);
        if (x.nodeType === 3) return ghi(x.data.replace(/\s/g, ' '), d);
        if (x.nodeType !== 1 || BO.test(ten)) return;
        if (ten === 'BR') { if (!li && k && /^\s*\n\s*$/.test((k.manh[k.manh.length - 1] || {}).chu)) return dong(); return ghi('\n', d); } // xuống dòng hai lần là sang đoạn mới
        if (ten === 'IMG') {
          var t = x.getAttribute('data-t') || x.getAttribute('src') || '', o = x.parentNode.querySelector('input');
          if (ANH.test(t)) { dong(); ra.push({ the: 'figure', src: t, alt: motDong(o ? o.value : x.alt) }); }
          else if (/\p{Extended_Pictographic}/u.test(x.alt) && x.alt.length < 9) ghi(x.alt, d); // Facebook vẽ biểu tượng cảm xúc bằng ảnh
          else if (!x.closest('.up') && x.width !== 1) ra.boAnh++;
          return;
        }
        if (ten === 'TR') { dong(); ghi(mang(x.cells).map(function (o) { return motDong(o.textContent); }).filter(Boolean).join(' – '), d); return dong(); }
        var kieu = x.getAttribute('style') || '', dam = /font-weight\s*:\s*(\w+)/i.exec(kieu);
        if (/mso-list\s*:\s*ignore/i.test(kieu)) return; // dấu chấm hoặc số đầu dòng Word tự chèn
        if (/^(?:B|STRONG)$/.test(ten)) c.b = true;
        if (dam) c.b = /^(?:bold|bolder|[6-9]00)$/i.test(dam[1]);
        if (ten === 'A') c.a = linkSach(x.getAttribute('href')) || d.a;
        if (!KHOI.test(ten)) return di(x, c);
        if (li) { // trong một gạch đầu dòng thì mọi thứ nằm lại trong dòng đó
          if (k && ten !== 'UL' && ten !== 'OL' && (ten === 'LI' || k.manh[k.manh.length - 1].chu !== '\n– ')) ghi(ten === 'LI' ? '\n– ' : '\n', d);
          return di(x, c);
        }
        dong();
        if (/^H/.test(ten) && ten !== 'HR' && ten !== 'HEADER') { c.the = ten > 'H2' ? 'h3' : 'h2'; c.luuY = false; }
        if (ten === 'LI') c.the = x.parentNode.nodeName === 'OL' ? 'ol' : 'ul';
        if (/MsoListParagraph/.test(x.className)) c.the = /^\s*\d+[.)]/.test(x.textContent) ? 'ol' : 'ul';
        if (/(?:^|\s)note(?:\s|$)/.test(x.className)) c.luuY = true;
        di(x, c); dong();
      });
    })(goc, { the: 'p', b: false, a: '', luuY: false });
    dong();
    return ra;
  }
  function gon(k) { // bỏ khoảng trắng thừa, nối các mảnh cùng kiểu; trả về false nếu không còn chữ nào
    var ra = [];
    k.manh.forEach(function (m) {
      var t = SEO.nfc(m.chu).replace(/[\u00ad\u200b\u200c\u2060\ufeff]/g, '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n[\n ]*/g, '\n'), c = ra[ra.length - 1], b = m.b && !/^h/.test(k.the);
      if (!c || /\n$/.test(c.chu)) t = t.replace(/^[ \n]+/, '');
      else if (/ $/.test(c.chu)) { if (t[0] === '\n') c.chu = c.chu.slice(0, -1); else t = t.replace(/^ /, ''); }
      if (!t) return;
      if (c && c.b === b && c.a === m.a) c.chu += t; else ra.push({ chu: t, b: b, a: m.a });
    });
    while (ra.length && !(ra[ra.length - 1].chu = ra[ra.length - 1].chu.replace(/[ \n]+$/, ''))) ra.pop();
    k.manh = ra;
    return ra.length > 0;
  }
  function chuKhoi(k) { return k.manh ? k.manh.map(function (m) { return m.chu; }).join('') : k.alt; }
  /** Chữ gõ tay "- abc", "• abc", "1. abc" ở đầu dòng -> gạch đầu dòng, đánh số thật. Số chỉ đổi khi có từ hai dòng liền nhau, vì "1. Chuẩn bị đất" thường là tiêu đề. */
  function tachDong(ks) {
    var ra = []; ra.boAnh = ks.boAnh;
    ks.forEach(function (k) {
      if (k.the !== 'p' || k.luuY || !chuKhoi(k).split('\n').some(function (x) { return DAU_DONG.test(x); })) return ra.push(k);
      var m = { the: 'p', manh: [] };
      k.manh.forEach(function (x) { x.chu.split('\n').forEach(function (t, i) { if (i) { ra.push(m); m = { the: 'p', manh: [] }; } m.manh.push({ chu: t, b: x.b, a: x.a }); }); });
      ra.push(m);
    });
    function so(k) { var m = k && k.the === 'p' && !k.luuY && DAU_DONG.exec(chuKhoi(k)); return m ? (m[1] ? 'ol' : 'ul') : ''; }
    var kieu = ra.map(so);
    return Object.assign(ra.filter(function (k, i) {
      if (kieu[i] === 'ul' || (kieu[i] === 'ol' && (kieu[i - 1] === 'ol' || kieu[i + 1] === 'ol'))) {
        var bot = DAU_DONG.exec(chuKhoi(k))[0].length; k.the = kieu[i];
        k.manh.forEach(function (m) { var n = Math.min(bot, m.chu.length); m.chu = m.chu.slice(n); bot -= n; });
      }
      return k.the === 'figure' || gon(k);
    }), { boAnh: ks.boAnh });
  }
  function docChu(t) { // chữ thường, có thể mang ký hiệu Markdown của ChatGPT: "## tiêu đề", "**đậm**"
    return tachDong(t.replace(/\r/g, '').split('\n').map(function (x) {
      var h = /^\s*(#{1,6})\s+/.exec(x), k = { the: !h ? 'p' : h[1].length > 2 ? 'h3' : 'h2', manh: [] };
      (h ? x.slice(h[0].length) : x).split(/\*\*(?=\S)(.+?)\*\*/).forEach(function (m, i) { k.manh.push({ chu: m, b: i % 2 === 1, a: '' }); });
      return k;
    }).filter(gon));
  }
  function xuatChu(manh) {
    var h = '', a = '';
    manh.forEach(function (m) {
      var t = esc(m.chu).replace(/\n/g, '<br>');
      if (m.a !== a) { h += (a ? '</a>' : '') + (m.a ? '<a href="' + esc(m.a) + '">' : ''); a = m.a; }
      h += m.b ? '<strong>' + t + '</strong>' : t;
    });
    return h + (a ? '</a>' : '');
  }
  function xuat(ks, khungAnh) {
    var h = '', ds = '', so = 0; // so: đã đánh số tới mấy. Giữa hai bước chỉ có ảnh thì đánh số tiếp, không quay lại số 1
    ks.forEach(function (k) {
      var la = /l$/.test(k.the) ? k.the : '', the = la ? 'li' : k.the;
      if (la !== 'ol' && the !== 'figure') so = 0;
      if (ds !== la) { h += (ds ? '</' + ds + '>' : '') + (la ? '<' + la + (la === 'ol' && so ? ' start="' + (so + 1) + '"' : '') + '>' : ''); ds = la; }
      if (la === 'ol') so++;
      h += the !== 'figure' ? '<' + the + (k.luuY && the === 'p' ? ' class="note"' : '') + '>' + xuatChu(k.manh) + '</' + the + '>'
        : khungAnh ? khungAnh(k) : '<figure><img src="' + esc(k.src) + '" alt="' + esc(k.alt) + '">' + (k.alt ? '<figcaption>' + esc(k.alt) + '</figcaption>' : '') + '</figure>';
    });
    return h + (ds ? '</' + ds + '>' : '');
  }
  function phan(html) { return new DOMParser().parseFromString(html, 'text/html').body; } // đọc HTML mà không chạy mã, không tải ảnh trong đó

  /** o = { hop: khung chứa, html, doi: gọi khi bài đổi, tai(tệp) -> Promise link ảnh, xem(link ảnh) -> địa chỉ để hiện, trang() -> [{ ten, den, loai }] để gắn link, bao(chữ) } */
  window.SOAN = function (o) {
    o.hop.innerHTML = '<div class="so-n" role="toolbar" aria-label="Kiểu chữ">' + NUT.map(function (n) { return '<button type="button" data-k="' + n[0] + '">' + n[1] + '</button>'; }).join('') + '</div>' +
      '<div class="so-b post-body" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Nội dung bài viết" data-nhac="Viết ở đây, hoặc dán bài từ Word, Facebook, Zalo vào."></div>' +
      '<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>';
    var goc = o.hop.querySelector('.so-b'), thanh = o.hop.querySelector('.so-n'), tep = o.hop.querySelector('input[type=file]');
    var cho = null, dangTai = 0, soTai = 0; // cho: chỗ con trỏ lần cuối trong khung, để bấm nút ngoài khung vẫn chèn đúng chỗ
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand('styleWithCSS', false, false); } catch (e) {}

    function khungAnh(k) {
      return '<figure contenteditable="false"><img src="' + esc(o.xem(k.src)) + '" data-t="' + esc(k.src) + '" alt=""><div><input class="in" maxlength="150" placeholder="Ảnh này chụp gì?" aria-label="Lời mô tả ảnh" value="' + esc(k.alt) + '">' +
        '<button type="button" data-f="l" aria-label="Đưa ảnh lên trên">↑</button><button type="button" data-f="x" aria-label="Đưa ảnh xuống dưới">↓</button><button type="button" data-f="b">Bỏ ảnh</button></div></figure>';
    }
    function layHtml() { return xuat(docKhoi(goc)); }
    function ve(html) { goc.innerHTML = xuat(docKhoi(phan(html)), khungAnh); nan(); }
    function khoi() { return mang(goc.querySelectorAll(':scope>p,:scope>h2,:scope>h3,:scope>ul>li,:scope>ol>li,:scope>figure')); }
    function khoiTai(n) { while (n && n !== goc) { if (n.nodeType === 1 && /^(?:P|H2|H3|LI|FIGURE)$/.test(n.nodeName)) return n; n = n.parentNode; } return null; }
    function rong(k) { return !k.textContent.trim() && !k.querySelector('img'); }
    function tao(the, chu) { var x = document.createElement(the); if (chu) x.textContent = chu; else x.appendChild(document.createElement('br')); return x; }

    /* Con trỏ */
    function vung() { // vùng đang chọn trong khung; chưa bấm vào khung thì là cuối bài
      var r = dangO() ? getSelection().getRangeAt(0) : cho;
      if (r && goc.contains(r.startContainer) && r.startContainer !== goc) return r;
      r = document.createRange(); r.selectNodeContents(khoi().filter(function (k) { return k.nodeName !== 'FIGURE'; }).pop() || goc); r.collapse(false); return r;
    }
    function dat(r) { goc.focus({ preventScroll: true }); var s = getSelection(); s.removeAllRanges(); s.addRange(r); cho = r.cloneRange(); }
    function datTai(n, vt) { var r = document.createRange(); r.setStart(n, vt); r.collapse(true); dat(r); }
    function dangO() { var s = getSelection(); return s.rangeCount > 0 && goc.contains(s.anchorNode) && goc.contains(s.focusNode); }
    function giuCho(lam) { // làm xong con trỏ vẫn ở chữ cũ: chữ chỉ bị chuyển chỗ, không bị viết lại
      var o = dangO(), r = vung(), a = [r.startContainer, r.startOffset, r.endContainer, r.endOffset], thay = lam() || [];
      thay.forEach(function (x) { if (a[0] === x[0]) a[0] = x[1]; if (a[2] === x[0]) a[2] = x[1]; });
      if (!goc.contains(a[0]) || !goc.contains(a[2])) return;
      function dai(n) { return n.nodeType === 3 ? n.data.length : n.childNodes.length; }
      var m = document.createRange(); m.setStart(a[0], Math.min(a[1], dai(a[0]))); m.setEnd(a[2], Math.min(a[3], dai(a[2]))); if (o) dat(m); else cho = m;
    }

    /* Hoàn tác: giữ từng bản của bài, vì nhiều thao tác ở đây trình duyệt không tự hoàn tác được */
    var truoc = [], sau = [], nay = null, luc = 0;
    function duong(n) { var d = []; while (n && n !== goc) { d.unshift(mang(n.parentNode.childNodes).indexOf(n)); n = n.parentNode; } return d; }
    function chup(go) { // go: đang gõ liền mạch thì cả nhịp gõ tính là một bước
      var h = goc.innerHTML, r = vung();
      if (nay && nay.h === h) return;
      if (nay && !(go && Date.now() - luc < 900)) { truoc.push(nay); truoc = truoc.slice(-100); }
      sau = []; luc = go ? Date.now() : 0; nay = { h: h, c: duong(r.startContainer), i: r.startOffset };
    }
    function lui(tu, sang) {
      if (!tu.length) return;
      sang.push(nay); nay = tu.pop(); luc = 0; goc.innerHTML = nay.h;
      mang(goc.querySelectorAll('.up')).forEach(function (f) { if (!f.dataset.up || +f.dataset.up <= soTai - dangTai) f.remove(); }); // ảnh đã tải xong thì bỏ khung chờ cũ
      var n = goc; nay.c.every(function (i) { return n.childNodes[i] ? (n = n.childNodes[i]) : false; });
      datTai(n, Math.min(nay.i, n.nodeType === 3 ? n.data.length : n.childNodes.length)); bao();
    }
    function bao() { goc.classList.toggle('trong', khoi().every(rong)); nutSang(); o.doi(); }
    function xong(go) { nan(); chup(go); bao(); }

    /** Nắn lại khung sau mỗi lần sửa: chữ trần thành đoạn văn, bỏ kiểu chữ lạ trình duyệt tự thêm, hai danh sách liền nhau thành một. */
    function nan() {
      function tran(x) { return x.nodeType === 3 ? x.data.trim() : x.nodeType === 1 && !KHOI.test(x.nodeName); }
      var la = mang(goc.querySelectorAll('span,font,[style]:not(ol),:scope>div')), ds = mang(goc.querySelectorAll(':scope>ul+ul,:scope>ol+ol'));
      if (la.length || ds.length || mang(goc.childNodes).some(tran)) giuCho(function () {
        for (var x = goc.firstChild, p = null, s; x; x = s) { s = x.nextSibling; if (!tran(x)) { p = null; continue; } if (!p) x.before(p = document.createElement('p')); p.appendChild(x); }
        la.forEach(function (x) {
          if (/^(?:SPAN|FONT)$/.test(x.nodeName)) { while (x.firstChild) x.before(x.firstChild); x.remove(); }
          else if (x.nodeName === 'DIV' && x.parentNode === goc) { var p = document.createElement('p'); while (x.firstChild) p.appendChild(x.firstChild); x.replaceWith(p); }
          else x.removeAttribute('style');
        });
        ds.forEach(function (x) { var y = x.previousElementSibling; while (x.firstChild) y.appendChild(x.firstChild); x.remove(); });
      });
      if (!goc.lastElementChild || goc.lastElementChild.nodeName === 'FIGURE') goc.appendChild(tao('p')); // luôn có chỗ để gõ tiếp dưới ảnh
      var so = 0; mang(goc.children).forEach(function (x) { // đánh số tiếp qua ảnh, giống xuat()
        if (x.nodeName === 'OL') { if (so) x.style.counterReset = 's ' + so; else x.removeAttribute('style'); so += x.children.length; } else if (x.nodeName !== 'FIGURE') so = 0;
      });
    }

    /* Kiểu của từng đoạn */
    function kieuCua(k) { return k.nodeName === 'LI' ? k.parentNode.nodeName.toLowerCase() : k.classList.contains('note') ? 'note' : k.nodeName.toLowerCase(); }
    function doiKieu(k, kieu) {
      var ds = k.nodeName === 'LI' && k.parentNode, la = /l$/.test(kieu), moi = document.createElement(la ? 'li' : kieu === 'note' ? 'p' : kieu), x = moi;
      if (ds) { var cuoi = ds.cloneNode(false); while (k.nextSibling) cuoi.appendChild(k.nextSibling); ds.after(k, cuoi); if (!cuoi.children.length) cuoi.remove(); if (!ds.children.length) ds.remove(); }
      if (kieu === 'note') moi.className = 'note';
      while (k.firstChild) moi.appendChild(k.firstChild);
      if (la) { x = document.createElement(kieu); x.appendChild(moi); }
      k.replaceWith(x);
      return moi;
    }
    function dangChon() { var r = vung(), a = khoi().filter(function (k) { return k.nodeName !== 'FIGURE' && r.intersectsNode(k); }); return a.length ? a : [khoiTai(r.startContainer)].filter(Boolean); }
    function kieu(k) {
      dat(vung());
      giuCho(function () {
        var ds = dangChon(), bo = ds.every(function (x) { return kieuCua(x) === k; });
        return ds.map(function (x) { return [x, doiKieu(x, bo ? 'p' : k)]; });
      });
      xong();
    }
    function nutSang() { // nút đang bật: con trỏ đang ở kiểu nào
      var s = getSelection(), k = s.rangeCount && goc.contains(s.anchorNode) && khoiTai(s.anchorNode), v = k && kieuCua(k), dam = false;
      try { dam = !!k && !/^h/.test(v) && document.queryCommandState('bold'); } catch (e) {}
      mang(thanh.children).forEach(function (b) { var n = b.dataset.k; if (n === 'z') b.disabled = !truoc.length; else if (n !== 'anh') b.setAttribute('aria-pressed', n === 'b' ? dam : n === 'a' ? !!(k && s.anchorNode.parentElement.closest('a')) : n === v); });
    }

    function soTruoc(k) { var x = k.previousElementSibling; while (x && x.nodeName === 'FIGURE') x = x.previousElementSibling; return x && x.nodeName === 'OL' ? (+/\d+$/.exec(x.style.counterReset || 0)[0]) + x.children.length : 0; } // các bước ngay phía trên đã đánh số tới mấy

    /* Chèn: dán bài, thêm ảnh */
    function chen(nut) { // chèn các đoạn vào chỗ con trỏ, đoạn đang đứng được cắt đôi ở đó
      var r = vung(); r.deleteContents();
      var k = khoiTai(r.startContainer), cuoi = nut[nut.length - 1];
      if (!k || k.nodeName === 'FIGURE') { if (k) k.after.apply(k, nut); else goc.append.apply(goc, nut); }
      else {
        var nua = document.createRange(), duoi = k.cloneNode(false), ds = k.nodeName === 'LI' && k.parentNode; nua.setStart(r.startContainer, r.startOffset); nua.setEnd(k, k.childNodes.length); duoi.appendChild(nua.extractContents());
        if (ds) { var phanSau = ds.cloneNode(false); if (!rong(duoi)) phanSau.appendChild(duoi); while (k.nextSibling) phanSau.appendChild(k.nextSibling); ds.after.apply(ds, nut); if (phanSau.children.length) cuoi.after(phanSau); if (rong(k)) k.remove(); if (!ds.children.length) ds.remove(); }
        else { k.after.apply(k, nut); if (!rong(duoi)) cuoi.after(duoi); if (rong(k)) k.remove(); }
      }
      var c = /^[UO]L$/.test(cuoi.nodeName) ? cuoi.lastChild : cuoi; nan();
      if (c.nodeName === 'FIGURE') { c = c.nextElementSibling; c = /^[UO]L$/.test(c.nodeName) ? c.firstChild : c; if (c.nodeName !== 'FIGURE') datTai(c, 0); }
      else { var e = document.createRange(); e.selectNodeContents(c); e.collapse(false); dat(e); }
    }
    function nutTu(html) { var t = document.createElement('div'); t.innerHTML = html; return mang(t.childNodes); }
    function dan(ks, tho) {
      if (ks.length === 1 && ks[0].the === 'p') { // một câu ngắn thì nằm ngay trong đoạn đang gõ, giữ khoảng trắng hai đầu
        var r = vung(), ds = nutTu((/^\s/.test(tho) ? '&nbsp;' : '') + xuatChu(ks[0].manh) + (/\s$/.test(tho) ? '&nbsp;' : '')), c = ds[ds.length - 1]; r.deleteContents(); ds.slice().reverse().forEach(function (x) { r.insertNode(x); });
        r.setStartAfter(c); r.collapse(true); dat(r);
      } else if (ks.length) chen(nutTu(xuat(ks, khungAnh)));
      xong();
      if (ks.boAnh) o.bao(ks.boAnh + ' ảnh không dán theo được. Bấm “Thêm ảnh” để chọn ảnh từ máy.');
      var s = getSelection(); if (s.rangeCount) hienCho(s.getRangeAt(0));
    }
    function hienCho(r) { var b = r.getBoundingClientRect(); if (!b.height && r.startContainer.nodeType === 1) b = r.startContainer.getBoundingClientRect(); if (b.top < 150 || b.bottom > innerHeight - 110) scrollTo({ top: scrollY + b.top - innerHeight / 2 }); }
    function themAnh(ds) {
      ds = ds.filter(function (f) { return /^image\//.test(f.type); }); if (!ds.length) return;
      var kh = ds.map(function (f) { var x = document.createElement('figure'); x.className = 'up'; x.contentEditable = 'false'; x.dataset.up = ++soTai; dangTai++; return x; });
      var r = vung(), k = khoiTai(r.startContainer), dau = document.createRange(); // ảnh nằm dưới đoạn đang đứng, không cắt đôi câu chữ; con trỏ ở đầu đoạn thì nằm trên
      if (k && k.nodeName !== 'FIGURE') { dau.selectNodeContents(k); dau.setEnd(r.startContainer, r.startOffset); if (dau.toString().trim()) { dau.selectNodeContents(k); dau.collapse(false); dat(dau); } }
      chen(kh); chup(); bao();
      ds.reduce(function (q, f, i) { // lần lượt từng ảnh, giữ đúng thứ tự đã chọn
        return q.then(function () { return o.tai(f); }).then(function (t) { if (kh[i].isConnected || goc.querySelector('[data-up="' + kh[i].dataset.up + '"]')) (goc.querySelector('[data-up="' + kh[i].dataset.up + '"]')).replaceWith(nutTu(khungAnh({ src: t, alt: '' }))[0]); }, function (e) { var x = goc.querySelector('[data-up="' + kh[i].dataset.up + '"]'); if (x) x.remove(); o.bao(e.message); })
          .then(function () { dangTai--; nan(); nay = { h: goc.innerHTML, c: [], i: 0 }; bao(); });
      }, Promise.resolve()).then(function () { var i = goc.querySelector('figure input[value=""]'); if (i) { i.focus({ preventScroll: true }); i.closest('figure').scrollIntoView({ block: 'center' }); } });
    }

    /* Link */
    function linkTai() { var n = vung().startContainer; n = n.nodeType === 3 ? n.parentNode : n; return n.closest('a'); }
    function moLink() {
      var r = vung().cloneRange(), a = linkTai(), d = document.createElement('dialog'), ds = o.trang(), chu = motDong(a ? a.textContent : r.toString()); d.className = 'so-l';
      d.innerHTML = '<form method="dialog"><h2>' + (chu ? 'Dẫn “' + esc(chu.length > 50 ? chu.slice(0, 50) + '…' : chu) + '” tới trang nào?' : 'Chèn link tới trang nào?') + '</h2><input class="in" type="text" enterkeyhint="go" autocomplete="off" placeholder="Tìm trang, hoặc dán link vào đây" aria-label="Tìm trang hoặc dán link" value="' + (a ? esc(a.getAttribute('href')) : '') + '"><ul></ul>' +
        '<div>' + (a ? '<button type="button" class="linkbtn" data-bo="1">Bỏ link này</button>' : '') + '<button class="btn ghost dark" value="">Đóng</button></div></form>';
      var tim = d.querySelector('input'), ul = d.querySelector('ul'), khop = [];
      function loc() {
        var u = linkSach(tim.value), tu = SEO.khongDau(u ? '' : tim.value).split(/[^a-z0-9]+/).filter(Boolean), gan = SEO.khongDau(chu).split(/[^a-z0-9]+/).filter(Boolean);
        khop = ds.map(function (t, i) { var x = ' ' + SEO.khongDau(t.ten).replace(/[^a-z0-9]+/g, ' ') + ' '; return { t: t, i: i, co: tu.every(function (w) { return x.indexOf(w) >= 0; }), d: gan.filter(function (w) { return x.indexOf(' ' + w + ' ') >= 0; }).length }; })
          .filter(function (x) { return x.co; }).sort(function (x, y) { return y.d - x.d || x.i - y.i; }).map(function (x) { return x.t; });
        if (u && !(a && u === a.getAttribute('href'))) khop.unshift({ ten: u.replace(/^https?:\/\//, ''), den: u, loai: 'Dẫn tới link này' });
        ul.innerHTML = khop.slice(0, 40).map(function (t, i) { return '<li><button type="button" data-i="' + i + '"><b>' + esc(t.ten) + '</b><small>' + esc(t.loai) + '</small></button></li>'; }).join('') || '<li><p>Không có trang nào tên như vậy.</p></li>';
      }
      function lam(den, ten) {
        d.close(); dat(r);
        if (a && !den) { giuCho(function () { while (a.firstChild) a.before(a.firstChild); a.remove(); }); }
        else if (a) a.setAttribute('href', den);
        else if (r.collapsed) {
          var m = document.createElement('a'), n = r.startContainer; m.href = den; m.textContent = ten;
          if (n.nodeType === 3 && /\S/.test(n.data[r.startOffset - 1] || ' ')) { r.insertNode(document.createTextNode(' ')); r.collapse(false); }
          r.insertNode(m); r.setStartAfter(m); r.collapse(true); dat(r);
        } else document.execCommand('createLink', false, den);
        xong();
      }
      tim.addEventListener('input', loc);
      d.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target === tim) { e.preventDefault(); if (khop[0]) lam(khop[0].den, khop[0].ten); } });
      d.addEventListener('click', function (e) { var b = e.target.closest('button'); if (e.target === d) d.close(); else if (b && b.dataset.i) lam(khop[b.dataset.i].den, khop[b.dataset.i].ten); else if (b && b.dataset.bo) lam(''); });
      d.addEventListener('close', function () { d.remove(); });
      document.body.appendChild(d); loc(); d.showModal();
    }

    /* Nối với bảng Chuẩn SEO: vị trí tính theo SEO.docBai(html).chu */
    function dongBo() { ve(layHtml()); } // đưa khung về đúng bản sạch để vị trí từng chữ khớp nhau
    function chuCua(k) { return k.nodeName === 'FIGURE' ? k.querySelector('input').value : mang(k.querySelectorAll('br')).length ? chuKhoi(docKhoi(boc(k))[0] || { manh: [] }) : k.textContent; }
    function boc(k) { var d = document.createElement('div'); d.appendChild(k.cloneNode(true)); return d; }
    function diem(k, n, cuoi) { // ký tự thứ n của một đoạn nằm ở đâu
      var w = document.createTreeWalker(k, 5), x;
      while ((x = w.nextNode())) {
        var d = x.nodeType === 3 ? x.data.length : x.nodeName === 'BR' ? 1 : 0;
        if (x.nodeType === 3 ? n < d || (cuoi && n === d) : d && n < d) return x.nodeType === 3 ? [x, n] : [x.parentNode, mang(x.parentNode.childNodes).indexOf(x)];
        n -= d;
      }
      return [k, k.childNodes.length];
    }
    function doan(k, tu, den) { var r = document.createRange(), a = diem(k, tu), b = diem(k, den, true); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]); return r; }
    function tim(vt) { // vị trí trong cả bài -> đoạn nào, chữ thứ mấy trong đoạn
      var ra = null; khoi().some(function (k) { var d = chuCua(k).length; if (!d) return false; if (vt < d) { ra = { k: k, vt: vt }; return true; } vt -= d + 1; return false; }); return ra;
    }
    function thay(k, tu, den, chu) {
      if (k.nodeName === 'FIGURE') { var i = k.querySelector('input'); i.value = i.value.slice(0, tu) + chu + i.value.slice(den); i.setAttribute('value', i.value); return; }
      var r = doan(k, tu, den), n = r.startContainer;
      if (n === r.endContainer && n.nodeType === 3) n.replaceData(r.startOffset, den - tu, chu); else { r.deleteContents(); if (chu) r.insertNode(document.createTextNode(chu)); }
    }
    function timCum(cum) { // chỗ đầu tiên có cụm này trong đoạn văn, chưa nằm trong link nào
      var re = new RegExp('(^|[^\\p{L}\\p{M}\\d])(' + cum.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\p{L}\\p{M}\\d])', 'giu'), ra = null;
      khoi().some(function (k) {
        if (!/^(?:P|LI)$/.test(k.nodeName)) return false;
        var m, t = SEO.nfc(k.textContent); if (t !== k.textContent || k.querySelector('br')) return false; re.lastIndex = 0;
        while ((m = re.exec(t))) { var tu = m.index + m[1].length, r = doan(k, tu, tu + m[2].length); if (!mang(k.querySelectorAll('a')).some(function (a) { return r.intersectsNode(a); })) { ra = r; return true; } }
        return false;
      });
      return ra;
    }

    /* Sự kiện */
    thanh.addEventListener('mousedown', function (e) { e.preventDefault(); }); // bấm nút không làm mất vùng đang chọn
    thanh.addEventListener('click', function (e) {
      var b = e.target.closest('button'), k = b && b.dataset.k; if (!b) return;
      if (k === 'z') lui(truoc, sau);
      else if (k === 'anh') tep.click();
      else if (k === 'a') moLink();
      else if (k === 'b') { dat(vung()); if (!/^h/.test(kieuCua(khoiTai(vung().startContainer) || goc))) { document.execCommand('bold'); xong(); } }
      else kieu(k);
    });
    tep.addEventListener('change', function () { themAnh(mang(tep.files)); tep.value = ''; });
    goc.addEventListener('input', function (e) {
      if (e.target.nodeName === 'INPUT') { e.target.setAttribute('value', e.target.value); chup(true); return o.doi(); }
      if (e.isComposing) return; // đang bỏ dấu dở, chờ compositionend
      var s = getSelection(), k = s.rangeCount && khoiTai(s.anchorNode), m;
      if (k && e.inputType === 'insertParagraph' && rong(k) && k.nodeName !== 'LI' && kieuCua(k) !== 'p') { var p = tao('p'); k.replaceWith(p); datTai(p, 0); } // Enter cuối tiêu đề hoặc ô lưu ý thì gõ tiếp chữ thường
      else if (k && kieuCua(k) === 'p' && (m = /^(?:[-*•+–]|(\d{1,2})[.)])[ \u00a0]$/.exec(k.textContent)) && (!m[1] || +m[1] === soTruoc(k) + 1)) { k.textContent = ''; k.appendChild(document.createElement('br')); datTai(doiKieu(k, m[1] ? 'ol' : 'ul'), 0); } // gõ "- " hoặc "1. " đầu dòng
      xong(/^(?:insertText|insertCompositionText|deleteContent(?:Back|For)ward)$/.test(e.inputType));
    });
    goc.addEventListener('compositionend', function () { setTimeout(function () { if (goc.isConnected) xong(true); }); });
    goc.addEventListener('beforeinput', function (e) { if (/^history/.test(e.inputType) && e.target.nodeName !== 'INPUT') { e.preventDefault(); if (e.inputType === 'historyUndo') lui(truoc, sau); else lui(sau, truoc); } });
    goc.addEventListener('keydown', function (e) {
      if (e.target.nodeName === 'INPUT') { if (e.key === 'Enter') e.preventDefault(); return; }
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      var p = e.key.toLowerCase();
      if (p === 'z' || p === 'y') { e.preventDefault(); if (p === 'y' || e.shiftKey) lui(sau, truoc); else lui(truoc, sau); }
      else if (p === 'k') { e.preventDefault(); moLink(); }
    });
    goc.addEventListener('paste', function (e) {
      if (e.target.nodeName === 'INPUT') return;
      e.preventDefault(); e.stopPropagation();
      var d = e.clipboardData, h = d.getData('text/html'), t = d.getData('text/plain'), f = mang(d.files);
      if (f.length && !t.trim()) return themAnh(f);
      dan(h ? tachDong(docKhoi(phan(h))) : docChu(t), t);
    });
    goc.addEventListener('dragover', function (e) { if (mang(e.dataTransfer.types).indexOf('Files') >= 0) e.preventDefault(); });
    goc.addEventListener('drop', function (e) {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault(); var r = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY); if (r && goc.contains(r.startContainer)) dat(r); themAnh(mang(e.dataTransfer.files));
    });
    goc.addEventListener('click', function (e) {
      var b = e.target.closest('figure button'), a = e.target.closest('a'); if (a) e.preventDefault(); if (!b) return;
      var f = b.closest('figure'), v = b.dataset.f;
      if (v === 'b') f.remove(); else if (v === 'l' && f.previousElementSibling) f.previousElementSibling.before(f); else if (v === 'x' && f.nextElementSibling) f.nextElementSibling.after(f);
      xong(); if (v !== 'b') { b.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); }
    });
    document.addEventListener('selectionchange', function nghe() {
      if (!goc.isConnected) return document.removeEventListener('selectionchange', nghe);
      var s = getSelection(); if (s.rangeCount && goc.contains(s.anchorNode) && goc.contains(s.focusNode) && s.anchorNode !== goc) { cho = s.getRangeAt(0).cloneRange(); nutSang(); }
    });

    ve(o.html || ''); chup(); goc.classList.toggle('trong', khoi().every(rong)); nutSang();
    return {
      html: layHtml,
      dat: function (h) { ve(h); xong(); },
      dangTai: function () { return dangTai > 0; },
      sua: function (loi) { dongBo(); loi.slice().sort(function (a, b) { return b.tu - a.tu; }).forEach(function (l) { var c = tim(l.tu); if (c) thay(c.k, c.vt, c.vt + l.den - l.tu, l.dung[0]); }); xong(); },
      doiChu: function (f) { // f: chữ cũ -> chữ mới, làm từng đoạn, giữ chữ đậm và link ở phần không đổi
        dongBo();
        khoi().forEach(function (k) {
          var cu = chuCua(k), moi = f(cu), a = 0, b = 0, d; if (moi === cu) return;
          if (moi.length === cu.length && k.nodeName !== 'FIGURE') { var w = document.createTreeWalker(k, 5), x, vt = 0; while ((x = w.nextNode())) { d = x.nodeType === 3 ? x.data.length : x.nodeName === 'BR' ? 1 : 0; if (x.nodeType === 3) x.data = moi.substr(vt, d); vt += d; } return; }
          d = Math.min(cu.length, moi.length); while (a < d && cu[a] === moi[a]) a++; while (b < d - a && cu[cu.length - 1 - b] === moi[moi.length - 1 - b]) b++;
          thay(k, a, cu.length - b, moi.slice(a, moi.length - b)); if (rong(k) && !moi) k.remove();
        });
        mang(goc.querySelectorAll('ul:empty,ol:empty')).forEach(function (x) { x.remove(); }); xong();
      },
      coCum: function (cum) { return !!timCum(cum); },
      ganLink: function (cum, den) { dongBo(); var r = timCum(cum); if (!r) return; var a = document.createElement('a'); a.href = den; a.appendChild(r.extractContents()); r.insertNode(a); xong(); hienCho(r); },
      toi: function (l) { // l: lỗi cần xem, bôi sẵn đúng chữ đó
        var c = null; if (l) { dongBo(); c = tim(l.tu); }
        if (c && c.k.nodeName === 'FIGURE') { var i = c.k.querySelector('input'); i.focus({ preventScroll: true }); i.setSelectionRange(c.vt, c.vt + l.den - l.tu); return c.k.scrollIntoView({ block: 'center' }); }
        var r = c ? doan(c.k, c.vt, c.vt + l.den - l.tu) : vung(); dat(r); hienCho(r);
      }
    };
  };
  SOAN.sach = function (html) { return xuat(docKhoi(phan(html))); };
  SOAN.dan = function (html, chu) { var k = html ? tachDong(docKhoi(phan(html))) : docChu(chu); return { html: xuat(k), boAnh: k.boAnh || 0 }; }; // để thử: dán đoạn này thì ra gì
})();
