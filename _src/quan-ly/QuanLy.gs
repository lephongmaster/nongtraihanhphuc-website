/**
 * TRANG QUẢN LÝ SẢN PHẨM, BÀI VIẾT VÀ VIDEO – NÔNG TRẠI HẠNH PHÚC
 *
 * Đây là một dự án Apps Script RIÊNG, tách khỏi dự án "cửa hàng" đang nhận đơn (apps-script/Code.gs).
 * Nó mở cùng một file Google Sheets, nên cài thêm hay gỡ bỏ đều không đụng tới phần nhận đơn.
 *
 *   GET  <link /exec>         -> danh sách sản phẩm đang hiện (công khai, cho website)
 *   GET  <link /exec>?bai=1   -> các bài viết đang hiện, kèm nội dung (công khai, cho máy dựng trang bài viết)
 *   GET  <link /exec>?video=1 -> video nào chủ web cho lên web, video nào không (công khai, cho máy dựng trang; chỉ có mã và nhóm)
 *   GET  <link /exec>?nhac=1  -> có video mới đang chờ trả lời thì nhắn chủ web, mỗi video một lần (xem nhacVideo_)
 *   POST <link /exec>         -> các thao tác quản lý, phải đăng nhập bằng mã gửi qua Telegram / email
 *
 * Cài đặt: xem HUONG-DAN-CAI-DAT.md. Thuộc tính tập lệnh cần có: SHEET_ID. Quyền cần xin nằm trong appsscript.json.
 *
 * Trang SanPham: giữ nguyên cột A–G (dự án cửa hàng đọc 7 cột này), thông tin mới ghi từ cột H trở đi.
 * Trang BaiViet, DuyetVideo: tự tạo khi cần tới lần đầu, dự án cửa hàng không đọc tới.
 */

var TZ = 'Asia/Ho_Chi_Minh';
var COT_MOI = ['Danh mục', 'Giá gốc (đồng)', 'Hết hàng', 'Nhãn', 'Thứ tự', 'Đã xóa', 'Cập nhật lúc'];
var SO_COT = 7 + COT_MOI.length;
var BG_COT = 4;
var TRANG_THAI = ['Mới', 'Đã gọi khách', 'Đã giao', 'Hủy'];
var THU_MUC_ANH = 'Ảnh sản phẩm website';
var NGAY_NHO = 30;           // nhớ đăng nhập 30 ngày
var MAY_QUEN = 365;          // máy từng đăng nhập trong 1 năm qua là máy quen
var MAY_TOI_DA = 50;         // nhớ bấy nhiêu lần đăng nhập gần nhất
var MA_LA_NGAY = 10;         // mọi máy lạ cộng lại xin được bấy nhiêu mã một ngày
var ANH_TOI_DA = 4 * 1024 * 1024;
var BV_COT = ['Mã', 'Tiêu đề', 'Nhóm', 'Tóm tắt', 'Địa chỉ trang', 'Nội dung', 'Ảnh bìa', 'Video', 'Hiện trên web', 'Đăng lúc', 'Cập nhật lúc', 'Đã xóa'];
var BAI_TOI_DA = 45000;      // một ô của Google Sheets chứa được 50.000 ký tự
var WEB = 'https://nongtraihanhphuc.com/';
var VD_COT = ['Mã video', 'Tên video', 'Đưa lên web', 'Nhóm', 'Trả lời lúc', 'Đã nhắn lúc'];
var MA_VIDEO = /^[\w-]{11}$/, NHOM_VIDEO = /^[a-z]+(-[a-z]+)*(,[a-z]+(-[a-z]+)*){0,7}$/;

/** Chạy 1 lần khi cài: thêm tiêu đề cột mới (nếu chưa có) và xin đủ quyền. Không sửa dữ liệu có sẵn. */
function caiDatQuanLy() {
  chuanBiCot_(sheet_('SanPham'));
  thuMuc_();
  MailApp.getRemainingDailyQuota();
  UrlFetchApp.getRequest('https://api.telegram.org');
}

/* ---------------- Web app ---------------- */
function doGet(e) {
  var q = (e && e.parameter) || {}, k = q.nhac ? 'nhac' : q.video ? 'video' : q.bai ? 'bai' : 'sp', cache = CacheService.getScriptCache(), s = cache.get(k);
  if (!s) {
    if (k === 'nhac') cache.put(k, '{"ok":true,"nhan":0}', 300); // giữ chỗ trước khi làm: trong 5 phút người gọi sau chỉ nhận câu này
    s = JSON.stringify({ nhac: nhacVideo_, video: videoCongKhai_, bai: baiCongKhai_, sp: spCongKhai_ }[k]());
    try { if (k !== 'nhac') cache.put(k, s, 60); } catch (x) {} // mỗi mục nhớ tạm tối đa 100KB, dài hơn thì lần nào cũng đọc bảng
  }
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    if (e && e.contentLength > 8e6) return json_({ ok: false, error: 'Dữ liệu gửi lên quá lớn.' }); // ảnh lớn nhất 4 MB, mã hóa ra chừng 5,5 MB
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {};
    if (d.action === 'xinMa') return json_(xinMa_(d));
    if (d.action === 'dangNhap') return json_(dangNhap_(d));
    if (!phienHopLe_(d.token)) return json_({ ok: false, auth: true, error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
    var viec = {
      ds: function () { return { products: docTatCa_(), orders: docDon_(), posts: docBai_(), videos: docVideo_() }; },
      luu: function () { return { product: luu_(d.product, d.isNew === true) }; },
      hien: function () { datCo_(d.id, 7, d.value === true); return {}; },
      hetHang: function () { datCo_(d.id, 10, d.value === true); return {}; },
      xoa: function () { datCo_(d.id, 13, d.value === true); if (d.value === true) datCo_(d.id, 7, false); return {}; },
      sapXep: function () { sapXep_(d.ids); return {}; },
      anh: function () { return { url: luuAnh_(d) }; },
      don: function () { datTrangThaiDon_(d.id, d.status); return {}; },
      docBai: function () { return { post: baiSo_(d.id, true) }; },
      luuBai: function () { return { post: luuBai_(d.post) }; },
      hienBai: function () { return { post: hienBai_(d.id, d.value === true) }; },
      xoaBai: function () { return { post: xoaBai_(d.id, d.value === true) }; },
      video: function () { return { video: luuVideo_(d) }; },
      dangXuat: function () { dangXuat_(d.token, d.mayKhac === true); return {}; }
    }[d.action];
    if (!viec) return json_({ ok: false, error: 'Thao tác không hợp lệ.' });
    var chiDoc = d.action === 'ds' || d.action === 'docBai', r = chiDoc ? viec() : khoa_(viec);
    if (!chiDoc) CacheService.getScriptCache().removeAll(['sp', 'bai', 'video']);
    r.ok = true;
    return json_(r);
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: err && err.choNguoiDung ? err.message : 'Có lỗi khi xử lý. Vui lòng thử lại sau ít phút.' });
  }
}

