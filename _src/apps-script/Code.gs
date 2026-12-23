/**
 * CỬA HÀNG ONLINE – NÔNG TRẠI HẠNH PHÚC
 * Google Apps Script gắn với 1 file Google Sheets (miễn phí).
 *
 *  - Trang tính "SanPham": danh sách sản phẩm hiển thị trên website.
 *  - Trang tính "DonHang": mỗi đơn khách đặt sẽ thêm 1 dòng ở đây.
 *  - Trang tính "CaiDat":  email nhận thông báo, mã Telegram.
 *  - Trang tính "BangGia": (không bắt buộc) giá theo PHÂN LOẠI và SỐ LƯỢNG,
 *    giống Shopee. Sản phẩm không có dòng nào ở đây thì dùng cột "Giá bán" như cũ.
 *
 * Website gọi:  GET  <link web app>          -> trả danh sách sản phẩm (JSON)
 *               POST <link web app> (JSON)   -> ghi đơn + gửi email/Telegram
 *
 * KHÔNG cần sửa gì trong file này. Mọi cài đặt nằm ở trang tính "CaiDat".
 */

var SHEET_SP = 'SanPham';
var SHEET_DH = 'DonHang';
var SHEET_CD = 'CaiDat';
var SHEET_BG = 'BangGia';
var TZ = 'Asia/Ho_Chi_Minh';

var SP_HEADERS = ['Mã SP', 'Tên sản phẩm', 'Giá bán (đồng)', 'Đơn vị', 'Mô tả', 'Link ảnh', 'Hiện trên web'];
var DH_HEADERS = ['Thời gian', 'Mã đơn', 'Họ tên', 'Số điện thoại', 'Địa chỉ', 'Sản phẩm đặt', 'Tạm tính (đồng)', 'Ghi chú của khách', 'Trạng thái'];
var BG_HEADERS = ['Mã SP', 'Phân loại', 'Mua từ (số lượng)', 'Đơn giá (đồng)'];
var TRANG_THAI = ['Mới', 'Đã gọi khách', 'Đã giao', 'Hủy'];

// Chống kẻ phá gửi đơn giả liên tục (đổi số điện thoại để né mức 30 giây). Tính trên mọi đơn trong 1 giờ gần nhất:
var NHAN_TOI_DA = 30;  // quá số đơn này thì vẫn ghi vào bảng nhưng thôi nhắn từng đơn, để Telegram và email không bị ngập
var GHI_TOI_DA = 200;  // quá số đơn này thì thôi ghi, mời khách gọi điện
var MAIL_DE_DANH = 20; // Google cho gửi 100 email một ngày, để lại bấy nhiêu cho mã đăng nhập trang quản lý

/* ------------------------------------------------------------------ */
/* Menu trong Google Sheets                                            */
/* ------------------------------------------------------------------ */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🛒 Cửa hàng')
    .addItem('1. Tạo các trang tính (chạy lại không mất dữ liệu)', 'caiDat')
    .addItem('2. Lấy Telegram Chat ID', 'layTelegramChatId')
    .addItem('3. Gửi thông báo thử', 'guiThongBaoThu')
    .addToUi();
}

