/**
 * CÔNG CỤ CÀI ĐẶT VÀ THỬ. Web không gọi được các hàm này, chỉ chạy bằng tay trong trình chỉnh sửa Apps Script.
 *
 *   thuThat()      thử mọi thao tác trên BẢN SAO của bảng tính. Không chạy được khi đã nối với bảng thật.
 *   noiBangThat()  nối với bảng đang bán hàng: chỉ thêm tiêu đề cột H–N, không đổi dữ liệu có sẵn. Chạy lại cũng không sao.
 *
 * Trong dự án Apps Script, hai mã dưới đây đã điền sẵn. Trong kho mã công khai thì để trống.
 */
var BAN_THU = '';    // mã bản sao dùng để thử
var BANG_THAT = '';  // mã bảng đang bán hàng
var ANH_THU = '';    // một ảnh JPEG nhỏ dạng base64

function noiBangThat() { noiBang_(BANG_THAT); }

function noiBang_(id) {
  if (!id) throw new Error('Chưa điền mã bảng tính.');
  var ss = SpreadsheetApp.openById(id), doc = function () {
    SpreadsheetApp.flush();
    return JSON.stringify([ss.getSheetByName('SanPham').getRange(1, 1, 100, 7).getValues(), ss.getSheetByName('BangGia').getDataRange().getValues()]);
  };
  var truoc = doc();
  props_().setProperty('SHEET_ID', id); SS_ = null;
  caiDatQuanLy();
  CacheService.getScriptCache().remove('sp');
  console.log((doc() === truoc ? 'ĐẠT  ' : 'HỎNG ') + 'nối với "' + ss.getName() + '", dữ liệu cũ giữ nguyên\nWeb sẽ đọc: ' +
    JSON.parse(doGet().getContent()).products.map(function (p) { return p.id + ' ' + p.price + '–' + p.priceMax; }).join(', '));
}