/* ---------------- Đăng nhập bằng mã dùng 1 lần ---------------- */
/*
 * Mã gắn với đúng trình duyệt vừa xin (d.yc: số ngẫu nhiên trình duyệt tự tạo), nên người lạ không dò được mã của chủ web, cũng không làm hỏng được mã đó.
 * Máy từng đăng nhập (d.may: mã phiên cũ của máy) được xin mã theo hạn mức riêng: người lạ xin mã liên tục thì chỉ các máy lạ bị khóa.
 * Lời gọi của người lạ không được làm hao lượt đọc Thuộc tính tập lệnh (Google cho 50.000 lượt một ngày), hết lượt đó thì chủ web cũng không vào được.
 */
function xinMa_(d) {
  var c = CacheService.getScriptCache(), nho = cacPhien_(), moi = /^[0-9a-f]{32}$/.test(d.yc), may = typeof d.may === 'string' && d.may ? bam_(d.may) : '';
  if (!(nho[may] > Date.now() - MAY_QUEN * 864e5)) may = '';
  if (!moi && nho.trangMoi) return { ok: false, error: 'Trang quản lý vừa có bản mới. Vui lòng tải lại trang rồi xin mã.' };
  var ai = may || 'la', gio = 'gio_' + ai + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHH'), het = { ok: false, error: 'Đã xin mã quá nhiều lần. Vui lòng thử lại sau 1 giờ.' };
  if (c.get('cho_' + ai)) return { ok: false, error: 'Mã vừa được gửi. Vui lòng chờ 1 phút rồi xin mã mới.' };
  if (!may && c.get('la_khoa')) return hetNgay_();
  if (c.get(gio) >= (may ? 6 : 4)) return het;
  return khoa_(function () {
    var n = Number(c.get(gio) || 0), ngay = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd'), la = [];
    if (c.get('cho_' + ai)) return { ok: false, error: 'Mã vừa được gửi. Vui lòng chờ 1 phút rồi xin mã mới.' };
    if (n >= (may ? 6 : 4)) return het;
    if (!may) {
      la = String(props_().getProperty('MA_LA') || '').split(' ');
      la = [ngay, (la[0] === ngay ? Number(la[1]) || 0 : 0) + 1];
      if (la[1] >= MA_LA_NGAY) c.put('la_khoa', '1', Math.min(21600, 86400 - (Math.floor(Date.now() / 1000) + 25200) % 86400)); // tới nửa đêm giờ Việt Nam
      if (la[1] > MA_LA_NGAY) return hetNgay_();
    }
    c.put('cho_' + ai, '1', 60);
    // Lấy số ngẫu nhiên từ UUID (Math.random không đủ an toàn cho mã đăng nhập)
    var so = moi ? 8 : 6, ma = ('0000000' + parseInt(bam_(Utilities.getUuid()).slice(0, 12), 16) % Math.pow(10, so)).slice(-so);
    var kenh = nhanTin_('Mã vào trang quản lý', '🔐 Mã vào trang quản lý: ' + ma + '\nDùng được trong 10 phút, chỉ gõ ở nongtraihanhphuc.com/quan-ly.html. Đừng đọc mã cho ai, kể cả người xưng là Google hay kỹ thuật viên. Nếu không phải bạn xin mã, hãy bỏ qua tin này.' +
      (la[1] === MA_LA_NGAY ? '\n\n⚠️ Hôm nay máy lạ đã xin mã ' + MA_LA_NGAY + ' lần nên máy lạ bị khóa tới hết ngày. Máy bạn từng đăng nhập vẫn vào bình thường.' : ''), ma);
    if (!kenh.length) return { ok: false, error: 'Chưa gửi được mã. Kiểm tra Telegram và email trong trang tính CaiDat.' };
    if (!may) props_().setProperty('MA_LA', la.join(' '));
    c.put('ma_' + bam_(moi ? d.yc : 'cu'), JSON.stringify({ h: bam_(ma), sai: 0, het: Date.now() + 6e5 }), 600);
    c.put(gio, String(n + 1), 3600);
    return { ok: true, via: kenh, so: so };
  });
}
function hetNgay_() { return { ok: false, error: 'Hôm nay có quá nhiều lượt xin mã từ máy lạ. Hãy dùng máy bạn từng đăng nhập, hoặc thử lại vào ngày mai.' }; }

