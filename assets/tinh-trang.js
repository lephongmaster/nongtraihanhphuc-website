/* Dòng báo tình trạng máy tự cập nhật web, nằm dưới tiêu đề mục Sản phẩm và Bài viết, để chủ web tự biết mà không phải hỏi ai.
 * Chỉ đọc thông tin công khai của GitHub, không gửi gì đi. Không hỏi được thì không hiện gì.
 * - Có mục chưa lên được: hiện đúng lời máy báo (issue do _src/nguon/tu_dong.py mở), trong đó đã nói mục nào, vì sao, sửa thế nào.
 * - Máy nghỉ quá lâu: chỉ chỗ bấm cho máy chạy lại.
 * - Bình thường: ghi lần chạy gần nhất. */
(function () {
  'use strict';
  var KHO = 'lephongmaster/nongtraihanhphuc-website', TEN = 'Máy tự cập nhật web cần xem lại', NGHI = 5 * 36e5, nho = null; // NGHI: bình thường máy chạy cách nhau chưa tới 70 phút
  function lay(d) { return fetch('https://api.github.com/repos/' + KHO + '/' + d).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function hoi() { // người chưa đăng nhập GitHub chỉ được hỏi 60 lần một giờ, nên câu trả lời dùng lại trong 5 phút
    if (nho && Date.now() - nho.luc < 3e5) return Promise.resolve(nho);
    return Promise.all([lay('actions/workflows/tu-dong.yml/runs?branch=main&per_page=10&exclude_pull_requests=true'), lay('issues?state=open&creator=github-actions%5Bbot%5D&per_page=20')]).then(function (a) {
      var luot = a[0].workflow_runs, xong = luot.filter(function (x) { return x.conclusion === 'success'; })[0], thu = a[1].filter(function (x) { return x.title === TEN; })[0];
      return nho = { luc: Date.now(), dang: luot.some(function (x) { return x.status === 'in_progress'; }), xong: xong ? Date.parse(xong.updated_at) : 0, thu: thu ? thu.body : '' };
    });
  }
  function gio(t) {
    var d = new Date(t), hai = function (n) { return ('0' + n).slice(-2); };
    return hai(d.getHours()) + ':' + hai(d.getMinutes()) + (d.toDateString() === new Date().toDateString() ? '' : ' ngày ' + d.getDate() + '/' + (d.getMonth() + 1));
  }
  function loiMay(t, esc) { // phần đầu lá thư, viết cho chủ web; phần chi tiết và dòng ẩn phía sau thì bỏ
    return t.split(/<details>|<!--/)[0].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').trim().split(/\n\s*\n/).map(function (d) {
      return /^- /.test(d) ? '<ul>' + d.split('\n').map(function (x) { return '<li>' + esc(x.replace(/^- /, '')) + '</li>'; }).join('') + '</ul>' : '<p>' + esc(d) + '</p>';
    }).join('');
  }
  window.TINH_TRANG = function (app, esc) {
    if (window.SHOP_DEMO) return; // bản xem thử không gọi ra ngoài
    var dau = app.querySelector('.ql-head');
    hoi().then(function (k) {
      if (!app.contains(dau)) return; // đã chuyển sang mục khác
      var cu = app.querySelector('.tt'); if (cu) cu.remove();
      var d = document.createElement('div'), nghi = Date.now() - k.xong > NGHI && !k.dang; d.className = 'tt ' + (k.thu || nghi ? 'note' : 'hint');
      d.innerHTML = k.thu ? loiMay(k.thu, esc)
        : nghi ? '<p>Máy tự cập nhật web đang nghỉ' + (k.xong ? ' từ ' + gio(k.xong) : '') + '. Web vẫn chạy, chỉ có bài và trang sản phẩm mới phải chờ.</p><p>Cho máy chạy lại: mở <a href="https://github.com/' + KHO + '/actions/workflows/tu-dong.yml" target="_blank" rel="noopener">trang của máy</a>, đăng nhập GitHub, có nút “Enable workflow” thì bấm, rồi bấm “Run workflow” hai lần.</p>'
        : 'Máy đưa bài và trang sản phẩm lên web: ' + (k.dang ? 'đang chạy.' : 'chạy lần cuối lúc ' + gio(k.xong) + ', không có lỗi.');
      dau.insertAdjacentElement('afterend', d);
    }).catch(function () {});
  };
})();
