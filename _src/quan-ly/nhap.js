/* Bản đang soạn dở của sản phẩm và bài viết, giữ trong trình duyệt của máy này: một bản cho thứ đang viết mới, một bản cho mỗi thứ đang sửa.
 * Mở thứ khác ra sửa không được làm mất bản đang có. quan-ly.js và bai-viet.js gọi BAN_NHAP(q, ô nhớ), q là các tiện ích dùng chung. */
(function () {
  'use strict';
  window.BAN_NHAP = function (q, k) {
    function ma(e) { return e.moi || e.isNew ? '' : e.id; } // '' là thứ đang viết mới
    function ds() { var a = q.get(k); return Array.isArray(a) ? a : a ? [a] : []; } // trước đây ô nhớ này chỉ giữ một bản
    function tru(m) { return ds().filter(function (e) { return ma(e) !== m; }); }
    function giu(e) { return q.set(k, [e].concat(tru(ma(e)))); }
    function bo(e) { q.set(k, tru(ma(e))); }
    return {
      giu: giu, bo: bo,
      tim: function (m) { return ds().filter(function (e) { return ma(e) === m; })[0]; },
      // Trang danh sách: mỗi bản dở một dòng. chu: 'Có bài đang viết dở'; ten: trường ghi tên; link(e): chỗ viết tiếp
      ve: function (hop, chu, ten, tiep, link) {
        function lai() {
          hop.innerHTML = ds().map(function (e, i) {
            return '<p class="note">' + chu + (e[ten] ? ': <b>' + q.esc(e[ten]) + '</b>' : '') + '. <a href="#' + link(e) + '">' + tiep + '</a> <button type="button" class="linkbtn" data-i="' + i + '">Bỏ</button></p>';
          }).join('');
        }
        hop.onclick = function (ev) {
          var b = ev.target.closest('button'), e = b && ds()[b.dataset.i]; if (!e) return;
          bo(e); lai(); q.toast('Đã bỏ bản đang soạn dở' + (e[ten] ? ' “' + e[ten] + '”' : '') + '.', 'Hoàn tác', function () { giu(e); lai(); });
        };
        lai();
      },
      // Khung soạn: thứ đang sửa đã được lưu ở máy khác, ở tab khác sau khi mở ra ở đây. Chưa gõ gì thì mở luôn bản mới, gõ rồi thì báo, kẻo lưu đè mất. mo(): mở lại thứ này
      cu: function (e, goi, mo) {
        if (!e.touched) return mo();
        if (document.getElementById('ban-moi')) return;
        var p = document.createElement('p'); p.className = 'note'; p.id = 'ban-moi';
        p.innerHTML = goi + ' đã được sửa ở nơi khác sau khi mở ra ở đây. Bấm lưu ở đây thì bản đó bị thay. <button type="button" class="linkbtn">Mở bản mới nhất</button>';
        p.lastChild.onclick = function () { bo(e); mo(); q.toast('Đang mở bản mới nhất.', 'Quay lại bản đang soạn', function () { giu(e); mo(); }); };
        q.$('.ed-head').insertAdjacentElement('afterend', p);
        if (p.getBoundingClientRect().bottom < 0) q.toast(goi + ' đã được sửa ở nơi khác.', 'Xem', function () { p.scrollIntoView({ block: 'center' }); }); // đang viết ở cuối bài thì không thấy dòng báo ở đầu trang
      }
    };
  };
})();