/** Chạy tay trong trình soạn thảo khi cần vào bằng máy mới mà máy lạ đang bị khóa. */
function moKhoaMayLa() {
  props_().deleteProperty('MA_LA');
  CacheService.getScriptCache().removeAll(['la_khoa', 'cho_la', 'gio_la' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHH')]);
}

function dangNhap_(d) {
  var c = CacheService.getScriptCache(), moi = /^[0-9a-f]{32}$/.test(d.yc), k = 'ma_' + bam_(moi ? d.yc : 'cu'), het = { ok: false, error: 'Mã đã hết hạn. Bấm “Gửi lại mã” để nhận mã mới.' };
  if (!c.get(k)) return het; // không có mã nào đang chờ thì khỏi giành khóa với việc của chủ web
  return khoa_(function () {
    var m = JSON.parse(c.get(k) || 'null'), nay = Date.now();
    if (!m || m.het <= nay) return het;
    if (bam_(String(d.code || '').replace(/\D/g, '')) !== m.h) {
      m.sai++;
      if (m.sai >= 5) c.remove(k); else c.put(k, JSON.stringify(m), Math.ceil((m.het - nay) / 1000));
      return { ok: false, error: m.sai >= 5 ? 'Nhập sai 5 lần. Vui lòng xin mã mới.' : 'Mã chưa đúng, còn ' + (5 - m.sai) + ' lần thử.' };
    }
    c.remove(k);
    var p = props_(), nho = nhoPhien_(), quen = typeof d.may === 'string' && nho[bam_(d.may)] > nay - MAY_QUEN * 864e5;
    var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    // Bỏ các lần đăng nhập quá cũ, và lần trước của chính máy này
    Object.keys(nho).filter(function (x) { return x !== 'trangMoi'; }).sort(function (a, b) { return nho[b] - nho[a]; })
      .forEach(function (x, i) { if (i >= MAY_TOI_DA - 1 || nho[x] < nay - MAY_QUEN * 864e5 || (quen && x === bam_(d.may))) p.deleteProperty('phien_' + x); });
    p.setProperty('phien_' + bam_(token), String(nay + NGAY_NHO * 864e5));
    if (moi && !nho.trangMoi) p.setProperty('TRANG_MOI', '1'); // từ giờ thôi nhận trang bản cũ, vì mã của trang cũ ngắn hơn và dùng chung
    nhoPhien_();
    if (!quen) nhanTin_('Có máy mới vào trang quản lý', '✅ Vừa có máy mới vào trang quản lý lúc ' + Utilities.formatDate(new Date(), TZ, 'HH:mm dd/MM/yyyy') + '.\nNếu không phải bạn: mở nongtraihanhphuc.com/quan-ly.html, đăng nhập rồi bấm “Đăng xuất các máy khác” ở cuối trang.');
    return { ok: true, token: token };
  });
}

/** Máy vừa đăng xuất vẫn là máy quen, chỉ hết quyền vào. Các máy khác bị đăng xuất thì thành máy lạ. */
function dangXuat_(token, mayKhac) {
  var p = props_(), t = bam_(token);
  if (mayKhac) Object.keys(nhoPhien_()).forEach(function (x) { if (x !== t && x !== 'trangMoi') p.deleteProperty('phien_' + x); });
  else p.setProperty('phien_' + t, String(Date.now()));
  nhoPhien_();
}

function phienHopLe_(t) { return typeof t === 'string' && t.length >= 40 && cacPhien_()[bam_(t)] > Date.now(); }

/** Các máy đã đăng nhập: {băm của mã phiên: vào được tới lúc nào}, nhớ tạm 10 phút. Mã phiên bịa thì so với bản nhớ tạm là đủ biết, khỏi đọc Thuộc tính. */
function cacPhien_() {
  var s = CacheService.getScriptCache().get('phien');
  return s ? JSON.parse(s) : khoa_(nhoPhien_);
}
function nhoPhien_() { // chỉ gọi khi đang giữ khóa, để bản cũ không ghi đè lên bản mới
  var tat = props_().getProperties(), o = {};
  Object.keys(tat).forEach(function (k) { if (k.indexOf('phien_') === 0) o[k.slice(6)] = Number(tat[k]) || 0; });
  if (tat.TRANG_MOI) o.trangMoi = 1;
  CacheService.getScriptCache().put('phien', JSON.stringify(o), 600);
  return o;
}

/** Nhắn chủ web qua Telegram và email ghi trong trang tính CaiDat, trả về các kênh đã gửi được. chep: đoạn chạm vào là chép được trong Telegram. */
function nhanTin_(tieuDe, tin, chep) {
  var c = {}, ok = [], html = tin.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  sheet_('CaiDat').getDataRange().getValues().forEach(function (r) { c[String(r[0]).trim()] = String(r[1]).trim(); });
  if (c['Telegram Bot Token'] && c['Telegram Chat ID']) {
    try {
      var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + c['Telegram Bot Token'] + '/sendMessage',
        { method: 'post', muteHttpExceptions: true, payload: { chat_id: c['Telegram Chat ID'], text: chep ? html.replace(chep, '<code>' + chep + '</code>') : html, parse_mode: 'HTML', disable_web_page_preview: 'true' } });
      if (r.getResponseCode() === 200) ok.push('Telegram');
    } catch (e) { console.error('Không gọi được Telegram'); } // không ghi nguyên lỗi ra nhật ký: trong đó có link chứa mã bot
  }
  if (c['Email nhận thông báo']) {
    try { MailApp.sendEmail(c['Email nhận thông báo'], tieuDe, tin); ok.push('email'); } catch (e) { console.error(e); }
  }
  return ok;
}

/* ---------------- Sản phẩm ---------------- */
function chuanBiCot_(sh) {
  if (sh.getMaxColumns() < SO_COT) sh.insertColumnsAfter(sh.getMaxColumns(), SO_COT - sh.getMaxColumns());
  var r = sh.getRange(1, 8, 1, COT_MOI.length), co = r.getValues()[0];
  if (co[0] === COT_MOI[0]) return;
  if (co.join('') !== '') bao_('Trang SanPham đã có dữ liệu khác từ cột H. Cần kiểm tra trước khi cài.');
  r.setValues([COT_MOI]).setFontWeight('bold').setBackground('#d9ead3');
}

function spCongKhai_() {
  return { ok: true, products: docTatCa_().filter(function (p) { return p.show && !p.deleted; }).map(congKhai_) };
}

function docTatCa_() {
  var sh = sheet_('SanPham'), n = sh.getLastRow() - 1;
  if (n < 1) return [];
  var bang = docBangGia_(), rong = Math.min(SO_COT, sh.getMaxColumns());
  return sh.getRange(2, 1, n, rong).getValues()
    .map(function (r, i) {
      var id = chu_(r[0]) || 'DONG' + (i + 2), vs = bang[id] || [], g = [];
      vs.forEach(function (v) { v.tiers.forEach(function (t) { g.push(t.price); }); });
      return {
        id: id, name: chu_(r[1]), basePrice: so_(r[2]), price: g.length ? Math.min.apply(null, g) : so_(r[2]),
        priceMax: g.length ? Math.max.apply(null, g) : so_(r[2]), variants: vs, unit: chu_(r[3]), desc: chu_(r[4]), image: chu_(r[5]),
        show: co_(r[6]), cat: chu_(r[7]), old: so_(r[8]), soldOut: co_(r[9]), badge: chu_(r[10]),
        order: r[11] === '' || r[11] === undefined ? 1e6 + i : Number(r[11]) || 0, deleted: co_(r[12]),
        updated: r[13] instanceof Date ? r[13].getTime() : 0
      };
    })
    .filter(function (p) { return p.name; })
    .sort(function (a, b) { return a.order - b.order; });
}

function congKhai_(p) {
  return { id: p.id, name: p.name, price: p.price, priceMax: p.priceMax, variants: p.variants, unit: p.unit, desc: p.desc,
    image: p.image, cat: p.cat, old: p.old, soldOut: p.soldOut, badge: p.badge };
}

function luu_(p, moi) {
  p = p || {};
  var id = String(p.id || '').trim();
  // Mã cũ đã có trong Sheet được giữ nguyên dù có ký tự lạ; chỉ mã mới phải theo mẫu.
  var sh = sheet_('SanPham'); chuanBiCot_(sh);
  var dong = dongCua_(sh, id);
  if (moi && !/^[A-Za-z][A-Za-z0-9_-]{1,19}$/.test(id)) bao_('Mã sản phẩm bắt đầu bằng chữ, chỉ gồm chữ không dấu, số, dấu gạch (2–20 ký tự).');
  if (moi && dong) bao_('Mã sản phẩm “' + id + '” đã có. Vui lòng chọn mã khác.');
  if (!moi && !dong) bao_('Không tìm thấy sản phẩm này trong Sheet. Vui lòng tải lại trang.');
  var ten = sach_(p.name, 150);
  if (ten.length < 2) bao_('Vui lòng nhập tên sản phẩm.');
  var anh = (Array.isArray(p.images) ? p.images : []).slice(0, 15).map(function (x) { return String(x).trim(); })
    .filter(function (x) { return x.length < 500 && (/^https:\/\/[^\s,<>"']+$/.test(x) || /^[\w.-]+$/.test(x)); });
  var gia = Math.min(so_(p.basePrice), 1e10), bang = [];
  (Array.isArray(p.variants) ? p.variants : []).slice(0, 20).forEach(function (v) {
    (Array.isArray(v.tiers) ? v.tiers : []).slice(0, 20).forEach(function (t) {
      if (so_(t.price) > 0) bang.push([an_(id), an_(sach_(v.name, 60)), Math.max(1, so_(t.min)), Math.min(so_(t.price), 1e10)]);
    });
  });
  if (!dong) {
    dong = dongCuoi_(sh) + 1;
    if (dong > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 1);
  }
  var stt = moi ? thuTuDau_(sh) : sh.getRange(dong, 12).getValue();
  // Cột A–G rồi H–N, ghi 1 lần để website không đọc phải dòng dở dang
  sh.getRange(dong, 1, 1, SO_COT).setValues([[an_(id), an_(ten), gia || '', an_(sach_(p.unit, 20)), an_(sach_(p.desc, 5000)), an_(anh.join(' ')),
    p.show === true, an_(sach_(p.cat, 40)), so_(p.old) || '', p.soldOut === true, an_(sach_(p.badge, 20)), stt, false, new Date()]]);
  ghiBangGia_(id, bang);
  SpreadsheetApp.flush();
  return docTatCa_().filter(function (x) { return x.id === id; })[0];
}

function datCo_(id, cot, gt) {
  var sh = sheet_('SanPham'); chuanBiCot_(sh);
  var d = dongCua_(sh, String(id || ''));
  if (!d) bao_('Không tìm thấy sản phẩm này trong Sheet. Vui lòng tải lại trang.');
  sh.getRange(d, cot).setValue(gt);
  sh.getRange(d, 14).setValue(new Date());
}

function sapXep_(ids) {
  if (!Array.isArray(ids)) bao_('Thứ tự không hợp lệ.');
  var sh = sheet_('SanPham'); chuanBiCot_(sh);
  var n = sh.getLastRow() - 1; if (n < 1) return;
  var ma = sh.getRange(2, 1, n, 1).getValues(), r = sh.getRange(2, 12, n, 1), cu = r.getValues();
  ma.forEach(function (m, i) { var k = ids.indexOf(chu_(m[0]) || 'DONG' + (i + 2)); if (k >= 0) cu[i][0] = k + 1; });
  r.setValues(cu);
}

function thuTuDau_(sh) {
  var n = sh.getLastRow() - 1; if (n < 1) return 1;
  var a = sh.getRange(2, 12, n, 1).getValues().map(function (r) { return r[0]; }).filter(function (x) { return typeof x === 'number'; });
  return a.length ? Math.min.apply(null, a) - 1 : 0;
}

/** Dòng cuối có sản phẩm. Không dùng getLastRow vì cột "Hiện trên web" có sẵn ô tích tới tận cuối trang. */
function dongCuoi_(sh) {
  var n = sh.getLastRow() - 1, a = n > 0 ? sh.getRange(2, 1, n, 6).getValues() : [];
  while (n > 0 && !a[n - 1].some(chu_)) n--;
  return n + 1;
}

function dongCua_(sh, id) {
  var n = sh.getLastRow() - 1; if (n < 1 || !id) return 0;
  var a = sh.getRange(2, 1, n, 2).getValues();
  for (var i = 0; i < n; i++) if ((chu_(a[i][0]) || (chu_(a[i][1]) ? 'DONG' + (i + 2) : '')) === id) return i + 2;
  return 0;
}

function docBangGia_() {
  var sh = sheet_('BangGia'), n = sh.getLastRow() - 1, out = {};
  if (n < 1) return out;
  sh.getRange(2, 1, n, BG_COT).getValues().forEach(function (r) {
    var id = chu_(r[0]), ten = chu_(r[1]), tu = Math.max(1, so_(r[2])), gia = so_(r[3]);
    if (!id || !gia) return;
    var ds = out[id] || (out[id] = []), v = ds.filter(function (x) { return x.name === ten; })[0];
    if (!v) ds.push(v = { name: ten, tiers: [] });
    v.tiers = v.tiers.filter(function (t) { return t.min !== tu; });
    v.tiers.push({ min: tu, price: gia });
  });
  Object.keys(out).forEach(function (id) { out[id].forEach(function (v) { v.tiers.sort(function (a, b) { return a.min - b.min; }); }); });
  return out;
}

/** Thay các dòng giá của 1 sản phẩm; dòng của sản phẩm khác giữ nguyên. Không đổi gì thì không ghi. */
function ghiBangGia_(id, moi) {
  var sh = sheet_('BangGia'), n = Math.max(0, sh.getLastRow() - 1);
  var cu = n ? sh.getRange(2, 1, n, BG_COT).getValues() : [];
  var cuaToi = cu.filter(function (r) { return chu_(r[0]) === id; });
  var sach = function (a) { return JSON.stringify(a.map(function (r) { return [chu_(r[0]), chu_(r[1]).replace(/^'/, ''), so_(r[2]), so_(r[3])]; })); };
  if (sach(cuaToi) === sach(moi)) return;
  // Chữ như "1-2" đọc ra rồi ghi lại thì Sheets đổi thành ngày, nên dòng của sản phẩm khác cũng phải ghi dạng chữ
  var ra = cu.filter(function (r) { return chu_(r[0]) !== id; }).map(function (r) { return r.map(function (x) { return typeof x === 'string' ? an_(x) : x; }); }).concat(moi);
  while (ra.length < n) ra.push(['', '', '', '']);
  if (ra.length) sh.getRange(2, 1, ra.length, BG_COT).setValues(ra);
}

/** Trang tính do phần này tự thêm. tao = true: chưa có thì tạo, nằm sau các trang tính đang có. */
function trangThem_(ten, cot, tao) {
  sheet_('SanPham'); // mở bảng tính
  var s = SS_.getSheetByName(ten);
  if (!s && tao) {
    s = SS_.insertSheet(ten, SS_.getNumSheets());
    s.getRange(1, 1, 1, cot.length).setValues([cot]).setFontWeight('bold').setBackground('#d9ead3');
    s.setFrozenRows(1);
  }
  return s;
}
/** Dòng trống đầu tiên, sau đó còn đủ chỗ cho "so" dòng. */
function dongMoi_(sh, so) {
  var d = sh.getLastRow() + 1, thieu = d + (so || 1) - 1 - sh.getMaxRows();
  if (thieu > 0) sh.insertRowsAfter(sh.getMaxRows(), thieu + 20);
  return d;
}

/* ---------------- Bài viết ---------------- */
function trangBai_(tao) { return trangThem_('BaiViet', BV_COT, tao); }

/** Mọi bài, kể cả ẩn và đã xóa. day = true: kèm nội dung (cột F, có thể rất dài). */
function docBai_(day) {
  var sh = trangBai_(), n = sh ? sh.getLastRow() - 1 : 0;
  if (n < 1) return [];
  var a = sh.getRange(2, 1, n, 5).getValues(), c = sh.getRange(2, 7, n, 6).getValues(), h = day ? sh.getRange(2, 6, n, 1).getValues() : null;
  return a.map(function (r, i) {
    var x = c[i], luc = function (v) { return v instanceof Date ? v.getTime() : 0; };
    var b = { id: chu_(r[0]), tieuDe: chu_(r[1]), nhom: chu_(r[2]), tomTat: chu_(r[3]), diaChi: chu_(r[4]), bia: chu_(x[0]), video: chu_(x[1]),
      show: co_(x[2]) && !co_(x[5]), dang: luc(x[3]), capNhat: luc(x[4]), deleted: co_(x[5]) };
    if (day) b.html = chu_(h[i][0]);
    return b;
  }).filter(function (b) { return b.id; });
}

function baiSo_(id, day) {
  var b = docBai_(day).filter(function (x) { return x.id === String(id); })[0];
  if (!b) bao_('Không tìm thấy bài này trong Sheet. Vui lòng tải lại trang.');
  return b;
}

/** Cho máy dựng trang. tong: số bài kể cả ẩn, để máy phân biệt "chủ web ẩn hết bài" với "bảng bị mất dữ liệu".
 *  an: mã các bài viết sẵn trong mã nguồn (CU-<địa chỉ>) mà chủ web đã ẩn, để máy gỡ trang chứ không hiện lại bản cũ. */
function baiCongKhai_() {
  var ds = docBai_(true);
  return { ok: true, tong: ds.length, an: ds.filter(function (b) { return !b.show && b.id.indexOf('CU-') === 0; }).map(function (b) { return b.id; }), posts: ds.filter(function (b) { return b.show; }).map(function (b) {
    return { id: b.id, tieuDe: b.tieuDe, nhom: b.nhom, tomTat: b.tomTat, diaChi: b.diaChi, html: b.html, bia: b.bia, video: b.video, dang: b.dang, capNhat: b.capNhat };
  }) };
}

function dongBai_(sh, id) {
  var n = sh.getLastRow() - 1, a = n > 0 ? sh.getRange(2, 1, n, 1).getValues() : [];
  for (var i = 0; i < n; i++) if (chu_(a[i][0]) === id) return i + 2;
  return 0;
}

/** Bài sắp hiện trên web thì phải đủ, vì máy dựng trang chỉ nhận bài đủ. */
function duBai_(b) {
  var chu = String(b.html || '').replace(/<[^>]*>/g, ' ').trim(), thieu = [b.tieuDe.length >= 8 ? '' : 'tiêu đề', b.nhom ? '' : 'nhóm bài', b.tomTat.length >= 50 ? '' : 'tóm tắt từ 50 ký tự', chu ? '' : 'nội dung',
    b.bia || b.video ? '' : 'ảnh bìa hoặc video', /^[a-z0-9]+(-[a-z0-9]+)*$/.test(b.diaChi) && b.diaChi !== 'index' ? '' : 'địa chỉ trang'].filter(String);
  if (thieu.length) bao_('Bài còn thiếu ' + thieu.join(', ') + '. Mở bài ra điền rồi đăng.');
}
function khongTrung_(b, ds) {
  if (b.diaChi && ds.some(function (x) { return x.id !== b.id && !x.deleted && x.diaChi === b.diaChi; })) bao_('Địa chỉ trang “' + b.diaChi + '” đã có bài khác dùng.');
}

/** Ghi đè theo mã bài, nên mạng chập chờn mà gửi lại cũng không sinh ra hai bài. */
function luuBai_(p) {
  p = p || {};
  var id = String(p.id || '').trim(), anh = String(p.bia || '').trim(), video = String(p.video || '').trim(), html = String(p.html || '').replace(/[\u0000-\u0009\u000B-\u001F]/g, '').trim();
  if (!/^[A-Za-z][A-Za-z0-9_-]{2,59}$/.test(id)) bao_('Mã bài không hợp lệ. Vui lòng tải lại trang.');
  if (html.length > BAI_TOI_DA) bao_('Bài dài quá, máy chủ không giữ hết. Hãy tách thành hai bài.');
  var b = { id: id, tieuDe: sach_(p.tieuDe, 150), nhom: sach_(p.nhom, 40), tomTat: sach_(p.tomTat, 300), diaChi: String(p.diaChi || '').trim().slice(0, 90), html: html,
    bia: /^https:\/\/drive\.google\.com\/thumbnail\?id=[\w-]{20,}(&sz=w\d+)?$/.test(anh) ? anh : '', video: /^https?:\/\/[^\s<>"']{5,290}$/.test(video) ? video : '', show: p.show === true };
  if (b.tieuDe.length < 2) bao_('Vui lòng nhập tiêu đề bài viết.');
  var sh = trangBai_(true), ds = docBai_(), cu = ds.filter(function (x) { return x.id === id; })[0], nay = new Date();
  if (cu && cu.dang && cu.diaChi) b.diaChi = cu.diaChi; // bài từng lên web thì giữ địa chỉ: Google và khách đã lưu link đó
  if (b.show) duBai_(b);
  khongTrung_(b, ds);
  sh.getRange(cu ? dongBai_(sh, id) : dongMoi_(sh), 1, 1, BV_COT.length).setValues([[an_(id), an_(b.tieuDe), an_(b.nhom), an_(b.tomTat), an_(b.diaChi), an_(b.html), an_(b.bia), an_(b.video),
    b.show, cu && cu.dang ? new Date(cu.dang) : b.show ? nay : '', nay, false]]);
  SpreadsheetApp.flush();
  return baiSo_(id);
}

function hienBai_(id, v) {
  var b = baiSo_(id, true), sh = trangBai_(), d = dongBai_(sh, b.id);
  if (v) { duBai_(b); khongTrung_(b, docBai_()); }
  sh.getRange(d, 9).setValue(v);
  if (v && !b.dang) sh.getRange(d, 10).setValue(new Date());
  SpreadsheetApp.flush();
  return baiSo_(id);
}

function xoaBai_(id, v) {
  var b = baiSo_(id), sh = trangBai_(), d = dongBai_(sh, b.id);
  sh.getRange(d, 9).setValue(false);
  sh.getRange(d, 12).setValue(v);
  SpreadsheetApp.flush();
  return baiSo_(id);
}

/* ---------------- Video ----------------
 * Máy trên GitHub (_src/nguon/video.py) đọc kênh YouTube, ghi danh sách video đang chờ hỏi vào assets/video.json của web. Trang quản lý hỏi chủ web,
 * câu trả lời lưu ở trang tính DuyetVideo, lượt sau máy đọc lại rồi làm theo. Chưa có câu "Có" thì video không lên web. */
function trangVideo_(tao) { return trangThem_('DuyetVideo', VD_COT, tao); }

/** Các video đã hỏi. co: true là cho lên web, false là không, null là chưa trả lời. Trùng mã thì dòng trên được tính. */
function docVideo_() {
  var sh = trangVideo_(), n = sh ? sh.getLastRow() - 1 : 0, co = Object.create(null);
  if (n < 1) return [];
  return sh.getRange(2, 1, n, VD_COT.length).getValues().map(function (r, i) {
    return { dong: i + 2, id: chu_(r[0]), ten: chu_(r[1]), co: chu_(r[2]) === '' ? null : co_(r[2]), nhom: chu_(r[3]), luc: r[4] instanceof Date ? r[4].getTime() : 0 };
  }).filter(function (v) { return MA_VIDEO.test(v.id) && !co[v.id] && (co[v.id] = true); });
}

/** Chỉ mã, có hay không, và nhóm. Tên video và video chưa trả lời thì không đưa ra. */
function videoCongKhai_() {
  return { ok: true, video: docVideo_().filter(function (v) { return v.co !== null; }).map(function (v) { return { id: v.id, co: v.co, nhom: NHOM_VIDEO.test(v.nhom) ? v.nhom : '' }; }) };
}

/** d.co: true là có, false là không, null là rút lại câu trả lời để hỏi lại. */
function luuVideo_(d) {
  var id = String(d.id || ''), nhom = String(d.nhom || '');
  if (!MA_VIDEO.test(id)) bao_('Mã video không hợp lệ. Vui lòng tải lại trang.');
  if (d.co !== true && d.co !== false && d.co !== null) bao_('Câu trả lời không hợp lệ. Vui lòng tải lại trang.');
  if (nhom && !NHOM_VIDEO.test(nhom)) bao_('Nhóm không hợp lệ. Vui lòng tải lại trang.');
  if (d.co === true && !nhom) bao_('Chọn nhóm cho video này trước khi đưa lên web.');
  var sh = trangVideo_(true), cu = docVideo_().filter(function (v) { return v.id === id; })[0];
  // dấu ' ở đầu: mã video luôn là chữ, kể cả mã trông giống con số
  sh.getRange(cu ? cu.dong : dongMoi_(sh), 1, 1, 5).setValues([["'" + id, an_(sach_(d.ten, 150)), d.co === null ? '' : d.co ? 'Có' : 'Không', nhom, d.co === null ? '' : new Date()]]);
  SpreadsheetApp.flush();
  return docVideo_().filter(function (v) { return v.id === id; })[0];
}

/** Có video mới đang chờ trả lời mà chưa nhắn thì nhắn chủ web, gộp vào một tin, mỗi video đúng một lần. Máy trên GitHub gọi sau mỗi lượt cập nhật.
 *  Danh sách lấy ở đúng web của mình, không dùng gì của người gọi, và 5 phút mới làm một lần (doGet): người lạ gọi liên tục cũng không làm gửi thêm tin nào. */
function nhacVideo_() {
  try {
    var r = UrlFetchApp.fetch(WEB + 'assets/video.json?' + Date.now(), { muteHttpExceptions: true }), cho = r.getResponseCode() === 200 ? JSON.parse(r.getContentText()).cho : null;
    if (!Array.isArray(cho)) return { ok: false, error: 'Chưa đọc được danh sách video trên web.' };
    cho = cho.filter(function (v) { return v && typeof v.id === 'string' && MA_VIDEO.test(v.id); });
    var chuaNhan = function () { var da = docVideo_(); return cho.filter(function (v) { return !da.some(function (x) { return x.id === v.id; }); }); };
    if (!chuaNhan().length) return { ok: true, nhan: 0 };
    // Ghi dấu đã nhắn trước, gửi tin sau: lúc gửi (có khi lâu) không giữ khóa, chủ web đang lưu gì cũng không phải chờ
    var moi = khoa_(function () {
      var ds = chuaNhan(), nay = new Date(), sh = trangVideo_(true);
      if (ds.length) sh.getRange(dongMoi_(sh, ds.length), 1, ds.length, VD_COT.length).setValues(ds.map(function (v) { return ["'" + v.id, an_(sach_(v.t, 150)), '', '', '', nay]; }));
      SpreadsheetApp.flush();
      return ds;
    }), n = moi.length, ten = moi.slice(0, 5).map(function (v) { return '• ' + sach_(v.t, 150).replace(/\s+/g, ' '); });
    if (!n) return { ok: true, nhan: 0 };
    if (n > 5) ten.push('và ' + (n - 5) + ' video nữa');
    if (nhanTin_('Có video mới, đưa lên web không?', '🎬 Thưa Ngài, kênh YouTube có ' + (n > 1 ? n + ' ' : '') + 'video mới hợp với web:\n' + ten.join('\n') +
      '\n\nĐưa lên web không? Ngài mở trang quản lý rồi bấm Có hoặc Không:\n' + WEB + 'quan-ly.html#video\n\nChưa bấm Có thì video chưa hiện trên web.').length) return { ok: true, nhan: n };
    khoa_(function () { // không gửi được bằng cách nào: bỏ dấu để lượt sau nhắn lại, trừ video vừa được trả lời
      var sh = trangVideo_();
      docVideo_().reverse().forEach(function (x) { if (x.co === null && moi.some(function (v) { return v.id === x.id; })) sh.deleteRow(x.dong); });
    });
    return { ok: false, error: 'Chưa gửi được tin.' };
  } catch (e) { console.error(e); return { ok: false, error: 'Chưa nhắn được.' }; }
}

/* ---------------- Ảnh: lưu vào Google Drive. Chỉ xin quyền với tệp do chính phần này tạo (drive.file) ---------------- */
function luuAnh_(d) {
  var loai = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' }[d.type];
  if (!loai) bao_('Chỉ nhận ảnh JPG, PNG hoặc WebP.');
  var b = Utilities.base64Decode(String(d.data || ''));
  if (b.length < 100 || b.length > ANH_TOI_DA) bao_('Ảnh quá lớn hoặc bị lỗi. Vui lòng chọn ảnh khác.');
  var hex = b.slice(0, 12).map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
  if (!/^(ffd8ff|89504e47|52494646.{8}57454250)/.test(hex)) bao_('Tệp này không phải ảnh.');
  var ten = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmmss') + '-' + Utilities.getUuid().slice(0, 6) + '.' + loai;
  var f = Drive.Files.create({ name: ten, parents: [thuMuc_()] }, Utilities.newBlob(b, d.type, ten), { fields: 'id' });
  Drive.Permissions.create({ type: 'anyone', role: 'reader' }, f.id);
  return 'https://drive.google.com/thumbnail?id=' + f.id + '&sz=w1200';
}

/** Mã thư mục ảnh; tạo mới nếu chưa có hoặc đã bị bỏ vào thùng rác. */
function thuMuc_() {
  var id = props_().getProperty('FOLDER_ID');
  if (id) { try { if (!Drive.Files.get(id, { fields: 'trashed' }).trashed) return id; } catch (e) {} }
  id = Drive.Files.create({ name: THU_MUC_ANH, mimeType: 'application/vnd.google-apps.folder' }, null, { fields: 'id' }).id;
  props_().setProperty('FOLDER_ID', id);
  return id;
}

/* ---------------- Đơn hàng ---------------- */
function docDon_() {
  var sh = sheet_('DonHang'), n = sh.getLastRow() - 1;
  if (n < 1) return [];
  var dau = Math.max(2, n + 2 - 200), so = n + 2 - dau; // 200 đơn gần nhất
  return sh.getRange(dau, 1, so, 9).getValues().map(function (r) {
    return { time: r[0] instanceof Date ? r[0].getTime() : 0, id: chu_(r[1]), name: chu_(r[2]), phone: chu_(r[3]).replace(/^'/, ''), address: chu_(r[4]),
      items: chu_(r[5]), total: so_(r[6]), note: chu_(r[7]), status: chu_(r[8]) || 'Mới' };
  }).filter(function (o) { return o.id; }).reverse();
}

function datTrangThaiDon_(id, tt) {
  if (TRANG_THAI.indexOf(tt) < 0) bao_('Trạng thái không hợp lệ.');
  var sh = sheet_('DonHang'), n = sh.getLastRow() - 1;
  var a = n > 0 ? sh.getRange(2, 2, n, 1).getValues() : [];
  for (var i = a.length - 1; i >= 0; i--) if (chu_(a[i][0]) === String(id)) { sh.getRange(i + 2, 9).setValue(tt); return; }
  bao_('Không tìm thấy đơn hàng này.');
}

/* ---------------- Tiện ích ---------------- */
var SS_;
function sheet_(ten) {
  SS_ = SS_ || SpreadsheetApp.openById(props_().getProperty('SHEET_ID'));
  var s = SS_.getSheetByName(ten);
  if (!s) bao_('Không thấy trang tính ' + ten + '.');
  return s;
}
function props_() { return PropertiesService.getScriptProperties(); }
function khoa_(f) {
  var l = LockService.getScriptLock();
  l.waitLock(20000);
  try { return f(); } finally { l.releaseLock(); }
}
function bam_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function bao_(m) { var e = new Error(m); e.choNguoiDung = true; throw e; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function chu_(x) { return x === undefined || x === null ? '' : String(x).trim(); }
function so_(x) { return typeof x === 'number' ? Math.max(0, Math.round(x)) : (Number(String(x === undefined || x === null ? '' : x).replace(/[^\d]/g, '')) || 0); }
function co_(x) { return x === true || /^(có|co|x|yes|true)$/i.test(chu_(x)); }
function sach_(s, max) { return String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u0009\u000B-\u001F]/g, '').trim().slice(0, max); }
/** Ghi dạng chữ: chặn công thức, và không để Sheets tự đổi "1-2", "1/2", "05" thành ngày hoặc số. */
function an_(s) { s = String(s); return /^[=+\-@＝＋－＠]/.test(s) || /^[\d\s.,:\/%-]+$/.test(s) || /^(true|false)$/i.test(s) ? "'" + s : s; }