/** Tạo các trang tính với tiêu đề cột. Chạy lại cũng không mất dữ liệu. */
function caiDat() {
  var ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone(TZ);

  var sp = ss.getSheetByName(SHEET_SP) || ss.insertSheet(SHEET_SP);
  if (sp.getLastRow() === 0) {
    sp.appendRow(SP_HEADERS);
    sp.appendRow(['TQ01', 'Cây giống tre Tứ Quý (đã ươm khoảng 45 ngày)', '', 'cây',
      'Cây giống cái đúng tuổi, tuyển chọn tại vườn. Có măng sau 6–8 tháng nếu trồng đúng kỹ thuật. Giao khắp cả nước.',
      'spare_dUtX', true]);
    sp.setFrozenRows(1);
    sp.getRange(1, 1, 1, SP_HEADERS.length).setFontWeight('bold').setBackground('#d9ead3');
    sp.getRange('C2:C').setNumberFormat('#,##0');
    sp.getRange('G2:G').insertCheckboxes();
    sp.setColumnWidth(2, 280); sp.setColumnWidth(5, 380); sp.setColumnWidth(6, 260);
    sp.getRange('E2:E').setWrap(true);
  }

  var dh = ss.getSheetByName(SHEET_DH) || ss.insertSheet(SHEET_DH);
  if (dh.getLastRow() === 0) {
    dh.appendRow(DH_HEADERS);
    dh.setFrozenRows(1);
    dh.getRange(1, 1, 1, DH_HEADERS.length).setFontWeight('bold').setBackground('#fce5cd');
    dh.getRange('D2:D').setNumberFormat('@');
    dh.getRange('G2:G').setNumberFormat('#,##0');
    dh.getRange('I2:I').setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(TRANG_THAI, true).build());
    dh.setColumnWidth(5, 300); dh.setColumnWidth(6, 320); dh.setColumnWidth(8, 220);
  }

  var cd = ss.getSheetByName(SHEET_CD) || ss.insertSheet(SHEET_CD);
  if (cd.getLastRow() === 0) {
    var email = '';
    try { email = Session.getEffectiveUser().getEmail(); } catch (e) {}
    cd.getRange(1, 1, 5, 3).setValues([
      ['Cài đặt', 'Giá trị', 'Giải thích'],
      ['Email nhận thông báo', email, 'Có thể ghi nhiều email, cách nhau bằng dấu phẩy. Để trống = không gửi email.'],
      ['Telegram Bot Token', '', 'Mã bot lấy từ @BotFather (xem hướng dẫn). Để trống = không gửi Telegram.'],
      ['Telegram Chat ID', '', 'Bấm menu 🛒 Cửa hàng > 2. Lấy Telegram Chat ID để tự điền.'],
      ['Tên cửa hàng', 'Nông Trại Hạnh Phúc', 'Hiện trong tiêu đề email.']
    ]);
    cd.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#cfe2f3');
    cd.setColumnWidth(1, 190); cd.setColumnWidth(2, 360); cd.setColumnWidth(3, 480);
  }

  var bg = ss.getSheetByName(SHEET_BG) || ss.insertSheet(SHEET_BG);
  if (bg.getLastRow() === 0) {
    bg.appendRow(BG_HEADERS);
    // Dòng ví dụ: mã "VIDU" không trùng sản phẩm nào nên không hiện lên web. Xem rồi xóa/sửa thành mã thật.
    [['VIDU', 'Cây 45 ngày', 1, 35000], ['VIDU', 'Cây 45 ngày', 100, 32000], ['VIDU', 'Cây 45 ngày', 500, 30000],
     ['VIDU', 'Cây 3 tháng', 1, 50000], ['VIDU', 'Cây 3 tháng', 100, 45000]].forEach(function (r) { bg.appendRow(r); });
    bg.setFrozenRows(1);
    bg.getRange(1, 1, 1, BG_HEADERS.length).setFontWeight('bold').setBackground('#fff2cc');
    bg.getRange('C2:D').setNumberFormat('#,##0');
    bg.setColumnWidth(1, 110); bg.setColumnWidth(2, 260); bg.setColumnWidth(3, 150); bg.setColumnWidth(4, 150);
    bg.getRange('A1').setNote('Mỗi dòng = 1 mức giá. Cùng Mã SP với trang SanPham.\n' +
      'Phân loại: để trống nếu sản phẩm chỉ có 1 loại.\n' +
      'Mua từ: số lượng tối thiểu để được giá này (1 = giá lẻ).\n' +
      'Ví dụ: TQ01 | Cây 45 ngày | 1 | 35000 và TQ01 | Cây 45 ngày | 100 | 32000 nghĩa là mua từ 100 cây được giá 32.000 đ/cây.');
  }

  // Bỏ trang tính trống mặc định "Sheet1"/"Trang tính1" nếu còn
  ss.getSheets().forEach(function (s) {
    if ([SHEET_SP, SHEET_DH, SHEET_CD, SHEET_BG].indexOf(s.getName()) < 0 && s.getLastRow() === 0 && ss.getSheets().length > 4) {
      ss.deleteSheet(s);
    }
  });
  ss.setActiveSheet(sp);
  toast_('Đã có đủ các trang tính: SanPham, DonHang, CaiDat, BangGia.');
}

