/* Bảng "Chuẩn SEO" trong khung soạn của trang quản lý: xem thử kết quả Google, điểm, từng gợi ý và nút sửa.
 * Luật chấm ở seo.js. Dùng chung cho sản phẩm (quan-ly.js) và bài viết (bai-viet.js). */
(function () {
  'use strict';
  var K_BO = 'nthp_ql_bo'; // chữ chủ web đã bấm "Bỏ qua": tên riêng, tiếng địa phương
  var TEN_O = { name: 'Tên', desc: 'Mô tả', photos: 'Ảnh', gia: 'Giá bán', tieuDe: 'Tiêu đề', tomTat: 'Tóm tắt', diaChi: 'Địa chỉ trang', html: 'Nội dung', bia: 'Ảnh bìa' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function docBo() { try { return JSON.parse(localStorage.getItem(K_BO)) || []; } catch (e) { return []; } }
  function ghiBo(a) { try { localStorage.setItem(K_BO, JSON.stringify(a.slice(-300))); } catch (e) {} }
  function link(u, t) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + t + '</a>'; }
  function canCu(m) {
    var t = { google: 'Theo Google', uoc: m.nguon ? 'Ước lượng' : 'Kinh nghiệm', luat: 'Luật Quảng cáo' }[m.can];
    return '<span class="seo-g">' + (m.nguon ? link(m.nguon, t) : t) + '</span>';
  }
  function vong(p) { return '<span class="seo-v" style="--p:' + p + '"><b>' + p + '%</b></span>'; }

  /** o = { hop: khung chứa, nut: nút tóm tắt trên thanh lưu, hoi: câu hỏi cụm từ khóa, cum: cụm đã gõ,
   *        lay(bo) -> { trong: chưa gõ gì, ket: kết quả chấm, xem: { ten, mo, duong, gia } hoặc null, ghi: lời ghi chú, trang: link trang đang chạy },
   *        dat(ô, giá trị), sua(ô, [lỗi chính tả]), toi(ô, lỗi chính tả), giu() -> hàm trả lại như cũ, bao(chữ, nhãn nút, hàm) } */
  window.SEO_BANG = function (o) {
    var hop = o.hop, cho = 0, ket = null, $ = function (s) { return hop.querySelector(s); };
    hop.innerHTML = '<div class="seo-h"><div><h2 tabindex="-1">Chuẩn SEO</h2><p role="status"></p></div><div aria-hidden="true"></div></div><p class="note" hidden></p><div class="gg" hidden></div>' +
      '<label class="f">' + esc(o.hoi) + '<input class="in" name="cum" maxlength="80" autocomplete="off" value="' + esc(o.cum) + '"><small></small></label>' +
      '<ul class="seo-l"></ul><details class="adv" hidden><summary></summary><ul class="seo-d"></ul></details><div class="seo-x"></div>';

    function ve() {
      clearTimeout(cho);
      if (!hop.isConnected) return;
      var d; try { d = o.lay(docBo()); } catch (e) { ket = { tong: 0, dat: 0, muc: [] }; hop.hidden = true; if (o.nut) o.nut.hidden = true; return console.error(e); } // phần chấm lỗi thì giấu đi, viết và lưu vẫn chạy
      hop.hidden = false;
      var x = d.xem, k = ket = d.ket, chua = k.muc.filter(function (m) { return !m.dat; }), dat = k.muc.filter(function (m) { return m.dat; }), p = Math.floor(100 * k.dat / k.tong);
      hop.classList.toggle('trong', d.trong);
      $('.seo-h p').textContent = d.trong ? 'Điền tên và nội dung, phần này chấm rồi gợi ý cách sửa ngay.' : chua.length ? 'Đạt ' + k.dat + ' trên ' + k.tong + ' mục, còn ' + chua.length + ' mục nên sửa.' : 'Đạt đủ ' + k.tong + ' mục.';
      $('.seo-h div:last-child').innerHTML = d.trong ? '' : vong(p);
      if (!chua.length) $('.note').hidden = true;
      $('.gg').hidden = d.trong || !x;
      if (x) $('.gg').innerHTML = '<p class="gg-n"><img src="assets/favicon-48.png" alt="" width="26" height="26"><span>Nông Trại Hạnh Phúc<small>' + esc(x.duong) + '</small></span></p><p class="gg-t">' + esc(x.ten) + '</p><p class="gg-m">' + esc(x.mo) + '</p>' + (x.gia ? '<p class="gg-g">' + esc(x.gia) + '</p>' : '');
      $('.f .in').placeholder = k.cum || 'Ví dụ: măng khô Tứ Quý';
      $('.f small').innerHTML = 'Bỏ trống thì tự lấy từ tên. ' + (k.cum ? link('https://trends.google.com/trends/explore?geo=VN&hl=vi&q=' + encodeURIComponent(k.cum), 'Xem khách tìm nhiều hay ít') : '');
      $('.seo-l').innerHTML = d.trong ? '' : chua.map(muc).join('');
      $('details').hidden = d.trong || !dat.length; $('summary').textContent = dat.length + ' mục đã đạt';
      $('.seo-d').innerHTML = dat.map(function (m) { return '<li>' + esc(m.ten) + '</li>'; }).join('');
      $('.seo-x').innerHTML = (d.ghi ? '<p class="hint">' + esc(d.ghi) + '</p>' : '') +
        (d.trang ? '<p class="hint">Thử trang đang chạy bằng công cụ miễn phí của Google: ' + link('https://search.google.com/test/rich-results?url=' + encodeURIComponent(d.trang), 'Google đọc được gì') + ', ' + link('https://pagespeed.web.dev/analysis?hl=vi&url=' + encodeURIComponent(d.trang), 'trang mở nhanh hay chậm') + '.</p>' : '') +
        '<p class="hint">100% là đạt đủ các mục ở đây, không phải lời hứa về thứ hạng. ' + link('https://developers.google.com/search/docs/fundamentals/do-i-need-seo', 'Google cũng nói') + ' không ai cam kết được vị trí đầu tiên.</p>';
      if (o.nut) { o.nut.hidden = d.trong; o.nut.innerHTML = vong(p) + (chua.length ? '<i class="cart-n">' + chua.length + '</i>' : '') + '<span>' + (chua.length ? 'Còn ' + chua.length + ' mục<br>nên sửa' : 'Đủ chuẩn<br>SEO') + '</span>'; o.nut.setAttribute('aria-label', 'Chuẩn SEO ' + p + '%, ' + (chua.length ? 'còn ' + chua.length + ' mục nên sửa' : 'đạt đủ')); }
    }
    function nut(chu, kieu, du) { return '<button type="button" class="' + kieu + '"' + Object.keys(du).map(function (k) { return ' data-' + k + '="' + esc(du[k]) + '"'; }).join('') + '>' + esc(chu) + '</button>'; }
    function muc(m) {
      return '<li><b>' + esc(m.loi) + '</b><p>' + esc(m.sua) + ' ' + canCu(m) + '</p>' + (m.chu ? tungChu(m) : '<div class="seo-n">' +
        (m.nut || []).map(function (n, j) { return nut(n.nhan, 'plus', { ma: m.ma, nut: j }); }).join('') + nut('Tới ô ' + TEN_O[m.o], 'linkbtn', { toi: m.o }) + '</div>') + '</li>';
    }
    function hien(chu, l) { return l.sau ? chu + l.sau : chu.trim(); }
    function tungChu(m) { // từng chữ sai: bấm chữ đỏ để tới chỗ đó, bấm chữ đúng để sửa, hoặc bỏ qua
      var chac = m.chu.filter(function (l) { return l.dung.length === 1; }).length;
      return '<ul class="seo-c">' + m.chu.slice(0, 8).map(function (l, i) {
        return '<li>' + nut(hien(l.sai, l), 'linkbtn sai', { ma: m.ma, chu: i }) + l.dung.map(function (d, j) { return nut(hien(d, l), 'plus', { ma: m.ma, chu: i, dung: j }); }).join('') + (m.khongBo ? '' : nut('Bỏ qua', 'linkbtn', { bo: l.sai })) + '</li>';
      }).join('') + '</ul>' + (m.chu.length > 8 ? '<p>và ' + (m.chu.length - 8) + ' chỗ nữa.</p>' : '') + (chac > 1 ? '<div class="seo-n">' + nut('Sửa hết ' + chac + ' chỗ', 'plus', { het: m.ma }) + '</div>' : '');
    }
    function veNoi(noi, tra) { ve(); $('h2').focus({ preventScroll: true }); o.bao(noi, 'Hoàn tác', function () { tra(); ve(); }); } // nút vừa bấm biến mất nên đưa bàn phím về đầu bảng
    function tim(ma) { return ket.muc.filter(function (m) { return m.ma === ma; })[0]; }

    hop.addEventListener('click', function (e) {
      var b = e.target.closest('button'), s = b && b.dataset, m = s && tim(s.ma || s.het), l = m && s.chu && m.chu[s.chu], tra = o.giu();
      if (!b) return;
      if (s.nut) {
        var n = m.nut[s.nut]; o.dat(n.o, n.gia); veNoi('Đã sửa ô ' + TEN_O[n.o] + '.', tra);
        var trong = typeof n.gia === 'string' && SEO.conTrong(n.gia)[0]; if (trong) o.toi(n.o, trong); // mẫu câu: đưa tới chỗ cần điền luôn
      }
      else if (s.dung) { o.sua(l.o, [Object.assign({}, l, { dung: [l.dung[s.dung]] })]); veNoi('Đã sửa thành “' + hien(l.dung[s.dung], l) + '”.', tra); }
      else if (l) o.toi(l.o, l);
      else if (s.toi) o.toi(s.toi);
      else if (s.bo) { var cu = docBo(); ghiBo(cu.concat(s.bo.toLowerCase())); veNoi('Đã bỏ qua “' + s.bo.trim() + '”.', function () { ghiBo(cu); }); }
      else if (s.het) {
        var chac = m.chu.filter(function (x) { return x.dung.length === 1; });
        chac.map(function (x) { return x.o; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).forEach(function (x) { o.sua(x, chac.filter(function (y) { return y.o === x; })); });
        veNoi('Đã sửa ' + chac.length + ' chỗ.', tra);
      }
    });
    hop.addEventListener('input', function (e) { if (e.target.name === 'cum') o.cum = e.target.value.trim(); });
    hop.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.name === 'cum') { e.preventDefault(); ve(); } }); // Enter ở ô này không phải là bấm Đăng
    function cuon() { hop.scrollIntoView({ block: 'start' }); $('h2').focus({ preventScroll: true }); }
    if (o.nut) o.nut.onclick = cuon;
    ve();
    return {
      cham: function () { clearTimeout(cho); cho = setTimeout(ve, 250); }, // gõ xong một nhịp mới chấm, để máy yếu không giật
      con: function () { ve(); return ket.tong - ket.dat; },
      nhac: function (nut) { $('.note').textContent = 'Còn ' + (ket.tong - ket.dat) + ' mục nên sửa trước khi đăng. Muốn đăng luôn thì bấm “' + nut + '” lần nữa.'; $('.note').hidden = false; cuon(); }
    };
  };
})();
