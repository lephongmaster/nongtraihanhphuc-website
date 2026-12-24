/* Gợi ý địa chỉ Việt Nam cho ô "Địa chỉ nhận hàng".
 * Dữ liệu: assets/vn-dia-chi.json – 34 tỉnh/thành và 3.321 xã/phường/đặc khu theo địa giới
 * có hiệu lực từ 01/07/2025, kèm tên tỉnh/huyện/xã CŨ (trước sáp nhập) để khách gõ tên cũ vẫn ra.
 * Chỉ gợi ý khi đoạn khách đang gõ (sau dấu phẩy cuối) trùng với đầu một tên có thật,
 * từ 4 chữ cái trở lên (hoặc trùng nguyên tên ngắn như "Huế"). */
(function () {
  'use strict';
  var me = document.currentScript;
  var DATA_URL = (me && me.src ? me.src.replace(/[^\/]*$/, '') : 'assets/') + 'vn-dia-chi.json';

  function fold(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd')
      .toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function lowerAcc(s) { return String(s || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(); }
  // Bỏ chữ chỉ loại đơn vị ở đầu tên: "Xã Phú Lợi" -> "phu loi"
  var PREFIX = /^(thanh pho|thi tran|thi xa|dac khu|phuong|huyen|quan|tinh|xa|tp|tt|tx|p|q|h|x)\s+/;
  var PREFIX_ACC = /^(thành phố|thị trấn|thị xã|đặc khu|phường|huyện|quận|tỉnh|xã|tp\.?|tt\.?|tx\.?|p\.|q\.|h\.|x\.)\s*/;
  function key(s) { return fold(s).replace(PREFIX, ''); }
  function typ(s) { var m = fold(s).match(PREFIX); return m ? ({ tp: 'thanh pho', tt: 'thi tran', tx: 'thi xa', p: 'phuong', q: 'quan', h: 'huyen', x: 'xa' }[m[1]] || m[1]) : ''; }
  function keyAcc(s) { return lowerAcc(s).replace(/[,.;:]+$/, '').replace(PREFIX_ACC, ''); }
  function lowType(n) { return n.replace(/^(Xã|Phường|Thị [Tt]rấn|Huyện|Quận|Thị xã|Thành phố|Tỉnh|Đặc khu)(?=\s)/, function (m) { return m.toLowerCase(); }); }

  var D = null, IDX = null, loading = null;
  function load() {
    if (D) return Promise.resolve(D);
    if (!loading) loading = fetch(DATA_URL).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { D = d; buildIndex(); return d; })
      .catch(function (e) { loading = null; throw e; });
    return loading;
  }

  function buildIndex() {
    var P = D.P, W = D.W, OP = D.OP, OD = D.OD, OW = D.OW, list = [];
    var newKeys = {};
    P.forEach(function (n, i) {
      newKeys[key(n)] = 1;
      list.push({ t: 'p', k: key(n), a: keyAcc(n), p: i, title: n, sub: 'Tỉnh/thành phố', ins: n });
    });
    W.forEach(function (w, i) {
      list.push({ t: 'w', k: key(w[0]), a: keyAcc(w[0]), p: w[1], title: w[0], sub: P[w[1]], ins: w[0] + ', ' + P[w[1]], insShort: w[0] });
    });
    OP.forEach(function (o) {
      if (newKeys[key(o[0])]) return; // tên tỉnh không đổi
      list.push({ t: 'op', k: key(o[0]), a: keyAcc(o[0]), p: o[1], title: o[0] + ' (cũ)', sub: 'Nay thuộc ' + P[o[1]], ins: P[o[1]] });
    });
    OD.forEach(function (o) {
      var np = OP[o[1]][1];
      list.push({ t: 'od', k: key(o[0]), a: keyAcc(o[0]), p: np, title: o[0] + ' (cũ)', sub: OP[o[1]][0] + ' cũ · nay thuộc ' + P[np],
        ins: lowType(o[0]) + ' cũ, ' + P[np], insShort: lowType(o[0]) + ' cũ' });
    });
    OW.forEach(function (o) {
      var d = OD[o[1]], op = OP[d[1]], np = op[1];
      var nw = o[2] >= 0 ? W[o[2]] : null;
      if (nw && key(nw[0]) === key(o[0]) && nw[1] === np) return; // tên xã không đổi: đã có trong danh sách mới
      var note = lowType(o[0]) + ' cũ, ' + lowType(d[0]);
      list.push({ t: 'ow', k: key(o[0]), a: keyAcc(o[0]), p: np, title: o[0] + ' (cũ) · ' + d[0],
        sub: nw ? 'Nay là ' + nw[0] + ', ' + P[np] : 'Nay thuộc ' + P[np],
        ins: nw ? nw[0] + ' (' + note + '), ' + P[np] : o[0] + ', ' + d[0] + ' cũ, ' + P[np],
        insShort: nw ? nw[0] + ' (' + note + ')' : o[0] + ', ' + d[0] + ' cũ' });
    });
    list.forEach(function (e) { e.ty = typ(e.title); });
    IDX = list;
  }

  // Tỉnh/thành (mới hoặc cũ) đã có trong phần chữ còn lại -> ưu tiên kết quả trong tỉnh đó
  function provincesIn(text) {
    var f = ' ' + fold(text) + ' ', hit = {};
    if (f.trim().length < 3) return hit;
    D.P.forEach(function (n, i) { if (f.indexOf(' ' + key(n) + ' ') >= 0) hit[i] = 1; });
    D.OP.forEach(function (o) { if (f.indexOf(' ' + key(o[0]) + ' ') >= 0) hit[o[1]] = 1; });
    if (/ (hcm|tphcm|sai gon|saigon) /.test(f)) D.P.forEach(function (n, i) { if (/Hồ Chí Minh/.test(n)) hit[i] = 1; });
    return hit;
  }

  var BASE = { w: 40, p: 38, op: 22, ow: 18, od: 12 };
  function search(before) {
    // đoạn đang gõ: sau dấu phẩy / chấm phẩy / xuống dòng cuối cùng
    var cut = Math.max(before.lastIndexOf(','), before.lastIndexOf(';'), before.lastIndexOf('\n'));
    var seg = before.slice(cut + 1), segStart = cut + 1;
    if (!/[^\s\d]/.test(seg)) return null;
    // Thử các cụm từ cuối (dài nhất trước): "thôn 3 phú lợi" -> "phú lợi", "lợi"
    var words = [], re = /\S+/g, m;
    while ((m = re.exec(seg))) words.push({ s: m.index, w: m[0] });
    if (!words.length) return null;
    var ctx = provincesIn(before.slice(0, segStart) + ' ' + before.slice(before.length));
    for (var n = Math.min(5, words.length); n >= 1; n--) {
      var from = words[words.length - n].s, raw = seg.slice(from);
      var q = key(raw), qa = keyAcc(raw);
      if (!q) continue;
      var qt = typ(raw);
      if (/^\d/.test(q) && !qt) continue; // "Quận 1", "Phường 3" phải gõ kèm chữ quận/phường
      var exactOnly = q.replace(/[^a-z]/g, '').length < 4;
      var res = [];
      for (var i = 0; i < IDX.length; i++) {
        var e = IDX[i];
        if (e.k.lastIndexOf(q, 0) !== 0) continue;
        var exact = e.k === q;
        if (/^\d/.test(q) && e.ty !== qt) continue;
        if (exactOnly && !exact) continue;
        // trùng tới hết chữ đang gõ: không gợi ý "phu" -> "phú" giữa chừng một từ khác ("phu" vs "phuc")
        var sc = BASE[e.t] + (exact ? 60 : 0) + (e.a.lastIndexOf(qa, 0) === 0 ? 25 : 0) + (ctx[e.p] ? 50 : 0) - (e.k.length - q.length) * 0.3
          + (exact && (e.t === 'p' || e.t === 'op') ? 25 : 0) + (qt && qt === e.ty ? 30 : 0);
        res.push({ e: e, sc: sc });
      }
      if (!res.length) continue;
      // Đã gõ đủ tên tỉnh sau phần ấp, xã thì địa chỉ coi như xong: thôi gợi ý, khỏi che ô ghi chú và nút đặt hàng
      if (segStart + from > 0 && (!qt || qt === 'tinh' || qt === 'thanh pho') && res.some(function (r) { return r.e.t === 'p' && r.e.a === qa; })) return null;
      // Gõ đủ tên tỉnh + có gõ chữ "tỉnh/thành phố" thì ưu tiên tỉnh
      if (/^(tinh|thanh pho|tp)\b/.test(fold(raw))) res.forEach(function (r) { if (r.e.t === 'p' || r.e.t === 'op') r.sc += 40; });
      if (/^(xa|phuong|thi tran|dac khu)\b/.test(fold(raw))) res.forEach(function (r) { if (r.e.t === 'w' || r.e.t === 'ow') r.sc += 20; });
      if (/^(huyen|quan|thi xa)\b/.test(fold(raw))) res.forEach(function (r) { if (r.e.t === 'od') r.sc += 40; });
      res.sort(function (a, b) { return b.sc - a.sc || a.e.title.localeCompare(b.e.title, 'vi'); });
      var seen = {}, out = [];
      for (var j = 0; j < res.length && out.length < 6; j++) {
        var e2 = res[j].e, ins = (ctx[e2.p] && e2.insShort) ? e2.insShort : e2.ins;
        if (seen[ins]) continue; seen[ins] = 1;
        out.push({ e: e2, ins: ins });
      }
      // phần chữ bị thay: bắt đầu ở chữ đầu cụm, lùi lại nếu ngay trước là "xã", "phường"... đã nằm trong cụm rồi
      return { start: segStart + from, items: out };
    }
    return null;
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function attach(ta, onChange) {
    if (!ta || ta._vnaddr) return; ta._vnaddr = 1;
    var wrap = document.createElement('div'); wrap.className = 'addr-wrap';
    ta.parentNode.insertBefore(wrap, ta); wrap.appendChild(ta);
    var box = document.createElement('div'); box.className = 'addr-sug'; box.hidden = true;
    box.innerHTML = '<p class="addr-h">Gợi ý địa chỉ · địa giới mới từ 1/7/2025<button type="button" class="addr-x" tabindex="-1">Đóng</button></p><div role="listbox" id="addr-sug" aria-label="Gợi ý địa chỉ"></div>';
    wrap.appendChild(box);
    ta.setAttribute('aria-autocomplete', 'list'); ta.setAttribute('aria-controls', 'addr-sug');
    var cur = null, active = -1, moLuc = 0, daChon = null;

    function close() { box.hidden = true; cur = null; active = -1; ta.setAttribute('aria-expanded', 'false'); }
    function paint() {
      box.lastChild.innerHTML = cur.items.map(function (it, i) {
        var e = it.e, old = e.t === 'ow' || e.t === 'od' || e.t === 'op';
        return '<button type="button" role="option" tabindex="-1" data-i="' + i + '" class="' + (i === active ? 'on' : '') + (old ? ' old' : '') + '" aria-selected="' + (i === active) + '">' +
          '<b>' + esc(e.title) + '</b><small>' + esc(e.sub) + '</small></button>';
      }).join('');
      if (box.hidden) moLuc = Date.now();
      box.hidden = false; ta.setAttribute('aria-expanded', 'true');
    }
    function update() {
      if (!IDX) return;
      // Danh sách về trễ, hoặc máy tự điền giúp địa chỉ, mà khách không đứng ở ô này: không bung khung, kẻo che nút đặt hàng và bấm nhầm là đổi địa chỉ
      if (document.activeElement !== ta || ta.value === daChon) return close();
      if (ta.selectionStart !== ta.selectionEnd) return close();
      var pos = ta.selectionStart, v = ta.value;
      if (pos < v.length && /[^\s,;]/.test(v.charAt(pos))) return close(); // đang sửa giữa chữ
      var r = search(v.slice(0, pos));
      if (!r || !r.items.length) return close();
      cur = r; cur.end = pos; active = -1; paint();
    }
    function pick(i) {
      if (!cur || !cur.items[i]) return;
      var v = ta.value, after = v.slice(cur.end).replace(/^[ \t]+/, '');
      var ins = cur.items[i].ins, before = v.slice(0, cur.start).replace(/[ \t]+$/, '');
      if (before && !/[,;\n]$/.test(before)) before += ',';
      if (before && !/\n$/.test(before)) before += ' ';
      ta.value = before + ins + (after && !/^[,;\n]/.test(after) ? ', ' : '') + after;
      var caret = (before + ins).length;
      ta.setSelectionRange(caret, caret);
      daChon = ta.value; // vừa chọn xong thì không gợi ý lại đúng chỗ đó
      close(); ta.focus();
      if (onChange) onChange();
    }

    // Khách chạm vào ô đầu tiên của phiếu là tải sẵn danh sách (90 KB): tới ô địa chỉ thì có rồi, mạng chậm cũng đỡ trễ
    if (ta.form) ta.form.addEventListener('focusin', function () { load().catch(function () {}); }, { once: true });
    ta.addEventListener('focus', function () { load().then(update, function () {}); });
    ta.addEventListener('input', function () { if (IDX) update(); else load().then(update, function () {}); });
    ta.addEventListener('click', function () { if (IDX) update(); });
    ta.addEventListener('keydown', function (e) {
      if (!cur || box.hidden) return;
      var n = cur.items.length;
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % n; paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + n) % n; paint(); }
      else if ((e.key === 'Enter' || e.key === 'Tab') && active >= 0) { e.preventDefault(); pick(active); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    ta.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== ta) close(); }, 200); });
    // mousedown giữ con trỏ trong ô (không làm mất focus), click/tap để chọn
    box.addEventListener('mousedown', function (e) { e.preventDefault(); });
    box.addEventListener('click', function (e) {
      if (e.target.closest('.addr-x')) return close();
      var b = e.target.closest('button[data-i]');
      if (b && Date.now() - moLuc > 400) pick(+b.getAttribute('data-i')); // khung vừa bung ra dưới ngón tay: khách định bấm chỗ khác
    });
    // iPhone có lúc vẫn giữ con trỏ trong ô khi khách chạm ra ngoài. Dùng pointerup: vuốt trang để xem tiếp danh sách thì khung không bị đóng
    document.addEventListener('pointerup', function (e) { if (!box.hidden && !wrap.contains(e.target)) close(); });
  }

  window.VNAddress = { attach: attach, _search: function (t) { return load().then(function () { return search(t); }); }, _load: load };
})();