/* ------------------------------------------------------------------ */
/* Web app                                                             */
/* ------------------------------------------------------------------ */
function doGet(e) {
  return json_({ ok: true, products: docSanPham_(false) });
}

function doPost(e) {
  try {
    if (e && e.contentLength > 1e5) return loi_('Dữ liệu gửi lên quá lớn.');
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {};

    // Bẫy chống spam: ô ẩn mà người thật không bao giờ điền
    if (d.website) return json_({ ok: true, orderId: 'OK' });

    var ten = motDong_(sach_(d.name, 80));
    var sdt = String(d.phone || '').replace(/[^\d+]/g, '');
    var diaChi = motDong_(sach_(d.address, 400));
    var ghiChu = sach_(d.note, 500);
    if (ten.length < 2) return loi_('Vui lòng nhập họ tên.');
    if (!/^(\+?84|0)\d{8,10}$/.test(sdt)) return loi_('Số điện thoại chưa đúng.');
    if (diaChi.length < 5) return loi_('Vui lòng nhập địa chỉ nhận hàng.');
    if (!Array.isArray(d.items) || d.items.length === 0) return loi_('Giỏ hàng đang trống.');

    // Chống gửi trùng: cùng 1 số điện thoại chỉ đặt 1 lần mỗi 30 giây
    var cache = CacheService.getScriptCache();
    if (cache.get('sdt_' + sdt)) return loi_('Đơn của bạn vừa được gửi. Vui lòng chờ ít giây rồi thử lại.');

    // Tính giá theo bảng giá trong Sheets (không tin giá gửi từ trình duyệt)
    var bang = {};
    docSanPham_(false).forEach(function (p) { bang[p.id] = p; });
    var dong = [], tong = 0, coGiaLienHe = false;
    d.items.slice(0, 30).forEach(function (it) {
      var p = bang[String(it.id)];
      var sl = Math.floor(Number(it.qty));
      if (!p || !(sl >= 1 && sl <= 100000)) return;
      var loai = sach_(it.variant, 120), v = null;
      if (p.variants.length) {
        p.variants.forEach(function (x) { if (x.name === loai) v = x; });
        if (!v && p.variants.length === 1) v = p.variants[0];
        if (!v) return; // phân loại không còn bán
      }
      var gia = v ? giaTheoSoLuong_(v.tiers, sl) : p.price;
      var tien = gia ? gia * sl : 0;
      if (!gia) coGiaLienHe = true;
      tong += tien;
      dong.push('• ' + p.name + (v && v.name ? ' – ' + v.name : '') + ' × ' + sl + ' ' + (p.unit || '') +
        (gia ? ' (' + tienVN_(gia) + (p.unit ? '/' + p.unit : '') + ') = ' + tienVN_(tien) : ' (giá liên hệ)'));
    });
    if (dong.length === 0) return loi_('Sản phẩm trong giỏ không còn bán. Vui lòng tải lại trang.');

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    var maDon, gio, gan;
    try {
      var dh = SpreadsheetApp.getActive().getSheetByName(SHEET_DH);
      gan = donGanDay_(dh);
      if (gan >= GHI_TOI_DA) return loi_('Cửa hàng đang nhận quá nhiều đơn cùng lúc. Vui lòng gọi điện hoặc nhắn Zalo cho nông trại để đặt hàng.');
      maDon = 'DH' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + '-' + ('000' + dh.getLastRow()).slice(-4);
      gio = Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm');
      dh.appendRow([new Date(), maDon, an_(ten), "'" + sdt, an_(diaChi), an_(dong.join('\n')),
        tong, an_(ghiChu), 'Mới']);
    } finally {
      lock.releaseLock();
    }
    cache.put('sdt_' + sdt, '1', 30);

    if (gan >= NHAN_TOI_DA) {
      if (gan === NHAN_TOI_DA) guiThongBao_('Nhiều đơn bất thường', '⚠️ Hơn ' + NHAN_TOI_DA + ' đơn trong 1 giờ qua, có thể có người phá.\n' +
        'Đơn mới vẫn ghi đủ vào bảng, nhưng tạm thời không nhắn từng đơn nữa. Xem đơn ở trang quản lý, mục Đơn hàng: nongtraihanhphuc.com/quan-ly.html');
      return json_({ ok: true, orderId: maDon });
    }

    var tongChu = tienVN_(tong) + (coGiaLienHe ? ' (+ sản phẩm giá liên hệ)' : '');
    var noiDung =
      '🛒 ĐƠN HÀNG MỚI ' + maDon + '\n' +
      '⏰ ' + gio + '\n\n' +
      '👤 ' + boLink_(ten) + '\n' +
      '📞 ' + sdt + '\n' +
      '📍 ' + boLink_(diaChi) + '\n\n' +
      dong.join('\n') + '\n' +
      '💰 Tạm tính: ' + tongChu +
      (ghiChu ? '\n📝 Ghi chú: ' + boLink_(motDong_(ghiChu)) : '') +
      ([ten, diaChi, ghiChu].some(function (s) { return boLink_(s) !== s; }) ? '\n\n⚠️ Đơn này có kèm link lạ. Đừng mở link, hãy gọi hỏi khách trước.' : '');
    guiThongBao_('Đơn hàng mới ' + maDon + ' – ' + boLink_(ten) + ' – ' + sdt, noiDung);

    return json_({ ok: true, orderId: maDon });
  } catch (err) {
    console.error(err);
    return loi_('Hệ thống đang bận, vui lòng gọi điện trực tiếp cho nông trại.');
  }
}

