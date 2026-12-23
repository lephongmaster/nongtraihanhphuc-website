/**
 * Đọc kênh YouTube Nông Trại Hạnh Phúc cho website bằng công cụ chính thức của YouTube (YouTube Data API v3), miễn phí.
 *
 * Đây là một dự án Apps Script riêng, chỉ có quyền XEM YouTube. Không đụng tới dự án cửa hàng và dự án quản lý sản phẩm,
 * không giữ mật khẩu hay mã bí mật nào. Link /exec chỉ trả về những gì ai cũng thấy trên kênh: video riêng tư, không công khai
 * hoặc đang hẹn giờ đăng thì không có tên, không có mã trong kết quả.
 *
 * Phần này chỉ đọc và chép lại đúng những gì YouTube trả lời, của mọi video công khai trên kênh. Nhận ra video nào hợp với web, xếp nhóm,
 * làm ảnh bìa là việc của _src/nguon/video.py, nên đổi cách chọn video thì không phải sửa hay triển khai lại phần này.
 * Đọc thiếu hay lỗi ở bất kỳ bước nào thì trả {ok: false}, website giữ nguyên như cũ.
 *
 * Mỗi lần đọc tốn khoảng 25 trong 10.000 đơn vị miễn phí mỗi ngày (kênh có 267 video). Kết quả được nhớ 9 phút và không đọc hai lần cùng lúc,
 * nên ai mở link liên tục cũng chỉ tốn chừng 4.000 đơn vị một ngày.
 */
var KENH = 'UC8WLS9vGTtBq3DSKpabc6RA';
var DAU_TEN = 'tre tứ quý:';   // danh sách phát dành cho web có tên bắt đầu như vậy. Đã nhận ra một lần thì nhớ theo mã, đổi tên vẫn nhận ra
var NHO_GIAY = 540;

function doGet() {
  var s = daNho_(), khoa = LockService.getScriptLock();
  if (!s && khoa.tryLock(30000)) {
    s = daNho_();                 // lượt đọc trước vừa xong trong lúc chờ
    if (!s) {
      var giay = NHO_GIAY;
      try {
        s = JSON.stringify(docKenh_());
      } catch (e) {
        s = loi_(e); giay = 60;
      }
      // Bộ nhớ tạm chỉ chứa được 100 KB một mục, nén lại thì cả nghìn video vẫn vừa
      CacheService.getScriptCache().put('kenh', Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(s)).getBytes()), giay);
    }
    khoa.releaseLock();
  }
  return ContentService.createTextOutput(s || loi_('đang có lượt đọc khác')).setMimeType(ContentService.MimeType.JSON);
}

function daNho_() {
  var s = CacheService.getScriptCache().get('kenh');
  return s && Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(s), 'application/x-gzip')).getDataAsString();
}

function loi_(e) { return JSON.stringify({ ok: false, loi: String(e && e.message || e).slice(0, 300) }); }

/** Chạy tay một lần để Google hỏi quyền xem YouTube, và để xem thử kết quả trong nhật ký. */
function thu() {
  var k = docKenh_();
  console.log(k.nhom.map(function (n) { return n.ten + ': ' + n.video.length + ' video'; }).join('\n') || 'Chưa có danh sách phát nào tên "Tre Tứ Quý: ..."');
  console.log('Video khách xem được: ' + k.tong + ', dành cho hội viên: ' + k.hoiVien + ', chưa công khai: ' + k.kin + ', cỡ dữ liệu: ' + JSON.stringify(k).length);
}

