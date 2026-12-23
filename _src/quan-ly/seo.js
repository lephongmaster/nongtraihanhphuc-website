/* Bộ chấm SEO của trang quản lý: nhận bản đang soạn, trả về từng mục đạt hay chưa, vì sao và sửa thế nào.
 * Không vẽ gì ra màn hình (phần vẽ ở seo-bang.js) nên thử được bằng Node: node _src/thu/thu-seo.js
 *
 * Mỗi mục dựa trên một trong ba căn cứ, và luôn ghi rõ là căn cứ nào:
 *   google  tài liệu của Google Tìm kiếm có nói (nguon là link tới đúng trang đó)
 *   uoc     ước lượng hoặc kinh nghiệm, Google không công bố con số
 *   luat    Luật Quảng cáo
 * Cố ý KHÔNG chấm: số chữ tối thiểu, mật độ từ khóa, thẻ keywords, thứ tự tiêu đề phụ. Google nói không dùng tới. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make({}); else root.SEO = make(root);
})(this, function (root) {
  'use strict';
  var G = 'https://developers.google.com/search/docs/';
  var NGUON = {
    tieuDe: G + 'appearance/title-link', moTa: G + 'appearance/snippet', tuKhoa: G + 'essentials', anh: G + 'appearance/google-images',
    gia: G + 'appearance/structured-data/merchant-listing', spam: G + 'essentials/spam-policies', link: G + 'crawling-indexing/links-crawlable',
    noiDung: G + 'fundamentals/creating-helpful-content', boCuc: G + 'fundamentals/seo-starter-guide', diaChi: G + 'crawling-indexing/url-structure',
    discover: G + 'appearance/google-discover',
    luat: 'https://luatvietnam.vn/thuong-mai/van-ban-hop-nhat-88-vbhn-vpqh-nam-2025-do-van-phong-quoc-hoi-ban-hanh-hop-nhat-luat-quang-cao-409764-d5.html'
  };
  var TEN_WEB = 'Nông Trại Hạnh Phúc', RONG_TIEU_DE = 580, DAI_MO_TA = 155;

  /* ---------- chữ tiếng Việt ---------- */
  function nfc(t) { return String(t == null ? '' : t).normalize('NFC'); }
  function khongDau(t) { return nfc(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
  function dem(t) { return Array.from(nfc(t).trim()).length; }
  function tap(s) { var o = Object.create(null); s.split(/\s+/).forEach(function (x) { if (x) o[x] = 1; }); return o; }

  var THANH = { '\u0300': 1, '\u0301': 2, '\u0309': 3, '\u0303': 4, '\u0323': 5 }, DAU_THANH = ['', '\u0300', '\u0301', '\u0309', '\u0303', '\u0323']; // huyền, sắc, hỏi, ngã, nặng
  var VAN = tap('a ac ach ai am an ang anh ao ap at au ay ăc ăm ăn ăng ăp ăt âc âm ân âng âp ât âu ây e ec em en eng eo ep et ê êch êm ên ênh êp êt êu ' +
    'i ia ich iêc iêm iên iêng iêp iêt iêu im in inh ip it iu o oa oac oach oai oam oan oang oanh oao oap oat oay oăc oăm oăn oăng oăt oc oe oec oem oen oeng oeo oet oi om on ong ooc oong op ot ' +
    'ô ôc ôi ôm ôn ông ôp ôt ơ ơi ơm ơn ơp ơt u ua uân uâng uât uây uc uê uêch uênh ui um un ung uơ up ut uôc uôi uôm uôn uông uôt uy uya uych uyn uynh uyp uyt uyu uyên uyêt ' +
    'ư ưa ưc ưi ưm ưn ưng ưt ưu ươc ươi ươm ươn ương ươp ươt ươu y yêm yên yêng yêt yêu');
  var VAN_QU = tap('a ac ach ai an ang anh ao ap at au ay ăc ăm ăn ăng ăp ăt âc ân âng ât âu ây e en eo et ê êch ên ênh êt êu i ich in inh it o ơ ơi ơn ôc y yên yêt ynh yt ych');
  var PHU_AM = ['ngh', 'ng', 'nh', 'gh', 'kh', 'ph', 'th', 'tr', 'ch', 'b', 'c', 'd', 'đ', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'x', ''];
  // Tên riêng, từ mượn viết có dấu nhưng không theo vần tiếng Việt
  var TU_MUON = tap('đắk đăk đắc lắk lăk krông kông kạn urê nitơ ôxy ôxi ôxít axít hécta kilôgam phốtpho cácbon hyđrô hiđrô mêtan prôtêin lipít amôniắc sunphát nitrát êtilen bazơ đôlômit côngtenơ ốctan mônôcrôm glucôzơ xenlulôzơ');

  var NHO = Object.create(null); // nhớ kết quả từng chữ: một bài chỉ có vài trăm chữ khác nhau, khỏi tính lại mỗi lần gõ
  function tachThanh(w) { // 'xuất' -> { goc: 'xuât', thanh: 2, cho: 3 }: chữ bỏ dấu thanh, dấu gì, nằm ở chữ thứ mấy
    if (NHO[w]) return NHO[w];
    var r = NHO[w] = { goc: '', thanh: 0, cho: -1, so: 0 };
    Array.from(w).forEach(function (c, i) {
      r.goc += Array.from(c.normalize('NFD')).filter(function (m) { if (!THANH[m]) return true; r.thanh = THANH[m]; r.cho = i; r.so++; return false; }).join('').normalize('NFC');
    });
    return r;
  }
  function tachVan(goc) { // 'xuât' -> { am: 'x', van: 'uât' }; sai luật thì có thêm nen = phụ âm đúng; không phải tiếng Việt thì null
    if (goc.indexOf('qu') === 0) return VAN_QU[goc.slice(2)] ? { am: 'qu', van: goc.slice(2) } : null;
    if (goc.indexOf('gi') === 0) { var g = goc.slice(2); if (!g || !/^[aăâeêoôơuưy]/.test(g)) return VAN['i' + g] ? { am: 'g', van: 'i' + g } : null; return VAN[g] || VAN['i' + g] ? { am: 'gi', van: g } : null; }
    for (var i = 0; i < PHU_AM.length; i++) {
      var a = PHU_AM[i], v = goc.slice(a.length);
      if (goc.indexOf(a) || !VAN[v]) continue;
      var truocE = /^[eêiy]/.test(v), nen = truocE ? { c: 'k', g: 'gh', ng: 'ngh' }[a] : { k: 'c', gh: 'g', ngh: 'ng' }[a];
      return { am: a, van: v, nen: nen };
    }
    return null;
  }
  function choThanh(goc, v) { // các vị trí được đặt dấu thanh (hòa và hoà đều đúng)
    var dau = v.am.length, na = [];
    Array.from(goc).forEach(function (c, i) { if (i >= dau && /[aăâeêioôơuưy]/.test(c)) na.push(i); });
    var mu = na.filter(function (i) { return /[ăâêôơư]/.test(goc[i]); });
    if (mu.length) return [mu[mu.length - 1]];
    if (na.length < 2) return na;
    if (na.length === 3) return [na[1]];
    if (na[1] < goc.length - 1) return [na[1]];
    return /(oa|oe|uy)$/.test(v.van) ? na.slice(0, 2) : [na[0]];
  }
  function datThanh(goc, thanh, cho) {
    return Array.from(goc).map(function (c, i) { return i === cho ? (c + DAU_THANH[thanh]).normalize('NFC') : c; }).join('');
  }
  function dungLuat(w) { // chữ thường, dạng NFC
    var t = tachThanh(w), v = tachVan(t.goc);
    if (t.so > 1 || !v || v.nen) return false;
    if (/(p|t|c|ch)$/.test(v.van) && t.thanh !== 2 && t.thanh !== 5) return false;
    return !t.thanh || choThanh(t.goc, v).indexOf(t.cho) >= 0;
  }
  // So chữ không kể kiểu đặt dấu (khỏe = khoẻ) và i/y (quí = quý, kĩ = kỹ)
  function khoa(w) { var t = tachThanh(nfc(w).toLowerCase()); return t.goc.replace(/^(qu|[bcdđghklmnprstvx]+)y$/, '$1i') + (t.thanh || ''); }

  /* Cụm hay gặp trong bài về măng, cây giống, bán hàng. Gõ sai dấu ở cụm nào thì chỉ ra được cụm đúng.
   * Dấu phẩy: các cách viết đều đúng. Chỉ thêm cụm mà bỏ dấu đi vẫn không trùng một cụm có nghĩa khác. */
  var CUM = {};
  ('măng khô,màng khô|măng tươi|măng chua|măng non,mang nón|măng luộc|măng rừng|búp măng|hũ măng|tứ quý,từ quý,từ quỹ,từ quy,tư quy|bát độ|điền trúc|lục trúc|mạnh tông|cây giống,cấy giống|giống tre,giống trẻ|bụi tre|gốc tre|vườn tre,vườn trẻ|thân tre,than tre|' +
   'phân bón|phân chuồng|hữu cơ|bộ rễ,bó rễ,bỏ rễ,bỏ rẻ|mầm ngủ,mâm ngũ|thu hoạch|chăm sóc|kỹ thuật|năng suất|sản lượng|sinh trưởng|phát triển|khoảng cách|thoát nước|nước tưới|tưới nước|sâu bệnh,sau bệnh|dinh dưỡng|quanh năm|' +
   'chất lượng|số lượng,sổ lương|khối lượng|trọng lượng|sản phẩm|thành phẩm|thực phẩm|khách hàng|giao hàng|đặt hàng,đắt hàng|nhận hàng,nhãn hàng|đơn hàng,đón hàng,dọn hàng|mua hàng|bán hàng,bạn hàng|cửa hàng,của hàng|toàn quốc|miễn phí|vận chuyển,vẫn chuyển|liên hệ|' +
   'tư vấn,tự vẫn,tự vấn|hướng dẫn,hướng dân|bảo quản|xuất xứ|nguồn gốc|sử dụng|đóng gói|cam kết|uy tín|giá rẻ|thanh toán|chính hãng|đảm bảo,dăm bào|bảo đảm|yên tâm|hài lòng|thời gian|địa chỉ,địa chí|điện thoại|khuyến mãi,khuyến mại|giảm giá|ưu đãi|' +
   'nông trại|nông sản|nông nghiệp|nông dân,nóng dần|trang trại,trang trải|hạnh phúc|gia đình,giả định|việt nam,viết năm|bà con,ba con,bà còn|tự nhiên|truyền thống,truyền thông|thơm ngon|giòn ngọt|món ăn|chế biến|nấu ăn|đậm đà,đặm đà|hấp dẫn|an toàn|vệ sinh|' +
   'sức khỏe|khô ráo|thoáng mát|phơi khô|phơi nắng|sấy khô|rửa sạch|ngâm nước,ngấm nước,ngầm nước,ngậm nước|nước sôi|nước vo|vo gạo|chân giò|giò heo|thịt heo|bún măng|hương vị|mùi thơm|màu sắc,mầu sắc|phụ gia|' +
   'nguyên chất|nguyên liệu|gia vị|kinh nghiệm|kinh tế|thu nhập|mô hình|hiệu quả,hiểu qua|tiết kiệm|chi phí|thời điểm|thời tiết|khí hậu|tây nguyên|đồng nai|bình phước|lâm đồng,làm đồng|tây ninh|thành phố|chí minh|hà nội|đà nẵng,đa năng|cần thơ|' +
   'vũng tàu|bà rịa|phù hợp|đặc biệt|nổi bật|dễ dàng|đơn giản|nhanh chóng|lâu dài,lâu đài|ổn định|bình thường|trung bình|bắt đầu|kết quả|chia sẻ|trải nghiệm|sẵn sàng|hỗ trợ,họ trở|sửa chữa,sữa chua,sữa chúa|sản xuất|xuất khẩu|dành cho|đầy đủ,dây dù|' +
   'thoải mái|tỷ lệ,tỉ lệ|chất bảo|tuổi thọ,tuổi thơ|đất đai').split('|').forEach(function (c) {
    var ds = c.split(','); CUM[khongDau(ds[0])] = { dung: ds[0], d: ds[0].split(' ').map(function (x) { return x[0] === 'đ'; }), nhan: ds.map(function (x) { return x.split(' ').map(khoa).join(' '); }) };
  });
  // Sai cả chữ cái, không chỉ sai dấu
  var SAI_CUM = { 'dâm cành': 'giâm cành', 'giăm cành': 'giâm cành', 'giam cành': 'giâm cành', 'chiếc cành': 'chiết cành', 'xúc tích': 'súc tích', 'sử lý': 'xử lý', 'xử dụng': 'sử dụng', 'sản suất': 'sản xuất',
    'xuất sứ': 'xuất xứ', 'suất xứ': 'xuất xứ', 'năng xuất': 'năng suất', 'bổ xung': 'bổ sung', 'giành cho': 'dành cho', 'rành cho': 'dành cho', 'dữ gìn': 'giữ gìn', 'trăm sóc': 'chăm sóc', 'chồng cây': 'trồng cây',
    'chồng tre': 'trồng tre', 'xâu bệnh': 'sâu bệnh', 'xắp xếp': 'sắp xếp', 'sắp sếp': 'sắp xếp', 'suất sắc': 'xuất sắc', 'đề suất': 'đề xuất', 'kiểm xoát': 'kiểm soát', 'chân dò': 'chân giò', 'dò heo': 'giò heo',
    'bửa ăn': 'bữa ăn', 'bửa cơm': 'bữa cơm', 'ngả ba': 'ngã ba', 'ngả tư': 'ngã tư', 'đổ ngả': 'đổ ngã', 'lần nửa': 'lần nữa', 'gì nửa': 'gì nữa' };
  'càng|lưỡng|sư|năng|nghệ'.split('|').forEach(function (x) { SAI_CUM['kỷ ' + x] = 'kỹ ' + x; });
  'rửa|chọn|lựa|xem|đọc|ngâm|luộc|nấu|rất|thật|quá|tạp'.split('|').forEach(function (x) { SAI_CUM[x + ' kỷ'] = x + ' kỹ'; });
  var SAI_CHU = { 'nhửng': 'những', 'dể': 'dễ', 'hảy': 'hãy', 'củng': 'cũng', 'đả': 'đã', 'dòn': 'giòn', 'đễ': 'để', 'rỏ': 'rõ', 'vửng': 'vững', 'bõ': 'bỏ', 'sẻ': 'sẽ', 'rể': 'rễ', 'vẩn': 'vẫn', 'gảy': 'gãy', 'phũ': 'phủ', 'nhõ': 'nhỏ', 'ẫm': 'ẩm', 'trưỡng': 'trưởng', 'kỷ': 'kỹ' };
  // Trừ khi đứng cạnh các chữ này: củng cố, đả kích, đon đả, rỏ giọt, chia sẻ, chàng rể, vẩn đục… đều viết đúng
  var TRU = { 'củng': /^(cố|điểm|lủng)$/, 'đả': /^(kích|đảo|phá|động|thông|thương|ẩu|đon|đay|khảo|loạn)$/, 'rỏ': /^(giọt|xuống|dãi)$/, 'dể': /^(khinh|khi|duôi|ngươi)$/, 'đễ': /^hiếu$/, 'bõ': /^(công|ghét|già|bẽn|bèn|đỡ|chả|chẳng|cho|bực|vú)$/,
    'sẻ': /^(chia|san|chim|se|suôn|son|cánh|bắn|sớt|nửa)$/, 'rể': /^(con|chú|dâu|anh|em|cháu|chàng|chồng|phụ|phù|làm|ở|gửi|kén|đông|nhà)$/, 'vẩn': /^(vơ|vớ|đục|lẩn|vẩn|xẩn)$/, 'gảy': /^(đàn|móng|khảy|bàn)$/,
    'phũ': /^(phàng|tay|miệng)$/, 'nhõ': /^(có|còn)$/, 'vửng': /^xửng$/,
    'kỷ': /^(niệm|luật|nguyên|lục|cương|yếu|vật|thế|thập|thiên|niên|tự|ích|vị|tri|trường|tràng|đệ|băng|cổ|trung|tân|bàn|tỵ|tị|mão|mẹo|sửu|hợi|dậu|mùi|jura)$/ };
  // Âm tiết chỉ có nghĩa khi mang dấu hỏi, hoặc chỉ khi mang dấu ngã (đối chiếu hai từ điển). Gõ lẫn sang dấu kia thì chắc chắn sai: "khoãng", "chử".
  var CHI_HOI = tap('ai am ang anh ao ăng ân âng âu ây ban bang banh bau bay băn bân bâu bem bên bênh biên biêu bim boi bon bôi bôn bơi bu bua bun bung buôi bưng bươi bưu ca cam can cang canh cao cau cay căn câu cây cham chang ' +
    'chanh chau chay chăng cheng cheo chi chiêu choang choi chon chông chơ chơm chu chua chuân chuênh chung chuyên chưi chươi co con côn công cua cum cưa cưi cưng danh dăn dăng deo do dom dôm dơm dưng đam đan ' +
    'đanh đao đâu đêm đêu điêm điên điêu đoan đoi đom đong đông đơm đơn đu đuôi đư en ganh gi giam giang gianh giao giau giăn gie gio gioi gion giong giơ giui goi gong gơi gua guông gưi gươi ha hăn hâm hây he ' +
    'hen heo hên hênh hêu hiêm hiên hiêu ho hoa hoai hoanh hoăn hoen hoi hon hong hôi hơn hui hun hung huy hương im in iu keng kê kha khai kham khan khang khanh khao khay khăm khăn khăng khân khâu khây kheo khi ' +
    'khiên kho khoa khoai khoan khoang khoanh khoe khoeo khoi khong khô khôn không khơi khu khua khuân khung khuyên khuynh khuyu khư khyên kiêm kiêu kinh lau lay lăm lăn lâu lem leng liêng lim liu loeo lon lôn ' +
    'lông lơn luân may măn mây meo mia miêng miu moi mong mông mơn mun mung mưa mưng mươi nai nan ne neo nê nganh ngăn ngâng nghên nghim nghin nghiu ngoai ngoam ngoang ngoanh ngoay ngoăn ngoem ngoen ngoeo ngom ' +
    'ngon ngôm ngôn nguây ngui ngum nguyu ngưa ngưi ngưng nham nhanh nhau nhay nhâu nhem nhêu nhinh nhiu nhoen nhô nhôm nhôn nhông nhơi nhui ni noi nom nua oai oan oăn oăng oe oi om on ô ôi ôm ôn ông ơ ơn pha ' +
    'phai phan phang phay phăng phâm phây phi phong phô phôi phơ phui phung qua quai quan quay quăm quăng quâng quơ quơn quyên quynh rang rau reng reo rênh ria rinh rom ron rong rôn rơm rui run rung ruôi rưng ' +
    'san sang sanh sao say sân sây sen sênh sia siêm siêng sinh so soai soang sôi sông sơi sơn su sua sui sư sươi sưu tan tang tao tăn tâm tân tâu tây tem teo tha tham than thang thanh thao thay thăm thăng thâu ' +
    'thây then theo thê thêu thiêm thiên thiêu thinh thiu tho thoai thoang thoi thô thôi thơ thu thua thuê thui thum thuông thuơ thuy thư thưa thương tia tim to toa toan toi tong tô tôn tơ tơm tơn tram tran ' +
    'trang tranh trao trau tray trăng trân trâu trây trên tria triên tro troi trong trông trơ tru trưng tu tua tui tung tuôi tuy tuyên tư tưa tưng tươi tương tưu u ua uân uây uê ui un ung uông uơ uy uyên ư ưng ' +
    'vay văng vâu ven veo vênh via von vông vơn vun vương xai xam xanh xao xau xay xâm xân xâu xây xe xen xeng xê xênh xi xia xiêm xiên xiêng xin xiu xo xoai xoang xoăn xô xôi xôm xôn xông xơi xơn xuân xuê xung ' +
    'xuông xư xưa xưng xương y yêm yêng yêu');
  var CHI_NGA = tap('ăm băng ben bôm bơn câng chăn chêm choai chô chui chuôi chư cơ cơm cơn cuôm cươi cương dan dia diêm diên diêu din dinh doai doan doang doi dô du dua dung duôi dương đai đăm đăn đâm đân đeo đi đơ đua đuôn ' +
    'đươn ênh gai găng gâu giay giăm giâm giây giêu giô giơn giu giua giư giưa go gui gương han hăng him hoan hoăng hơm huyên hưu inh kênh kin kiu lan li liêm liên liêu lo lôi luông luy man mao măm miên miêu ' +
    'môi muôi muôm muông mươu năng nâm nân nâng nâu ngâu nghia nghiêm ngoa ngoan ngoi ngôi ngơ ngơi nguyên ngư nhang nhiêm nhiên nhiêu nhoi nhuyên nhương nia niêng noan non nơm nung ơm phâu phên phêu phươn riêu ' +
    'ruông săn siên song ten thong thuân thuôn thươi thươn tiên tin tren trê tri trinh triu trom tron trui trư tuân ươn van vinh vu vum vung vưa xăng xom');
  var VIET_TAT = { ko: 'không', hok: 'không', 'đc': 'được', dc: 'được', ntn: 'như thế nào', ib: 'nhắn tin', inb: 'nhắn tin' };
  // Vần cuối p, t, c, ch chỉ đi với dấu sắc hoặc nặng. Gõ thiếu dấu mà một cách viết thông dụng hơn hẳn thì chọn luôn cách đó, còn lại để chủ web chọn.
  var HAY_GAP = tap('nước được đất rất tốt một hết biết chất thật luộc tiết kết quyết tiếp bắt cắt đặc chắc sắc sắp nắp gấp tập thấp hấp tất cốc gốc sốt bột cột hột thước ngược sức lực cực vực chức hợp lớp bớt ớt diệt hiệp xếp ' +
    'xuất trước nhiệt bước việc nghiệp bếp nếp dược lược vượt ướt chiếc suất luật thuật khuất buộc suốt ruột duyệt khuyết tuyệt liệt thiệp diệp phức rực dứt bứt mứt tết');
  var DON_VI_CHU = 'phút|giờ|ngày|tháng|năm|tiếng|cây|lần|người|búp|mụt|quả|trái|bụi|hố|triệu|nghìn|ngàn|đồng|tấn|mét|hộp|túi|gói|bao|thùng';

  function hoaTheo(mau, chu) { // giữ kiểu hoa/thường của chữ gốc
    if (mau.length > 1 && mau === mau.toUpperCase() && mau !== mau.toLowerCase()) return chu.toUpperCase();
    return mau[0] !== mau[0].toLowerCase() ? chu[0].toUpperCase() + chu.slice(1) : chu;
  }
  function goiY(w) { // chữ có dấu nhưng sai luật chính tả -> các cách viết đúng gần nhất
    var ra = [], them = function (x) { if (x !== w && dungLuat(x) && ra.indexOf(x) < 0) ra.push(x); };
    var t = tachThanh(w), g = t.goc, th = t.thanh;
    if (!th && /[a-zà-ỹ][sfrxj]$/.test(g)) { var k = { f: 1, s: 2, r: 3, x: 4, j: 5 }[g.slice(-1)], g2 = g.slice(0, -1), v2 = tachVan(g2); if (v2 && !v2.nen) them(datThanh(g2, k, choThanh(g2, v2)[0])); } // gõ Telex sót: 'đươcj'
    [g, g.replace(/ưo/, 'ươ'), g.replace(/uơ(?=.)/, 'ươ'), g.replace(/gn$/, 'ng').replace(/hn$/, 'nh').replace(/hc$/, 'ch'), g.replace(/([^n])g$/, '$1ng'), g.replace(/^h([knctp])/, '$1h').replace(/^gn/, 'ng'), g.replace(/(.)\1/, '$1')].forEach(function (x) {
      var v = tachVan(x); if (!v) return;
      if (v.nen) { x = v.nen + v.van; v = tachVan(x); if (!v) return; }
      var cho = choThanh(x, v)[0], chan = /(p|t|c|ch)$/.test(v.van);
      (chan && th !== 2 && th !== 5 ? [2, 5] : [th]).forEach(function (d) { them(d ? datThanh(x, d, cho) : x); });
    });
    var hay = ra.filter(function (x) { return HAY_GAP[x]; });
    return hay.length === 1 ? hay : ra;
  }

  function tachDoi(w) { // 'giaohàng' -> 'giao hàng'
    for (var i = w.length - 1, ra = ''; i > 0; i--) { var a = w.slice(0, i), b = w.slice(i); if (dungLuat(a) && dungLuat(b)) { if (CUM[khongDau(a + ' ' + b)]) return a + ' ' + b; ra = ra || a + ' ' + b; } }
    return ra;
  }

  /** Lỗi chính tả, dấu câu trong một đoạn chữ. boQua: các chữ chủ web đã xác nhận là đúng.
   *  Trả về [{ sai, dung: [...], tu, den, ly }]: sai là đúng đoạn chữ từ tu tới den trong chuỗi NFC, dung là các cách thay. */
  function chinhTa(text, boQua) {
    var s = nfc(text), ra = [], bo = Object.create(null);
    (boQua || []).forEach(function (x) { bo[nfc(x).toLowerCase()] = 1; });
    var che = s.replace(/https?:\/\/\S+|www\.\S+|\S+@\S+|#[^\s#]+|(?:\d{2,}[.\s]?){3,}/g, function (m) { return m.replace(/[^\n]/g, '\u0001'); }); // bỏ qua link, email, hashtag, số điện thoại
    function them(tu, den, dung, ly) { var sai = s.slice(tu, den); if (!bo[sai.toLowerCase()]) ra.push({ sai: sai, dung: dung, tu: tu, den: den, ly: ly }); }
    var tu = [], m, re = /[\p{L}\p{M}]+/gu;
    while ((m = re.exec(che))) tu.push({ w: m[0], l: m[0].toLowerCase(), tu: m.index, den: m.index + m[0].length, so: /\d/.test(che[m.index - 1] || '') || /\d/.test(che[m.index + m[0].length] || '') });
    function lien(a, b) { return a && b && /^[ \u00a0]+$/.test(che.slice(a.den, b.tu)); }
    tu.forEach(function (x, i) {
      var y = tu[i + 1], truoc = lien(tu[i - 1], x) ? tu[i - 1].l : '', z = lien(x, y) ? y.l : '', cap = x.l + ' ' + z, c = z && CUM[khongDau(cap)];
      if (x.xong) return;
      if (z && SAI_CUM[cap]) { y.xong = 1; them(x.tu, y.den, [noi(x.w, y.w, SAI_CUM[cap])], 'viết sai'); return; }
      if (c && x.l[0] === 'đ' && !c.d[0] || c && z[0] === 'đ' && !c.d[1]) c = null; // "để đăng" không phải "dễ dàng" gõ sai
      if (c && (c.nhan.indexOf(khoa(x.l) + ' ' + khoa(z)) < 0 || (c.dung === 'tứ quý' && /^(tre|măng|giống|khô|tươi|non|cây)$/.test(truoc) && khoa(x.l) !== 'tư2'))) { y.xong = 1; them(x.tu, y.den, [noi(x.w, y.w, c.dung)], 'sai dấu'); return; }
      if (x.so) return;
      if (SAI_CHU[x.l] && !(TRU[x.l] && (TRU[x.l].test(z) || TRU[x.l].test(truoc)))) { them(x.tu, x.den, [hoaTheo(x.w, SAI_CHU[x.l])], 'sai dấu'); return; }
      if (VIET_TAT[x.l] && x.w === x.l) { them(x.tu, x.den, [VIET_TAT[x.l]], 'viết tắt'); return; }
      var th = tachThanh(x.l), goc = khoa(x.l).replace(/\d$/, '');
      if (th.so === 1 && (th.thanh === 3 ? CHI_NGA : th.thanh === 4 ? CHI_HOI : {})[goc]) { them(x.tu, x.den, [hoaTheo(x.w, datThanh(th.goc, 7 - th.thanh, th.cho))], 'sai dấu'); return; }
      if (x.w.length < 2 || /^[\x00-\x7f]*$/.test(x.l) || TU_MUON[x.l] || dungLuat(x.l)) return;
      if (x.w === x.w.toUpperCase() && !/[AEIOUY]/.test(khongDau(x.w).toUpperCase())) return; // QĐ, HĐ
      var gy = goiY(x.l), dinh = gy.length ? '' : tachDoi(x.l);
      if (!gy.length && x.w[0] !== x.l[0]) return; // tên riêng nước ngoài
      them(x.tu, x.den, dinh ? [dinh] : gy.map(function (g) { return hoaTheo(x.w, g); }), dinh ? 'viết dính nhau' : 'không đúng chính tả');
    });
    function noi(a, b, dung) { var d = dung.split(' '); return hoaTheo(a, d[0]) + ' ' + hoaTheo(b, d[1]); }
    function quet(r, dung, ly) { var k; while ((k = r.exec(che))) them(k.index, k.index + k[0].length, [dung(k)], ly); }
    quet(new RegExp('(\\d[\\d.,]*)(' + DON_VI_CHU + ')(?![\\p{L}\\p{M}])', 'giu'), function (k) { return k[1] + ' ' + k[2]; }, 'dính chữ');
    quet(/[\p{L}\p{M}\d)]+[ \u00a0]+[,;:!?.](?=[\s]|$)/gu, function (k) { return k[0].replace(/[ \u00a0]+/, ''); }, 'thừa dấu cách');
    quet(/[\p{L}\p{M}\d)]+[ \u00a0]+[,;:!?](?=\p{L})/gu, function (k) { return k[0].replace(/[ \u00a0]+/, '') + ' '; }, 'sai dấu cách');
    quet(/\p{L}*\p{Ll}[,;!?](?=\p{L})|\p{L}{2,}\p{Ll}[.:](?=\p{Lu})/gu, function (k) { return k[0] + ' '; }, 'thiếu dấu cách');
    quet(/[!?]{2,}/g, function (k) { return k[0].indexOf('?') >= 0 ? '?' : '!'; }, 'thừa dấu câu');
    return ra.sort(theoCho);
  }
  function theoCho(a, b) { return a.tu - b.tu; }
  function suaChinhTa(text, loi) { // chỉ sửa lỗi có đúng một cách sửa
    var s = nfc(text);
    loi.filter(function (l) { return l.dung.length === 1; }).slice().sort(function (a, b) { return b.tu - a.tu; }).forEach(function (l) { s = s.slice(0, l.tu) + l.dung[0] + s.slice(l.den); });
    return s;
  }

  /* ---------- đo và so chữ ---------- */
  // Bề ngang chữ Arial 20px (cỡ tiêu đề Google dùng trên máy tính), tính sẵn để không phụ thuộc phông có trên máy
  var RONG = {};
  [[4.44, 'ijl‘’'], [5.56, 'ft I.,:;!/[]'], [6.66, 'r()-“”'], [10, 'cksvxyzJ'], [12.22, 'FTZ'], [13.34, 'ABEKPSVXY&'], [14.44, 'wCDHNRU'], [15.56, 'GOQ'], [16.66, 'mM'], [17.1, 'ƠƯ'], [13.3, 'ơư'], [18.88, 'W'], [17.78, '%'], [20, '—…@'], [5.2, '|'], [7.1, '"'], [3.82, "'"]]
    .forEach(function (x) { Array.from(x[1]).forEach(function (c) { RONG[c] = x[0]; }); });
  function rongChu(c) { return RONG[c] || RONG[c.normalize('NFD')[0]] || (/\p{Extended_Pictographic}/u.test(c) ? 24 : c === 'Đ' ? 14.44 : 11.12); }
  function beRong(t) { return Array.from(nfc(t)).reduce(function (s, c) { return s + rongChu(tachThanh(c).goc); }, 0); }
  function catRong(t, px) { // phần chữ còn thấy khi Google cắt tiêu đề, cắt ở ranh giới từ
    t = nfc(t); if (beRong(t) <= px) return t;
    var a = t.split(' '), s = '';
    for (var i = 0; i < a.length; i++) { if (beRong(s + a[i] + ' …') > px) break; s += a[i] + ' '; }
    return s.trim();
  }
  function catTieuDe(t) { var c = catRong(t, RONG_TIEU_DE); return c === nfc(t) ? c : c + ' …'; }
  function catChu(t, max) { t = nfc(t).trim(); if (dem(t) <= max) return t; return t.slice(0, max).replace(/[\s,;:.–-]+\S*$/, '') + '…'; }
  function hoaDau(t) { t = nfc(t).trim(); return t.charAt(0).toUpperCase() + t.slice(1); }
  function cacTu(t) { return (nfc(t).match(/[\p{L}\p{M}\d]+/gu) || []).map(function (w) { return khoa(w); }); }

  // Chữ nối, bỏ qua khi so cụm từ: Google hiểu trang mà không cần khớp từng chữ
  var CHU_NOI = {}; 'của và là các những cho để ở tại với có bằng một này khi thì mà được rồi cũng rất hay hoặc trong trên về như ra vào từ gì nào bao nhiêu cách những sai lầm vì sao sao'.split(' ').forEach(function (x) { CHU_NOI[khoa(x)] = 1; });
  function coCum(t, cum, phan) { // đoạn chữ có đủ các chữ chính của cụm không (không cần liền nhau, không kể hoa thường). phan: chỉ cần có chừng ấy phần
    var a = cacTu(t), c = cacTu(cum), chinh = c.filter(function (x) { return !CHU_NOI[x]; });
    if (!chinh.length) chinh = c;
    return c.length > 0 && chinh.filter(function (x) { return a.indexOf(x) >= 0; }).length >= chinh.length * (phan || 1);
  }
  var CAT_CUM = {}; 'phơi sấy đã loại giá chuẩn lấy quanh sạch ngon chất siêu hàng từ của cho ở tại bán giao không có được đóng túi hộp gói bịch hũ size cỡ khoảng nguyên tự miễn chính mới làm dùng số chỉ khi và theo'.split(' ').forEach(function (x) { CAT_CUM[khoa(x)] = 1; });
  /** Đoán cụm khách sẽ gõ trên Google: phần đầu của tên, bỏ quy cách và lời giới thiệu. Chủ web sửa được. */
  function doanCum(ten, bai) {
    var dau = nfc(ten).replace(/\([^)]*\)/g, ' ').split(/\s[–—-]\s|[:|,;?!.]/)[0].replace(new RegExp(TEN_WEB, 'i'), ' '), a = dau.trim().split(/\s+/).filter(Boolean), ra = [];
    while (a.length && /^\d/.test(a[0])) a.shift(); // "5 sai lầm khi…"
    for (var i = 0; i < a.length && ra.length < (bai ? 8 : 6); i++) { if (/^\d/.test(a[i]) || (!bai && i >= 2 && CAT_CUM[khoa(a[i])])) break; ra.push(a[i]); }
    while (ra.length > 2 && CHU_NOI[khoa(ra[ra.length - 1])]) ra.pop();
    var s = ra.join(' '); if (s === s.toUpperCase()) s = haHoa(s);
    return s.charAt(0).toLowerCase() + s.slice(1);
  }
  /** Các cụm ngắn dần để tìm trong bài mà gắn link tới trang tên như vậy: 'cây giống tre Tứ Quý', 'cây giống tre', 'cây giống'. Không cắt đôi tên riêng. */
  function cacCum(ten, bai) {
    var a = doanCum(ten, bai).split(' '), du = ' ' + a.join(' ') + ' ', it = bai ? Math.max(3, Math.ceil(a.length * .6)) : 2, ra = [];
    for (; a.length >= it; a.pop()) {
      var c = a.join(' '), het = c.length + 1;
      if (!CHU_NOI[khoa(a[a.length - 1])] && !TEN_RIENG.some(function (r) { var i = du.indexOf(' ' + r + ' '); return i >= 0 && i + 1 < het && i + 1 + r.length > het; })) ra.push(c);
    }
    return ra;
  }

  var TEN_RIENG = ('Tứ Quý|Bát Độ|Điền Trúc|Lục Trúc|Mạnh Tông|Nông Trại Hạnh Phúc|Việt Nam|Tây Nguyên|Đồng Nai|Bà Rịa|Vũng Tàu|Bình Phước|Lâm Đồng|Đắk Lắk|Gia Lai|Long An|Tây Ninh|Hà Nội|Sài Gòn|Hồ Chí Minh|TP.HCM|Đà Nẵng|Cần Thơ|Hồ Tràm|' +
    'Zalo|Facebook|YouTube|TikTok|Shopee|NPK|Tết').split('|');
  function haHoa(t) { // 'MĂNG KHÔ TỨ QUÝ' -> 'Măng khô Tứ Quý'
    var s = nfc(t).toLowerCase();
    TEN_RIENG.forEach(function (r) { s = s.replace(new RegExp('(^|[^\\p{L}])' + r.replace('.', '\\.') + '(?![\\p{L}\\p{M}])', 'giu'), function (m, a) { return a + r; }); });
    return s.replace(/(^|[.!?]\s+|\n\s*(?:[-+•*]\s*)?(?:\d+[.)]\s*)?)(\p{L})/gu, function (m, a, b) { return a + b.toUpperCase(); });
  }
  function vietHoa(t) { // các đoạn từ 4 chữ VIẾT HOA liền nhau trở lên
    return (nfc(t).match(/(?:\p{Lu}[\p{Lu}\p{M}]*[ \u00a0,&-]+){3,}\p{Lu}[\p{Lu}\p{M}]+/gu) || []);
  }
  var KIEU_CHU = /[\u{1D400}-\u{1D7FF}]/gu, HINH = /(?![\d#*©®™])\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\uFE0F\u200D\u20E3]/gu, DIEN_THOAI = /(?:\+?84|0)(?:[\s.-]?\d){9}(?!\d)/g, HASHTAG = /#[^\s#]+/g, CHO_TRONG = /\[(?:ghi vào đây|làm từ gì, có gì đáng mua|đóng gói thế nào|giao hàng ra sao)\]/g;
  function boHashtag(t) { return nfc(t).replace(HASHTAG, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim(); }
  function lapTu(t) { // chữ chính lặp từ 3 lần trong một tên ngắn
    var d = {}, ra = []; cacTu(t).forEach(function (x) { if (!CHU_NOI[x] && !/^\d+$/.test(x)) d[x] = (d[x] || 0) + 1; });
    Object.keys(d).forEach(function (k) { if (d[k] >= 3) ra.push(k.replace(/\d$/, '')); });
    return ra;
  }
  function nhoiTu(t) { // cụm 2 chữ lặp dày bất thường: từ 6 lần trong 30 chữ liền nhau của cùng một đoạn (danh sách món ăn, mỗi dòng một món, thì không tính)
    var ra = null;
    boHashtag(t).split('\n').forEach(function (dong) {
      var a = cacTu(dong), g = dong.match(/[\p{L}\p{M}\d]+/gu) || [], vt = {};
      for (var i = 0; i + 1 < a.length && !ra; i++) {
        if (CHU_NOI[a[i]] || CHU_NOI[a[i + 1]] || /^\d+$/.test(a[i]) || a[i] === a[i + 1]) continue;
        var k = a[i] + ' ' + a[i + 1], v = vt[k] = (vt[k] || []).concat(i);
        if (v.length >= 6 && i - v[v.length - 6] < 30) ra = (g[i] + ' ' + g[i + 1]).toLowerCase();
      }
    });
    return ra;
  }
  function conTrong(t) { // chỗ trong mẫu câu chưa điền, cùng dạng với chinhTa
    var ra = []; nfc(t).replace(CHO_TRONG, function (x, vt) { ra.push({ sai: x, dung: [], tu: vt, den: vt + x.length }); return x; });
    return ra;
  }
  // Câu dễ phạm Luật Quảng cáo khi không có giấy tờ chứng minh: "nhất", "số một" (khoản 11 Điều 8), so sánh với hàng khác (khoản 10), chữa bệnh (khoản 9)
  var NOI_QUA = [
    /(?:^|[^\p{L}])((?:tốt|ngon|rẻ|đẹp|sạch|tươi|ngọt|giòn|thơm|uy tín|chất lượng|an toàn|chuẩn|xịn|bán chạy|nổi tiếng|được ưa chuộng)(?: [\p{L}\p{M}]+){0,2} nhất|duy nhất|bậc nhất|số một|số 1 (?:việt nam|cả nước|thị trường|về)|(?:chất lượng|uy tín|ngon) số 1|hàng đầu)(?![\p{L}\p{M}]| (?:là|nên|khi|nếu|hãy|để|bà|bạn|tiên|một|ở chỗ))/giu,
    /(?:^|[^\p{L}])((?:hơn|vượt trội|khác hẳn)(?: hẳn| so với| rất nhiều| nhiều)* (?:tất cả |mọi )?(?:các |những )?(?:loại|dòng|nơi|chỗ|bên|hàng|măng|sản phẩm|giống)[^.,;\n]{0,30}?(?:khác|hiện nay|trên thị trường|ngoài chợ))/giu,
    /(?:^|[^\p{L}])((?:chữa|trị|điều trị|phòng ngừa|ngăn ngừa|phòng chống)(?: khỏi| dứt điểm| được)? (?:bệnh|ung thư|tiểu đường|tim mạch|huyết áp|gan|thận|béo phì|mỡ máu|táo bón|đau))(?! (?:cho )?(?:cây|tre|lá|rễ|thân|sâu))/giu
  ];
  function noiQua(t, boQua) { // trả về cùng dạng với chinhTa, thêm loai: thứ tự trong NOI_QUA
    var s = nfc(t), ra = [], bo = (boQua || []).map(function (x) { return nfc(x).toLowerCase(); });
    NOI_QUA.forEach(function (r, i) {
      var m; r.lastIndex = 0;
      while ((m = r.exec(s))) {
        var c = m[1].toLowerCase(), tu = m.index + m[0].length - m[1].length, truoc = s.slice(0, tu);
        if (i === 0 && /(?:(?:tuổi|điểm|lúc|cách|mùa|khi|gian|giờ|trí|để|việc) |phần [^.;\n]{0,20})$/i.test(truoc)) continue; // "độ tuổi tốt nhất", "phần tươi nhất của búp": không phải khen hàng
        if (bo.indexOf(c) < 0) ra.push({ sai: m[1], dung: [], tu: tu, den: tu + m[1].length, loai: i });
      }
    });
    return ra.sort(theoCho);
  }
  function khongCoDau(t) { // cả đoạn gõ không dấu
    var a = (nfc(t).replace(HASHTAG, '').match(/[\p{L}\p{M}]{2,}/gu) || []);
    return a.length >= 5 && a.filter(function (w) { return khongDau(w) !== w.toLowerCase(); }).length / a.length < .15;
  }
  function giong(a, b) { // hai đoạn chữ giống nhau bao nhiêu phần (so từng nhóm 4 chữ)
    function nhom(t) { var w = cacTu(t), o = {}; for (var i = 0; i + 3 < w.length; i++) o[w.slice(i, i + 4).join(' ')] = 1; return o; }
    var x = nhom(a), y = nhom(b), k = Object.keys(x); if (k.length < 5 || Object.keys(y).length < 5) return khongDau(a).trim() === khongDau(b).trim() && dem(a) > 20 ? 1 : 0;
    return k.filter(function (z) { return y[z]; }).length / Math.min(k.length, Object.keys(y).length);
  }
  function trich(t, n) { t = nfc(t).trim().replace(/\s+/g, ' '); return dem(t) > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; }

  /* ---------- các mục chấm ---------- */
  // Mỗi mục: { ma, dat, ten } và khi chưa đạt có thêm loi (sai gì), sua (sửa thế nào), nut (bấm là sửa), o (ô cần sửa), can + nguon (căn cứ)
  function muc(ma, ten, can, nguon, loi, them) { return Object.assign({ ma: ma, ten: ten, can: can, nguon: nguon, dat: !loi, loi: loi || '' }, them); }
  function doi(nhan, o, gia) { return { nhan: nhan, o: o, gia: gia }; }
  function ngoac(t) { return '“' + t + '”'; }

  function tenGon(t) { // tên sau khi bỏ mọi thứ thừa, kèm lý do
    var s = nfc(t), ly = [];
    function bo(r, thay, noi) { var x = s.replace(r, thay); if (x !== s) { ly.push(noi); s = x; } }
    bo(KIEU_CHU, function (c) { return c.normalize('NFKC'); }, 'dùng kiểu chữ đặc biệt mà máy khó đọc');
    s = s.normalize('NFC');
    bo(/\s*\(bản sao\)/gi, '', 'còn chữ “(bản sao)”');
    bo(HASHTAG, ' ', 'có hashtag'); bo(DIEN_THOAI, ' ', 'có số điện thoại'); bo(HINH, ' ', 'có hình biểu tượng'); bo(/[!?]{2,}|!/g, ' ', 'có dấu chấm than');
    var chu = s.match(/\p{L}/gu) || [], hoa = chu.filter(function (c) { return c !== c.toLowerCase(); }).length;
    if (chu.length > 5 && hoa / chu.length > .7 || vietHoa(s).length) { ly.push('VIẾT HOA cả cụm, khó đọc'); s = chu.length && hoa / chu.length > .7 ? haHoa(s) : haDoan(s); }
    return { ten: s.replace(/\s+/g, ' ').replace(/^[\s,;:.|–-]+|[\s,;:.|–-]+$/g, ''), ly: ly };
  }
  function haDoan(t) { // chỉ hạ các cụm VIẾT HOA, giữ nguyên phần còn lại
    return vietHoa(t).reduce(function (s, x) {
      return s.replace(x, function (m, vt) { return /(?:^|[\n.!?:]\s*|\n\s*[-+•*]\s*|\d[.)]\s*)$/.test(s.slice(0, vt)) ? haHoa(m) : rieng(m); });
    }, nfc(t));
  }
  function rutGon(t) { // bớt phần sau của tên quá dài, chỉ cắt ở chỗ nghỉ tự nhiên
    var a = [nfc(t).replace(/\s*\([^)]*\)/g, '')], s = a[0], k;
    while ((k = Math.max(s.lastIndexOf(' – '), s.lastIndexOf(' - '), s.lastIndexOf(', '), s.lastIndexOf(': '), s.lastIndexOf(' | '))) > 0) a.push(s = s.slice(0, k));
    return a.filter(function (x) { return x !== nfc(t) && beRong(x) <= RONG_TIEU_DE && cacTu(x).length >= 3; })[0] || '';
  }

  /** Các mục về tên, dùng chung cho sản phẩm và bài viết. k = { o: tên ô, goi: 'Tên' | 'Tiêu đề', mon: 'sản phẩm' | 'bài viết', it: số chữ tối thiểu, viDu } */
  function chamTen(ten, cum, cumTuGo, khac, k) {
    var m = [], so = cacTu(ten).filter(function (x) { return !/^\d+$/.test(x); }).length, goi = k.goi.toLowerCase(), g = tenGon(ten), lap = lapTu(ten), rut, loi = '', nut = [], sua = '';
    if (!ten) { loi = 'Chưa có ' + goi + '.'; sua = 'Gọi đúng tên mà khách hay dùng, ví dụ ' + ngoac(k.viDu) + '.'; }
    else if (cumTuGo && !coCum(ten, cumTuGo)) {
      loi = k.goi + ' chưa có cụm ' + ngoac(cumTuGo) + '.'; sua = 'Đưa cụm này vào ' + goi + ', càng gần đầu càng tốt.';
      var tu = cacTu(cumTuGo), ds = ten.split(/\s+/);
      if (tu.indexOf(khoa(ds[0].replace(/[^\p{L}\p{M}\d]/gu, ''))) >= 0) nut.push(doi('Đổi thành ' + ngoac(datTen(cumTuGo, ds, tu)), k.o, datTen(cumTuGo, ds, tu)));
    } else if (so < k.it) { loi = k.goi + ' mới có ' + so + ' chữ, còn chung chung.'; sua = 'Thêm giống, quy cách hoặc nguồn gốc, ví dụ ' + ngoac(k.viDu) + '.'; }
    m.push(muc('ten-ro', k.goi + ' nói rõ, đúng cách khách hay gọi', 'google', NGUON.tuKhoa, loi, { sua: sua, nut: nut, o: k.o }));
    if (!ten) return m;

    var thay = catTieuDe(ten), dai = thay !== ten; rut = dai ? rutGon(ten) : '';
    m.push(muc('ten-dai', k.goi + ' hiện đủ, không bị cắt', 'uoc', NGUON.tieuDe, dai ? k.goi + ' dài, Google trên máy tính có thể chỉ hiện tới ' + ngoac(thay) + '.' : '',
      { sua: 'Bỏ bớt chữ, giữ phần quan trọng ở đầu. Google không công bố con số, đây là ước lượng theo bề ngang chữ.', nut: rut ? [doi('Rút còn ' + ngoac(rut), k.o, rut)] : [], o: k.o }));

    loi = g.ly.length ? k.goi + ' ' + g.ly.join(', ') + '.' : lap.length ? 'Chữ ' + ngoac(lap[0]) + ' lặp lại từ 3 lần trong ' + goi + '.' : '';
    m.push(muc('ten-gon', k.goi + ' viết gọn, không ký hiệu thừa', lap.length && !g.ly.length ? 'google' : 'uoc', lap.length && !g.ly.length ? NGUON.tieuDe : '', loi,
      { sua: g.ly.length ? 'Khách đọc lướt rất nhanh, tên càng gọn càng dễ bấm vào.' : 'Mỗi chữ chỉ cần xuất hiện một lần. Google coi lặp từ trong tiêu đề là nhồi từ khóa.', nut: g.ly.length && g.ten ? [doi('Đổi thành ' + ngoac(g.ten), k.o, g.ten)] : [], o: k.o }));

    var kk = cacTu(ten).join(' '), trung = khac.filter(function (x) { return cacTu(x.ten).join(' ') === kk; })[0];
    m.push(muc('ten-rieng', k.goi + ' không trùng ' + k.mon + ' khác', 'google', NGUON.tieuDe, trung ? 'Đang trùng tên với ' + k.mon + ' ' + (trung.id || 'khác') + '.' : '',
      { sua: 'Google cần mỗi trang một tên riêng. Thêm quy cách, cỡ hoặc loại để phân biệt.', o: k.o }));
    return m;
  }
  function datTen(cum, ds, tu) {
    var con = ds.filter(function (w) { return tu.indexOf(khoa(w.replace(/[^\p{L}\p{M}\d]/gu, ''))) < 0; });
    return (hoaDau(rieng(cum)) + ' ' + con.join(' ')).trim();
  }
  function rieng(t) { var h = haHoa(t); return TEN_RIENG.some(function (r) { return h.indexOf(r) === 0; }) ? h : h.charAt(0).toLowerCase() + h.slice(1); } // chữ thường, chỉ giữ hoa ở tên riêng

  /** Các mục về cách viết, dùng chung. cac = [{ o: tên ô, chu }]; bo = chữ chủ web đã xác nhận là đúng */
  function chamChu(cac, k, bo) {
    var m = [], het = cac.map(function (x) { return x.chu; }).join('\n'), chinh = cac[cac.length - 1], ht = chinh.chu.match(HASHTAG) || [], nh = nhoiTu(het), dt = (het.match(DIEN_THOAI) || []).length;
    var loi = ht.length ? 'Có ' + ht.length + ' hashtag.' : nh ? 'Cụm ' + ngoac(nh) + ' lặp lại quá dày trong một đoạn ngắn.' : dt > 3 ? 'Có ' + dt + ' số điện thoại trong bài.' : '';
    m.push(muc('nhoi', 'Không hashtag, không nhồi từ khóa', ht.length ? 'uoc' : 'google', ht.length ? '' : NGUON.spam, loi,
      { sua: ht.length ? 'Hashtag chỉ có tác dụng trên Facebook, TikTok. Trên web thì viết các từ đó vào câu bình thường.' : nh ? 'Bớt vài lần, đọc lên thấy tự nhiên là được. Google phạt trang nhồi từ khóa.' : 'Chỉ để một số, vì web đã có nút gọi ở mọi trang.', nut: ht.length ? [k.boHashtag] : [], o: chinh.o }));

    var hoa = vietHoa(chinh.chu), la = chinh.chu.match(KIEU_CHU) || [], kd = khongCoDau(het), dai = chinh.chu.split('\n').filter(function (x) { return dem(x) > 600; })[0];
    loi = kd ? 'Bài đang gõ không dấu.' : la.length ? 'Có chữ kiểu đặc biệt chép từ Facebook, máy khó đọc.' : hoa.length ? 'Có ' + hoa.length + ' chỗ VIẾT HOA cả cụm, ví dụ ' + ngoac(trich(hoa[0], 40)) + '.' : dai ? 'Có đoạn dài ' + dem(dai) + ' ký tự viết liền.' : '';
    m.push(muc('de-doc', 'Dễ đọc trên điện thoại', kd || dai ? 'google' : 'uoc', kd || dai ? NGUON.boCuc : '', loi,
      { sua: kd ? 'Viết có dấu để khách và Google hiểu đúng nghĩa.' : la.length ? 'Đổi về chữ thường.' : hoa.length ? 'Viết thường như câu bình thường, chỉ viết hoa đầu câu và tên riêng.' : 'Ngắt thành đoạn ngắn hoặc gạch đầu dòng.', nut: !kd && (la.length || hoa.length) ? [k.haHoa] : [], o: chinh.o }));

    function tungO(soi) { return cac.reduce(function (ra, x) { return ra.concat(soi(x.chu, bo).map(function (l) { l.o = x.o; return l; })); }, []); }
    var ct = tungO(chinhTa), nq = tungO(noiQua), tr = tungO(conTrong);
    m.push(muc('chinh-ta', 'Đúng chính tả, dấu câu', 'google', NGUON.noiDung, ct.length ? 'Có ' + ct.length + ' chỗ cần xem lại chính tả.' : '', { sua: 'Bấm chữ đúng để sửa, bấm chữ đỏ để tới chỗ đó. Máy báo nhầm thì bấm “Bỏ qua”.', chu: ct }));
    m.push(muc('noi-qua', 'Không có câu dễ phạm luật quảng cáo', 'luat', NGUON.luat, nq.length ? 'Có ' + nq.length + ' chỗ dễ phạm Luật Quảng cáo.' : '',
      { sua: (nq.some(function (x) { return x.loai < 2; }) ? 'Chữ “nhất”, “số một” và lời so sánh với hàng người khác phải có giấy tờ chứng minh. Chưa có thì thay bằng điều cụ thể như “giòn, ngọt, phơi nắng tự nhiên”. ' : '') +
        (nq.some(function (x) { return x.loai === 2; }) ? 'Không viết món ăn, cây trồng như thuốc chữa bệnh. ' : '') + 'Bấm chữ đỏ để tới chỗ đó.', chu: nq }));

    if (tr.length) m.push(muc('cho-trong', 'Điền đủ chỗ trong ngoặc vuông', 'uoc', '', 'Còn ' + tr.length + ' chỗ trong mẫu câu chưa điền.', { sua: 'Bấm chữ đỏ để tới chỗ đó, gõ đè thông tin thật lên, hoặc xóa đi.', chu: tr, khongBo: true }));
    return m;
  }

  // Điều khách hay hỏi trước khi mua, theo loại hàng: [tên ý, dấu hiệu đã có, dòng gợi ý]
  var GIAO = ['giao hàng', /giao|gửi|vận chuyển|ship/i, 'Giao hàng'], CACH_DUNG = ['cách dùng', /ngâm|luộc|nấu|xào|kho\s|hầm|chế biến|cách dùng|sử dụng|dùng/i, 'Cách dùng'];
  var QUY_CACH = ['quy cách, khối lượng', /\d\s?(?:kg|g|gr|gam|lít|ml|tấn)(?![\p{L}\p{M}])|túi|hộp|gói|hũ|bịch|bao\s/iu, 'Quy cách'];
  var DU_Y = [
    [/giong|cay con/, [['tuổi hoặc cỡ cây', /tuổi|ươm|bầu|cao \d|\d\s?cm|ngày|tháng/i, 'Tuổi cây, cỡ bầu'], ['cách trồng', /trồng|tưới|bón|chăm/i, 'Cách trồng'], GIAO]],
    [/phan bon|phan bo|phan |thuoc/, [['dùng cho cây gì', /tre|cây|rau|lúa|hoa|vườn/i, 'Dùng cho'], ['cách bón, liều lượng', /bón|liều|pha|rải|gốc/i, 'Cách bón'], QUY_CACH]],
    [/dung cu|may |keo|dao|cuoc/, [['chất liệu, kích thước', /\d\s?(?:cm|mm|m)(?![\p{L}])|thép|inox|sắt|gỗ|nhựa|dài|rộng/iu, 'Chất liệu, kích thước'], CACH_DUNG, GIAO]],
    [/mang|thuc pham|do an|nong san|rau|trai cay|kho|tuoi/, [['nguồn gốc', /xuất xứ|nguồn gốc|nông trại|tại vườn|trồng tại|vùng trồng/i, 'Xuất xứ'], QUY_CACH, CACH_DUNG, ['bảo quản, hạn dùng', /bảo quản|hạn (?:sử )?dụng|hạn dùng|khô ráo|ngăn mát|tủ lạnh/i, 'Bảo quản, hạn dùng']]],
    [/./, [QUY_CACH, CACH_DUNG, GIAO]]
  ];

  /** Chấm một sản phẩm đang soạn.
   *  d = { name, desc, cat, unit, gia: giá thấp nhất, loai: [tên phân loại], anh: [{ w, h }] (w = 0: không mở được; chưa biết thì bỏ w), video, soanSan: trang có bài soạn sẵn,
   *        khac: [{ id, name, desc }], cum: cụm khách hay tìm (bỏ trống thì đoán từ tên), bo: [chữ bỏ qua] } */
  function sanPham(d) {
    var ten = nfc(d.name).trim(), mo = nfc(d.desc).trim(), dong = mo.split('\n').map(function (x) { return x.trim(); }).filter(Boolean), dau = dong[0] || '', go = nfc(d.cum).trim(), cum = go || doanCum(ten), khac = d.khac || [], anh = d.anh || [];
    var m = chamTen(ten, cum, go, khac.map(function (x) { return { id: x.id, ten: x.name }; }), { o: 'name', goi: 'Tên', mon: 'sản phẩm', it: 3, viDu: 'Măng khô Tứ Quý túi 500g' });

    var mau = (ten ? hoaDau(rieng(cum)) : 'Món này') + ' [làm từ gì, có gì đáng mua], [đóng gói thế nào], [giao hàng ra sao].', n = dem(dau), loi = '', sua = '', nut = [];
    var cau = (dau.match(/^.{50,155}?[.!?](?=\s)/u) || [])[0];
    if (!mo) { loi = 'Chưa có mô tả. Google lấy câu đầu hiện dưới tên trang.'; sua = 'Viết một câu: món này là gì, có gì đáng mua, đóng gói hoặc giao thế nào.'; nut = [doi('Dùng mẫu câu để điền', 'desc', mau)]; }
    else if (/^(?:\d+[.)]|[-+•*#])/.test(dau) || /:$/.test(dau) || (vietHoa(dau).length && dau === dau.toUpperCase())) { loi = 'Dòng đầu là đề mục ' + ngoac(trich(dau, 45)) + ', chưa phải câu giới thiệu.'; sua = 'Thêm một câu giới thiệu lên trên cùng. Google lấy câu này hiện dưới tên trang.'; nut = [doi('Thêm mẫu câu để điền', 'desc', mau + '\n' + mo)]; }
    else if (n < 50) { loi = 'Câu đầu mới có ' + n + ' ký tự, khách chưa biết món này có gì đáng mua.'; sua = 'Thêm đặc điểm, quy cách hoặc cách giao. Từ 50 tới 155 ký tự là vừa (ước lượng).'; }
    else if (n > DAI_MO_TA) { loi = 'Đoạn đầu dài ' + n + ' ký tự, Google thường chỉ hiện khoảng ' + DAI_MO_TA + ' (ước lượng).'; sua = 'Để câu quan trọng nhất đứng riêng một dòng trên cùng.'; if (cau) nut = [doi('Tách câu đầu thành dòng riêng', 'desc', cau + '\n' + mo.slice(mo.indexOf(cau) + cau.length).trim())]; }
    else if (cum && !coCum(dau, cum, go ? 1 : .5)) { loi = 'Câu đầu chưa nhắc tới ' + ngoac(cum) + '.'; sua = 'Gọi tên món hàng ngay trong câu đầu để khách và Google hiểu liền.'; }
    if (!d.soanSan) m.push(muc('cau-dau', 'Câu đầu mô tả giới thiệu được món hàng', 'google', NGUON.moTa, loi, { sua: sua, nut: nut, o: 'desc' }));

    if (mo && khac.length) {
      var g = khac.map(function (x) { return { x: x, p: giong(mo, x.desc) }; }).sort(function (a, b) { return b.p - a.p; })[0];
      m.push(muc('mo-ta-rieng', 'Mô tả viết riêng, không chép lại', 'google', NGUON.moTa, g.p >= .6 ? 'Mô tả gần giống hệt sản phẩm ' + ngoac(trich(g.x.name, 40)) + '.' : '', { sua: 'Viết lại theo đặc điểm riêng của món này. Google bỏ bớt các trang giống nhau.', o: 'desc' }));
    }
    if (mo && !d.soanSan) {
      var tim = khongDau(d.cat || ten) + ' ', loai = DU_Y.filter(function (x) { return x[0].test(tim); })[0][1], tat = [ten, mo, (d.loai || []).join(' '), d.unit].join('\n'), thieu = loai.filter(function (y) { return !y[1].test(tat); });
      m.push(muc('du-y', 'Đủ điều khách hay hỏi trước khi mua', 'google', NGUON.noiDung, thieu.length ? 'Chưa nói về: ' + thieu.map(function (y) { return y[0]; }).join('; ') + '.' : '',
        { sua: 'Thêm mỗi ý một dòng. Khách đỡ phải hỏi, Google cũng hiểu trang đầy đủ hơn.', nut: thieu.length ? [doi('Thêm ' + thieu.length + ' dòng để điền', 'desc', mo.replace(/\n[-+•*]\s*$/, '') + thieu.map(function (y) { return '\n- ' + y[2] + ': [ghi vào đây]'; }).join(''))] : [], o: 'desc' }));
    }
    if (ten || mo) m = m.concat(chamChu([{ o: 'name', chu: ten }, { o: 'desc', chu: mo }], { boHashtag: doi('Bỏ hết hashtag', 'desc', boHashtag(mo)), haHoa: doi('Đổi về chữ thường', 'desc', haDoan(mo.replace(KIEU_CHU, function (c) { return c.normalize('NFKC'); }))) }, d.bo));

    m.push(muc('anh', 'Có ảnh chụp món hàng', 'google', NGUON.anh, anh.length || d.soanSan ? '' : d.video ? 'Mới có video, chưa có ảnh.' : 'Chưa có ảnh.', { sua: 'Thêm ít nhất 1 ảnh thật, rõ món hàng, không chèn nhiều chữ. Google cần ảnh để hiện sản phẩm.', o: 'photos' }));
    var xau = anh.map(function (a, i) { return { i: i + 1, a: a }; }).filter(function (x) { return x.a.w === 0 || Math.min(x.a.w, x.a.h) < 500; });
    if (anh.length) m.push(muc('anh-net', 'Ảnh đủ lớn, không mờ', 'google', NGUON.anh, xau.length ? xau.map(function (x) { return x.a.w ? 'Ảnh ' + x.i + ' chỉ ' + x.a.w + ' × ' + x.a.h + ' điểm ảnh' : 'Ảnh ' + x.i + ' không mở được'; }).join('; ') + '.' : '',
      { sua: 'Chọn ảnh gốc trong máy thay cho ảnh chụp màn hình hoặc ảnh tải từ Zalo. Cạnh ngắn từ 500 điểm ảnh, tốt nhất từ 1.200.', o: 'photos' }));
    m.push(muc('gia', 'Có giá bán', 'google', NGUON.gia, d.gia > 0 ? '' : 'Đang để “Giá liên hệ”.', { sua: 'Có giá lớn hơn 0đ thì Google mới có thể hiện giá và tình trạng còn hàng trên kết quả tìm kiếm.', o: 'gia' }));
    return tong(m, cum);
  }
  /* ---------- bài viết ---------- */
  function gocChu(h) { return nfc(h.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'); }
  function thuocTinh(h, ten) { var m = new RegExp('\\s' + ten + '="([^"]*)"', 'i').exec(h); return m ? gocChu(m[1]) : null; }
  /** Đọc HTML thân bài (đã lọc, chỉ gồm p h2 h3 ul ol li strong em a figure img figcaption) */
  function docBai(html) {
    var r = { khoi: [], phu: [], link: [], anh: [], h1: 0 }, m, re = /<(h1|h2|h3|p|li|figcaption|blockquote|td|th|div)\b[^>]*>([\s\S]*?)<\/\1>/gi, chuan = nfc(html).replace(/<(\/?)(ul|ol|figure|table|tbody|tr|thead)\b[^>]*>/gi, '');
    while ((m = re.exec(chuan))) { var c = gocChu(m[2]).trim(), the = m[1].toLowerCase(); if (the === 'h1') r.h1++; if (!c) continue; r.khoi.push({ the: the, chu: c }); if (the[0] === 'h') r.phu.push(c); }
    (html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || []).forEach(function (a) { r.link.push({ den: thuocTinh(a, 'href') || '', chu: gocChu(a).trim(), anh: /<img/i.test(a) }); });
    (html.match(/<img\b[^>]*>/gi) || []).forEach(function (a) { r.anh.push({ src: thuocTinh(a, 'src') || '', alt: (thuocTinh(a, 'alt') || '').trim(), w: +thuocTinh(a, 'width') || undefined, h: +thuocTinh(a, 'height') || undefined }); });
    r.chu = r.khoi.map(function (x) { return x.chu; }).join('\n');
    return r;
  }
  function diaChi(t) { // 'Cách ngâm măng khô: 5 bước' -> 'cach-ngam-mang-kho-5-buoc'
    var s = khongDau(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); if (s.length <= 70) return s;
    return s.slice(0, 71).replace(/-[^-]*$/, '');
  }
  var LINK_TRONG = /^(?:https?:\/\/(?:www\.)?nongtraihanhphuc\.com(?:\/|$)|(?:\.{1,2}\/|\/)?[\w-]+(?:\/[\w-]*)*(?:\.html)?(?:[?#].*)?$)/i, LINK_MO_HO = /^(?:(?:bấm |nhấn |click |xem |đọc |tìm hiểu )?(?:vào )?(?:tại đây|ở đây|đây|thêm|tiếp|chi tiết|link|here)|xem|click|https?:\S*|www\.\S*)[\s.!>→]*$/i;

  /** Chấm một bài viết đang soạn.
   *  d = { tieuDe, tomTat, diaChi, html, bia: { w, h } (ảnh bìa; w = 0: không mở được; chưa có thì bỏ trống), video, khac: [{ id, tieuDe, tomTat, diaChi }], cum, bo } */
  function baiViet(d) {
    var ten = nfc(d.tieuDe).trim(), tt = nfc(d.tomTat).trim(), go = nfc(d.cum).trim(), cum = go || doanCum(ten, true), khac = d.khac || [], b = docBai(d.html || ''), n = cacTu(b.chu).length;
    var m = chamTen(ten, cum, go, khac.map(function (x) { return { id: '', ten: x.tieuDe }; }), { o: 'tieuDe', goi: 'Tiêu đề', mon: 'bài viết', it: 4, viDu: 'Cách ngâm măng khô nhanh mềm, không đắng' });

    var doan = b.khoi.filter(function (x) { return x.the === 'p' && dem(x.chu) >= 40; }), g = dem(tt), loi = '', sua = '', nut = [], cau = doan.length ? (doan[0].chu.match(/^.{50,155}?[.!?](?=\s|$)/u) || [catChu(doan[0].chu, DAI_MO_TA)])[0] : '';
    if (!tt) { loi = 'Chưa có tóm tắt. Google hay lấy phần này hiện dưới tiêu đề.'; sua = 'Viết 1–2 câu nói bài trả lời được gì cho khách.'; if (cau) nut = [doi('Lấy câu mở bài', 'tomTat', cau)]; }
    else if (g < 70) { loi = 'Tóm tắt mới có ' + g + ' ký tự, chưa đủ để khách muốn bấm vào.'; sua = 'Thêm điều cụ thể có trong bài: con số, thời gian, cách làm. Từ 70 tới 155 ký tự là vừa (ước lượng).'; }
    else if (g > DAI_MO_TA) { loi = 'Tóm tắt dài ' + g + ' ký tự, Google thường chỉ hiện khoảng ' + DAI_MO_TA + ' (ước lượng).'; sua = 'Rút gọn, để ý chính ở đầu.'; }
    else if (cacTu(tt).join(' ') === cacTu(ten).join(' ')) { loi = 'Tóm tắt đang chép lại tiêu đề.'; sua = 'Nói thêm điều tiêu đề chưa nói.'; }
    else if (go && !coCum(tt, cum)) { loi = 'Tóm tắt chưa nhắc tới ' + ngoac(cum) + '.'; sua = 'Đưa cụm khách hay tìm vào một cách tự nhiên.'; }
    m.push(muc('tom-tat', 'Tóm tắt rõ ý, vừa đủ dài', 'google', NGUON.moTa, loi, { sua: sua, nut: nut, o: 'tomTat' }));
    var chep = tt && khac.filter(function (x) { return cacTu(x.tomTat).join(' ') === cacTu(tt).join(' '); })[0];
    if (tt) m.push(muc('tom-tat-rieng', 'Tóm tắt không trùng bài khác', 'google', NGUON.moTa, chep ? 'Đang giống hệt bài ' + ngoac(trich(chep.tieuDe, 50)) + '.' : '', { sua: 'Mỗi bài cần một tóm tắt riêng.', o: 'tomTat' }));

    var dc = d.diaChi || '', dep = diaChi(ten); loi = '';
    if (!dc) loi = 'Chưa có địa chỉ trang.';
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(dc)) loi = 'Địa chỉ chỉ nên gồm chữ thường không dấu, số và gạch nối.';
    else if (!/[a-z]{2}/.test(dc)) loi = 'Địa chỉ toàn số, khách và Google không hiểu trang nói gì.';
    else if (khac.some(function (x) { return x.diaChi === dc; })) loi = 'Địa chỉ này đã có bài khác dùng.';
    m.push(muc('dia-chi', 'Địa chỉ trang ngắn, đọc hiểu được', 'google', NGUON.diaChi, loi, { sua: 'Dùng các từ chính trong tiêu đề, nối bằng dấu gạch.', nut: loi && dep && dep !== dc ? [doi('Dùng ' + ngoac(dep), 'diaChi', dep)] : [], o: 'diaChi' }));

    m.push(muc('than-bai', 'Bài trả lời trọn điều khách tìm', 'uoc', NGUON.noiDung, n < 120 ? (n ? 'Bài mới có ' + n + ' chữ.' : 'Chưa có nội dung.') : '', { sua: 'Google không đòi số chữ, nhưng bài quá ngắn khó trả lời trọn câu hỏi. Thêm cách làm từng bước, con số thật của nông trại, lỗi hay gặp.', o: 'html' }));
    if (n) {
      if (go) m.push(muc('cum-trong-bai', 'Trong bài có nói tới điều khách tìm', 'google', NGUON.tuKhoa, !coCum(b.chu, go) ? 'Thân bài chưa nhắc tới ' + ngoac(cum) + '.' : '', { sua: 'Nhắc tới ngay đoạn mở đầu, bằng lời tự nhiên.', o: 'html' }));
      var dai = b.khoi.filter(function (x) { return cacTu(x.chu).length > 130; })[0];
      loi = b.h1 ? 'Trong bài có thêm tiêu đề cỡ lớn nhất.' : n > 300 && b.khoi.filter(function (x) { return x.the === 'h2'; }).length < 2 ? 'Bài dài ' + n + ' chữ mà chưa chia phần.' : dai ? 'Có đoạn dài ' + cacTu(dai.chu).length + ' chữ viết liền: ' + ngoac(trich(dai.chu, 40)) + '.' : '';
      m.push(muc('bo-cuc', 'Chia phần rõ ràng, đoạn ngắn', 'google', NGUON.boCuc, loi, { sua: b.h1 ? 'Dùng “Tiêu đề phụ” thay thế.' : dai && !/chia phần/.test(loi) ? 'Tách thành 2–3 đoạn hoặc gạch đầu dòng.' : 'Thêm “Tiêu đề phụ” cho từng phần để khách lướt là thấy chỗ cần đọc.', o: 'html' }));

      var trong = b.link.filter(function (x) { return LINK_TRONG.test(x.den); }), mo = b.link.filter(function (x) { return !x.anh && LINK_MO_HO.test(x.chu); })[0], hong = b.link.filter(function (x) { return !x.den || /^(?:#|javascript:)/i.test(x.den) || (!x.chu && !x.anh); })[0];
      m.push(muc('link', 'Có link tới sản phẩm hoặc bài liên quan', 'google', NGUON.link, trong.length ? '' : 'Trong bài chưa có link nào tới trang khác của nông trại.', { sua: 'Bôi đen một cụm như “cây giống tre Tứ Quý” rồi bấm “Thêm link”, chọn trang có sẵn.', o: 'html' }));
      if (b.link.length) m.push(muc('chu-link', 'Chữ của link nói rõ dẫn tới đâu', 'google', NGUON.link, hong ? 'Có link trống hoặc hỏng' + (hong.chu ? ': ' + ngoac(trich(hong.chu, 40)) : '') + '.' : mo ? 'Link ' + ngoac(trich(mo.chu, 40)) + ' chưa nói dẫn tới đâu.' : '', { sua: 'Đặt link vào chính tên trang, ví dụ “bảng giá cây giống tre Tứ Quý”, thay cho “xem tại đây”.', o: 'html' }));
    }
    var a = d.bia; loi = !a && !d.video ? 'Chưa có ảnh bìa.' : a && a.w === 0 ? 'Ảnh bìa không mở được.' : a && a.w && a.w < 1200 ? 'Ảnh bìa rộng ' + a.w + ' điểm ảnh.' : '';
    m.push(muc('anh-bia', 'Có ảnh bìa đủ lớn', 'google', NGUON.discover, loi, { sua: 'Chọn ảnh chụp ngang, rộng từ 1.200 điểm ảnh. Nhỏ hơn thì Google Khám phá chỉ hiện ảnh nhỏ.', o: 'bia' }));
    if (b.anh.length) {
      var thieu = b.anh.filter(function (x) { return dem(x.alt) < 5 || /\.(?:jpe?g|png|webp)$|^(?:img|dsc|image|ảnh)[\s_-]*\d*$/i.test(x.alt); }).length, trungAlt = b.anh.some(function (x, i) { return b.anh.some(function (y, j) { return j < i && y.alt && y.alt === x.alt; }); });
      m.push(muc('anh-mo-ta', 'Ảnh nào cũng có lời mô tả', 'google', NGUON.anh, thieu ? thieu + ' ảnh trong bài chưa có lời mô tả.' : trungAlt ? 'Có ảnh dùng chung một lời mô tả.' : '', { sua: 'Ghi ngắn gọn ảnh chụp gì, ví dụ “Măng khô sau khi ngâm nước một đêm”. Google Hình ảnh dựa vào lời này.', o: 'html' }));
    }
    if (ten || tt || n) m = m.concat(chamChu([{ o: 'tieuDe', chu: ten }, { o: 'tomTat', chu: tt }, { o: 'html', chu: b.chu }], { boHashtag: doi('Bỏ hết hashtag', 'html', boHashtag), haHoa: doi('Đổi về chữ thường', 'html', function (t) { return haDoan(t.replace(KIEU_CHU, function (c) { return c.normalize('NFKC'); })); }) }, d.bo));
    return tong(m, cum);
  }
  function tong(m, cum) { return { muc: m, dat: m.filter(function (x) { return x.dat; }).length, tong: m.length, cum: cum }; }

  return { nfc: nfc, khongDau: khongDau, dungLuat: dungLuat, chinhTa: chinhTa, suaChinhTa: suaChinhTa, khoa: khoa, NGUON: NGUON, goiY: goiY, beRong: beRong, catTieuDe: catTieuDe, coCum: coCum, doanCum: doanCum, cacCum: cacCum, haHoa: haHoa, vietHoa: vietHoa, nhoiTu: nhoiTu, noiQua: noiQua, khongCoDau: khongCoDau, giong: giong, boHashtag: boHashtag, sanPham: sanPham, baiViet: baiViet, docBai: docBai, diaChi: diaChi, haDoan: haDoan, catChu: catChu, conTrong: conTrong };
});