/* ------------------------------------------------------------------ */
/* Thông báo                                                           */
/* ------------------------------------------------------------------ */
function caiDatGiaTri_() {
  var cd = SpreadsheetApp.getActive().getSheetByName(SHEET_CD);
  var v = {};
  if (!cd) return v;
  cd.getRange(1, 1, Math.max(cd.getLastRow(), 1), 2).getValues().forEach(function (r) {
    v[String(r[0]).trim()] = String(r[1]).trim();
  });
  return v;
}

function guiThongBao_(tieuDe, noiDung) {
  var c = caiDatGiaTri_();
  var ketQua = [];
  if (c['Email nhận thông báo'] && MailApp.getRemainingDailyQuota() > MAIL_DE_DANH) {
    try {
      MailApp.sendEmail({
        to: c['Email nhận thông báo'],
        subject: '[' + (c['Tên cửa hàng'] || 'Cửa hàng') + '] ' + tieuDe,
        body: noiDung + '\n\nXem tất cả đơn: ' + SpreadsheetApp.getActive().getUrl()
      });
      ketQua.push('Email: đã gửi');
    } catch (e) { ketQua.push('Email: LỖI ' + e.message); console.error(e); }
  }
  if (c['Telegram Bot Token'] && c['Telegram Chat ID']) {
    try {
      var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + c['Telegram Bot Token'] + '/sendMessage', {
        method: 'post', muteHttpExceptions: true,
        payload: { chat_id: c['Telegram Chat ID'], text: noiDung, disable_web_page_preview: 'true' }
      });
      ketQua.push('Telegram: ' + (r.getResponseCode() === 200 ? 'đã gửi' : 'LỖI ' + r.getContentText()));
    } catch (e) { ketQua.push('Telegram: LỖI không gọi được'); console.error('Không gọi được Telegram'); } // không ghi nguyên lỗi: trong đó có link chứa mã bot
  }
  return ketQua;
}

/** Menu 3: gửi thử để kiểm tra email + Telegram. */
function guiThongBaoThu() {
  var kq = guiThongBao_('Thử thông báo', '✅ Đây là tin nhắn THỬ từ cửa hàng online. Nếu bạn nhận được tin này, thông báo đơn hàng đã hoạt động.');
  SpreadsheetApp.getUi().alert(kq.length ? kq.join('\n') : 'Chưa cài email hoặc Telegram trong trang tính CaiDat.');
}