function docKenh_() {
  var P = PropertiesService.getScriptProperties(), nho = (P.getProperty('DANH_SACH') || '').split(' ').filter(String);
  var ds = trang_(function (tk) {
    return YouTube.Playlists.list('snippet', { channelId: KENH, maxResults: 50, pageToken: tk, fields: 'nextPageToken,items(id,snippet(title))' });
  });
  var mat = nho.filter(function (id) { return !ds.some(function (p) { return p.id === id; }); });   // YouTube chỉ kể danh sách không công khai cho đúng chủ kênh, hỏi thẳng theo mã thì luôn có
  if (mat.length) ds = ds.concat(lai_(function () { return YouTube.Playlists.list('snippet', { id: mat.join(','), maxResults: 50 }); }).items || []);
  var nhom = ds.filter(function (p) { return nho.indexOf(p.id) >= 0 || chuan_(p.snippet.title).toLowerCase().indexOf(DAU_TEN) === 0; })
    .map(function (p) { return { id: p.id, ten: chuan_(p.snippet.title), video: muc_(p.id) }; });
  var them = nhom.map(function (n) { return n.id; }).filter(function (id) { return nho.indexOf(id) < 0; });
  if (them.length) P.setProperty('DANH_SACH', nho.concat(them).join(' '));

  // Danh sách "video tải lên" của kênh chỉ có video ai cũng xem được. Video dành cho hội viên (kể cả lúc hội viên xem trước) nằm ở danh sách khác.
  var daDang = muc_('UU' + KENH.slice(2)), hoiVien = mucNeuCo_('UUMO' + KENH.slice(2)), cu = JSON.parse(P.getProperty('HOI_VIEN') || '{}');
  if (!daDang.length) throw new Error('YouTube trả về danh sách video tải lên rỗng');
  // Danh sách hội viên đang có mà bỗng trống thì vẫn tin bản cũ thêm một ngày, để YouTube trục trặc cũng không làm lộ video hội viên lên web
  if (hoiVien.length) P.setProperty('HOI_VIEN', JSON.stringify({ ma: hoiVien.slice(0, 500), luc: Date.now() }));
  else if (Date.now() - cu.luc < 864e5) hoiVien = cu.ma;

  var ma = [], co = {};
  nhom.map(function (n) { return n.video; }).concat([daDang]).forEach(function (x) {
    x.forEach(function (id) { if (!co[id]) { co[id] = 1; ma.push(id); } });
  });
  var video = {}, kin = {};
  for (var i = 0; i < ma.length; i += 50) {
    var r = lai_(function () { return YouTube.Videos.list('snippet,status,contentDetails,player', { id: ma.slice(i, i + 50).join(','), maxResults: 50, maxHeight: 720 }); });
    (r.items || []).forEach(function (v) {
      var s = v.snippet, t = v.status, c = v.contentDetails || {}, p = v.player || {};
      if (t.privacyStatus !== 'public') { kin[v.id] = 1; return; }
      video[v.id] = {
        ten: s.title, dang: s.publishedAt, kenh: s.channelId, trucTiep: s.liveBroadcastContent || 'none',
        trangThai: t.privacyStatus, taiLen: t.uploadStatus || 'processed', nhung: t.embeddable !== false,
        dai: c.duration || '', tuoi: ((c.contentRating || {}).ytRating || '') === 'ytAgeRestricted',
        rong: Number(p.embedWidth) || 0, cao: Number(p.embedHeight) || 0,
        congKhai: daDang.indexOf(v.id) >= 0, hoiVien: hoiVien.indexOf(v.id) >= 0
      };
    });
  }
  // Chỉ trả về mã của video công khai. Video đã xóa vẫn còn dòng trống trong danh sách phát, cũng bỏ ra
  var thay = function (id) { return !!video[id]; };
  nhom.forEach(function (n) { n.video = n.video.filter(thay); });
  return { ok: true, luc: new Date().toISOString(), kenh: KENH, tong: daDang.length, hoiVien: hoiVien.length, kin: Object.keys(kin).length, nhom: nhom, video: video };
}

/** Mã các video trong một danh sách phát, đúng thứ tự trên YouTube. */
function muc_(id) {
  return trang_(function (tk) {
    return YouTube.PlaylistItems.list('contentDetails', { playlistId: id, maxResults: 50, pageToken: tk, fields: 'nextPageToken,items(contentDetails(videoId))' });
  }).map(function (x) { return x.contentDetails.videoId; });
}

/** Như muc_, nhưng kênh không có danh sách đó thì coi là rỗng. Lỗi khác vẫn báo ra. */
function mucNeuCo_(id) {
  try { return muc_(id); } catch (e) {
    if (/playlistNotFound|cannot be found|not found|404/i.test(String(e && e.message || e))) return [];
    throw e;
  }
}

/** Đọc hết các trang kết quả. Mạng trục trặc thì thử lại, hết 3 lần vẫn hỏng thì báo lỗi chứ không trả về danh sách thiếu. */
function trang_(goi) {
  var ra = [], tk = '';
  for (var n = 0; n < 100; n++) {
    var r = lai_(function () { return goi(tk); });
    ra = ra.concat(r.items || []);
    tk = r.nextPageToken;
    if (!tk) return ra;
  }
  throw new Error('quá nhiều trang kết quả');
}

function lai_(f) {
  for (var i = 0; ; i++) {
    try { return f(); } catch (e) {
      if (i >= 2 || /quota|notFound|not found|cannot be found|permission|forbidden/i.test(String(e && e.message || e))) throw e;
      Utilities.sleep(500 * Math.pow(2, i));
    }
  }
}

function chuan_(s) { return String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim(); }