function thuThat() {
  var cuId = props_().getProperty('SHEET_ID');
  if (cuId === BANG_THAT) throw new Error('Phần này đang nối với bảng thật. Không chạy thử ở đây, để web khỏi đọc nhầm bản sao.');
  var kq = [], dung = function (ten, ok, them) { kq.push((ok ? 'ĐẠT  ' : 'HỎNG ') + ten + (them ? ' · ' + them : '')); };
  var web = function () { CacheService.getScriptCache().remove('sp'); return JSON.parse(doGet().getContent()).products; };
  var goi = function (o) { return JSON.parse(doPost({ postData: { contents: JSON.stringify(o) } }).getContent()); };
  try {
    noiBang_(BAN_THU);
    var sp = sheet_('SanPham'), bg = sheet_('BangGia');
    var don1 = function () { var d = dongCua_(sp, 'THU01'); if (d) sp.getRange(d, 1, 1, SO_COT).setValues([['', '', '', '', '', '', false, '', '', '', '', '', '', '']]); };
    don1();
    var cotCu = function () { return JSON.stringify(sp.getRange(1, 1, 2, 7).getValues()); };
    var giaCu = function () { return JSON.stringify(bg.getRange(1, 1, 8, 4).getValues()); };
    var a = cotCu(), g = giaCu();
    dung('có tiêu đề cột H–N', sp.getRange(1, 8, 1, 7).getValues()[0].join('|') === COT_MOI.join('|'));
    var ds = docTatCa_(), tq = ds[0];
    dung('đọc sản phẩm đang có', ds.length === 1 && tq.id === 'TQ01' && tq.price === 35000 && tq.priceMax === 72000, ds.length + ' sản phẩm, ' + tq.price + '–' + tq.priceMax);
    tq.images = tq.image.split(' ');
    luu_(tq, false);
    dung('lưu lại TQ01 nguyên trạng', cotCu() === a && giaCu() === g);

    var url = luuAnh_({ type: 'image/jpeg', data: ANH_THU });
    var maTep = url.match(/id=([^&]+)/)[1], tep = Drive.Files.get(maTep, { fields: 'name,parents,permissions(type,role)' });
    dung('lưu ảnh vào Drive, ai có link đều xem được', tep.permissions.some(function (x) { return x.type === 'anyone' && x.role === 'reader'; }) && tep.parents[0] === props_().getProperty('FOLDER_ID'), tep.name);
    var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    dung('mở được ảnh từ ngoài', r.getResponseCode() === 200 && /^image\//.test(r.getBlob().getContentType()), r.getResponseCode() + ' ' + r.getBlob().getContentType());

    var m = luu_({ id: 'THU01', name: 'Sản phẩm thử', basePrice: 0, unit: 'kg', desc: '- dòng một\n- dòng hai', images: [url], show: true, cat: 'Măng tươi', old: 90000, badge: 'Mới',
      variants: [{ name: '1-2', tiers: [{ min: 1, price: 50000 }, { min: 10, price: 40000 }] }, { name: 'Lớn', tiers: [{ min: 1, price: 70000 }] }] }, true);
    dung('đăng sản phẩm mới', m && m.id === 'THU01' && m.price === 40000 && m.priceMax === 70000 && m.variants[0].name === '1-2' && m.desc === '- dòng một\n- dòng hai');
    dung('nằm ngay dưới sản phẩm cuối', sp.getRange(3, 1).getValue() === 'THU01', 'dòng ' + dongCua_(sp, 'THU01'));
    dung('khách thấy sản phẩm mới', web().map(function (x) { return x.id; }).sort().join() === 'THU01,TQ01');
    dung('trùng mã thì báo lỗi', (function () { try { luu_({ id: 'THU01', name: 'zz' }, true); return false; } catch (e) { return !!e.choNguoiDung; } })());

    m.images = [url]; m.name = 'Sản phẩm thử đã sửa'; m.variants = []; m.basePrice = 12000; m.show = true;
    luu_(m, false);
    var w = web().filter(function (x) { return x.id === 'THU01'; })[0];
    dung('sửa tên và giá', w && w.name === 'Sản phẩm thử đã sửa' && w.price === 12000 && !w.variants.length);
    dung('bảng giá TQ01 không đổi khi sửa sản phẩm khác', giaCu() === g);
    datCo_('THU01', 10, true); dung('đánh dấu hết hàng', web().filter(function (x) { return x.id === 'THU01'; })[0].soldOut === true);
    datCo_('THU01', 7, false); dung('ẩn sản phẩm', web().length === 1);
    datCo_('THU01', 7, true); dung('hiện lại', web().length === 2);
    sapXep_(['TQ01', 'THU01']); dung('sắp thứ tự', web()[0].id === 'TQ01');
    sapXep_(['THU01', 'TQ01']); dung('đảo thứ tự', web()[0].id === 'THU01');
    datCo_('THU01', 13, true); datCo_('THU01', 7, false);
    dung('xóa sản phẩm', web().length === 1 && docTatCa_().filter(function (x) { return x.deleted; }).length === 1);

    var don = docDon_();
    dung('đọc đơn hàng', don.length > 0 && !!don[0].id && don[0].time > 0, don.length + ' đơn');
    var tt = don[0].status; TRANG_THAI.forEach(function (x) { datTrangThaiDon_(don[0].id, x); });
    dung('đổi trạng thái đơn', docDon_()[0].status === 'Hủy'); datTrangThaiDon_(don[0].id, tt);

    // Bài viết: trang tính BaiViet tự có, sản phẩm và đơn hàng không bị đụng tới
    var bai = function () { CacheService.getScriptCache().remove('bai'); return JSON.parse(doGet({ parameter: { bai: '1' } }).getContent()); };
    var boBai = function () { var s = trangBai_(), d = s ? dongBai_(s, 'BVTHU') : 0; if (d) s.deleteRow(d); };
    boBai();
    var soBai = bai().tong, noiDung = '<p>Đoạn một, có <strong>chữ đậm</strong>.</p><p>=1+1</p><p>' + new Array(8001).join('măng ') + '</p>';
    var bv = luuBai_({ id: 'BVTHU', tieuDe: '=Bài viết thử', nhom: 'Chăm sóc', tomTat: 'Bài này chỉ để thử máy chủ trên bản sao của bảng tính, thử xong thì xóa.', diaChi: '2026-12', html: noiDung, bia: url, show: true });
    var ds1 = bai(), b1 = ds1.posts.filter(function (x) { return x.id === 'BVTHU'; })[0];
    dung('có trang tính BaiViet', trangBai_().getRange(1, 1, 1, BV_COT.length).getValues()[0].join('|') === BV_COT.join('|'), 'trang thứ ' + trangBai_().getIndex() + ' trên ' + SS_.getNumSheets());
    dung('đăng bài viết, chữ giữ nguyên', bv.dang > 0 && ds1.tong === soBai + 1 && b1 && b1.html === noiDung && b1.tieuDe === '=Bài viết thử' && b1.diaChi === '2026-12' && b1.bia === url, noiDung.length + ' ký tự');
    dung('ẩn bài viết', !hienBai_('BVTHU', false).show && !bai().posts.some(function (x) { return x.id === 'BVTHU'; }));
    dung('hiện lại, ngày đăng như cũ', hienBai_('BVTHU', true).dang === bv.dang);
    dung('xóa bài viết', xoaBai_('BVTHU', true).deleted && !bai().posts.some(function (x) { return x.id === 'BVTHU'; }));
    boBai();
    dung('gỡ bài thử', bai().tong === soBai);

    dung('chưa đăng nhập thì bị chặn', goi({ action: 'ds' }).auth === true && goi({ action: 'luu', token: new Array(65).join('x'), product: {} }).auth === true);
    dung('mã đăng nhập sai bị từ chối', goi({ action: 'dangNhap', code: '123456' }).ok === false);
    dung('cuối cùng TQ01 vẫn như cũ', cotCu() === a && giaCu() === g);
    don1(); Drive.Files.update({ trashed: true }, maTep);
  } catch (e) { kq.push('LỖI  ' + e.message + ' ' + (e.stack || '')); }
  if (cuId) props_().setProperty('SHEET_ID', cuId);
  SS_ = null; CacheService.getScriptCache().removeAll(['sp', 'bai']);
  console.log(kq.join('\n'));
}