/** Menu 2: tự tìm Chat ID. Ai cũng nhắn cho bot được, nên chỉ nhận cuộc trò chuyện có gửi đúng số vừa hiện trên bảng tính,
 *  nếu không đơn hàng và mã đăng nhập trang quản lý có thể bị gửi nhầm cho người lạ. */
function layTelegramChatId() {
  var ui = SpreadsheetApp.getUi();
  var token = caiDatGiaTri_()['Telegram Bot Token'];
  if (!token) { ui.alert('Hãy dán Telegram Bot Token vào trang tính CaiDat (ô B3) trước.'); return; }
  var so = String(parseInt(Utilities.getUuid().slice(0, 8), 16) % 900000 + 100000);
  if (ui.alert('Lấy Telegram Chat ID', 'Mở Telegram, vào bot của bạn, bấm Bắt đầu (Start), rồi gửi cho bot đúng số này:\n\n' + so + '\n\nGửi xong thì quay lại đây bấm OK.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates?offset=-100', { muteHttpExceptions: true });
  var data = JSON.parse(r.getContentText());
  if (!data.ok) { ui.alert('Token chưa đúng. Telegram trả lời: ' + (data.description || r.getContentText())); return; }
  var chat = null;
  (data.result || []).forEach(function (u) {
    var m = u.message || u.channel_post;
    if (m && m.chat && String(m.text || '').replace(/\D/g, '') === so) chat = m.chat;
  });
  if (!chat) { ui.alert('Chưa thấy ai gửi số ' + so + ' cho bot. Chạy lại mục này, sẽ có số mới, rồi gửi số đó.'); return; }
  var ten = chat.title || chat.first_name || '';
  SpreadsheetApp.getActive().getSheetByName(SHEET_CD).getRange('B4').setNumberFormat('@').setValue(String(chat.id));
  ui.alert('Đã điền Chat ID ' + chat.id + (ten ? ' (' + ten + ')' : '') + ' vào trang tính CaiDat. Giờ hãy chạy mục 3 để gửi thử.');
}

/* ------------------------------------------------------------------ */
/* Tiện ích                                                            */
/* ------------------------------------------------------------------ */
function so_(x) { return typeof x === 'number' ? Math.round(x) : (Number(String(x).replace(/[^\d]/g, '')) || 0); }

/** Đọc trang BangGia -> { 'TQ01': [ {name:'Cây 45 ngày', tiers:[{min:1,price:35000},{min:100,price:32000}]} ] } */
function docBangGia_() {
  var bg = SpreadsheetApp.getActive().getSheetByName(SHEET_BG), out = {};
  if (!bg || bg.getLastRow() < 2) return out;
  bg.getRange(2, 1, bg.getLastRow() - 1, 4).getValues().forEach(function (r) {
    var id = String(r[0]).trim(), ten = String(r[1]).trim(), tu = Math.max(1, so_(r[2]) || 1), gia = so_(r[3]);
    if (!id || !gia) return;
    var ds = out[id] || (out[id] = []), v = null;
    ds.forEach(function (x) { if (x.name === ten) v = x; });
    if (!v) { v = { name: ten, tiers: [] }; ds.push(v); }
    v.tiers = v.tiers.filter(function (t) { return t.min !== tu; });
    v.tiers.push({ min: tu, price: gia });
  });
  Object.keys(out).forEach(function (id) {
    out[id].forEach(function (v) { v.tiers.sort(function (a, b) { return a.min - b.min; }); });
  });
  return out;
}

/** Đơn giá theo số lượng: mức "Mua từ" lớn nhất mà số lượng đạt được. */
function giaTheoSoLuong_(tiers, sl) {
  var g = tiers.length ? tiers[0].price : 0;
  tiers.forEach(function (t) { if (sl >= t.min) g = t.price; });
  return g;
}

function docSanPham_(tatCa) {
  var sp = SpreadsheetApp.getActive().getSheetByName(SHEET_SP);
  if (!sp || sp.getLastRow() < 2) return [];
  var bangGia = docBangGia_();
  return sp.getRange(2, 1, sp.getLastRow() - 1, SP_HEADERS.length).getValues()
    .map(function (r, i) { r.push('DONG' + (i + 2)); return r; })
    .filter(function (r) { return String(r[1]).trim() && (tatCa || r[6] === true || /^(có|co|x|yes|true)$/i.test(String(r[6]).trim())); })
    .map(function (r) {
      var id = String(r[0]).trim() || r[7];
      var gia = so_(r[2]);
      var variants = bangGia[id] || [];
      var tatCaGia = [];
      variants.forEach(function (v) { v.tiers.forEach(function (t) { tatCaGia.push(t.price); }); });
      if (tatCaGia.length) gia = Math.min.apply(null, tatCaGia);
      return {
        id: id,
        name: String(r[1]).trim(),
        price: gia,                                                         // giá thấp nhất (web cũ vẫn đọc được)
        priceMax: tatCaGia.length ? Math.max.apply(null, tatCaGia) : gia,   // giá cao nhất
        variants: variants,                                                 // [] = không có bảng giá riêng
        unit: String(r[3]).trim(),
        desc: String(r[4]).trim(),
        image: String(r[5]).trim()
      };
    });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function loi_(msg) { return json_({ ok: false, error: msg }); }
function sach_(s, max) { return String(s || '').replace(/[\u0000-\u0009\u000B-\u001F]/g, '').trim().slice(0, max); }
/** Chữ khách gõ thành một dòng, để không ai giả thêm được dòng như "Đã chuyển khoản" vào tin báo đơn. */
function motDong_(s) { return s.replace(/\s+/g, ' ').trim(); }
/** Link lạ, @tên trong chữ khách gõ thì tách ra cho khỏi bấm nhầm. Giữ nguyên email, và link bản đồ Google khách gửi để chỉ đường. */
var LINK_LA = /:\/\/|^\W*@\w{3}|\S\.(?:com|net|org|info|biz|vn|me|co|cc|io|ly|gl|gg|to|tk|ml|ga|cf|gq|cn|ru|pw|ws|app|dev|web|page|link|click|site|online|store|shop|top|xyz|icu|vip|win|bet|live|club|pro|fun|asia|mobi|blog|space|website|help|support|today|world|cloud|life|one|work|plus)(?![\wÀ-ỹ])|[\w-]{3,}\.[a-z]{3,}\//i;
var KHONG_LA = /^https:\/\/(?:maps\.app\.goo\.gl\/|goo\.gl\/maps\/|maps\.google\.com\/|(?:www\.)?google\.com(?:\.vn)?\/maps\b)|^[\w.+-]+@[\w-]+(?:\.[\w-]+)+[.,;)]?$/;
function boLink_(s) {
  return s.split(' ').map(function (x) {
    return !LINK_LA.test(x) || KHONG_LA.test(x) ? x : x.replace(/:\/\//g, ': // ').replace(/\.(?=\w)/g, '. ').replace(/@(?=\w)/g, '@ ');
  }).join(' ');
}
/** Số đơn đã ghi trong 1 giờ gần nhất (đếm tới GHI_TOI_DA). Đếm ngay trong bảng: chắc hơn bộ nhớ tạm, và xóa đơn rác thì mức cũng trở lại. */
function donGanDay_(dh) {
  var cuoi = dh.getLastRow(), n = Math.min(GHI_TOI_DA, cuoi - 1), truoc = Date.now() - 36e5;
  return n < 1 ? 0 : dh.getRange(cuoi - n + 1, 1, n, 1).getValues().filter(function (r) { return r[0] instanceof Date && r[0].getTime() > truoc; }).length;
}
/** Chặn công thức độc hại khi ghi vào Sheets (=, +, -, @ ở đầu ô). */
function an_(s) { s = String(s); return /^[=+\-@＝＋－＠]/.test(s) ? "'" + s : s; }
function tienVN_(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ'; }
function toast_(m) { try { SpreadsheetApp.getActive().toast(m, 'Cửa hàng', 8); } catch (e) {} }
