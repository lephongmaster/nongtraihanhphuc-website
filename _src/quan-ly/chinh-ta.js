/* Chính tả tiếng Việt cho bảng "Chuẩn SEO" của trang quản lý. Chạy ngay trong trình duyệt, không gửi bài viết đi đâu.
 * Bắt: chữ không có trong tiếng Việt, sai dấu hỏi/ngã, gõ lẫn s/x, tr/ch, d/gi/r, l/n, đuôi n/ng, t/c, chữ dính nhau, dấu câu đặt sai chỗ.
 * Máy không hiểu nghĩa cả câu: chữ gõ sai mà vẫn thành một cụm có nghĩa khác thì có thể lọt.
 *
 * Muốn sửa thì sửa phần dữ liệu:
 *  - Bắt sót một lỗi hay gặp: thêm cụm viết ĐÚNG vào CAP ("giao > hàng").
 *  - Báo nhầm một cụm đúng: thêm cụm đó vào CAP_KHAC. Báo nhầm một chữ trong CHU_HIEM: thêm chữ đứng cạnh nó vào sau dấu hai chấm.
 *  - Báo "không có chữ này" mà chữ đó có thật: thêm vào THEM.
 * Báo nhầm chỗ nào thì thêm câu đó vào _src/thu/chinh-ta-dung.txt. Sửa xong chạy: node _src/thu/thu-chinh-ta.js, node _src/thu/thu-seo.js */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.CHINH_TA = make();
})(this, function () {
  'use strict';

  /* ---------- luật ghép vần ---------- */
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

  /* ---------- chữ có nghĩa ----------
   * Bảng âm tiết có thật trong tiếng Việt, lập bằng cách đối chiếu ba bộ từ điển: có ở ít nhất hai bộ thì tính là có nghĩa.
   * Mỗi mục là một vần rồi tới từng phụ âm đầu theo thứ tự AM; mỗi ký tự là tổng các dấu thanh có nghĩa: ngang 1, huyền 2, sắc 4, hỏi 8, ngã 16, nặng 32. */
  var AM = ['', 'b', 'c', 'd', 'đ', 'g', 'gi', 'h', 'kh', 'l', 'm', 'n', 'ng', 'nh', 'p', 'ph', 'qu', 'r', 's', 'x', 't', 'th', 'ch', 'tr', 'v'];
  var MA = '.ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-', BANG = {};
  ('a --u-e--uO---aeAOu----O-e-|ac DjjjjjDjjjjjjjDjjjjjjjjjj|ach jjj.jf.jDjjDjD.jjjjjjjjjj|ai M-e-224-M--u--.MueeF-ee--|am MFsmuAM-M6DkGO.h.EmOmOhui|' +
    'an Euu2ume2O22um6AuOmuEOMkG2|ang MuOmeCu-u--mW2.q-uOGuMmu-|anh suuKOmK2M--mpu.CmaOKmuuG-|ao u-uiumO-s-2222AGG-uuuu-uG|ap Dfj.jDjjjjffDjDD.jjjjjfDj|' +
    'at jjDjjfjjDjjjjj.jjjjDj.jjj|au AtuBEGJGEuGEGK.AmMEpFEMK|ay DKu-ecRUMsu-Gu.Iu-IMGOupu|ăc jDjjjffjjjjjDD.DjjjDjDjjj|ăm Q6miWmiKMuEGEm.AuGkEGMmGB|' +
    'ăn Auuq1mlNOqumG-.EmmUEuG2im|ăng O2Yu-kCWO-E2X-.IoiGWiuqEO|ăp jjj.Dj..Dj.D.D.DjDDDDDj|ăt DjjjjjjDDjj.jj.DjjjDDDjDj|âc fjD..DD.DD.DDD..D..DD.f|âm u9e22-2uEeal-u.J.--Ku--yg|' +
    'ân Mu--xClkM--W--.--mOHu6uu-|âng BCQAD..b.AC0HA..J...C..AC|âp jjjjfjjjjjjjjj.j.jjjjjjjj|ât DjjfjffDjjj.jj.jjjj.jjjfj|âu Ouu-uWm-Mq-02i.P.CmOuO-ON|' +
    'ây N-u2-2WOHeOum6.I-auIOGGK-|e m--ee-Lme--um-ACee6Oeee6e|ec DDD.D..DfD.....D..DjD...D|em EKWDCDBqAuGE.q...BjAOBOFf|en M2mBii.mG-GE1k.CGGIOSi-Rs|' +
    'eng AEI......MB....F.I.JA.A|eo ---oWfkOO-uO52.Cmui-qquuu|ep jjjjfDffDjjj.j.D...jjjj|et jjjjjD.DDjjjjj.jjjDjjDjjj|ê m-u--G.6m62q6XAmk-6u-umym|êch jfjfDD.j.jD.jj.Dfj.jDDjjD|' +
    'êm E.B.m.....Bk.....A.BACS|ên fmChG..M.AGmpf.QgmGAAffAi|ênh xiyCaJ.Koig.aA.hhHICaA-.I|êp .DD.f......D.....jDjfD|êt .jDf.f.j.jjDf..jjjf.DDDjj|êu AiG.K..DCeDE6r.RFiGiEK.gG|' +
    'i ---2SCOeO2-K--Au--6u-uu2-|ia HiCR9..AjiMQTD.l.qnOMGynL|ich jjjjj.DjDjjjfDDj.jfjjjDjD|iê ......C|iêc .D.jDDD..D...D.....DjDj.f|iêm .DuSt.DNE2.iwv.D.BHImKE.A|' +
    'iên .umwqBBuOW2CmQ.m..PI2umt6|iêng .Ee.D.GEwsrRA....CIJECGiD|iêp ..Djf..jDj..fD......jjD|iêt .jjj..D.Dfjjff.j.jDDjjDjj|iêu .Lu2u.PrEyWgAS.E.EAAeuOi|' +
    'im INCG.CBQ.qc.HD.E.AAAODG.f|in OgG.A.CACAiEJlAA.gCoUGc.g|inh S-OU-..aY-imYI.e.KOe-ueyw|ip .jjj..DD.DDD.j......DDD|it jjjfjf.DjDjjjj.fjjjjjjjjj|' +
    'iu I9Pli..AEuDkok.g.GAt0qmVD|o m-uu-SuuO2----.Gf-qsOu-q-|oa CA.kjD.uMe.AQF...ACeueE|oac D......DDf..j......jj.j|oach j......f....D......f|oai s..PF..qMi..uC....FJlsW|' +
    'oam B...........hB.....B|oan M..Qu..2Mi.Pw.....lCOFD.A|oang C..vZ..KM-..Im....fqmMu|oanh C..CB..tIA..H......BA|oao ........B...E|oap f.....................f|' +
    'oat D...f..fDj........jDDj|oay .......EDAA.ME.....ED|oăc .......j....j|oăm A......Em|oăn J......JEA..B......M.AA|oăng I......QDC..R........D|oăt j......DDD..j........DD|' +
    'oc jjjjjDjjDjjjjj.D.jjjjjjjj|oe s......iMG..EG.....ie.m|oen .......IAA..IK.....CC.B|oeo ........K...t|oet .......jDj..Dj.....jj.f|oi uNe2uruOM-uOWE.C.-eEOOuum|' +
    'om KauOOA.em-eCNeAA.ulWeOZVB|on HmukmiOK.qm0u0...NGECAoyO|ong e---unsuJ-um-e.u.GWaqSeu-|ooc ..D.......D.......D.....f|oong .EA..B...A........AAC.B|' +
    'op jjjffD.j.jj.DD.....jjDj.f|ot jjjDjjfDfjjjjj.j.jjDjjjjj|ô u--S-6y-M----MAO.6-OuOx-e|ôc jjjDjj.jDjjDjD.DDjDjjjDjD|ôi Mu8--ltuE22-CG.M.dKMmOt-m|' +
    'ôm GCm.GG.Y.uCiJK.C.i.KABSg|ôn quuBmAA6MtCguu.C.rBmO-mkG|ông O-uguCGeMqueSiA6.-OOOEOuO|ôp jjjfjfff.j.ff..D.jjjDfj|ôt DjjjjfDj.jjjjj.D.DjDjjjD|ơ u-W-2aKOG---2-CKO--euuuu-|' +
    'ơi mOaClnF6MuGEiK.E.irMGCECm|ơm TiUnKF.l.5FSiE...uGCHEO|ơn Gy2hOhRO.uM.Ee.c.6OMsCmmJ|ơp .jfDj..jDjDjjD...f.jj.jD|ơt jjj.jf.j.j.DDj.D.jDjDjjjj|u uu-yuiU-u--f--A-.em2uuOu2|' +
    'ua tuMWW.wCAmGIfj...anAMKGfC|uân H......EIs...h.....IG1HA|uâng ........A|uât D..f....Df........DDDf.j|uây H.......E...o......A|uc jfjfjffjjjjjjj.j.jjjjjjjj|' +
    'uê L..f...mA....j....AKjM|uêch .......DD...f......fj.j|uênh ...BH..A...........BB.j|ui Ml-1axttA--FJu.I.sKmsuWyC|um G5ujG.B2E-cDfE...miG-K2lP|un KNeGmBAK.9uBNe.G.OkAYAaii|' +
    'ung Ou-2-B.Gu-KWN-.m.ueOm-O2y|uôc .fjjDjf..j.j.D...D..fjj|uôi .JjPMB....2Ei....NDAJ.2|uôm ABP......gPD.k...f.f.fA|uôn DCl.Rf..ACk.B.....A.CWB|' +
    'uông LCl..B.DAWWA.....xCNCJiCA|uôt fj..ff...DDj.....fD.j.jfj|uơ H......AA............H|up jjj.j.Dj.jjDf....jjjDfff|ut jjjDjj.jfjjDjj.j.jjDjjjjj|' +
    'uy M..A...Mg0.Agf.A.AEGutBg|uya ........AA.........AA|uych f......j|uyên I..A...yMj..yP....XEOCuh|uyêt ...f...jD...f......DjD|uyn .........A..........A|' +
    'uynh B......CKD.........A|uyp ........D...........D|uyt .D.....D....D.....jjD|uyu ........n...H|ư Om--NBR-u6fw2u...AstuuW1|ưa k-smG.PDD-scuf.j.8cIuKeCx|' +
    'ưc jjjjj..j.jjjfD.D.jjjDjjfj|ưi ..H..H......H.........H|ưm .......B|ưn ..................B...A|ưng OuMumB.el6KiKY.C.q6OKS-O6|ươc DDjfj..DDf.jjf.D.D.jjjjDf|' +
    'ươi AIVDB...AVC.C....-HBMPH|ươm EEB.fi.mAi.B.....G..C.B|ươn SA.DR...Aim..D.T.lB.DR.Bi|ương AES2CymOQ2CG52.m.CmOuqe-s|ươp DDD......DDf........j.f|' +
    'ươt Df.f....jjj......fj.jj.ff|ươu .E.....AD......f.f..B|ưt .jDDD.f..DDDDj.j.Dj.....D|ưu AI-....wDgE.A.....I.n..BA|y M|yêm L|yên E...............u|yêng I|' +
    'yêt D...............j|yêu M|ynh ................N|yt ................j').split('|').forEach(function (d) { var x = d.split(' '); BANG[x[0]] = x[1]; });
  // Chữ đúng mà bảng trên chưa có: tiếng địa phương, từ mượn, tên hay gặp
  var THEM = Object.create(null);
  ('xém ron rôn gien bun tuốc nóp méc sịp khẹt vom rệu trịu nẩu lấu nhòn huỵnh chỉa giòng thẩy thới lậy thuột uông cuông rịp rặm rạm khễnh khềnh khoạng loáy loằn luyên đặm gày gẩy nhẩu ngoạy nguầy phực sềnh sệch sẹt sộc ' +
   'thát tuẫn xậm xoạt oánh rụa bấng bển chẽm choét chổm cợm dáo diệm dớn dệu giáy lũa nênh ngọa khào khẩm khần khửng nhừa phìu rịm xậu tìn sôn hoắng đoang giót ậng dẩy dẩm').split(' ').forEach(function (w) { THEM[khoa(w)] = 1; });

  var NHO_AM = Object.create(null);
  function tachAm(w) { // 'nghiệp' -> { am: 'ng', van: 'iêp', thanh: 5 }; sai luật vần thì null
    if (NHO_AM[w] !== undefined) return NHO_AM[w];
    var t = tachThanh(w), v = tachVan(t.goc); if (!v) return (NHO_AM[w] = null);
    var am = { ngh: 'ng', gh: 'g', k: 'c' }[v.am] || v.am, van = v.van === 'y' && am ? 'i' : v.van;
    if (t.goc.indexOf('gi') === 0) { am = 'gi'; if (van[0] === 'ê') van = 'i' + van; }
    return (NHO_AM[w] = { am: am, van: van, thanh: t.thanh, y: v.van === 'y' });
  }
  function coAm(am, van, thanh) { var c = (BANG[van] || '')[AM.indexOf(am)]; return !!c && (MA.indexOf(c) >> thanh & 1) === 1; }
  function coNghia(w) { var a = tachAm(w); return !!THEM[khoa(w)] || !!a && coAm(a.am, a.van, a.thanh); }
  function ghep(am, van, thanh, y) { // ngược lại với tachAm, viết đúng luật c/k, g/gh, ng/ngh
    var g = (am === 'gi' && van[0] === 'i' ? 'g' : /^[eêiy]/.test(van) ? { c: 'k', g: 'gh', ng: 'ngh' }[am] || am : am) + (y && van === 'i' ? 'y' : van), v = tachVan(g);
    return v && !v.nen ? (thanh ? datThanh(g, thanh, choThanh(g, v)[0]) : g) : '';
  }

  /* ---------- gõ lẫn chữ nghe gần giống nhau ---------- */
  var LAN_AM = { s: ['x'], x: ['s'], tr: ['ch'], ch: ['tr'], l: ['n'], n: ['l'], d: ['gi', 'đ', 'r', 'v'], 'đ': ['d'], gi: ['d', 'r', 'v'], r: ['d', 'gi'], v: ['d', 'gi'] };
  var LAN_VAN = [[/([iêy])nh$/, '$1n'], [/([iêy])n$/, '$1nh'], [/ng$/, 'n'], [/n$/, 'ng'], [/([iêy])ch$/, '$1t'], [/([iêy])t$/, '$1ch'], [/c$/, 't'], [/t$/, 'c'],
    [/^iu$/, 'iêu'], [/^iêu$/, 'iu'], [/^i([mp])$/, 'iê$1'], [/^iê([mp])$/, 'i$1'], [/^u([im])$/, 'uô$1'], [/^uô([im])$/, 'u$1'], [/^ưi$/, 'ươi'], [/^ươi$/, 'ưi'], [/^ưu$/, 'ươu'], [/^ươu$/, 'ưu']];
  function gan(w) { // chữ không có nghĩa -> các chữ có nghĩa gần nhất: lẫn một phụ âm đầu, một vần cuối, hỏi với ngã; không có thì tới sai dấu thanh
    var a = tachAm(w), ra = [], them = function (am, van, thanh) { var x = coAm(am, van, thanh) && ghep(am, van, thanh, a.y); if (x && ra.indexOf(x) < 0) ra.push(x); };
    (LAN_AM[a.am] || []).forEach(function (m) { them(m, a.van, a.thanh); });
    LAN_VAN.forEach(function (l) { if (l[0].test(a.van)) them(a.am, a.van.replace(l[0], l[1]), a.thanh); });
    if (a.thanh === 3 || a.thanh === 4) them(a.am, a.van, 7 - a.thanh);
    if (!ra.length) [0, 1, 2, 3, 4, 5].forEach(function (t) { them(a.am, a.van, t); });
    var hay = ra.filter(function (x) { return THUONG[khoa(x)]; }); // có chữ hay dùng thì thôi các chữ hiếm
    return hay.length ? hay : ra;
  }
  var NHO_NGHE = Object.create(null);
  function nghe(w) { // hai chữ nghe gần giống nhau thì ra cùng một khóa: 'giao', 'dao', 'rao'
    if (NHO_NGHE[w]) return NHO_NGHE[w];
    var a = tachAm(w); if (!a) return (NHO_NGHE[w] = w);
    return (NHO_NGHE[w] = ({ s: 'x', tr: 'ch', gi: 'd', r: 'd', n: 'l' }[a.am] || a.am) + a.van.replace(/([iêy])nh$/, '$1n').replace(/ng$/, 'n').replace(/([iêy])ch$/, '$1t').replace(/([^c])c$/, '$1t').replace(/^c$/, 't') + (a.thanh === 4 ? 3 : a.thanh));
  }
  function lech(a, b) { a = tachAm(a); b = tachAm(b); return (a.am !== b.am) + (a.van !== b.van) + (a.thanh !== b.thanh); } // sai mấy chỗ

  /* ---------- chữ hiếm ----------
   * Chữ có thật nhưng hiếm, gõ ra thường là lẫn với một chữ hay dùng. "sai>đúng: các chữ đứng cạnh mà khi đó nó viết đúng" (lạch xạch, củng cố, chia sẻ…).
   * "chậm_" chỉ tính khi đứng trước, "_lắm" chỉ tính khi đứng sau; "#" là con số, "^" là đầu câu, "$" là cuối câu.
   * Có dấu "=" ở đầu: chữ hay gặp trong tên riêng, viết hoa thì bỏ qua. */
  var CHU_HIEM = `dể>dễ: khinh khi duôi ngươi
củng>cũng: cố điểm lủng
đả>đã: kích đảo phá động thông thương ẩu đon đay khảo loạn đớt nhau tử lôi hổ
rỏ>rõ: giọt xuống dãi thuốc
đễ>để: hiếu
bõ>bỏ: công ghét già bẽn bèn đỡ chả chẳng cho bực vú
sẻ>sẽ: chia san chim se suôn son cánh bắn sớt nửa bầy đôi cơm áo bùi ngọt cay đắng đàn bớt chiền nghé nhau ba tầm khe vui chích ri bộ_ lông cỡ bát cửa như_ mưa_ năm_ bảy
rể>rễ: con_ chú dâu anh em cháu chàng chồng phụ phù làm ở gửi kén đông nhà hiền gái bố mẹ quý họ xe_ hỏi
vẩn>vẫn: vơ vớ đục lẩn vẩn xẩn gợn nổi nghĩ nhặn lơ
gảy>gãy: đàn móng khảy bàn con_ để_ khéo khúc dây tiếng gót lửa bút
phũ>phủ: phàng tay miệng
nhõ>nhỏ: có_ còn_ _một
vửng>vững: xửng
kỷ>kỹ: niệm luật nguyên lục cương yếu vật thế thập thiên niên tự ích vị tri trường tràng đệ băng cổ trung tân bàn tỵ tị mão mẹo sửu hợi dậu mùi jura khắc phần lợi quân tiểu văn tư chi kiến kiệt tổ mỹ ghế sáng phong
gổ>gỗ: gây với ganh găng gắng sinh gào
lổ>lỗ: loang đổ lổ trần
lể>lễ: kể ốc nguồn lể cắt chích
lữa>lửa: lần khất lữa mai
lõng>lỏng: lạc bõng đón nẻo lõng
lảo>lão: đảo lảo thảo lểu
sỡ>sở: sặc sàm loang
sã>xã: suồng sà cánh sã
đỗi>đổi: quá rất đỗi một chừng đến_
đĩnh>đỉnh: đạc phong tiềm thủy huy đĩnh
rổng>rỗng: rông
trãi>trải: nguyễn hiến
mủi>mũi: lòng
xạch>sạch: lạch xọc xành kịch xịch xạch
xố>số: xí xố
xống>sống: áo váy xộc vén xống
xăn>săn: tay quần váy ống xắn xăn
xắp>sắp: xăm xắp lắp mặt
xiêu>siêu: vẹo lòng liêu đổ lệch nhà mái xiêu quán đình cột phách hồn bạt gió chân hàng_ mắt
xầu>sầu: bọt bia
sốp>xốp: phơ
soài>xoài: sóng sõng ngã nằm dài
sới>xới: vật bạc gà chọi sới
sịt>xịt: sụt sùi đen sì sịt khít mũi sìn sít
xon>xong: xón lon xót lạc nê cào xon
xo>so: lò buồn ro xo vai gắn tuýt ốm co gầy sợ
xang>sang: xự xê xênh xốn xừ cống xang tình qua
chái>trái: hai nhà bếp căn mấy gian hiên ba đầu
chạng>trạng: vạng nạng chạng
chặc>chặt: lưỡi
chình>trình: ình cá nằm chùng chình chòng
chong>trong: chóng đèn chong mắt cánh
chộn>trộn: rộn chộn
chước>trước: bắt châm mưu mẹo kế chước rượu phép quỷ lượng ma sẵn tính học
chánh>tránh: án văn tổng phó thức sứ quả niệm hương chính ông đáng phạm điện bí đoàn trưởng tín trực nghĩa quyền trị hiệu gốc tông chủ bạch biểu địa gia hội cụ bưu hành bình bố thị chơn hòa ngôn
chấu>trấu: châu chân răng chấu ba hai
chừ>trừ: chần bây bự giờ mô mần tới ừ chừ lần
truồng>chuồng: trần ở cởi tồng lỗ nồng truồng
trảo>chảo: móng hổ ưng nha vuốt
trảy>chảy: hội mắt tre quả trái cành nhánh quân cau nhãn vải trảy
trịu>chịu: nặng trìu trịu trĩu
nẩu>lẩu: xứ người chín nẩu dân
nạ>lạ: mặt dòng nạ lột
nẻ>lẻ: nứt da nắc đất ngô chân gót nẻ môi tay bắp sáp thuốc bỏng cười ruột kẽ lỗ _lắm mặt má ruộng đồng khô_
nép>lép: mình khép nem sát vào bên sau đứng bé_ đức nằm_ ngồi_ đầu
lồi>nồi: lõm ra lồi mắt lên sẹo lòi tai xương bề mặt củ da thấu chỗ góc mấu giác hình phần cao lò lỗ thành rốn cục gân chân
lào>nào: nước gió thuốc bên cai qua sang người tiếng việt rượu điếu cỏ xôi gỏi vải dân thái campuchia tre biên lào ào tỉnh đất giáp thào rào xào phào quào hắc bò lụa
lằm>nằm: lặm bằm khắm lằm
lúi>núi: húi xùi lúi
lêu>nêu: lổng nghêu đêu lêu cao chơi
lơi>nơi: lả buông lơi xe đừng lỏng tay chểnh mảng không bỏ mời chào
núc>lúc: bếp béo nung ních nác nạc nục ông đầu thịt núc
nược>nước: cá
nân>lân/nâng: béo nân nấn
nần>lần: nợ nẫn dắt béo nần chân
nạnh>lạnh: tị tỵ chống phân bì với nhau nó
nành>lành: đậu đỗ sữa tương dầu bột hạt mầm xôi bánh nước
ná>lá: nấn na cao bắn cái nỏ thun nề tre
nỗ>lỗ: lực
nòng>lòng: súng nọc cốt pháo nong nòng xi ống trơn hai khóa miệng đuôi đầu khoan bút
nuộc>luộc: lạt dây một_ từng mỗi mấy cái
nực>lực: nóng bực oi cười nồng nội ranh nắng trời mùa cũng nực hầm thơm mùi
dẻ>rẻ: da hạt mảnh cây rừng cùi hồng sườn quạt dẻ rang gà với sồi gai dung bùi thịt_
dá>giá: dối
dả>giả: dư dả dóng
dấy>giấy: lên nghĩa nghiệp quân binh trưng động cô cảm loạn phong
dờ>giờ: dật con phương trôi gà dờ sờ lờ vật
dàu>giàu: dàu rầu mặt buồn
dồi>rồi: dào trau chó lợn heo sụn huyết lực sóng dập dồi luyện khúc đĩa món rán nướng trường mài phấn húng bóng chành tài tương
dộng>rộng: đôi cửa đầu xuống mạnh đùng dộng
dử>giữ/dữ: nhoèn toét mắt đầy nhiều
dau>rau: dảu dáu
ròn>giòn: cà rã rốt
rựng>dựng: đỏ chín sựng sáng rựng
măn>măng: mẳn
muống>muốn: rau dây xào luộc biển cạn bè già ngọn mớ bó cọng ao nước sợi ruộng bìm hoa nộm cuộng tỏi
khôn>không: ngoan lường khéo lớn xiết hồn cùng dại khôn người càn lỏi ranh tinh chưa cạn nguôi nên càng bớt trí cái sự rất đứa sống kẻ _như hơn mất hết nhà_ nó_ con_ trứng_ _lắm mưu mồm ăn_ thật_ ăn nhà biết_ chim_ vặt
ngong>ngon: ngóng
đún>đúng: đởn
buột>buộc: miệng tay xích mồm ra tuột
chuộc>chuột: lỗi tội lại mua ruộng về tiền cứu bằng
cắc>cắt: lắc bạc sóng kè cớ ấy củm con hai một từng đồng tắc cắc
biếc>biết: xanh biêng mắt mỏ lá sóng trời nước cây biếc tím núi
phác>phát: thảo họa chất đồ thuần hậu mộc phác viết vẽ nói tính đôn bào chấm đục hình nét
mác>mát: nhãn mang gắn lê xít các mác lá giáo lênin thương tem chữ man lưỡi mũi giá phù hình dáo lắc bản có_ không_ nhãn_ gắn_ đeo_ mang_ măng_ xách_ đá_ giáo_
vược>vượt: cá bản cỡ sống
vắc>vắt: xin xanh vúc vác tiêm
đạc>đạt: đồ đo đĩnh đục đoán điền địa bàn đeo mộc trắc giáp
nhắt>nhắc: chuột lắt vặt nhắt
thịch>thịt: thình thịch nện ngã chạy
thít>thích: thút chặt lại thít thin im nín rút xiết dây_ kẹp_ buộc_
thướt>thước: tha lướt thướt
cọt>cọc: kẹt cọt kịch kẽo cà
đượt>được: ẻo lượt nằm đượt
lấu>nấu: phá phở
nhao>nhau: nhao nhốn nháo lao _lên đều_ nhác lũ
xai>sai: lai
xau>sau: xáu
xao>sao: xuyến động xôn lao xanh nhãng lãng xác xao sóng nước_ lảng thôi
xâu>sâu: chuỗi kim xé thành lại chỉ tiền cá thịt mực nướng một mỗi từng vài hai ba mấy để que xiên lỗ tai mũi vào cho bằng dây hạt cườm chả nem tôm bánh những các nhạc lấy chìa lý cặp mùn nhau nhẫn khoen
xát>sát: cọ chà xay trầy xây muối nhẹ trấu gạo vào đều lên kỹ gừng xà vỏ mạnh bóp với bằng máy ngoài khắp xát xô lại qua giã vò xoa chải chen phấn thuốc da mặt_
xức>sức: dầu nước thuốc kem
xự>sự: xang xề cư
sem>xem: sém
se>xe: lạnh mặt khít lại săn khô sẽ duyên se vỏ da trời hơi cho bề đầu héo gió lòng mình miệng thắt chỉ tơ sợi sém hanh môi bùi may_ thu_ sắt buồn_ trời_ heo_
sây>xây: sát sước xước quả trái hạt
sanh>xanh: đẻ con cây hiền mưu hộ ra sống nhà xuân chúng sanh quỷ si bồ tứ bầu tử nở bảo sành sắm sửa sánh hai vừa_ mới_ em bé
sám>xám: hối
sa>xa: phù mạc sút ngã đà kim đéc cơ thải pa bàn lầy sẩy trường lưới bụi xuống vào mưa chân cây dạ nhân thổ nước sa huỳnh vò sầm đọa kê huân tử lệ châu vỹ cà cần hà kiêu bình chim mày bãi mỏ vàng bồi khoáng mẹt cá xẩm chai ngựa số lụa chi hột chĩnh đất_ san xe_ lát trộn_ món_ sả đì trực và
sói>xói: chó con hói đầu sói lang bầy mõm hoa_ chú lũ trán hùm dạ đồng đen rừng
chường>trường: chán mặt
chưởng>trưởng: quản phim truyện khế kim bàn tay chất tung chấp lý ấn sinh
chực>trực: chờ chầu sẵn khóc trào nhảy chực như ăn ngồi đổ sụt tràn đâm hờ nuốt chờ_ sẵn_ chỉ_ ngồi_ đang_ người_ rơi
trọn>chọn/trọng: vẹn gói bộ đời tròn giữ niềm năm tình ngày đêm mùa đi hương tháng tuần vị kiếp trong cả nghĩa đạo lòng buổi một hai ba ăn ngọt công độ được không số khoản nét chất cảm từng trọn chưa xong_ hứng dâng thành đẹp_ tay nước_ bữa sống ở về khung bó cây vòng thời
trôn>chôn/trộn: lỗ ốc kim bán lên thúng bát đỏ
tria>chia: lịa
trờ>chờ: tới đến trờ trật xe
trua>chua:
trậm>chậm: trật trầy
trỗ>chỗ: bông hoa lúa đòng cờ đang vừa mới khi đều tài đã sắp nở ngô cây_
trủ>chủ: lưới
trết>chết: trây bùn trát
trạp>chạp:
trứ>chứ: danh tác lo
trưa>chưa: buổi giữa ăn bữa cơm đến tới ban sáng nghỉ nắng trời gần xế quá mỗi hôm nay hè chiều tối ngủ lúc vào sớm đứng bóng và hoặc hàng trưa mai qua giờ khoảng cả nhà tháng năm mùa tiếng mười từ canh gắt tầm nóng những một này về hay trước sau đầu xe mưa oi chợ giấc gà_ dậy_ đi_ _lắm trật trờ trầy hửng lên_ gì ngày ít_ ^_ thì
nầm>lầm: dê bò heo nướng lợn bụng
nà>là: nõn nuột mượt nết nà bắc nẫn bậy đêm ngoài
nấy>lấy: ai việc nào của mặt người gì đấy đâu áy cha tội con_ nhà_ cây_ búp_ bụi_ lứa_ món_ tai_ bữa_ hàng_ khách_ cái_ đứa_ mâm_ mẻ_ thức_ phận hồn_ thân_ lo_ giữ hưởng chịu nấy
niệu>liệu: tiết đạo quản khoa bài lợi bí
nớp>lớp: nơm
nại>lại: khiếu nhẫn hà nài nề
nẹ>lẹ:
ne>le: nắng né gót ne
nẫn>lẫn: nần nẫn nợ béo
nịch>lịch: chắc nình béo nịch nục
nỡ>nở/lỡ: lòng không nào sao chẳng đâu chưa đang ai đành nỡ mới đỡ chả bao há tay tâm mà_ _để _bỏ
nai>lai: con lưng đồng tơ sừng chà thịt hươu nhung bò rừng nịt khô_ giả ngơ băng mẹ quần
lăm>năm: mười hai ba bốn sáu bảy tám chín mươi le lăm rắp xăm năm nhăm bao sủi tăm lẳm mấy hăm
lếu>nếu: láo lều bố
lon>non: bia sữa cái vỏ nước nhôm mấy hai ba một lùn con đồ đóng ton đeo lon nửa bằng gạo thau mỗi từng
ló>nó: dạng ra rạng đầu mặt cái khỏi khôn lên lấp vừa mới thập mụt măng đuôi dần chồi rục đèn góc tia nắng_ trăng_ lú
lam>nam: màu cơm xanh danh lũ giang sơn kiều lam tham gỗ cháo áo lục khí nham hạ da thực thạch khói khó cầu chè già mía chướng sương nâu vải chàm_
dà>già: vỏ dà dần úi ái ai
dữ>giữ: dội liệu thú hung dằn tợn lắm vậy quá nhiều đau nóng mưa nắng chó rất hổ cọp bão tiếng lành thần ghê dữ đòn thủy thế sóng gió ác gì hơn nước đồn tin điềm khí dị cá kiện như làm răng ong giận voi dồn quỷ gặp giống đàn đói thua la đanh tới hại bị_ lên_ ra_ thật_ vừa_ càng_ trông_ hỏi to cười_ ăn_ ngon_ đông_ _$ không_ khổ_ hay_ tính_ điều_ chuốc_ thú_
giần>dần: sàng gạo trấu
giê>dê: su
giại>dại: nắng
gio>do: bánh nước linh tro _bọ bòn phân_ bôi hỏa màu_
rần>dần: rần đỏ rật nóng rộ
rùng>dùng/rừng: rợn mình rùng rình động sởn cà đánh kéo sàng thấy_
rê>dê: bóng chuột kéo thuốc lúa chân hút cà điếu lê rủ rề rà dông bê xe câu lưới thóc ca khăn
rài>dài: rạc
ròng>dòng: rã nước lãi vàng khóc rọc ròng năm tháng lợi chảy mấy suốt triều tuần ngày cây con đêm
ro>do: rủi xo chạy ngọt êm nhân ro vo giữ chống ma co
rịp>dịp: rộn rịp rủ mồ
rù>dù: rì gà ốm rù lù cú quyến bệnh cù rờ rừ ngồi_ bị_
rốc>dốc: gầy nhạc gày rốc người binh két
rõi>dõi:
rống>giống: bò lên gào khóc gầm voi trâu rống hét sư kêu bê chạy tử
rữa>rửa/giữa: thối mục nát phân tan vữa bời rữa chảy chín nhị rã hoa cánh
rúp>giúp: đồng tiền nga
rà>già: soát rề lại mìn máy rườm la rầm rà phanh quét dò kiểm xuống sát xe hàn đáy rì ruột rầy rẫm sổ cà dùi tra danh xét kỹ_
rá>giá: nong nia rổ cái rế gạo vo thúng úp đan mây tre bằng cho vào ra trên chiếc một cạp cả_ chõ
thán>tháng: phục oán cảm khí thư ta than bệnh tán đồ thạch ca nữ nhiệt phán trạm từ ngữ khen_
côn>công: trùng đồ đảo ly tay khúc nhị sơn cưa bơm hoa minh hươn du múa hình chỉnh mút lại gậy sáo sên lôn
cùn>cùng: dao mòn kéo lưỡi sự bị rựa mài đã cuốc bớt cưa đỡ chổi nhanh hết quá đầu đời cãi xay cụt sể lì
thườn>thường: thượt
bằn>bằng: bặt
lòn>lòng: lỏi cúi lọt trôn mua luồn
dùn>dùng: dây dằng
thốn>thống: thiếu một hai ba đau nhức nhói
cũn>cũng: cỡn
vùn>vùng: vụt
trườn>trường: bò lên tới qua mình ra rắn
rộn>rộng: rã ràng bận rịp rịch xôn tiếng cười rạo bộn vui lòng rộn lên nhộn chộn xộn rực nhịp bộ công việc cả_ náo khắp
ngan>ngang: con thịt vịt ngỗng đàn nuôi gà măng bún miến cháo chăn giống ngan tiết cháy nướng luộc lông trứng cẩm ngát pháp ngán chuồng tơ om giả đẻ
vàn>vàng: muôn vô vàn ruộng man
mươn>mương: mướt
càn>càng: làm quét khôn rỡ nói bừa ăn trận bậy lướt cho đánh long quấy cắn điều giặc nhận quẻ chơi xông
tăn>tăng: lăn tăn băn
thoán>thoáng: đoạt
nắn>nắng: uốn nót lại bóp xoa nắn dòng cho chỉnh sờ nặn khớp xương thẳng vuốt tay thon mềm vò túi gân bàn rắn cần vành sửa nốt
lượn>lượng: lờ bay uốn quanh tàu sóng vòng qua cánh chao là lách một dù chim liệng rồng hát én nét mũi máy hạ đang_ trên song đi_ lại và_ liên ^_ phố uốn_ bay_ tàu_ chim_
nghiên>nghiêng: cứu bút mực đèn tài điều ruộng
vòn>vòng: vọt vón
tron>trong/tròn/trơn:
tống>tốn/tổng: cổ khứ tiền đạt hộ áp tiễn nhà ra vào giam ngục táng biệt đi họ lưu bắc cựu chén nó hắn mọi tất_ cho_ một_ hết khách bán_ khí tất thẳng cái cho ^_
toàng>toàn: toạc xuềnh tuềnh loang hoang trống
ngọng>ngọn: nói nghịu líu tật bị lo gì giả ngô chịu_
nhâng>nhân: nháo
dọng>dọn/giọng:
chông>chôn: gai chênh hầm bàn cắm tre cây mũi chà cọc vót bẫy ngọn đèn hoa mác nhọn mỏ
báng>bán: bổ súng bài chế phỉ nhau nhạo trâu bò cây bụng cày bột búng gậy chịu bánh_ giềng
vương>vươn: vấn quốc hùng vãi miện tơ lại trên đế bá nữ tử trưng hoàng quân công thiên bụi khói mùi đạo triều an lão thân đất phi diêm chúa sầu nhà ngôi giả víu hải chàng định đại đồ sư long vướng nắng còn_ tóc vào đầy vất rác_ ra tước_ hầu của_
bống>bốn: cá bang bống lên cái _bếnh lớp
ngóng>ngón/nóng: trông chờ nghe đợi cổ dài ngong hóng mong lên lóng mẹ tin như_ ngày_ tai cửa ngoài khách
còng>còn: lưng con tay queo số cái chiếc già bà chân cua bị còng gù vào khóa gió cứng sắt đen quèo cong cọc dáng đã_ rồi
giòng>dòng/giòn: sông nước họ giống lệ đời máu chữ
nong>non: cái nia tằm ra rộng nóng nong phơi trên một vào thêm mấy mẹt đáy bằng những chiếc hoặc sẵn tiền cạp né ống động lòng vách hai_ cả_ trải_
ăng>ăn: ten ẳng lê ghen mi bi
táng>tán: mai an tận hỏa địa chôn đởm vào quàn lễ tống cải hung đại bại thủy viếng gia nhà đám tùy trác quốc thiên mộ cảo cát ma nghi đường mai_ an_ hợp_ địa_ điện_ tay_ di_ bán_
lâng>lân/lâu: lâng láo
luông>luôn/luồng/luống: tuồng
trộng>trộn/trọng: trạo
thát>thác: cá lát đát
mút>múc: kẹo tay ngón kem bú hút đầu ống chùn thìa mút nhau xốp bọt vú sữa bí nệm cà tấm miếng ma đệm chấm cao trời xa núm chặt côn dương thun mài lót thùng_ hộp_ gối_
khát>khác: nước khao cơn đói giải khô khát vọng đỡ bị hết đang lòng cháy thèm chịu hạn cho máu sữa kêu uống trời quá rất quát chết nhịn miệng đã_ trần rượu tình mùa_ tôi_ ai_ khách_ thấy_
sứt>sức: mẻ môi đầu sẹo bị càng răng cạnh vỡ miệng chỉ móng mũi bồ ấm vết bát chén gọng cán tai mép
lút>lúc: đầu ngập cán lén ga cổ bánh lụt gốc cút lẩn bùn lẻn sâu chặt tay
mọt>mọc: mối gạo ngô sách con bị ăn mốc chống đục gỗ trừ diệt không hết tre sâu nhỏ đậu măng khỏi lúa cà dân phá mọt tiếng kiến ruỗng bát già cơm gông hại thóc khoai lỗ
thút>thúc: thít thun nút
bét>béc: hạng say nhè rách toét nát chót cuối loại bét nhão dốt tệ bẹp bí be nhất thua rối sai bới bát mềm nứt
mộc>một: xuyên hóa thợ gỗ đồ nghề mạc hương hoa nhĩ tinh cây mọc thảo xưởng mộc lan vẻ châu khương thổ thuần bài bộ chất hàng vải lim giản nấm trầm bằng nội trại làng cảo thiết độc tô guốc chiếu thô ma chùa khắc nét màu_ dân vật cỏ thước_ miếng_ sợi_ cù_ rang_ để_
sác>sát/sách: rừng cần
đốc>đốt/dốc: giám đôn thúc công bác tổng chủ đô đề quản kiếm gươm chứng đốc học cơ phủ bít châu suất thống xã trưởng luôn lý lò chiến thái ông_ vị_ viên_ quan ^_ chí chính đồng quân bác_ giám_ chèo_
tốc>tốt: độ tăng cấp siêu hành thần cao mái gió ký lên giảm gia đồng vận chiến hỏa tức lực bay hạ trống kế xộc thổi váy trọng tối bứt nước đường truyền biến chăn hộc điều xích bội dục nha ngược cản hãm rượt lướt gấp rút dốc tung nón
húc>hút: bò trâu đầu đổ vào nhau dê xe ủi tê đâm bị húc máy phải lộn
méc>mét: mẹ má cô ba
mìn>mình: nổ đặt bom gài dò rà nhân bãi quả kích đánh lõm gỡ phá hẹn chuyên đạn chứa trái chống định xe cài thông phải_ nhỏ bằng_ sát bắn_ hầm_ kíp_ nổ_ đặt_ gỡ_ quả_ ^_ bom_
lênh>lên: đênh láng khênh lênh loang đông công chênh nghênh phênh
nênh>nên: nổi chênh lênh mông
tênh>tên: buồn nhẹ hênh lênh tênh vắng vẻ
bềnh>bền: bồng bập lềnh da bệch nổi trôi
bênh>bên: vực nhau bắt con nó chằm lên hay bấp bập bè chòng
ỡ>ở: ỡm ờ
đõ>đỏ/đỡ: ong
rãi>rải: rộng rãi dãi nhớt chậm rỗi
võ>vỏ: thuật đánh sĩ học đấu lâm công môn phái nghệ trang sư võ quan tay nhà dạy trường văn thổ tài trương đạo vẽ mặt sinh đường nghiệp phục lực tướng bị vàng dụng thượng miếng lên diệu vò miếu món thế tập múa đòn giỏi biết_ lò lớp có_ con_ đài gầy_ riêng dân trên_ diễn_ cổ
ngũ>ngủ: cốc quả đội sắc hàng hành cờ vị gia giới tạng luân thường âm phụng mâm đoản tứ đại kim phúc trùng liên tuần lính quân xuất nhập giải đào lộng tam trăm tại thơ đồng ngôn thập ngã tái đoan bội giác hình kinh chữ sáo hoàng hổ long sơn gối phẩm
trưỡng>trưởng:
sõi>sỏi: nói rành đời
chĩnh>chỉnh: chệ cái chệm chum mắm vại hũ sa gạo mảnh
nhửng>những:
lẩn>lẫn: trốn quẩn tránh thẩn khuất vào đi mất _trong lút lẩn như chạy mẩn nghĩ mặt mình vẩn thần tiễn
sẩm>sẫm: hát tối chiều sa
lở>lỡ/nở: sạt đất loét miệng bờ lở núi bồi xói mồm bị đá bệnh mụn đồi sông bên vỡ sụt ghẻ mẩy bung lói sâu long tróc hàm lưỡi chốc gây_ đường sạt_ đất_ mòn_ đi dần ^_ sơn núi_ bờ_ do dễ_ sụt_
xáng>sáng: kênh múc cơn xáng
xáp>sáp: lá lại gần vào
xờ>sờ: xạc
xọc>sọc: xạch xọc xóc
xạp>sạp: xệp xạp
xáu>sáu: xáu láu
xim>sim:
xừng>sừng: xự
sô>xô: cô chạy sô diễn show la pha vải khăn áo
sóm>xóm: sém móm
sin>xin: cos cua
sà>xà: xuống vào lan sập la bay cánh
soe>xoe:
chang>trang: nắng chang ánh chói
chơ>trơ: chỏng bơ lơ chơ vơ
cheo>treo: leo cheo cưa con da hươu veo cưới chéo
chò>trò: cây gỗ giò chỉ nâu rừng chò
trắc>chắc: trở nghiệm gỗ bằng trắc luật ẩn lượng bất địa phản thủ bách trúc_ quan_ vần_ gỗ_ bất_ trắc_ cây_
tren>chen:
trừng>chừng: phạt trị trợn trừng mắt
tran>chan/trang:
tray>chay:
trạy>chạy: trọ
trụp>chụp: lụp trùm
trui>chui: tôi rèn nướng cá luyện
trướng>chướng: trọng bành cổ hoa bức căng phình bụng
trân>chân: trọng châu bảo quý ngọc trối kim trân_ ngó_ mặt_ ra lên chết_
trim>chim:
trơi>chơi: ma lửa
trè>chè: trẹt
nọt>lọt: nịnh nuột
nót>lót: nắn
niền>liền: đai căm
nợp>lợp: nườm
nác>lác: nục nường
nao>lao: núng nôn lòng nức buồn nao phương hôm
nã>lã: truy tầm
nít>lít: con đám bọn lũ ngày trẻ nin
néo>léo: kéo co quá dây níu nẻo chằng_ dây_
nờ>lờ:
nục>lục: cá béo nạc nã chín núc thịt rục
nau>lau:
nưng>lưng: nựng
nừng>lừng:
lữ>nữ: khách hành đoàn thứ lã quán thế tăng
lướng>nướng: vướng
lói>nói: nhói đau chói tức lở
lăng>năng: tẩm xăng nhăng mộ kính hoa kiếm xi bác miếu hình trụ lố lục xâm viếng quăng chi trì nghệ_ xê cá_
lặng>nặng: lẽ im yên tĩnh gió thinh người trầm thầm lặng bể biển sóng phẳng đi mình chìm ngồi đứng nghe nhìn vắng ngắt nín câm lẳng bình chết thẳm tiếng khoảng sâu cả chợt bỗng tờ như phắc ắng_ dấu_ trời_ biển_ im_ yên_ nước_ gió_ bề_ sông_ cơm_
dằng>rằng: co dặc dai dưa dùng dịt dây
dét>rét:
dắc>rắc/dắt: dúi dích
dáo>ráo: dác nhìn
dẫy>rẫy/dãy: dụa cỏ đành giẫy
dưng>rưng: người bỗng tự không ở khi nhưng dửng
dùa>rùa: đầu
dói>rói:
rắt>dắt/rắc: réo tiểu đái đói ray
rầu>dầu: buồn rĩ dàu lòng thúi bỏ nồi mặt âu rầu_ buồn_ lo_ ruột giọng_ đưa_ nét
rẻo>dẻo: cao đất vùng cắt mảnh
rập>dập: khuôn rình in rạp rờn đột cập rầm cùng theo ràng a_ hô_ ^_ khuôn_
rầm>dầm: rĩ rộ rập rì ầm đánh xà nhà nghe đổ lầm kêu tiếng hà nổ rầm_ rì_ ầm_ cầu lên ^_ sập_ đổ_ cái
rị>dị: kéo rị níu
rỗ>rổ/dỗ: mặt sẹo chằng rỗ
rúi>dúi:
rạo>dạo: rực bứt rệu rào rộn
rạy>dạy: rục
rịch>dịch: rộn rục thình huỳnh rậm bình
rí>dí: rầm rả ti rí
rày>dày/ngày: rầy mai từ xưa nước hổm hôm_ xem_ ngày hôm bữa_ lóng_ mấy_ đây nắng_
rệt>dệt: rõ đuổi
rế>dế: cái nồi kê lót đũa bánh nan chiên cốc_ giàn_ nem_ rách trôi_ rổ_ cái_ có_ đan_ chiếc_ tre
rân>dân: ran rần vỗ dạ reo
dêng>giêng:
dó>gió: cây trầm giấy bầu
dã>giã: man hoang thôn dại ngoại từ cầm tâm quỳ sử tràng dân điền thú chiến rượu việt tật
dỏ>giỏ:
dường>giường/đường: như nhường bao nào ấy
dun>giun: dủi rủi
dác>giác: dáo vàng gỗ
dóng>gióng: trống chuông dả hàng
dặc>giặc: dằng
rêng>giêng:
rỏi>giỏi: rắn
ró>gió: ro mó túi ruột bếp bánh chim rón
rấm>giấm: chín bếp rứt chuối lửa
rờ>giờ: rẫm sờ mó tay rịt vô mò đụng đầu rù rỡ lờ
ràn>ràng/giàn: rụa rạt
rọt>giọt: ruột rành
ráp>giáp: lắp giấy thô thơ hàn rạp cưa nối vây bố sần nhám ram_ máy_ còn_ thấy_ chỗ_ các cho ^_ thông
rường>giường: rui cột mối nhà
run>giun: rẩy sợ tay lên chân lạnh giọng run cầm rét lẩy vì bần
ran>gian: nóng râm vang rền sốt nổ cười tiếng ve pháo ran ríu rát dạ đau
rặc>giặc: tiếng đặc
sán>sáng: giun lá lãi dây xán bệnh sát thịt tẩy lại giun_ dải kén_ gan chó đến ^_ con_
đọn>đọng:
đườn>đường: đuồn đuỗn
đắn>đắng: đúng đo đứng đĩnh
rằn>rằng: khăn ri vằn
san>sang/sàn: lấp phẳng sẻ ủi bằng hô đều đất nền sát tập chuyên giang đậu bớt để_ phụ_ mặt
đồn>đồng: tin lời điền công cảnh biên đại thổi bốt tiếng nghe ta trưởng đóng phòng ăn_ làng_ binh trú lô_ xì đột lành dữ địch phao vào rằng nhau tiền_ về_ rầm trong_
đôn>đông: đốc cô ghế chậu hậu thúc kê gỗ kích sứ lên
miện>miệng: vương đội đạp
man>mang: mác rợ miên dại trá khai dã mọi siêu gian lan tràn ten đồng mê mơn thơm mát
hằn>hằng: thù học sâu lên in vết rõ nếp dấu trên
trụn>trụng:
mon>mong: men mon
giên>giêng:
chuồn>chuồng: chuồn kim đi mất êm thẳng lẹ ngô
mán>máng: mường người cõng
độn>động: tổng độn đồn chất bột thức_ ăn_ cơm_ khoai trộn thổ đần hỗn tóc ngu gối rác_ thêm vào vai mặt nước_ bấm_ như_ trấu mùn cho đất chất_ để_ chuồng
hoan>hoang: hô nghênh hỉ nạp lạc hợp hân liên truy
sôn>sông: sốt
năn>năng/lăn: nỉ ăn củ cỏ lác
khoán>khoáng: giao thầu chứng lương công hợp làm nhận sản khu trắng việc tính ước có_ văn mức bằng khế ^_ tháo_ bán_ cầm_ giao_ sản_ nộp_
mạn>mạng: tính lãng ngược tàu thuyền sườn phải trái bên phía bệnh đàm miệt ngạo khinh chè tản hãn
xắng>xắn: lắng xắng
phung>phun: phí phá
quáng>quán: mù gà quàng quýnh mắt lòa chói
săng>săn: quan gỗ cỏ hòm
tang>tan/tăng: lễ đám nhà để chịu thương tóc có thoảng chứng vật quả bồ hải khăn áo băng bồng mãn phát vô tử màng quốc_ đại_ báo_ chạy_ phù_ quyến
búng>bún: tay báng dây ngón nảy ra nhẹ vào lúng quay tôm tai bung_ chơi_ bóng cho con cái đầu ^_ như
nhắng>nhắn: nhặng lắng nhố nhít bắng
đơng>đơn:
queng>quen:
phèng>phèn: la phèng
vạng>vạn: chạng
đàng>đàn: hoàng điếm đường trong ngoài địa thiên đàng sau trước xuống đi_ xá trai điệu giữa hoang bên ngày dọc ^_ lên_ ngang_ lỡ_ dài một_ đường_
giàng>giàn: a ông ơi cúng ná cung lý tà
bọng>bọn: ong nước đái mắt cây phồng sưng mật tăm dế
quầng>quần: thâm mắt sáng trăng tán
giảng>giản: dạy bài giải viên đường thuyết trò đạo hòa lời diễn văn rao bình dảng khảo sư chăm nghe_ về cho nghĩa khai phụ giảng kiến bế_ hội_ thêm vừa_ vừa để ^_
khăng>khăn: khít khăng đánh
bạng>bạn:
vống>vốn: lên nói quá
câng>cân: câng mặt cốc
vụng>vụn: về trộm khéo ăn lén thầm chèo tay yêu tính suối xử lành còn dại nhớ rất hơi thô khâu nói ^_ thô_ ra_ nói_ mắt_ chùng_ miệng
bồng>bồn: bềnh bột bế lai con phiêu tung đèo tre đẩy ẵm cháu em tóc tang cổ trống bập lềnh súng sơn lên cao long_ đánh_ bồng_
bùng>bùn: nổ phát cháy lên binh bục bùng ngọn bập lùng bịt nhùng dịch bão
bàng>bàn: hoàng quang cây bạc hệ quan lá bàng đàng gia sửa quả bẽ mây bánh hàng_ trái cận cây_ lá_ quả_ trái_ cỏ_ giỏ_ võng_ lân_ đại_ ^_ la thính tiếp
đòng>đòn: lúa làm trổ trỗ đòng đeo cây cỏ nuôi ôm mũi giáo đón đòng_ ôm_ đón_ làm_ lên_ non có_ bón_ lúa_ đong nuôi_
váng>ván: đầu choáng mỡ dầu hớt nổi óc vất mình đậu sữa nước tai bụng lớp hét nhện
chắt>chắc: chiu lọc cháu bóp lót nước đánh con bỏ lấy ra hết phần
chụt>chục: chùn hôn chụt
đụt>đục: mưa trú lụt
bốt>bốc: đồn giày điện cắm gác đôi
rụt>rục/dục: rè cổ lại đầu tay rụt co rịt sụt
ngạt>ngạc: thở mũi khói ngào thối bị chết ngột hơi
đát>đác: lát hết quá hạn bi
khắt>khắc: khe khắt
đột>độc: ngột xuất biến nhập kích phá đập khuỵ tử quỵ nhiên phát quy xung_ dùi khâu đồng đường_ lỗ dập_ tấm_ cái_ miếng
hắt>hắc: hơi hủi nước ra sáng hiu vào hắt đổ mưa bóng đèn héo heo thở mái ánh mạnh
mốt>mốc: mai hai ba bốn năm sáu bảy tám chín thời hợp chạy lỗi tối model mặc theo ngày mười mươi mua một mới rất đúng_ là_ mai_ mốt_ thời_ đang mải_ hiện nữa
sút>súc: giảm sa bóng kém cân suy tuột vào sút đá yếu xa hao gầy cú tung trí bị_ dao_ lính_ hỏng đi cán ^_ thua_
thuột>thuộc: ma buôn
trọt>trọc: trồng
sọt>sọc: rác rọt tre cái đan thúng bỏ vào đựng một hai mấy gánh sảo
lụt>lục: lũ bão bị chống ngập nước lội hồng mùa trận cùn thụt phòng nạn chạy củi lũ_ bão_ ngập_ ^_ đèn_ chậm_ câu_ do_ mưa_
bụt>bục: ông bụt chùa cô dâm cành_ cây_ lành tích hiện râm bông hoa như ông_ ^_ gần_ chùa_ mọc tay_ áo_
tát>tác: nước tai ao cạn cho cái mặt bùn mương đìa vả một mấy tan gàu thuyền yêu cá to bồ mạnh bị_ thẳng bốp chuôm gáo cái_ một_ vài ^_ người_
giát>giác: giường vàng
bộc>bột: lộ phát phá trực bạch nô bộc bệch tuệch công
lóc>lót: cá bánh thịt xương quả_ da ra gà khô_ nấu_ lăn xúc cóc khóc long rô bò lợn cá_ con_ ngóc xóc ^_
hạc>hạt: tiên chim đỉnh vàng cưỡi tóc trắng gầy đàn múa nội đồng sếu tuổi_ bạch_ con_ cầm_ cưỡi_ tiếng_ bóng_
cấc>cất: cấc lấc
nhốc>nhốt: nhấc
quạc>quạt: quàng quạc mồm vịt
véc>vét: ni
bấc>bất: đèn gió tim lõi heo gỗ cây_ đèn_ gió_ như_ se tiếng
giọc>giọt:
xóc>xót: đường xe lọ đĩa đảo đều ổ lóc cán ngang bị nảy đòn mạnh cây nhẹ lên giảm bớt thẻ quá chai bánh túi cà_ hơi_ bánh_ ^_ đường_ cái
trác>trát: táng tác chu ngọc
vóc>vót: dáng tầm gan người sức thân hình da nhiễu lụa hạc gấm vải dạc yếm_ ^_ tầm_ tham_ ăn_ sức_
vúc>vút: vắc
hộc>hột: tủ máu tốc hộc bàn ngăn_ kéo lợn
bện>bệnh: tết dây thừng đan chổi rơm chão bện võng lạt lại thành bằng xoắn bé tóc
tìn>tình: tịt
thìn>thình/tình: tuổi năm giờ ngày giáp bính mậu canh nhâm tháng
xinh>xin/sinh: đẹp xắn tươi xinh gái xỉu nhỏ rất gọn quá trai nhắn nhất_ cô bé lung thật hơn trông cho trắng dễ bông hoa váy áo lắm ghê nết dáng cực khá cũng cười và_ như là_ _$
bẽ>bẻ: bàng mặt duyên bẽ
bỡ>bở: ngỡ bỡ
ũ>ủ: rũ ê
đẽ>đẻ: đẹp
trẽ>trẻ: trẽn
giãn>giản: co thư dãn nở dây tĩnh cách nứt kéo ra tóc cơ da căng dân đàn_ hồi lỏng xả
vã>vả: vội mồ ăn cãi đói chịu bạt nước lã vật vồn hôi chửi vội_ ăn_ nói_ mà_ nên cả bọt
mãnh>mảnh: liệt dũng thú ranh sức oanh tướng hổ long lực sư ma ông_ mãnh
rẽ>rẻ: trái phải ngã hướng lối vào chia đường qua ngoặt sang chỗ khúc ruộng sóng nước nhánh lúa rẽ ngôi cấy tách riêng rành ra về nhăn cách nuôi_ tay làm_ thẳng_ khơi_ ràng ^_ từ
tẽ>tẻ: ngô bắp ra
rã>rả/giã: tan rời ròng đông buồn kết rượi ra rệu mệt đám phân mềm thịt_ băng mồm nát lá nhừ hàng ngũ cánh rộn họng phá ^_ tan_ nói_ nghẽn rời_ chợ_ bố_ keo
cõi>cỏi: lòng đời bờ trời tiên âm trần niết phật sống chết đi_ tạm một người nhân thiên hư dương xa còm ba bốn vô tục vĩnh cực lánh_ về_ lên_ toàn_ ^_ với_ trong_ nam
rão>rảo: ra dây
sỗ>sổ: sàng
bỗ>bổ: bã
đẫy>đẩy: đà giấc túi đẫy người mập đầy no ngủ béo
cẫn>cẩn:
trã>trả:
ngỗ>ngổ: nghịch ngược tác
rĩ>rỉ: rầu rền buồn than rầm khóc
tãi>tải: ra thóc lúa mỏng
đỉa>đĩa: con hút_ đeo bám máu chân ruộng đói phải vắt bắt như nhỏ to cá mén ^_ trâu con_
hủ>hũ: tục cổ đậu tiếu hóa bại tích nho mục
loảng>loãng: xoảng
mỷ>mỹ:
dẩn>dẫn: dớ
rở>rỡ/dở: ăn
mải>mãi: mê miết chơi làm việc ham vui lo nghĩ nói ngắm học đọc kiếm chạy theo ăn nhìn nghe xem
rẩy>rẫy: run vẩy
nhẩn>nhẫn: nha đắng
bửa>bữa: củi đôi cau ra dừa
lả>lã: lướt tả lơi ong mệt đói ẻo cành bay lả giả_ lúa_ cò_ bả_ mệt_ lả_ đi xuống đói_ ^_
chỏng>chõng: lỏng chơ gọng vó nằm quèo chênh kềnh
ngỏ>ngõ: lời ý bỏ để thư cửa cổng mở
bải>bãi: hoải chải bươn bốc_ bai_ la_ ^_
vỏng>võng:
lảng>lãng: tránh vảng bảng sang xao lơ đánh trống chuyện đi lang
rưởi>rưỡi: trăm nghìn vạn triệu ngàn tỷ rác
truyện>chuyện: đọc cổ tranh kể ngắn dài cười viết kiều quyển_ cuốn_ tập_ tác_ sách_ xem_ ma dân thần ngụ trinh kiếm nôm tích_ cốt_ loại_ phim thơ_ trong_ của_ các_ bộ_ mua_ hay ký thiếu cho_ bằng tiểu_ thuê_ những_ hai_ ba_ mấy_ _tây _tàu _này ^_ về_ hoặc_
trú>chú: mưa ẩn ngụ đông nắng bão quán chân sở dưới tại trong lại qua ở nơi_ chỗ_ cư_ lưu_ nội_ ngoại_ thường_ tạm_ đến_ vào_ để_ đồn_ hầm_ chim_ sâu_ cá_ khu_ nhà_ quân đóng bán_ của tìm_ chạy_ chui_ kiếm_
=triều>chiều: đình đại cường tiên nguyễn lý trần lê đường thủy vương hồng nhà nước dâng cửu lên xuống cống thần phục vua cận_ hầu thiên châu hải đông tân nam bắc lũ_ ngập_ đỉnh_ kém kiến_ nghi chính trị đang_ con_ mực_ rút hậu_ yết_ trong_ của_ các_ mỗi_ một_ hai_ sóng_ quốc_ theo_ thanh thư_ ngự_ vào_ hình hoàng_ luật cựu_ hồi_ bãi_ bản_ đương_ lịch_
dụng>rụng/đụng: sử áp tác công vận hữu lợi tận ứng tín thông chuyên tuyển trọng vô lạm gia dân đa tiện khả hưởng trưng biệt diệu ích quân thực ẩm tục vật cụ tâm ý võ binh nhân thần pháp quyền dung chiếm_ cận_ hiện_ dược_ đồ_ phẩm ngữ lộng_ nhậm_ hiệu_ tiêu_ kiêm_ bất_ đặc_ quốc_ phổ_ lưỡng_ thích_ thu_ bổ_
dậm>rậm/đậm/giậm: chân dặm gót dọa nện dật mạnh tại
dụi>rụi/dịu: mắt tắt đầu vào tàn điếu thuốc tay mặt lửa dụi_ mũi
dối>rối/đối: nói lừa gian giả trá lòng mình người già gạt dá rằng tôi ai bà mẹ cha bố ông anh em con vợ chồng khách trời lời_ làm_ ăn_ không_ sự_ kẻ_ đừng_ đã_ lười_ thói_ hay_ dễ_ trên dưới cả bác thầy cô quanh
dọi>rọi/dội: quả_ dây_ thợ ba_ nắng_ đèn_ vào xuống lên
dốt>rốt/đốt: nát đặc ngu_ học_ thằng_ đồ_ người_ còn_ quá_ hay_ chữ văn toán thầy_ kẻ_ dốt_ nói_ giấu_ chê_ rất_ đứa_ thì lại không mà dân_ lòi có quá môn
dang>rang/đang: tay cánh rộng chân nắng ra hai dở cả người
dích>rích/đích/nhích: dắc dịch zắc
dãi>rãi/đãi: dầu dề nắng thẻ gió mưa_ nước_ yếm_ nhỏ_ thèm_ chảy_ dễ_ rớt_ mũi_ đờm_ dầm_ bày_
giai>dai/giải: đoạn cấp điệu thoại nhân điều_ bách con_ hai phẩm lão_ gái_ ngẫu_ tác âm_ trăm_ bà_ anh_ các đẹp_ lão kì cảnh
gián>dán/giãn: con_ đoạn tiếp điệp đất cánh diệt_ thuốc_ chuột_ kiến_ ruồi_ muỗi_ can_ li_ ly_ phản_ nhà viên thu những_ lũ_ bắt_ đuổi_ trừ_ đập_ giết_ và_ trứng_ hôi_ bay nội_ cứt_ nhấm bị_ chống_ chính_
=giang>dang/gian: hồ sơn mai san nam bến_ tiền_ hậu_ kiên_ an_ bắc_ hà_ đức_ văn_ tam_ trường_ quá_ sang_ đò_ ống_ giỏi_ cây_ lạt_ măng_ lá_ cô_ gái_ tân bóng_ tràng_ tre_ nứa_ trong ^_
nhấc>nhất/nhắc: lên chân tay bổng nồi máy xuống ra khỏi điện cao cái ống nổi vật đồ người bầu chậu cả nhẹ hẳn nó mình không_ động_ cất_ cầm_ rồi_ ^_ để_ cân_ nhúc_ dễ_ từng thùng bao chiếc cây vung nắp hộp mông gót bước anh em được li
tấc>tất: đất lưỡi_ gang_ từng_ vài_ mấy_ một_ hai_ ba_ bốn_ năm_ sáu_ mười_ mươi_ #_ vuông vàng tơ_ mỗi_ nửa_ dài_ cao_ sâu_ rộng_ chín_ bảy_ tám_ chục_ ^_ lòng bắc trung phân_
vọc>vọt/vóc: nghịch chơi vầy tay nước đất cát vọc_
nấp>nắp/lấp: ẩn trốn núp chỗ_ bóng sau dưới kín ló_ lánh vào trong ở sẵn mình ngồi_ đứng_ nằm_ che_ chui_ hầm_ nơi_ bụi_ để_ ai_ đâu đằng đang_ loanh ^_
nộ>lộ/nợ: phẫn_ thịnh_ cuồng_ đại_ khí hỉ_ lộ nạt phản_ trước
lén>nén: lút nhìn_ chụp_ đánh_ vào ra đi lấy trốn mẹ bố đọc nghe ăn uống theo bỏ sau xem đem trông liếc ngó hôn mang lén_ bắn_ quay_ trộm_ hái_ nói_ len_ bán_ cách_ thầm_ kẻ_ gặp hút chuyện
lảy>nảy/lẩy: kiều cò bẩy bắp hạt cành lảy_
rai>dai/dài: lai_
rư>dư: ư
chóc>tróc/chốc: chim_ chết_ đau_ lở_ chóc_ giết_ đứng_ ngóc ngồi_ độn_ ^_
lán>láng: trại dựng_ túp_ cái_ nhà_ trong_ căn_ chiếc_ hầm_ lợp_ dưới_ ra_ ở_ về_ vào_ nhân_ các_ lều_ bè_ nhỏ của
sừn>sừng/sần: sựt sật sừn_
chun>chung: dây_ co_ mũi chun_ sợi_ giãn rão chủn buộc vòng_ thun_ quần_ cạp_ váy_ lại đai_ đứt_ ngắn_
chốn>chống/trốn: nơi_ này cũ quê thị ấy đông bình thiêng đô công quan hương về tiên nương an thanh dung mọi_ một_ khắp_ cửa_ riêng yên đến_ có_ vào_ được_ kiếm_ tìm_ thăm_ lao ăn_ nào đình phòng bốn_ chốn_ ^_ tránh_ không_
chồn>chồng/trồng: con_ cầy_ chân bồn_ đèn cáo_ bắt_ da_ bẫy_ đàn_ hương mướp phê mỏi_ gối lông hang_ nuôi_ loài_ thịt_ cà_ loại_
ôn>ông: hòa tập bài thi lại luyện dịch đới độ tồn con khét lắm vật hàn_ nhiệt nhu châu vùng_ ác_ hậu_ đồ_ ấm_ cố tri kỳ_ học_ đang_ tân_ chuyện_ ôn_ miền_ khí_ hoà cũ rừng_ ^_
on>ong/ơn: off top on_ hands line turn_ add one by sale
tặn>tặng: tằn_ tiện
cổn>cổng/cồn: nước_
cộn>cộng/cuộn:
đoàng>đoàn: đoàng_ tiếng_ súng_ nổ_ đùng_
nhãng>nhãn: xao_ lơ_ sao_ đi_ quên_
trót>tróc: lọt dại lỡ đã_ cho_ yêu hứa mua nhận nói làm thương vay gây sinh trót_ quá tin mang ăn tay mà thì bán dính chót nghe hẹn
bót>bóc/bớt: đánh_ cảnh đồn_ giày thuốc cao_ lính_ giam_ gác_ bàn_ răng
rát>rác/rạt: đau_ họng cổ nóng_ da bỏng_ bụng_ cay_ lưỡi mặt khàn_ nắng ran_ mắt ngứa_ xót_ sưng_ hơi_ thấy_ bị_ rát_ gây_ lửa quá tai khô_ tay bàn gió_ nhát_ rất_ nói_ ^_ rạt như gào_ đuổi_ hoặc_
cỗ>cổ: mâm_ ăn_ máy bài làm_ đám_ xe quan_ ngựa trên_ bày_ nấu_ dự_ áo bàn trung lòng đầy tết xa cưới giỗ chạp chay mặn phá_ trong_ một_ của_ đặt_ lên_ cúng bưng_ dọn_ thịt_ món_ các_ bữa_ phần_ những_ ^_ pháo hai_ ba_ xong_ mấy_ bị_ và_ ngày to nhà ván
chão>chảo: dây_ thừng_ bện_ đứt_ sợi_ cuộn_ to kéo_
rũ>rủ: ủ_ héo_ rượi bỏ bụi sạch áo xuống cờ_ cành_ tóc_ lá_ mệt_ chết cười_ bệnh_ vàng_ thân_ tù_ rũ_ đầu hết cánh khăn chăn chiếu nước nợ cây_ ngồi_ mềm_ khô_ cụp_ gục_ đói_ gà_ ốm_ ra tung mình thảm buồn_ rồi đứng_ nằm_ mạ_ quyến_ ^_ tuột non_ là hẳn dần
nhản>nhãn: nhan_
rả>rã/rạ: rích ra_ rôm_ rỉ oi_ cỏ_ cửa_ kêu_
lải>lãi/lại: nhải lải_
=việt>việc/viết: nam minh kiều cổ vị ngữ hóa gian trì yên bắc quất trung hưng hùng ở_ của_ tiếng_ nước_ người_ nghĩa_ luật_ có_ xã_ dân_ sản_ quyền_ pháp_ âu_ lạc_ hán_ đại_ bách_ hàng_ món_ gốc_ gạo_ siêu_ ưu_ trong_ phụ_ đàn_ văn_ nữ_ khách_ cộng_ chữ_ từ_ và_ thuần_ hồn_ nhà_ phim_ nhạc_ áo_ ^_
=quang>quan: học cảnh đãng gánh quác mây chiêu phổ trung dầu hợp bụi lưu vinh minh đông năng cực hóa hình sai tuyến thông trần ninh ngãi gồm treo vinh_ phản_ huỳnh_ đôi_ trời_ đĩa_ hào_ phong_ điện_ ánh_ nhật_ cáp_ x_ dạ_ tuyên_ thiên_ thấu_ quang_ ^_ hệ_ cụ_ bệnh_ dây_ cái_ chiết_ mạ_ lân_ khắc_ nón_ và_ chụp_ gánh_ tráng_ sáng phát_ dọn_ cản_ hồ_ bàng_ thắt_ đăng_ đầu_ cỏ
dâng>dân: lên cao lễ thứ tấu nói nỗi hương phẩm cuộc nước đầy lưng biếu trào hiến cúng hoa trà vua tiến trọn tràn mình đang_ triều_ biển_ hờn_ sóng_ chợt_ kính_ lũ_ ^_ mực_ tự_ hóa_ nước_ dâng_ sông_ thủy_
quác>quát: quang_ quàng_ gà_ kêu_ quác_ mồm miệng mắt toác
dan>gian/dang: díu tay thẩn_ ra_
văng>văn/vắng: ra mạnh vẳng đi mạng chạt nẩy hết tục tê vào lên xa trúng tung vãi khỏi tứ xuống miểng té cho_ ngắn_ vẫn_ đá_ cắm_ bóng_ ốc_ làm_ xăng_ bị_ bắn_ dầu_ mỡ_ rơi_ nước_ bay_ hất_ xô_ lửa_ mảnh_ nói_ gà_ nó_ và_ ^_
kin>kinh/kín: kít lên_
nập>lập/nạp: tấp_
sảng>sản/sáng: mê_ sang_ nói_ hào_ cười_ thần_ hoảng_ khoái khoát rượu_ ảo cả
thôn>thông: nông_ ở_ các_ cấp_ nơi_ một_ ruộng_ cô_ trưởng số bốn_ trong_ với_ xóm hương_ ^_ đầu_ cuối_ quanh_ từng_ mỗi_ mấy_ hai_ ba_ của_ ngoài_ về_ khắp_ làng_ cả_ đội_ việt quê ngày nữ có và bản tính nước dã hạ ấp trang bên em tôi mình xã này nhà sơn_ đường_ đến_ ra_ vào_ liên_ bà_ người_ chợ_ nói thời là _$ niệm_
niên>liên/nên: thanh_ thiếu thành_ thâm_ thập_ quá_ thường_ thiên_ định_ kinh_ lưu_ tất_ đồng_ trung_ lão_ vị_ cao_ thất_ tân_ chu_ tuế_ hậu_ bách_ đinh_ học khóa lịch vụ hạn giám đại kỷ vạn_ vĩnh_ nguyên_ biên_ vong_ bán_ hiệu biểu ấu_
rưới>dưới/tưới: xăng nước lên dầu mỡ mật đều mắm cơm sốt rách_ chan_ ít_ phần thêm giấm
tổn>tổng: thương thất hại sức nặng danh thọ hao giảm phế phí bị_ làm_ gây_ thương_ đã_ suy_ hao_ phí_ những_ sự_ ở về ^_
xắc>sắc/xác: cốt tay túi_ xúc_ mang_
đán>đáng/dán: nguyên_ tết_
bang>ban: liên_ tiểu_ các_ tây_ hữu_ lân_ ngoại_ hội_ hệ_ mỗi_ từng_ nhiều_ những_ hiến_ đốc_ bang_ xô đông nga giao tá trưởng của_ cái_ một_ chang_
áng>án/ánh: đồng_ một_ ^_ ang_ những_ văn mây chừng thơ hướng phồn còn
phảng>phản/phẳng: phất
rao>giao/dao: tiếng_ bán rêu_ hàng lời_ giảng tên báo lên kéo vặt to mời_ người_ chợ
tri>chi/trị: thức giác kỉ ân âm ngộ thiên hô phủ huyện châu đạo phương tôn vô khách túc hành cử_ cố_ tương_ tiên_ thông_ lương_ thống_ thọ_ bất_ chân_ nhận_ vị_ an_ vô_ hay_ quan_ minh_ ^_ được khả_ trí_ cáo_ lâm_ cựu_ nông_ điền luận thù
tụt>tục/tuột: xuống lại dốc dép nõ ra từ đầu cổ huyết hậu hạng quần khỏi vào dần mất cảm giá áp cân mạnh bị_ quần_ đã_ đang_ rơi_ trụt_ tuột_ giá_ áp_ sẽ_ dễ_ đi_ độ_ kính_ ^_ giảm
kẽ>kẻ: cặn_ qua_ xen_ kín_ vào_ trong_ các_ từng_ khe_ nằm_ những_ mọi_ nách bám_ hở lá răng đá vách móng tay chân ngón ván gạch nứt tóc bẹ nhỏ giữa ở_ một_ hai sự
tròng>trồng/tròn: vào_ lòng_ hai_ cái_ trành đen mắt trắng dây vào kính lọng thòng_ niệt qua đỏ ngoài_ gọng_ tròng_ thuyền_ đeo_ ghẹo lưng_ mang_ khỏi_ mấy_ đôi_ lộn_ đầy_ tráo_
xở>sở/xử: xoay_ trở_ xắng tìm_ ^_ ra
giây>dây: phút lát phút_ trong_ một_ từng_ những_ #_ vài_ mấy_ mỗi_ hai_ ba_ bốn_ năm_ sáu_ bảy_ tám_ chín_ mươi_ mười_ lăm_ tích_ nửa_ ít_ đồng đầu cuối đo_ các_ nữa là_ chục_ trước sau ^_ quá_ của_ bằng_
rây>dây: bột rùng_ lây_ rồi lọc qua cái_ mịn đường cho
phụt>phục/vụt: ra lên khói tắt thẳng bốc lửa nước_ đèn_ thổi_ tắt_ lửa_ khí_ máu_ hơi_ phùn_ xe_ phụt_
giáng>dáng/giảng: trời_ nga_ tiên_ dấu_ linh_ nốt_ thánh_ sinh thế mạnh cho hạ trần hoạ xuống đòn trả phúc cấp chức chỉ hương bị_ chúa_ ^_ một nên_ thăng_
giạng>dạng: háng rộng hai chân đi_ ra
rạng>dạng: rỡ sáng vàng ngời ngàn lên ngày cả đông soi danh cười_ mai_ trời_ sắp_ ràng_ mặt_ gần_ vừa_ ^_ ngoài_ hơi_
dạn>dạng/rạn: dày_ mạnh_ bạo_ chim_ rất_ dầy_ mặt dĩ người mưa dày làm đầu gió chọn nói đòn
làn>làng: sóng điệu gió đường da khói nước mi đạn giọng môi hơi hương sương xe tóc mây theo_ có_ những_ một_ các_ xách_ qua_ hai_ ba_ bốn_ phân_ chuyển_ đúng_ cái_ ^_ trên_ điệu_ thảm
chách>trách: lách_ chim_ chanh_
nặn>nặng: đất_ tượng bằng tò trứng hình óc thành họ đồ nhọt sữa ra chuyện lọ mụn bánh viên bột than tròn tay hầu_ nhào_ được_ bóp_ bày_ và_ ^_ từng cho con thần_ chơi_
xuy>suy:
gianh>danh/tranh: mái_ giọt_ cỏ_ sông_ nhà_ lợp_ tấm_ phên_
trun>trung/chun:
triến>chiến:
ranh>danh/gianh: giới mãnh ma con nực tinh_ trẻ_ đường_ rõ_ rắp_ phân_ giáp_ tre hàng_ mấy_ thằng_ đồ_ lũ_ khôn_ nhãi_ oắt_ đất vườn thửa rẫy lắm giữa có_ chỉ_ và_ đã những dọc_ sát_ theo_ làm_ trồng_ cắm_ mốc_ chơi_
sấu>xấu: cá_ mai_ quả_ cây_ trái_ nước_ canh_ ô_ da_ dầm ngâm hột_ chua non chín xanh om_ dầm_ hái_ mùa_ nấu_
quảng>quản: cáo canh bá trị trường đại nam ngãi bình ninh châu đông tây phương_ thức_ biển_ khoảng_ hát_ mì_ khoan_ ngô lan tường sâu_ ^_ của_
tã>tả: lót tầm_ thay_ quá_ may_ giấy bỉm_ đẫm quấn_ mặc_ cho_ tấm_ rách_ thấm được vải em trẻ ^_
cữ>cử: ở_ kiêng_ vào_ tháng bà_ đẻ gái_ rét này một_ đúng_ mấy_ mỗi_ đầy_ ngày_ làm_ hai_ ba_ sữa ăn ra_ hết_ trong_ bú thuốc ^_ từng_
tột>tộc/tốt: cùng bậc độ đỉnh mức_ cao đớn_ sướng_ đến_
mông>môn: mênh_ lung muội má sấn kì_ mốc cổ nở_ bàn_ cặp_ cái_ nâng_ thịt_ vòng_ bờ_ đánh_ vỗ_ tiêm_ heo lợn gà bò xệ dân_ nội_ tộc vào_ và ^_ ngoáy_ của biển sát hay_ chổng_ đặt_ cù_ quạnh
tót>tóc/tốt: ngồi_ bò_ sỗ lên đi một vời vào bay_ nhảy_ phi_ chạy_ chui_ cặp
liệm>niệm: khâm_ vải_ thi tẩn nhập khăn_
vãi>vải/vãn: rơi_ gạo_ vung_ vương_ đổ_ bà_ cười_ ra khắp tung hạt mạ đái trấu sợ_ gieo_ sãi_ lúa vãi_ văng_ thóc phân đều bắn_ xuống lộc nước ^_ đang_ cơm bỏ_ ỉa_ công_ sư_ phải_ như_ cát chài
toáng>toán: lên hét_ khóc_ cả ầm_ la_ kêu_ nói_
lay>nay: lung_ chuyển động lắt láy cành nhay phay gọi dậy đánh_ gió_ lay_ nhẹ mạnh vai khẽ_ cây lắc_ ^_ làm_ gốc rễ lá bị_ cái tôi ơn bởi lên_ cọc thân măng_
ri>di/rỉ: rỉ rầm_ ca_ xê_ rằn_ cu_ rí như_ ri_ thế_ gà_ cà_ bi_ chu_ dăm
lét>nét/lót: leo_ lấm_ thọc_ len_ chua_ xanh_ lét_ nhìn mắt liếc_
hác>hát/khác: hốc_
giầu>giàu/dầu: quả_ miếng_
nệ>lệ/nể: câu_ khệ_ nho_ chẳng_ be hình cổ hai_ theo khệ
trấp>chấp/tráp: dịch_ dưỡng_ nhũ_
chỉn>chỉnh: chu chỉn_
dời>rời/đời: chuyển_ đổi_ di_ đi chỗ đến về điểm hẳn sang ra nhà đô mộ lánh_ ngày giờ không_ xê_ chân ^_ lòng toàn dám_ đã_ lại dân_ vần_ vật_ trồng quyền_ ở cây gốc bụi bầu chậu
min>minh: max #_ mức_ giá_ size_ max_
thằn>thằng: lằn
xút>sút/xúc: loãng ăn_ da dung_ vảy đặc bị_ kiềm
chận>chặn/trận:
phạc>phạt: phờ_
lỉnh>lĩnh/lạnh: láu_ lém_ lỉnh_ kỉnh đi_
gọng>gọn: kìm vó kính chỏng_ ô xe khung_ gãy_ cái_ đen vàng bạc tím_ cỏ_ hai_ cầm_ chiếc_ ^_
cun>cung/cùn: con_ cút cun_
xun>xung: xoe
cáng>cán/càng: đáng khiêng_ thương chiếc_ võng_ nằm_ lên_ cáng_ trên_ cứu tất bằng_ cái_
giục>dục: thúc_ xúi_ giã toáy trống_ giục_ hối_ đã_ mẹ_ bố_ cứ_ bị_ bà_ ông_ làm đi ăn con tôi người nó mua bóng liên nàng anh em cả nhau mãi chồng vợ ^_ gáy_ cơn
rục>dục/rụng: chín_ rịch xương rục_ mềm_ tù_ nhừ_ nhũn_ nấu_ hầm_ thật_ cho_ hẳn quá
ngông>ngôn/ngỗng: nghênh cuồng chơi_ nói_ tính_ thói_ lối_ vẻ_ rất_ ^_
mót>móc/một: bòn_ đái lúa khoai ỉa đi_ ngô sắn cà hái_ lượm_ nhặt_ phân
đản>đảng/đảm: quái_ phật_ hoang_ khánh_ bạch_
đãng>đảng: thoáng_ quang_ lãng_ du_ phóng_ lơ_ dâm_ khoáng_ trí hoang_
tồng>tồn: ngồng tộc tồng_
bứt>bức: tay_ rứt phá lên ra bỏ lá lông tóc cỏ trái hoa rau lìa khỏi dây cành quả một từng đã_ ngắt_ bứt_ tốc ^_
dăng>răng/giăng: dung_ dăng_
răn>răng: đe dạy cấm lời_ điều_ khuyên_ rắn giáo_ câu_ tự_ mình mười_ con người đời dạy_ ngăn_ ^_
lỏn>lỏng: gọn_ xà_ thon_ chỏng_ cười_ trọi_ lẻn lỏn_ quần_
trê>chê: cá_ trắng lai vàng phi đen kho nướng chiên con_
hắng>hắn: đằng_ húng_ tằng_ giọng dặng_
ruy>duy: băng
rựa>dựa: dao_ đực cái_ cây_ con_ rìu_ vác_ cầm_ mài_ lưỡi_ cán_ và_ hoặc_ bằng_ chặt phát dùng_
xửa>sửa: xưa xa_
thẫm>thẩm: đỏ_ nâu_ xanh_ tím_ xám_ lam_ màu_ vàng_ đen_ sẫm_ hồng_
sưa>xưa/sửa: say_ gỗ_ hoa_ cây_ thưa_ răng_ lược_ trồng_ đỏ trắng
rám>giám/dám: da_ nắng trái má_ cháy_ vàng_ bị_ quả_ vỏ_
ang>an: áng đựng cái_ nước
són>sóng: đái_ ra cho
ngộc>ngột/ngọc: nghệch lộc_
gót>góc/gói: nối_ cao_ nhón_ theo_ chân giày giầy sen son quay_ gót_ nhẵn_ nứt_ vẹt_ kiễng_ sau_ liếm_ trở_ trướng lui_ ^_ nhọn_ dưới_ đóng_ bén_ cắn_ dời_ dạo_ rảo_ đá_ nhìn theo
rứt>dứt: bứt_ ruột lông tóc ray_ day_ rứt_ ^_ khó cắn_ rấm_ như_ và_ cấu_ từng giậu
dức>dứt/nhức:
giương>dương/gương: to mắt cung lên ra nỏ vây súng cao ô cờ buồm oai tay mắt_ ^_
rương>dương/gương: hòm_ khoá đồ gỗ cái_ chiếc_ trong_ mở_ bỏ_ vàng châu_ nắp_ vào_ đựng
thắn>thắng: thẳng_ mằn
nương>lương: tựa nhẹ rẫy nhờ mình vào mai dâu ở ngô sắn ruộng_ lúa_ trên_ nơi_ chốn_ lên_ làm_ tay cô_ để_ nương_ các_ chút_ bản chè theo náu đồi_ đốt_ phát_ ^_ sức canh_ ái_ công_ đào_ hồng_
tướn>tướng:
khin>khinh: khít
giạ>dạ: lúa một_ chục_ mấy_ vài_ mươi_ trăm_ #_
hỏn>hỏng: đỏ_ hon_
son>song: sơn_ phấn bôi tô_ chồng_ vàng_ môi sắt thếp trẻ đỏ điểm bóng lì nước_ gót_ quét_ hộp_ thỏi_ vợ_ son_ thoa_ đánh_ mài_ lòng_ má_ như_ ^_ lên lầu_ mâm_ nét_ màu_ hòn_ của_
tiễu>tiểu: phỉ trừ tuần_
lảnh>lãnh/lạnh: lót lanh_ lói
lợ>nợ: nước_ thớ_ ngọt_ lờ_ vùng_ đầm_ mặn_ hơi_ ven lợ_ cá_ tôm_
át>ác/ạt: lấn_ ướt_ con_ bị_ làm_ nói_ hát_ đi cả hẳn chủ chế mùi tiếng mất hết gió vị mức_ cho_ sẽ_ sóng_ át_
tàng>tàn: bảo_ tiềm_ kho_ ngang_ tàng_ trữ văn hình ca hoang_ đại_ ẩn_ thư địa_ ba_ quỷ xe_ cây lá me phượng khí_ tập_ di viện_ ^_
băn>băng/bắn: khoăn
dơi>rơi: phân_ con_ cánh_ dơi_ hang_ bắt_ đàn_ loài_ ^_ và
chùng>trùng/chung: xuống chình thấp quá_ hơi_ dây_ bị_ đứng_ lại quần_ lưới_ mặt_ da_ mà_ ăn_ ^_ kéo_ thả_ để_
trăn>chăn/trăng: trở con_ da_ mỡ_ rắn_ hạt_ gấm quấn trối nuốt trăn_ nuôi_ ^_
chầm>trầm/chằm: chậm bập chập vập bặp ôm_ chầm_ lấy
bôn>bông/bốn: sê ba tẩu chen_ hành tập đào ^_
xúng>súng: xính
sún>súng: răng_ bị_ mẹ_ cơm ra hai
dận>giận: chân ga gót lên đạp_ bàn_ ^_
rận>giận: mén con_ bọ_ chấy_ rệp_ bắt_ có_ đầy_ ^_
khuông>khuôn: nhạc phò_ viện ^_
bắng>bắn: nhắng
nộn>lộn: phì_
lộng>lộn: lẫy quyền óc gió ngôn thần hành lồng_ trào_ đẹp_ khơi_ nghề_ tung_ ca_ cuồng_ biển_ lộng_ gió_ thổi_ lắm
lặn>lặng: lành_ trời_ bơi_ thợ_ ngụp xuống lội dưới giỏi sâu đồ_ biển mình_ hụp_ mọc nắng_ trăng_ sắp_ vừa_ đã_ mới_ đang_ chim_ vịt_ san tàu_ rất_ lâu ra mất bắt lên hẳn ^_ ác hay_ ở
lạn>nạn/loạn: xán_
nạng>nạn/nặng: khạng_ chống_ đôi_ cây_ gỗ sắt cái_ đi_ bằng_
khẳn>khẳng: thối_ mùi_
trạm>chạm: kiểm gác thu giao cứu y cho trưởng biến phẫu điều tiền_ một_ các_ ^_ xăng bơm dừng xe khí_ quan phát xử trung phu_ vũ nghỉ điện đến_ tới_ từ_ ở_ qua_ mỗi_ từng_ nhà_ lính_ viên_ radio viễn thủy tưới cân kế hoặc_
thõa>thỏa: đĩ_
tun>tung: hủn hút ngắn_ sâu_
sâm>xâm: nhân_ hải_ đảng_ cây_ nước_ rượu_ củ_ trà_ gà_ hồng_ uống_ vườn_ trồng_ sẩm ngọc ngọt đất cau bố dây mật núi hàn banh bán_ mua_ ít_ bột_ lá_ với_ bằng_ tam_ sa_ huyền_ tiềm ^_ hầm_
ót>óc/ớt: sau_ gáy_ cái_
mõ>mỏ: tiếng_ gõ_ trâu thằng_ cái_ chuông_ ^_ mượn_
dút>rút/đút: dát
rúc>rút: chui_ cười_ trong vào dưới rích xuống lên còi_ tàu_ đầu mỏ rúc_ vịt_ lợn_ bé_ chó_ nằm_ liên bờ
niệt>liệt: dây_ tròng_
ru>du: êm_ lời_ hát_ mẹ_ tiếng_ bà_ à_ bài_ ru_ con lô cháu em ngủ hời rú trên nghe nói bé mình đưa_ ầu_ phong_ nhẹ ^_
loạng>loạn: quạng choạng loạng_
mẩu>mẫu: nhỏ chuyện sắt thịt tin bút thuốc da rời vụn chì từng_ một_ những_ gỗ giấy vải bánh than đất củ rễ hai_ mấy_ vài_ mỗi_ xà đầu_ trong xước_ ^_
lủ>lũ: khủ
sun>sung/xun: con_
cún>cúng: chú_ con bé_ em_ cưng cún_ chó_ nuôi_
nính>lính/nín: núng_
thót>thóc/thốt: thánh_ ỏn_ giật_ lại dần bụng tim đáy_ chua_ thon_ đít_ lên mình
xơn>sơn: xớt xơn_
nhàn>nhàng: thanh_ an_ nông_ rỗi nhã nhạt hạ tản đàm cư thân việc_ cảnh_ vui_ rất_ ^_ khá_ công_ hơn lắm cuộc_ sống_ lúc_
rảng>giảng/rãnh: rổn_ sang_
xổ>sổ: nhảy_ vé_ giải_ trúng_ số vào ra tóc giun lồng tung thuốc_ bị_ xì_ ^_ cả
hùn>hùng: tiền sức lại hạp vốn mua nhau chung
hông>hôn/không: bên_ xương_ hai_ vòng_ thuyền xôi phình nhà chợ xe tàu ngang đến_ vào_ nồi_ cạnh_ sườn_ chống_ mông_ eo_ đau_ sau_ to nở ^_ từ_
cang>can/càng: xuân_
vầng>vần/vâng: trăng sáng trán đông dương thái hồng hào
neo>leo: mỏ_ đơn đậu bấn thuyền_ nhà_ bỏ_ nhổ_ thả_ gieo_ tàu người dây_ cái_ giữ chặt vào lại bằng_ cọc cố ^_ ở bám rễ_
cộc>cột/cọc: lộc_ quần_ đuôi lốc cằn áo_ tay chó_ lời_ nói_ hỏi_ cành_ đầu cộc_
vắn>vắng: vuông_ tin_ nêu_ tắt dài truyện_ giấy_ đoản_ ^_ cách_ nói_
thắc>thắt/thác: mắc
trụt>trục/tụt: xuống từ khỏi bé_ tuồn_
hỗ>hổ/hộ: trợ tương_
rết>giết/rét: chân_ con_ rắn_ cắn bắt_ ngâm_ ^_
phứt>phức/dứt: đi bỏ_ ngay_ làm_ phứt_
soạng>soạn: sờ_
tĩn>tĩnh/tín: rượu mắm_ một_ cái_
khán>kháng: giả đài lễ phòng thính_ khán_
dào>rào/đào: dồi_ ôi_ dạt dào_ sức yêu_ càng_ hứng_
rò>dò/giò: rỉ lỗ_ bị_ chỗ_ điện nước khí rò_ phong_ lan
nò>lò/nọ: đặt_
giâu>dâu/râu: gia
gang>gan: tay thép tấc luyện_ bằng_ một_ nồi_ chảo_ ấm_ đúc sắt_ vài_ hai_ ba_ mấy_ lò_ mỏ_ nấu_ chảy_ #_ nửa_ và đổ_ mồm ^_ lấy_ lên rưỡi chừng_
ươn>ương/ướt: cá_ hèn ướt người mình lười_ bị_ thịt_ tôm_ trẻ_ mực_ hơi_
truột>chuột:
xàng>sàng/sáng: xê
mãng>mãn/mảng: cầu xà chỉnh mũ_ trái_
háng>hán/hàng: giạng_ dạng_ dang_ hai_ đùi_ bẹn_ khớp_ đau_ rạng_ và_
nôi>lôi/nồi/nội: cái_ chiếc_ nằm_ trong_ từ_ là_ đưa_ treo_ của tre thôi_ vào_ trên_ nắng_ ^_
lốt>nốt/lót: đội_ lá_ thay_ chả_ cuốn_ bò_ rắn hằn_ mang_ đổi_ gói_ người cái_
nốc>nốt/lốc: ao rượu bia cạn hết một hạ_ uống_ cả mấy
giẹp>dẹp/dẹt:
sạ>xạ: lúa ruộng_ gieo_ cấy_ khô_ hàng ^_ dày thưa lan tay máy
=trâm>châm: cài_ bầu cây_ trái_ quả_ giắt_ anh mốc cái_ ngọc vàng rừng hoa_ gãy
bựt>bực:
nái>lái: lợn_ heo_ bò_ trâu_ sề đẻ sắp động chó_ dê_ thỏ_ nuôi_ con_ lứa ^_
đằn>đằng:
riệt>diệt/riết: giữ_ ở_
tróng>chóng/trong:
mả>mã: mồ_ chạp cải_ bốc_ tổ cụ của tảo_ xây_ bia_ ngôi_ cất_ đào_ đắp_ ^_ quật_ yên_ cửa_ động_ giẫy_ chạy_ để_ rất_
dật>giật/dập: ẩn_ dư_ dâm_ dờ đỗ_
rật>giật/rất: rần_ rậm_ rật_
xoát>soát:
ốt>ốc/ớt: ki_
han>hang: hỏi_ gỉ rỉ bị_ ^_
deo>gieo/đeo: dăn_
reo>gieo: hò lên vang vui mừng tiếng_ hò_ trẻ_ chuông_ reo_ thông_ điện_ thoại_ sẽ_ cứ_ ca_ gió_ nước_ biểu dậy ^_ đang_
ngưởng>ngưỡng: ngất_
mòng>mòn/mồng: két ruồi_ mơ_ con_ mọng ^_
nhụt>nhục: chí làm_ nhuệ tinh
đẵng>đẳng: đằng_
xướng>sướng: đề_ hợp_ khởi_ ra tên danh hoạ âm ca_ hát_ ^_ phu_ tiếng_ phụ chủ_
đin>đinh:
nang>lang/nan: nở_ nể_ cẩm_ âm_ mo_ u_ mực viên_ nang_ tóc trứng tử_ bào_ hạ_ phế_ của ấu
giối>dối/rối/giới:
nọc>lọc: tuyệt_ tuyến_ độc rắn ong cắm_ cây_ tiêu_ heo_ lợn_ đóng_ cái_ trụ_ nọc_ trầu có_ chứa_ ^_ nạng nòng_ nanh_ chạm_ bốc_ tiêu chọn_ làm_ sống khô
mịnh>mịn/mệnh:
hỗng>hổng/hỗn:
hổn>hỗn: hển
chủn>chủng: chun_ ngắn_
cháng>chán/tráng: láng_
nhẵng>nhẵn/nhãng: nhũng_ nhằng_ lẵng_ nhẵng_
nhẳn>nhẵn:
tru>chu: trơn_ tréo chó_ sói_ lên hú_ di diệt ầm nó_
vổ>vỗ:
cuộng>cuộn/cọng: rau cỏ hành lá rơm sen
cỏi>cõi: cứng_ kém_ còm_
thăn>thăng: lợn bò heo thịt_ miếng_ nội
nhở>nhỡ: nham_ nhắc_ nhăn_
hun>hung/hôn: hút đúc khói chuột nóng trấu sạm lửa ^_ muỗi lại_ cong_
ngắc>ngắt: cứng_ ngúc_ ngứ ngoải lại ngắc_
thốc>thốt/thóc: tháo vào nôn_ gió_ mửa_ thông_ chạy_ bế_ lên thẳng_
đung>đun: đưa
nắc>lắc: nẻ nắc_ cười_
đềnh>đền: đoàng ềnh_ đàng
loạc>loạt/loại: choạc
nùng>lùng/nồng: não_ tày_ dân_ người_ tộc_ tiếng_
lùn>lùng: người_ chê_ chuối_ cau_ dừa_ tịt tè giống_ cây_ bị_ thân_ vàng_ bệnh_ hơi_ quá ^_ thấp_ tre_ trúc_ mít_ nấm_ dáng_ loại_ xoài_ cam_ bưởi_ ổi_ mận_ gà_ cỡ_
bễ>bể: lò thổi_ kéo_ ống_ thụt_
chơn>trơn/chân: lí thành thật
thãi>thải: thừa_
dượt>dược/duyệt/rượt: tập_
xành>sành/xanh:
rãy>dãy/rẫy:
dảy>dãy:
nin>ninh/nín: lê_
ồng>ồn: ộc
lộp>nộp/lợp: bộp cộp độp lộp_
đút>đúc: lót nút túi cho cơm tiền vật vào hối_ tay ăn cháo từng lò ^_ ngón
dẽ>dẻ/rẽ/dễ: chim_ đất_ loài_ ^_ bị_ lại xuống chặt
nường>lường/nương: nàng_
lườn>lường: thịt_ gà cá vịt ngỗng xương_ hai_ thuyền tàu hở_ ức_ ^_
trối>chối/trói: trăng lại già chết trân_ lời_ chạy_ làm_ kịp_ mệt_ đứt_ ^_
tâng>tân/tầng: công bốc bóng tâng_ ^_
chinh>trinh/chính: phục chiến phụ phu phạt trường_ viễn_ thân_ xuất_ nam_ đông_ tây_ chinh_ khắp
lồn>lồng/lòng:
oang>oan: oác oang_ nói_
chù>trù/chủ: chuột_
trắt>trắc/chắt: cắn_
tréo>chéo: khoeo kheo ngoe cẳng chân giò mảy bắt_ ngồi_ nằm_ vắt_ ghế_ hình_
trặn>chặn: tròn_
chặng>chặn/chẳng: đường nghỉ cuối đầu thứ giữa này từng_ những_ một_ mỗi_ nửa_ các_ hai_ ba_ mấy_ nhiều_ bay ^_ trên_
gở>gỡ: điềm_ nói_ quái_ mồm miệng ^_`;

  /* ---------- cụm chữ ----------
   * Hai chữ đứng cạnh nhau, viết ĐÚNG, về măng, cây giống, bán hàng, nấu ăn và chuyện thường ngày. "A B > x y" nghĩa là A x, A y, B x, B y.
   * Gõ ra một cặp nghe giống mà không phải cụm có nghĩa thì báo: "dao hàng" → "giao hàng", "khoản cách" → "khoảng cách". */
  var CAP = `bón trồng rễ con > sâu | sâu > răng khoảng rầy cuốn sắc vào | chăm > sóc bón chỉ chút nom lo học làm vườn măng tre tưới cỏ đất bẵm | vệ vi nảy > sinh | sinh > sôi vật viên | sương > sớm muối mù mai giá đêm
phơi hơi giọt hứng dầm tắm > sương | hầm ninh khúc miếng cục bộ gãy hóc rút lóc cột canh nấu > xương | xương > heo bò gà sườn ống hầm cá rồng khớp cốt lợn | xử > lý phạt trí tử ép
xét ứng cư khó phán phân đối > xử | sử > dụng sách | lịch tiểu tiền > sử | xuất > xứ khẩu bán hiện hàng kho phát thân hành viện huyết ngoại trình tinh vườn sắc | sản đề đột trích chiết truy đồng sơ > xuất
năng hiệu lãi công áp tần xác > suất | sơ > suất | suất > ăn cơm học vốn chiếu | bổ > sung | sung > túc sướng mãn | xung > quanh đột phong khắc | sắp > xếp đặt xong | đun luộc dầu tới canh đang nước lửa > sôi
sôi > lại kỹ sùng bùng lên khoảng nhẹ | xôi > gấc nếp lạc vò đậu đỗ gà ngũ mặn | xả > nước kỹ sạch lũ thải stress | sả > ớt băm đập gừng tươi cây chanh | củ cây gừng nhánh tép nắm ớt > sả
măng thịt rau món gà tim lòng mì bún cơm miến phở nghêu hến mực tôm bò heo vịt ếch lươn trứng nấm bầu mướp khoai > xào
xào > thịt tỏi lòng với măng nấm xả sả lăn chín sơ qua chung nhanh mặn chay tôm bò gà heo vịt mực nấu | sào > đất ruộng vườn | một hai ba bốn vài mấy mỗi > sào | xơ > dừa mướp cứng gan
chất nhiều ít bị dai già > xơ | sơ > chế bộ sài qua đồ sinh lược khảo sót tán cứu cấp | hồ chần luộc rửa phơi ngâm xào trụng > sơ | sát > trùng mặt | chà xay cọ trầy xây > xát | xát > muối nhẹ trấu gạo
giám > sát | đất sấm > sét | đất > sét | sét > pha đánh | nhận xem > xét | xét > nghiệm tuyển duyệt xử | siêu > tốc rẻ | sức > nóng bật | hết gắng vừa ra dốc > sức | chia san suôn chim > sẻ
xẻ > rãnh dọc ra dừa rọc | mổ > xẻ | làm nấu luộc trồng ăn rửa phơi sấy đào xào bón tưới cắt ngâm khi sau mua bán dọn viết đóng chưa vừa học > xong | xong > rồi việc xuôi đâu hết | xưa > cũ giờ
xay > nhuyễn nhỏ mịn bột sinh xát thịt tiêu | máy cối đem hạt > xay | say > xe rượu mê sưa nắng sóng đắm khướt bia | chống thuốc > say | xen > canh kẽ lẫn giữa ghép | trồng đan nuôi > xen
hoa hạt củ đầm ngó mứt chè tim trà bông > sen | sen > đá hồng trắng | trà dưa tre da vẫn chồi vỏ > xanh | xanh > rì nhạt biếc dờn thẫm lơ da rờn bóng | giao tỉnh vùng > xa | xa > xôi lắm | phù > sa
sa > mạc sút lầy đà thải ngã nhân bẫy | xới > xáo | vun xăm > xới | gia > súc | súc > vật tích miệng sắc | xúc > đất xích động tiến phạm tác giác cát tép cơm phân | tiếp cảm máy múc > xúc
xịt > thuốc nước phân khoáng đều phòng côn hoa ớt | phun bình chai vòi bơm > xịt | xắt > lát nhỏ sợi miếng mỏng khúc hạt khoanh xéo vụn | thái cắt băm bào > xắt | sắt > thép mỹ non vụn son tây
chất lưới gỉ rỉ cọc cổng khung thanh dây bằng cột lồng kẽm nhôm > sắt | bán giá mua khách hàng đơn > sỉ | sỉ > lẻ toàn | xỉ > than vả | xấp > xỉ
xếp > hàng chồng lớp gọn đều chung thành đặt hạng loại chỗ thẳng ngay khít cạnh nằm | bốc chất gấp thu > xếp | măng vịt gà bún > xáo | xáo > măng vịt trộn lộn động xới | sầu > não | xâm > lấn
nhân hồng cây củ rễ rượu đẳng bổ > sâm | săn > bắt đón | xoay > vòng trở xở | sót > lại | còn sống bỏ sai thiếu > sót | đau thương chua > xót | xót > xa ruột thương | suýt > nữa chút | xán > lạn
bữa > trưa tiệc | bỗng > nhiên dưng chốc | lãng > mạn | chỉn > chu | trau > chuốt | trơn > tru | trưng > bày | giòn > rụm rụi | giãi > bày | sẵn > sàng hàng | sủi > bọt | sưởi > nắng | sâu > sắc | đặc màu > sắc
cây gốc bụi măng lá giống trồng rừng thân cọc chẻ lũy rặng khóm mắt đốt lóng cành ngọn cật gậy nhà sàn giàn đũa than rễ hom vụ bán mua nghề nan ống ngâm chặt chăm loại mo bẹ khúc vườn > tre
tre > tứ trúc nứa bát lấy tàu gai ngà đằng già non xanh giống luồng mạnh điền lục làng xiêm khô tươi rừng đan
trồng > cây tre măng trọt được rau xen thuần dày thưa mới lại ở tại theo hom rừng lúa hoa giống cỏ khoảng dặm cà tiêu điều sầu bưởi mít chuối dứa mía khoai ngô đậu bắp nấm sen gần sâu hố thẳng cách đúng thử vào
cách đất vườn hố độ vùng vụ bắt cây chậu tự việc nghề kỹ nên muốn > trồng | chất > chồng | trái > vụ dừa mít chín vải | trăm > năm phần ngàn nghìn triệu gốc ký kg đồng đường người bề tuổi họ hộ
một hai ba bốn năm sáu bảy tám chín mấy vài hàng > trăm | trà > xanh sen đá sữa bí đạo hoa thảo lài | uống ấm bình chén tách pha hãm hái đồi > trà | chà > xát rửa là sạch nhẹ mạnh muối
trả > lời tiền hàng lại góp trước sau đủ hết nợ công giá phí lãi | đổi hoàn trao chi phải > trả | chả > giò lụa cá quế ram cuốn bò trứng nem mực | giò bún bánh ổ nem > chả
trải > nghiệm qua đều rộng dài bạt ra khắp lòng chiếu dọc thảm | chải > chuốt tóc đầu lông | bàn lược > chải | chạm > vào mặt | va đụng > chạm | trạm > bơm xá dừng xăng cân biến thu điện
chần > sơ qua nước măng sôi nhanh kỹ lại chín tái bông | đem măng > chần | trần > nhà truồng trụi gian thạch tục thế | buổi ban nắng giữa bữa nghỉ ngủ xế > trưa | trưa > nắng nay hè trật | chưa > chín hết
côn vi ký tiệt sát diệt vô > trùng | trùng > lặp nhau hợp tên dương khớp | trung > bình tâm tập du gian quốc thực bộ thu hòa ương úy niên hạ | miền tập > trung
hầm nấu nói sống xài nhìn gửi vận trộn góp cùng > chung | chung > cư quanh tay sức thủy nhau lòng vốn quy tiền | cỏ mái bức vẽ đấu cạnh chiến phân lều vách > tranh
tranh > thủ cãi giành chấp luận ảnh thêu đấu đua | chanh > dây tươi muối leo đường ớt tỏi đào sả | nước vắt trái quả cây lát múi trà ly ớt cốt > chanh | chẻ > đôi lạt măng tre củi tư dọc sợi rau nan mỏng miếng
trẻ > em con trung đẹp hóa khỏe thơ mãi | giới tuổi sức nuôi dạy bạn > trẻ | chiết > cành xuất khấu nhánh gốc tự măng | cành khấu > chiết | triết > lý học gia
chồi > non măng ngọn bên nách mới con rễ gốc xanh mầm ngủ khỏe nhánh chính phụ lá búp vượt | đâm nảy mọc bật nhiều mắt tược nhú bẻ tỉa ngắt cành ra > chồi
chứng > nhận minh chỉ cứ kiến thực tỏ khoán bệnh khống tích nghiệm | bằng giấy minh công biến triệu nhân hội kiểm luận > chứng | trứng > gà vịt cút muối chiên luộc cá sâu lộn rán bướm non ngỗng tôm
đẻ ổ quả đập lòng vỏ ấp buồng > trứng | chúng > tôi ta em mình nó | công quần dân > chúng | trúng > mùa gió thưởng thực tuyển giá tủ đích độc đậm cử vụ thầu phong | đánh bắn > trúng
chúc > mừng quý bà các anh bạn cả ngài phúc tết sức thọ | kính xin lời cầu thiệp > chúc | trúc > đào quân xanh vàng lâm mây đen nhật bách | tre cây sáo rừng điền lục trồng nhà bụi khóm măng kiến > trúc
giá phòng đặc chữa điều chính quản chuyên cai dự > trị | trị > bệnh giá sâu nấm liệu ghẻ rầy mụn tận ho dứt sự rệp | chị > em gái ấy hai ba tư dâu bảy | anh các bà cô mẹ hai > chị | dòng rò mủ > chảy
chảy > tràn xiết mủ | rễ nho quả trái hoa từng nhiều mấy > chùm | chùm > rễ ngây măng hoa quả nho trái bông nhãn chìa | trùm > kín bạt mền chăn đầu khăn nylon mũ phủ lưới | phủ > trùm
chở > hàng tận khách giống cây vật phân măng đất miễn | chuyên xe phí cước tàu thuyền che > chở | trở > thành nên ngại mặt mùi giấc
truyền > thống hình thanh thông bệnh đạt tai nghề cảm đời máu miệng nhiễm thuyết kỳ | gia cổ lưu tuyên di bí thất > truyền | dây bóng > chuyền | chú > bác giải | ghi > chú | trú > mưa ngụ ẩn nắng quán
cư lưu tạm thường > trú | chương > trình sách mục hồi | chủ khai khoa khẩn phô biểu > trương | phân con sừng thịt chăn đàn nuôi chuồng trại bò > trâu | trâu > bò cày mộng chọi rừng nước gác vàng
châu > âu á phi chấu báu mỹ úc | mỹ minh hải đại trân > châu | chích > thuốc ngừa hút máu rầy điện | trích > dẫn đoạn xuất | muỗi ong rầy rệp tiêm > chích | một đôi thêm > chút
chút > xíu muối ít đường nào nữa tiêu hạt gừng tỏi ớt rượu thời tình lòng mắm vôi | chọn > lọc mặt vị hàng | nên > chọn | trọn > vẹn đời kiếp niềm | chiều > dài dọc | triều > đại cường đình tiên nguyễn lý dâng
thủy vương > triều | chăn > nuôi thả bò dắt trâu vịt dê gối ấm bông màn ga cừu gà | con > trăn | trăn > trở | chân > giò vịt dung chính | trân > trọng quý châu | gót > chân | chật > hẹp chội ních
trật > tự khớp chân bánh | chát > chúa | đắng chua vị hết bớt hơi > chát | trát > vữa tường xi vôi | chặt > tre chẽ hết ra vịt | leo > trèo
chống > úng hạn sâu nắng xói đổ đỡ nấm thấm chỉ ngập bệnh lão mối mốc rét nóng chọi đói dịch gió bão cháy ẩm mọt bụi say khát trộm sạt | phòng chèo > chống | trống > đồng trải rỗng trơn vắng choai bỏi
đất chỗ khoảng bỏ còn gà đánh tiếng hồi ô > trống | chói > chang mắt lọi lóa | nắng > chói | trói > buộc chặt gà tay chân | vài hàng một mấy hai mươi chẵn > chục
chục > cây ngàn nghìn triệu năm ký kg trứng quả trái người bụi gốc măng mét tấn | chi > tiết trả li ly cục chít viện | tri > thức ân kỷ giác huyện | duy kiên phù chủ > trì | bút thuốc > chì | trì > hoãn trệ
vị trang bố giải tâm mưu lý > trí | ý báo tạp đồng thiện > chí | trí > tuệ thức nhớ óc não tưởng | chí > khí hướng ít phèo | diệt > trừ | trừ > nấm rầy | dự tích lưu tàng > trữ
trữ > lượng đông lạnh tình hàng lâu | chữ > viết cái ký số hán nho | hỗ viện tài cứu bảo phụ tương > trợ | trợ > giúp cấp lực giá lý | chợ > búa đầu nổi trời quê đêm tết phiên lớn
đi ra ngoài họp phiên giá bán hội khu > chợ | phơi ánh trời nhiều đủ chịu tránh che hong mùa say cháy thiếu hứng đón ưa gặp vàng giữa dưới dầm > nắng
nắng > nóng to gắt ráo ấm hạn trực chiều trưa cháy tốt chói gió đẹp khoảng sớm mưa | lo > lắng | lắng > nghe đọng cặn lo | nước nắng đang còn ăn trời dầu chảo hâm bị khô hơi sốt dùng bỏng mùa cay chống > nóng
nóng > lạnh hổi ẩm bức hơn giòn nực sốt già chảy ấm quá tính rực ran ruột vừa | lóng > tre ngóng lánh trúc nứa mía | tiếng > lóng | non > nớt trẻ già | lon > bia nước gạo ton sữa | chồi đọt tre mụt rễ > non
trừ trị thuốc bị trồng loại bệnh hái nấu xào ngừa chống diệt kháng phòng sợi men bào meo canh lẩu súp cháo > nấm
nấm > bệnh rơm mốc hương mèo đối hại linh độc sò tràm kim đùi khô tươi men đen trắng mỡ trichoderma hồng phấn | lấm > tấm lem chấm láp bùn | bao được bền giữ trữ hầm luộc đợi chờ > lâu
lâu > năm dài ngày đời nay bền lắc hỏng tháng hư | màu da vỏ gỗ áo mắt củ tóc sẫm gấu đỏ ngả > nâu | nâu > đất đỏ vàng nhạt đậm sẫm đen sồng non xám tím bóng
lứa > măng đầu cây tuổi trước đôi thứ kế lợn heo gà | mỗi một hai ba từng nhiều mấy vài đôi cùng đợt > lứa | tre ống rừng phên nan lạt vách nhà bè > nứa | lên > men mầm luống liếp bờ ngôi
mọc vươn nhô trồi bốc leo bò dâng nhú treo > lên | trở > nên | đậu đỗ sữa > nành | lành > tính | ăn bụng > no | no > bụng nê đủ căng | lo > ngại âu toan xa gì liệu buồn | nỗ > lực | lối > đi sống mòn thoát
kết tiếp mối chắp ghép cầu đấu > nối | nối > tiếp dài dây lại liền nghiệp đuôi ống mạng | nồi > niêu chiên cháo gang xôi | nắp bắc đặt chiếc > nồi | nông > trại dân sản nghiệp thôn hộ cạn lâm trường cụ thuần
nhà khuyến > nông | lông > tơ măng nhỏ mịn gà vịt mi mày ngứa heo vũ chim mao mượt | vặt cạo nhổ lớp phủ đầy sạch bộ > lông | nồng > nàn độ nặc cháy hậu nhiệt ấm đậm | cay mùi thơm hương men hăng > nồng
lồng > ghép đèn lộn ngực chim gà kính tiếng bàn nuôi sắt | mãnh trí > lực | nóng bực oi > nực | nực > cười nội nồng | bếp đun giảm vặn nhỏ ngọn nổi bật củi cháy đốt hơ to núi ánh lớn hạ giữ phòng chữa tắt > lửa
lửa > nhỏ to lớn riu vừa liu trại than cháy | một hơn gần > nửa | nửa > ký tiếng năm kg tháng ngày cân giờ đêm phần đời già chén thìa muỗng bát trái quả buổi vời số chừng tấn củ | lần gì chút hơn thêm > nữa
luống > trồng | lẩu > vịt nấm hải | nắm > vững bắt tay chắc lấy đấm giữ rõ | ngon nhiều tốt đẹp thích rẻ dễ ghê khó vui giòn ngọt thơm hay xa lâu cay đắng buồn > lắm
hoa phong cây giỏ lây giàn chậu trồng > lan | lan > tỏa rộng truyền can man tràn rừng hồ | nan > tre đan giải nứa hoa quạt | chẻ vót gian nguy > nan | làng > nghề quê xóm tre xã bản chài cổ hoa
dân ngôi cả trưởng khắp lũy > làng | cô > nàng | nàng > dâu tiên thơ hương | thịt phần giò > nạc | nạc > dăm vai thăn mông đùi lưng heo | đậu hạt liên thất rang > lạc | lạc > rang đường hậu quan đề lõng
nặng > nề khoảng trung nhọc | hạng > nặng | yên im thầm phẳng > lặng | lặng > lẽ im thinh yên | san vùi che > lấp | lấp > kín lánh ló lửng | thái cắt xắt bào thành từng một vài ván chốc > lát
lát > mỏng dày sau nữa chanh gừng xéo măng gạch cắt tre ớt cà đá | dập giập tan nghiền rách hư nhàu phá say > nát | nát > bét vụn tan nhừ bấy bươm nhão | lề > đường lối mề | nặng > nề | nề > hà nếp
lô > hàng đất nhô cốt đề | từng mỗi phân theo > lô | nô > lệ đùa | nương > rẫy tựa nhờ náu dâu ngô | làm lên ruộng > nương | lương > thực tâm khô thiện duyên bổng tháng y | tiền lãnh lãi trả > lương
bán sỉ mua giá khách số tiền riêng đơn > lẻ | lẻ > tẻ loi bóng sỉ | gạo cơm bún > lứt | lứt > đen đỏ | nứt > nẻ đất vỏ mầm mắt mụt vách toác đôi | rạn > nứt | nở > rộ nang | nảy > nở | sạt xói sụt > lở
lở > đất loét mồm | nắp > nồi vung đậy hộp chai hũ hầm bình | mở đậy vặn > nắp | lắp > đặt ráp ghép bắp máy | tháo > lắp | món hễ vụ > nào | nơi > trồng | hà đồ bà cỏ > nội
nội > thành tạng địa dung thất trợ bộ ngoại quy tiết tâm | bơi > lội | nuôi > trồng con dê vịt | nạp > tiền thẻ điện | lạp > xưởng
giao > hàng tận nhanh ngay toàn miễn dịch mùa tiếp lưu thông khắp tới cây giống thừa điểm đến sỉ về liên cho đúng hẹn đủ măng | phí bàn ship chuyển > giao
dao > động cạo kéo phay sắc bén thái găm lam rựa nhọn gọt cùn | con lưỡi bằng mũi cán cầm mài > dao | bộ ra bó đứt thối cọc chùm hom tỉa hư tổn kích đâm bén mọc > rễ
rễ > tre cây non phụ chùm con cọc khỏe mới cái nhỏ yếu tơ | dễ > dàng trồng làm chăm thương chịu tính hiểu bán mua thấy nhận tiêu nấu chế nhầm dãi | rất khá cũng càng > dễ | giữ > cho lửa kín lâu vệ vị
nắm giam > giữ | dữ > dội liệu tợn dằn kiện | thú hung ác > dữ | giá > rẻ bán thể sỉ trị cả tốt lẻ gốc đỗ hợp niêm vốn cao thấp ưu đậu sống xào tiền | bảng báo đúng hạ giảm tăng trả hỏi đơn đồng xem > giá
rổ > rá | rá > vo | giá bán quá rất hàng > rẻ | rẻ > hơn tiền nhất mà quạt lắm | giẻ > lau rách | dành > cho riêng tặng dụm tiền thời | để > dành | giành > giật giải quyền chiến | tranh > giành
rành > rẽ mạch rọt nghề | ra > rễ hoa chồi mầm nhánh khỏi đời đi vào được đường nhiều | bỏ đem vớt xảy bung sinh tạo lan chảy tách đưa thải hiện mọc > ra | gia > đình vị súc cầm truyền tăng nhập hạn phả bảo
quốc chuyên phụ tham > gia | da > dẻ bò liễu cam cóc mồi | làn dưỡng sạm lột > da | rừng > núi tre xanh già phòng thông cây rậm sâu tràm đầu nguyên đặc quốc nứa luồng ngập
trong phá trồng vào núi giữ măng đi kiểm khu cây ven bìa cháy thú gỗ băng > rừng | dừng > lại tưới ngay chân hẳn xe | tạm điểm > dừng | dành > riêng | riêng > lẻ về rẽ | ra mồng > giêng | rửa > mặt ráy
dày > dặn đặc cộm cui khoảng mỏng công thịt vỏ | lớp bề vỏ độ khá quá trồng tán hơi rất > dày | giày > dép da cao vải | đôi mang > giày | hình kiểu vóc bóng tướng > dáng | dáng > vẻ người đẹp cây đi
giáng > sinh cấp | chân móng bó khoanh > giò | giò > heo lụa chả thủ hầm lan bò gà sống | thăm > dò | dò > hỏi tìm dẫm xét mìn | rò > rỉ | đám ngày cúng làm ăn bữa mâm > giỗ | giỗ > tết tổ chạp kỵ | dỗ > dành
dưới > nắng bóng | rơm gốc > rạ | dạ > dày con thưa | rải > đều phân vôi rác thóc mỏng xung quanh sỏi thuốc | giải > pháp quyết thích nhiệt khát độc trí thưởng phóng đáp cứu tán trình nén nhất nhì
đào xẻ mương khơi > rãnh | rãnh > thoát nước nhỏ sâu quanh | rảnh > rỗi tay rang | ráo > nước mồ | để vớt khô cạn > ráo | giáo > viên dục sư án dân khoa sĩ trình | nương làm vườn ruộng phát > rẫy
rẫy > cà trồng tiêu điều nương | ruồng > rẫy | sử tác công áp lợi vận tận vật hữu thông ứng tín trọng tuyển > dụng | rụng > hết cuống răng | dụng > cụ ý | dị > dạng | dạng > viên củ
rạng > rỡ sáng ngời đông danh | giấy > chứng phép tờ báo bạc gói mời bìa dán nhám vệ carton kraft | tờ bằng túi thùng bìa khăn > giấy
dây > thép leo buộc điện kẽm chuyền rừng thừng xích cột thun cương tưới dẫn chuối lạt xoắn cước | sợi cột buộc căng quấn leo nối > dây | phút > giây | giây > phút lát | thời trung thế trần nhân > gian
giun > đất quế đũa kim | phân con > giun | giặt > giũ đồ sạch quần là ủi khăn máy | giữa > vườn hai trưa các bụi mùa chừng năm tháng hố đường trời nhà khoảng những | gieo > hạt trồng giống mạ vãi | rất > dễ ít
khoảng > cách thời trống đất giữa chừng nửa vài mười hơn | tài chuyển điều bồi ngân > khoản | buôn > bán lậu làng thúng | bán đi lái con > buôn | buông > xuôi lỏng tha rèm lơi
hàng > hóa ngày năm tháng trăm chục nghìn ngàn rào xóm loại tre cây triệu giờ đầu tuần tốt mẫu nông thật giả sẵn
giao đặt nhận đơn mua bán cửa gửi khách chở trả đổi chuyển mặt nhập xuất ngân nhà xếp chốt ship > hàng | hàn > quốc xì | đang > trồng làm bán có cần tìm ở ra lên phát lớn mọc bị sống phơi
đan > lát rổ rá giỏ xen chéo len gùi thúng lưới mành sọt phên nia | liên > quan | quang > hợp đãng gánh vinh phổ | ánh phát hào nội > quang | mùn > cưa hữu bã dừa rơm tơi
đất chất nhiều bón phân lớp giàu > mùn | mùng > một hai ba năm mười tơi mền | vun > gốc đất xới trồng đắp cao vén bón | nắp đậy mở > vung | khoai > lang | tần > suất số | tầng > lớp đất trệt lầu mặt hầm
gắn > bó kết liền với mác | cố > gắng | gắng > sức gượng | thẳng > hàng | căn > cứ bệnh nhà bản hộ dặn cước | căng > thẳng tròn mọng dây bạt đầy phồng sức | dâng > cúng hiến tặng cao
người nông nhân ngư quốc cư > dân | tiến > hành bộ sĩ trình độ triển | cải tiên xúc thăng > tiến | tiếng > việt anh đồng nói kêu tăm vang ồn đồn rưỡi | nổi danh vài mấy nửa mang > tiếng | lười > biếng
liên > hệ tục kết quan lạc tiếp hoàn tưởng | đồng > nai | ngàn bạc > đồng | tin lời tiếng > đồn | đồn > đại điền thổi biên | côn > trùng đảo đồ | công > dụng việc chăm chứng | nông xóm hương > thôn
thôn > xóm quê bản dân nữ | giao rừng truyền > thông | thông > tin | uy > tín | tín > nhiệm dụng | tin > tưởng cậy tức cẩn nhắn | tính > tiền toán chất cách mạng ra | chín > đều tới kỹ mềm vàng rồi vừa tái nhừ
nấu luộc trái quả > chín | chính > hãng gốc xác thức chủ sách hiệu tông trị
đặt > hàng mua cây bầu cọc nồi vào xuống lên tên chỗ trước ngay lịch bàn câu giữa nặng điều nằm trong chậu ở vấn hố làm chân may phòng vé hom | lắp sắp bày kê dẫn > đặt
đặc > biệt sản điểm trưng trị sệt quánh tính ruột thù quyền hữu kịt khu nhiệm | dày cô đông đậm > đặc | tốc > độ lực hành ký | tăng cấp cao siêu thần hỏa > tốc | tốt > cho lắm | hàng > tốt
mặt > đất trời hàng bằng nước bàn trên dưới tiền nạ trăng cắt lá sau trước mũi ruộng gỗ đường | bề rửa khuôn trở trước chóng đủ da tiền gương vắng > mặt | mặc > dù áo quần định cả kệ nhiên đồ | ăn > mặc
mắt > tre ngủ mầm chồi ghép thường kính cá đỏ cây lưới nhìn thần | đôi con đau nháy chớp > mắt | mắc > bệnh tiền lỗi cỡ võng kẹt nợ màn mưu cạn điện cửi | thắc vướng > mắc | đất bãi xi bụi hạt pha > cát
cát > pha vàng mịn trắng sông biển | các > loại bạn món anh cháu bác vùng bước chị cụ em con tỉnh chất cách giống bài hộ nhà mẹ vị nơi thứ cây | bát > độ canh cơm đĩa phở con tô úp | bác > sĩ nông học hồ
cô chú > bác | chắc > mẩm nịch | chắt > lọc chiu nước | ít rẻ dễ > nhất | nhất > thiết trí | bật > mầm lửa đèn nắp máy quạt gốc tung dậy khóc mí chồi bếp | nổi > bật | bậc > thang thầy cha | cấp thang > bậc
cắt > lát miếng dọc dây rễ đứt | xuất nhan cảnh ngũ > sắc | sắc > màu tố nét xanh bén lẹm đẹp sảo | giải cơn chống đói thèm > khát | khát > nước vọng khao sữa | mặt > khác | chẻ buộc nhạt > lạt
lạt > mềm tre buộc giang lẽo | phát > quang | bóng râm nghỉ > mát | mát > mẻ | nhãn > mác | tắt > bếp lửa máy đèn điện hẳn thở ngóm | tóm dập vụt viết > tắt | tắc > nghẽn trách tỵ | nguyên quy bế bí > tắc
việt > nam quất gap | người tiếng hàng > việt | việc > làm trồng này nhà gì chăm bón tưới vặt học nông cần bán chọn | công làm bận kiếm thất sự > việc | thắc > mắc | vắt > kiệt nước khô ráo chanh nhẹ sữa óc sổ
mộc > nhĩ mạc châu | thợ > mộc | chọn sàng bộ máy gạn thanh > lọc | lọt > sàng lòng thỏm lưới khe tai | mọc > lên ra chồi rễ dày | mối chống > mọt | mọt > gạo gông đục
bọc > kín lại bầu đất quanh nilon giấy lót ngoài | đóng bao đùm > bọc | hớt vớt sủi nổi > bọt | bọt > biển trắng khí mép xốp bia | thời chi khí > tiết | tiết > kiệm trời canh mục lộ diện chế giảm
đáng rất luyến hối nuối > tiếc | tiếc > là rằng nuối công | mứt > tết gừng dừa bí măng sen dẻo khoai tắc | bánh > mứt | mức > giá độ sống lương tiêu thấp cao nước bình phí tối | quá định đúng vượt tột > mức
ẩm thấm đẫm khăn sũng > ướt | ướt > sũng át đẫm nhẹp mem | ước > tính chừng mơ lượng muốn mong nguyện khoảng định vọng | mong điều mơ hẹn giao > ước | lượt > xem tải mua | lần > lượt
chiến sơ mưu khái xâm > lược | hạt > dẻ sen dưa mắc cải cát | lợi hữu bổ > ích | ích > lợi | ít > nhất nước hơn khi ai năm muối | rác > thải rưởi | cảm tự thính xúc > giác | nghỉ > ngơi hưu tết lễ trưa phép mát
nghĩ > rằng ngợi | vẻ > đẹp mặt ngoài vang | vẽ > tranh hình bản màu | bão > lũ lụt giá tố | cơn mưa chống gió > bão | bảo > quản hành vệ đảm hiểm tồn trì vật dưỡng mật | đảm dạy > bảo
cải > tạo tiến thiện thảo bẹ ngọt cách chua xanh thìa xoong bắp | dưa bắp củ > cải | cãi > nhau cọ lời vã | tranh > cãi | mở > nắp cửa ra rộng hàng bán đầu lối vung bếp mắt trại xưởng shop lớp
mỡ > heo hành gà lợn bò màng máu chài | mủ > cao nhựa trắng trôm | mũ > bảo nón nồi | đổ > nước bỏ ngập đi ra vào đất đầy đều xuống mồ thêm lên bê rác tràn dầu | đỗ > xe xanh đen đạt quyên trọng
đậu bãi hạt giá > đỗ | sữa > tươi chua mẹ bột đặc dê đậu ong | sửa > chữa đổi sang soạn nhà xe lỗi sai đất máy bài lại | chỉnh > sửa | cỗ > bàn máy cưới | mâm > cỗ | cổ > truyền tích kính
giã > nhỏ gạo nát nhuyễn tỏi dập giò mịn | giả > mạo danh vờ dối | kẽ > hở lá răng nứt | khe xen > kẽ | rẽ > trái phải nhánh ngang hướng | chia ngã > rẽ | ngả > vàng nghiêng màu mũ lưng nâu
ngã > ba tư đổ rẽ nhào giá gục | lẽ > ra phải thường | mải > mê miết | nổi > tiếng bật bọt cơn loạn trội giận cộm | nỗi > lo buồn niềm khổ đau nhớ lòng sợ | bẫy > chuột thú dính sập đèn | cạm > bẫy | mẫu > giáo
hàng bản > mẫu | tỉnh > thành khác miền táo lộ lân | yên bình điềm thanh trầm > tĩnh | củ > cải hành tỏi gừng khoai sả nghệ sen riềng rừng nén dền năng kiệu | cũ > kỹ hơn nát | đồ xưa > cũ | héo > rũ
xã > viên hội giao trưởng đoàn | tác thị phường > xã | hải > sản phòng quan dương đảo | vỏ > măng cây cứng trấu dày mỏng ngoài chai hộp dừa cam chuối quả trứng bao | bóc lột gọt tước tách lớp > vỏ
võ > thuật sư công lâm nghệ sĩ | đủ > rồi dùng | dễ > dãi | kích > thước thích | quản dùng để sống lưu kéo ở cất đợi nằm ngồi rất khá đã quá > lâu | lứa > tre
cây lá bụi gốc măng giống trồng rừng thân cành vườn hom khóm bó lóng rễ ngọn đốt rào tăm chiếu nhà hàng > tre
thuật mới khi sau để chưa cần nên đang muốn điểm lúc tự trước đầu trình thường phải việc hướng chuyên đem tiếp định thử công > trồng | trồng > dưới ngay đến hơn sai lấy tre thành xen | thậm > chí | chống > chịu
lớn dần thẳng vươn cao mọc nhô ngoi nhú đâm > lên | lên > mụt trên | giâm > cành hom | giai > đoạn | giao > trong | ra > măng cành thêm hết mụt búp bông trái quả | chết thối úng đứt kích dài > rễ
rải > một đều lớp | dễ > đổ đi trồng chăm làm nấu ăn bán bẻ bảo nhìn thấy tìm hiểu dàng nhầm lẫn gặp | trồng đặt > dưới | dưới > bóng nắng | bón > trước gì loại thêm lân phân thúc lót
nên cần ngưng ngừng điểm lượng > bón | đều > đặn | hạn > chế hán | khóa mở vặn > van | bạc > màu | các > đốt nguyên yếu bước loại vườn vùng cách món bạn anh chị tỉnh nơi khu ngành sản chất công mẫu bụi
mục > đích tiêu nát ruỗng | miền phía tây đông hướng > bắc | đo > đạc | đất sườn độ triền đồi > dốc | mụt > măng | đất > mặt cát | sót > mầm lại | bỏ thiếu còn > sót | đặt > giống cọc | bón > lót | bắt > buộc
nhân > chính | phủ che bịt đậy gói trùm bọc hàn lấp > kín | đổ > ngã gãy | nửa > mét tháng năm ngày giờ tiếng đêm buổi chén bát trái quả thân cây | màu > mỡ | sài > gòn | đổ ven bờ dòng > sông | sông > suối đổ
súc > rửa miệng | cuốn ghi > sổ | sổ > sách | soi > đèn | xào > săn | xếp > miếng măng bún vào ra lên đứng đầy gọn lớp | xe > xóc | thu mật rửa nghe > xong | xách > xô nước | xào > xạc | xả > hết sạch
bỏ xa > xứ | phần vài mấy > trăm | trữ > nước | hỏi mới dẫn kể được chỉ > trồng | trồng > mười gần cách xuống giàn năm đại | trở > rét | bọn đám lũ tuổi giới người > trẻ | trẻ > nhỏ con em | tranh > nhau
trích > một phần | đại > trà | trát > bùn xi vữa | kiểm > tra | tro > trấu bếp | đồi trống > trọc | trúc > đùi quân vàng | ba bốn năm sáu bảy tám chín vài mấy hơn > chục | che > chắn phủ đậy khuất kín nắng mưa
chừng > nửa | chào > cả mừng bạn | chữ > tín | chướng > mắt | chúng > tôi ta nó mình em con cháu | ni > lông | lay > gốc động | lăn > tăn lóc | linh > hồn hoạt thiêng | bò lây > lan | lối hàng > xóm
đèn > lồng | kiến ngọn đốm bếp bật ánh > lửa | ninh > nhỏ nhừ xương | nóng > vội sốt nảy gắt lên hổi ran | thật rất quá sợ trời nước đang còn ăn > nóng | thanh thiếu trung > niên | nặng > nề nhọc
niềm > vui tin tự | nao > lòng | vàng > nâu | ra > vườn đồi trong ngoài lá chợ | bóng > râm đèn mát dáng bẩy bay | bám vùng xót nhánh tơ nhú chùm quấn > rễ | rễ > trắng khí tơ tre non cọc chùm | rau > răm
mềm chín nhừ > rục | hở > rào | rực sáng mừng > rỡ | rõ > ràng | ràng > buộc | rơm gốc > rạ | ngứa bỏng cháy > rát | dồi > dào | vóc giữ hình kiểu > dáng | dỡ > bớt hàng nhà bỏ xuống | bốc tháo > dỡ
gian giả lừa nói > dối | giấu > nghề kín diếm | bỏ ngắt phần cắt > cuống | đóng > thùng gói hộp túi bao chai bịch phí góp tiền thuế đinh | khoảng > một hai ba bốn năm sáu bảy tám chín mười vài mấy nửa hơn
mùng > một hai ba bốn năm sáu bảy tám chín mười | con > ong | đỏ hoa phơn > hồng | bê > tông | linh tâm > hồn | hoàn > tiền trả thành toàn lại hảo thiện | ván nền mặt nhà > sàn | đội > nón mũ
đón > tiếp khách nhận đưa tết chào | buồn > nôn ngủ cười rầu bã phiền | đáng nuối thương hối đừng luyến > tiếc | tiếc > của nuối | bọc > túi lưới giấy | bác > sĩ bảo hồ gái trai ấy cháu
việc > nhẹ nặng làm nhà ở gì này đó học | công làm có nghề mọi sự > việc | hai ba bốn năm sáu bảy tám chín vài mấy gang > tấc | thở > dốc | đồ > đạc | lác > đác | héc > ta tô | pha cô > đặc | cá > lóc
đánh thắng giết diệt đuổi chống quân bọn > giặc | nước hai đôi nhắm mở con chớp đau cay mỏi > mắt | mắt > tròn sáng cua xanh mũi | cụt > ngọn đuôi tay chân | phủ lót tấm trải vải mái > bạt
vàng nắng xanh đỏ hồng nâu tím màu mặn lạt phai nước ăn vị canh hơi > nhạt | nhạt > nhòa dần phèo màu | nhất > thiết | một hai ba vài mấy lần đợt từng đến > lượt
chính > vụ sách hiệu xác quyền đáng sao phủ trị | bán > kính | uy chữ niềm > tín | hộp túi quấn > kín | tháng số mười quả trái nấu luộc chưa gần vừa hạt lúa nửa nướng hấp đã > chín
nghỉ > ngơi tết lễ mát tay trưa hè học việc dưỡng phép hưu chân ốm | dịp kỳ lịch > nghỉ | dê heo lợn bò có mang > chửa | trôi chìm > nổi | đổ > sông biển bỏ ngập đầy | vui sáng dáng > vẻ | rôm rỉ > rả
giã > gừng tỏi ớt nhuyễn nát gạo nhỏ dập muối tay bằng | gừng tỏi ớt cối chày > giã | nước đồ hàng chuyện chỗ sổ nhà áo sách xe người thói bạn > cũ | nghĩ > rằng ngợi xa ra tới gì vậy thế
suy chợt thầm chẳng > nghĩ | cho ra lý > lẽ | chữa > bệnh trị cháy lành khỏi | sửa cứu thuốc chạy > chữa | cơn mùa gió mưa chống tránh > bão | vò > vẽ | bỉm > sữa | lãng phóng > đãng
điền lục mạnh tre rặng khóm nhành cành khu > trúc | ăn nước đồ thức mời đang ngồi > uống | uống > nước trà rượu thuốc bia sữa hết cà đủ nhiều ít một từng ngụm chè cùng
ngọt > lịm ngào bùi đậm ngon mát thanh nhẹ hơn lắm thơm nước dịu béo tự lừ thịt | giòn vị nước chua cay bánh thơm đã rất độ măng quả trái luộc thật > ngọt | mươi mười lăm vài mấy ít mỗi > phút
một từng ít > chút | chút > xíu ít một nữa muối đường nước dầu tiêu thời xót vui | ẩm > ướt | ướt > sũng át đẫm mưa sương áo mèm đất chân lạnh | bị đổ gãy làm sụp tan > vỡ
vỡ > bầu ra lẽ tổ đất trứng nợ vụn nát | bảo > quản đảm vệ hành rằng hiểm hộ dưỡng tồn mật | đảm chỉ khuyên dạy bác dặn > bảo | buôn > bán làng gian lậu lời ma
nông > nghiệp trại dân sản thôn hộ cụ trường lâm nhàn hóa | nhà nghề > nông | các những nhiều mỗi từng vài mấy nấu > món | món > ăn ngon này canh quà khai chính chay mặn đặc
cắt thái chặt xắt xé gắp từng ăn > miếng | miếng > vừa thịt măng to nhỏ đất ăn dày mỏng ngon cơm | hàng > hóa xóm ngày tháng năm rào loạt đầu nghìn ngàn trăm sỉ giả nhái tre tuần triệu chục quán đi về tươi
giao đặt nhận đơn cửa bán mua khách ship trả gửi hết đóng nhập xuất kho mặt lấy ngân nhà từng > hàng | tính > tiền toán cách năng chất từ ra theo đến kiềm tổng | đặc giới cá thuộc lý cảm lịch dược độc > tính
cuốn > chiếu hút lại gói tròn theo trôi | gỏi > cuốn | đống > đổ rác phân rơm củi gạch | chất thành từng một > đống | hiện lúc > đang
đang > bán trồng cần tìm giảm mùa lớn mọc nuôi chăm sống ăn uống ngủ nằm ngồi đứng đi chạy mua giao chờ đợi xây phải chuẩn bị mang sử phát có
chiếc > xe lá nón áo thuyền bánh giỏ ghế giường dép hộp túi lọ thùng bát đĩa khăn đồng điện máy | từng những mỗi vài hai mấy > chiếc | mức > độ giá sống nước phí thấp cao | quá đúng hết định vượt > mức
hạn > chế hán dùng sử | thời kỳ đến hết quá gia đúng chống khô có > hạn | dấu > hiệu vết chân tích ấn | đánh > dấu | nước trời nắng đang ăn uống hơi cơm canh bánh chịu > nóng
nóng > hổi sốt nực bức ấm quá lắm trong | sản > xuất vật | nước > cốt | bắt > cá lửa ốc cua tôm sâu chuột rắn gà vịt ếch nhái | tận > mắt | cổ > rễ | cà > rốt
chống > gậy muỗi nắng mưa bão lũ úng hạn xói thấm ẩm mốc nóng | sương > giăng | sách > vở giáo báo | chậm > rãi | lấm > lem bùn chân | rãnh > nông sâu thoát | lênh > láng | nham > nhở | đầy đều > đặn
quảng > ngãi trị nam ninh bình | sóc > trăng | bến > tre | vĩnh > long phúc | tiền kiên hậu bắc hà > giang | trà > vinh | bạc > liêu | ninh > thuận bình | phú > yên | hải > phòng dương | hưng > yên
điện > biên | lai > châu | lào > cai | yên > bái | tuyên > quang | gia > lai | đắk > nông | thừa > thiên | sài > gòn | buôn > ma | đà > lạt nẵng | biên > hòa | bảo > lộc
ra > rễ hoa măng trái quả đời ngoài sân vườn về đi mắt bông lá chồi khỏi tới đến nhiều đồng chợ đất trước
bán đưa lấy mang đem cắt đào tìm mở bước chạy nở mọc làm nhìn thấy nói kể sinh tạo xuất xảy thải tỏa chỉ nhận lôi kéo rút vớt gắp múc đổ thả trồng đẻ đi bỏ xả đâm trổ bung chia hiện gây đề nghĩ hóa tính lòi > ra
mặt > đất nước trời trăng trận hàng bằng bàn mũi mày ngoài trong trên dưới dày cắt vườn ruộng khác trái phải tiền | bề rửa có gặp vắng hai trước khuôn bộ nét da tận đủ góp nhiều một nhất chóng đỏ > mặt
mắc > bệnh kẹt lỗi cỡ tiền nợ sai võng màn phải mưa cười cỡ lừa | vướng thắc giăng đắt hay dễ bị > mắc | dày > đặc dặn cỡ khoảng hơn một vừa cui công hai ba quá lắm
bề lớp độ chiều mỏng trồng lá vỏ mọc tủ dạ phủ cao rất quá khá đất đủ sương > dày
các > loại bạn cô chú bác anh chị em con cháu bé món bước công thành tỉnh khu nơi vườn giống cây bụi hộ nhà nước mục ngày tháng năm lần chất loài bài vị đơn cách thứ ngành dịch khoản bộ phần sản
của tất cả là trong với và cho theo bằng giữa như từ khắp hết giúp gồm > các
cho > vào ra biết thấy nên tới đến khỏi thêm ăn bò dê gà vịt heo cá trẻ người khách bà nhau em con cây tre đất măng hai ba một dễ nhanh mau đỡ đủ đều tơi chắc bằng thật năng tất
bán giao gửi làm để giúp chăm dành phù chia đưa tặng bón nấu mua tưới nhắn gọi lấy cắt trồng dùng bỏ sao đem mang tốt hại lợi thay báo > cho | chúng > tôi ta mình nó em con tớ hay
của cho để với là khi mà nếu giúp bắt công quần đại dân > chúng | con chàng bạn anh em cháu > trai | trai > gái tráng trẻ làng út cả lớn | tranh > thủ cãi chấp giành đua cử luận dành tài chỗ
chiến cạnh đấu bức giấy vẽ phân đàn > tranh | non > nớt trẻ già dễ | chồi tre đọt lộc đang > non | bạc > liêu hà phơ màu tỷ trắng nhạt lẻ đãi tình bẽo lá | tiền vàng bội đất cờ tóc lá két > bạc
trẻ > em con nhỏ thơ trung tuổi hóa lâu khỏe măng lại | tuổi giới nhà bạn cô đứa người lũ vợ chồng trai con bọn còn > trẻ | giáo > viên dục trình án sư hội khoa sĩ dân xứ
cô thầy nhà tôn công phật tham gia ông > giáo | nội > dung địa thất trợ ngoại quy bộ thành tạng tâm lực đồng tỉnh trong | hà ông bà bên đồng cháu quê > nội | xã > hội viên ấp phường luận giao tắc đoàn
hợp tác làng thị phường huyện ủy thuộc phước > xã | buồn > rầu bã cười vui phiền chán nôn thiu tẻ lắm bực ngủ vì quá | nỗi vui chuyện giận đượm thật rất đỡ hết sao > buồn | giả > mạo vờ sử định bộ danh dối
hàng tác khán độc diễn thật học tiền làm đồ giống cây mật kẻ thuốc > giả | lỏng > lẻo | nới dịch buông > lỏng | rừng > núi tràm già rậm phòng tre thông sâu
trong giữa vào trồng phá giữ cháy tre bìa ven cây > rừng | đừng > lo nên bón dùng vội trồng đổ | sơ > chế sài sinh đồ suất qua lược bộ cứu cấp khai ý sẩy kết tán | đơn thô luộc rửa cọ sấy phơi xào chần > sơ
linh > hoạt hồn thiêng tinh động kiện tính đình | tâm thiêng anh > linh | lạc > quan hậu đường lõng đề loài rang vừng đà luộc | liên thất đi mạch bị hạt củ dầu đậu trồng bơ > lạc
gắn > bó kết vào liền chặt thêm máy ống bảng biển với | hàn keo dán đính lắp tháo > gắn | chữa > bệnh trị cháy lành khỏi cho được | sửa cứu chạy bài cách để thuốc > chữa
đọc > sách báo kỹ bài hiểu thêm qua truyện chữ lại được | đợt > nắng vừa bón | dạ > dày vâng con thưa hội tiệc | lương > thực tâm y thiện tháng bổng hưu tri | tiền trả phát thợ bậc tăng > lương | mạnh > mẽ
sắt > thép vụn đá phi tây gỉ rỉ | thanh cửa ống khung lưới hàng cọc cây sợi kim chất bằng đinh mái > sắt | côn vi nhiễm tiệt khử sát ký sinh ấu ấu > trùng | trùng > hợp lặp tu roi dương khánh trục
trật > tự khớp bánh đường ray | chặt > chẽ tre hết rễ | nắm siết chẽ dao khít đóng vặn > chặt | trần > nhà gian truồng tục | nguyên phong cởi mái áp đóng > trần | dở > dang chừng khóc sống hơi quá
bỏ làm món ăn viết nói hay > dở | dọc > theo đường bờ hai lối ngang bên mương hàng thân | chiều bổ cắt kẻ rạch chạy trồng bố chẻ > dọc | chèo > thuyền ghe xuồng chống lái | mái tay hát buồm > chèo
niềm > vui tin tự hào nở an | liền > với da | gắn nối liên > liền | trưng > bày cầu mua dụng | đặc tượng biểu > trưng | xảy > ra đến tới | dung > dịch tích lượng nhan mạo tục túng
nội hình bao chân khoan chất > dung | rụng > hết rồi | chống dễ > rụng | truyền > thống nghề hình đạt bá tải nhiễm thuyết miệng thông máu nước nhiệt dạy lại tay cho đi từ tai đơn
gia di lan tuyên cổ lưu lời > truyền | ước > tính chừng mơ lượng muốn gì nguyện ao định khoảng | mơ điều ao dấu giao quy khế hiệp chỉ > ước | xét > nghiệm thấy tới duyệt về nét kỹ xử cho
xem nhận tra phán > xét | chữ > viết in tín ký số to nhỏ cái hiếu quốc nghĩa đậm nào | từng học biết mấy dòng con tiếng hai bảng viết > chữ | chín > phút giờ ngày tháng tuần
hai ba bốn năm sáu bảy tám mười > phút giờ | danh chuyên hạng > mục | tinh > thần | bờ dòng ven con lòng cửa bến nước qua sang cá tôm bãi khúc nhánh vùng trên dưới dọc ra khỏi cạnh gần bên > sông
sông > nước hồng cửu tiền hậu đà lam mã hương hàn cái lớn nhỏ cạn sâu rộng dài ngòi biển núi cầu | dinh > dưỡng thự | rủ > rê chị về`;
  // Cũng viết đúng nhưng nghe giống một cụm ở trên: để đây cho khỏi báo nhầm, không dùng làm gợi ý
  var CAP_KHAC = `xâu > chuỗi kim xé thành lại chỉ tiền cá thịt mực nướng | một mỗi từng vài hai để > xâu | sóc > trăng bay nhỏ đỏ con | con chim > sóc | xinh > đẹp xắn tươi xinh xỉu gái trai
nấu nồi cho đồ thổi gói bán ăn > xôi sôi | xôi > nước lạc | vòi rửa ngâm cống > xả | con cây chiếc cái cầm > sào | xào > đất | sẻ > chia san | song > song mây hành ca sinh cửa sắt thân | gỗ cây hoa say > sưa
cây bồn chậu gốc > sanh xanh | thổi cây ống tiếng chim con > sáo | sâm > bổ ngọc nhung cau | che > nắng mưa bóng phủ chắn chở mát kín đậy lấp khuất giấu gió sương lưới thân mặt tai chung mắt bớt
tấm màn mái giàn > che | vợ xếp mẹ lấy có theo về nhà con bỏ chưa khi người mới hai cha bố anh ông bà em gia được để của và > chồng
chồng > chất lên con bà ông em chị tôi cháu chéo khít nhau đống hai chung mới | trăm > cây gốc bụi con lá đất vườn măng tre việc | chưa > nắng nay | dây chập lùng > chùng | chùng > xuống lại nhau
trồi > lên sụt ra khỏi | trứng > kiến | trở > lại lên về đi ra vào xuống đầu tay bếp trời tới | trọn > gói bộ ngày năm tháng | lo > nắng | lắng > xuống dịu trong
măng chồi búp cây đọt cành ngọn tre mầm trái quả mụt còn rễ nõn núi dừa bắp nếp lá > non | nứa > đôi non già tươi khô | cây măng > nứa lứa | hơn còn thêm một là > nửa | đất cát > nát | rau > nở
nước gió thuốc bên người tiếng qua sang dân điếu vải tre > lào | lào > cai | rao > hàng bán vặt giảng miễn | giao > bán động | riêng > hai | rữa > nát ra | dây > phút | khoản > tiền nợ thu vay chi phí đầu
vào trong một các từng nhiều > khoản khoảng | buông > bán | mối thợ máy que mỏ > hàn hàng | đang > lát | phát > quan | cố > gắn | đất > các | suy > nghĩ | lẻ > ra | tính > hiệu | giữa > nước nhiều mặt
sắc > lệnh | chống > lại phá | cấu > trúc | tranh > tụng | ra > mặt tay | bỏ > trốn | bán > son | buôn > xuôi | cải > soong | chăm > bẳm người | mắc > lưới | chồng > theo gần xa lấn | chữ > tình | củ > năn
đủ > mặc | lối > lại vào ra | gạo cơm > lức | gần > lửa | sẻ > đôi | ích > nước | lần > lữa | long > tong | lồng > lộng | lỡ > mồm miệng tay | mở > màn | non > nước | quảng > trị | cát > xét
sây > sát | sỉ > vả | sĩ > số | thanh > sắc | trẻ > măng lạc | trốn > nắng | trống > gió | trương > mục | xuất > vốn | xúc > xắc | xuýt > nữa | một hai > trục
giành > lấy thế được giật thắng quyền phần điểm lợi chỗ | căng bọt bọc > ra | dải > ngân | chín > thức | các > móng sông biển vàng khoản trị kiện | vẽ > mặt | một > châu nan | đồng > đại đều | đỗ > nên
nhà > trẻ | nổi > nửa | mặt > lạ | dạng > đông | trở > người mình chứng | hơi > lâu | khán thính > giả | tạo làm xây dựng gây tác > nên | giờ > chưa | lên > lương | chở > các | bắt > rễ | trị > số | giang > hồ
ít > lợi | rưới > nước lên đều | trục > trái | nắm > điểm | dễ > nắm hài sợ bị bảo coi nổi vỡ gãy hỏng hư cháy | về > mặt | thủy > nông | neo > lên | đang > dỗ len | vẽ > đẹp | phù cà kim > sa
buổi giữa ăn bữa cơm đến tới ban sáng nghỉ nắng trời gần xế quá mỗi hôm > trưa | trưa > nắng nay hôm hè
che > nắng bóng mát mưa gió chắn phủ kín khuất đậy lấp bớt hết chở sương được cho đi lên chung tán bạt lưới vườn cây măng giá nhà gốc rễ | gióng gộc > tre | nỗi > giận | màu sắc > nâu
cát > bụi vàng mịn sỏi đá xây | đan > ra | tre > đang | cái quả trái gà > bóng | bóng > trước đá mát đèn râm chuyền | cao > nên | mẩu các > mẩu | gia > thêm | giải > một | khác > vọng | nên > trên | rễ > ăn đi
điều chi thời khí bài trinh khớp > tiết | cho > bụi | bản tấm quầy > vẽ | lấy làm cắt tạo lột thấy bóc như bán có > da | may ăn đồ áo khi để mà không cũng > mặc | mặc > áo đồ quần đẹp ấm vào cho dù kệ
trong với và bằng của là cho như từ ít nhiều thêm trộn pha đổ xúc lẫn > cát | cát > trộn pha đổ xây vàng trắng đen mịn sông biển sỏi đá là nhiều ít thì có | bón rắc trộn rải bỏ xúc đổ lót > tro
tro > bếp trấu vào có bón trộn rơm than củi | trúng > rễ mùa giá thưởng số gió vào gốc mình nó con | đâm cuốc chặt cắt bắn bị rơi chém > trúng | chai > lọ nước mật rượu dầu nhựa mắm một
ngâm đựng rót đổ vô mỗi nửa hai ba bốn mấy vào từng một > chai | chanh > ớt muối đường tươi dây đào là và rồi | tiêu vắt nước lát trái muỗng ít với nặn > chanh | nón > lá cối rơm che rộng cũ mới
ôm đội đeo cái chiếc lấy cầm nhớ mang áo mũ > nón | mua lót trải phủ kéo căng dùng tấm mái che tháo dán bằng cái lớp > bạt | bạt > che phủ lót nhựa trải xanh đen dày kín cũ
chẻ > nhỏ đôi tư lạt nan củi tre măng rau ra sợi | dao đem để vót cắt thái > chẻ | ráo > nước rồi là và thì hẳn mồ | để cho khô vớt rửa thật đã hơi > ráo | lội > ruộng nước qua bùn suối xuống sông mương bộ
xả > nước ra bỏ khô rác lại vải hết đáy | cho mở van để nước rửa ngâm ống > xả | cắt chặt trổ ra một mỗi hai trong nải > buồng | buồng > chuối cau ngủ tắm đầu
giã > nhỏ nát tỏi ớt nhuyễn sả gạo muối gừng lấy với | xơ > dừa mướp cứng mít nên thì là già | nhiều ít bị có hết dai già lắm > xơ | ninh > xương nhừ nhỏ kỹ lửa chân | nạc > vai xay dăm lưng thăn mông băm heo
thịt phần nửa ít nhiều miếng cục > nạc | cố ráng phải > gắng | gắng > làm chịu sức tưới giữ thu sắp học đi ăn | bụng có đang mang sắp dê bò heo cái gà chó > chửa | đọt > non tre lá rau bầu bí mướp khoai
ngọn cái mỗi ra ngắt hái cắt trên > đọt | gốc rơm cắt phủ đốt trên > rạ | lươn > đồng um xào nướng nuôi | con nuôi bắt cháo thịt cá miến > lươn | thái cắt đem măng thịt rồi > xắt
xắt > lát miếng nhỏ mỏng khoanh sợi khúc ớt hành | phân con nuôi ăn bới có đất > trùn | trùn > quế đất đùn chỉ bò nhiều | quá hơi nhà đất chỗ vườn > chật | chật > chội hẹp ních cứng quá
chần > sơ qua măng rau thịt xương nước mì bún | đem nước luộc cho > chần | dỡ > hàng nhà mái khoai lạc sắn rơm | bốc xếp tháo phải > dỡ | rọc > giấy lá bao vỏ bầu | leo tập hay > trèo
trèo > lên cây cau hái xuống | dùng bằng cầm cái lưỡi dao lấy mài > liềm | liềm > cắt gặt hái và | chưng > trứng yến mắm cất cách tương bánh hửng | sàng đem > sảy | rung > cây cành động lắc chuông mạnh nhẹ lên
dây chim bóng > chuyền | chuyền > tay nhau cho cành bóng gạch | ướt > đẫm sũng át mưa nhẹp mềm lạnh hết áo tóc bất | bị ẩm áo đất lá còn quá hơi tay chân dễ khăn cho > ướt | đất gỉ rỉ sấm nhiều pha ít > sét
sét > đánh nặng pha dẻo trắng xám nhiều | trữ > nước lại măng đồ hàng lượng thức lạnh đông | dự tích lưu cất kho tàng bể hồ ao để > trữ | cho > da lên lòng nó non năm lại rễ rẻ dễ cong | mặc > trong ngoài nước
số khoảng > chính | tiết > của | đang nước cho để > uốn | đang > xử báng | thoáng > mất | đặc > ở | trút > dầu nước thịt rau măng ra vào hết | kéo mọc lên > da | xuất làm chia > gia
gia > trong về định vị cầm súc | có > hạng | đốn > củi | dải > mỏng dài rộng đất | liền > ra | lội > trong | bóng chồng > cho | bằng quả > trứng | chai > cả | nghĩ > việc | đỗ > xuống | nặn > nhọt | mặt > cả
mỡ > ra da | phát > nương | nón > lên xuống | chuyền > từ | chuyên > ra | dân > lên | bỏ tách > da | chính > chị ngày giờ | chăm > gốc | chẳng > nghỉ | các > bát | cắt > sắt | củ > hơn lâu | da > mắt
dây phần > lạc | dạng > cũ | dễ > yếu | dài > dễ | giày > cỡ vừa | giảm > nửa | gồm hết > cát | hay > mắt | hạn > nặng | khô > hạng | lan > hoa tre | lo > đủ | làng > hương | lắng > khoảng | non > rễ
phòng > trống | rễ > cong | siêu thần > tốt | sàng thang > tre | tủ > giày | đóng > tiếp | chọn > mặc | chợ > giá | chất > trồng | mũ > trắng nhựa | nhân > trứng chín | nước > củ | pha > các | sạch > nông
cao > tốt | chút > sức | nay > gốc | trà > là | đang > giá | lan > đang | chưa > lắng | bị > lạt lấm | xâu > vào | ra > riêng lâu | lở lột chiết nan dày > ra | chở > lên | chẻ > lại | lên > bóng
nứa > trước cây | sen > giữa | phân > bốn | đây dày > đủ | cát > khoảng | da > dễ | chiếc > măng | cần > thợ thở | chọn cắm trụ làm cây > nọc
xông > lưu khói hơi nhà đất mũi muỗi sinh diêm vào lên ra tới hương lá thuốc | gắn thắt buộc cài đeo cái chiếc > nơ | rinh > về ngay thêm một hai ba luôn quà lên nhà | rễ > làm gặp tìm nhận`;
  /* Cụm hay gặp, sai dấu kiểu gì cũng chỉ ra được cụm đúng: "san phẩm", "bão quản" → "sản phẩm", "bảo quản".
   * Dấu phẩy: các cách viết đều đúng, có dấu + đứng trước thì cũng dùng làm gợi ý. Chỉ thêm cụm mà bỏ dấu đi vẫn không trùng một cụm có nghĩa khác. */
  var CUM_HAY = 'măng khô,măng kho,màng khô|chồi non|món ngon|cách nhau|măng tươi|măng chua|măng non,mang nón|măng luộc|măng rừng|búp măng|hũ măng|tứ quý,từ quý,từ quỹ,từ quy,tư quy|bát độ|điền trúc|lục trúc|mạnh tông|cây giống,cấy giống|giống tre,giống trẻ|bụi tre|gốc tre|vườn tre,vườn trẻ|thân tre,than tre|' +
   'phân bón|phân chuồng|hữu cơ|bộ rễ,bó rễ,bỏ rễ,bỏ rẻ|mầm ngủ,mâm ngũ|thu hoạch|chăm sóc|kỹ thuật|năng suất|sản lượng|sinh trưởng|phát triển|khoảng cách|thoát nước|nước tưới|tưới nước|sâu bệnh,sau bệnh|dinh dưỡng|quanh năm|' +
   'chất lượng|số lượng,sổ lương|khối lượng|trọng lượng|sản phẩm|thành phẩm|thực phẩm|khách hàng|giao hàng|đặt hàng,đắt hàng|nhận hàng,nhãn hàng|đơn hàng,đón hàng,dọn hàng|mua hàng|bán hàng,bạn hàng|cửa hàng,của hàng|toàn quốc|miễn phí|vận chuyển,vẫn chuyển|liên hệ|' +
   'tư vấn,tự vẫn,tự vấn|hướng dẫn,hướng dân|bảo quản|xuất xứ|nguồn gốc|sử dụng|đóng gói|cam kết|uy tín|giá rẻ|thanh toán|chính hãng|đảm bảo,dăm bào|bảo đảm|yên tâm|hài lòng|thời gian|địa chỉ,địa chí|điện thoại|khuyến mãi,khuyến mại|giảm giá|ưu đãi|' +
   'nông trại|nông sản|nông nghiệp|nông dân,nóng dần|trang trại,trang trải|hạnh phúc|gia đình,giả định,gia định|việt nam,viết năm|bà con,ba con,bà còn|tự nhiên|truyền thống,+truyền thông|thơm ngon|giòn ngọt|món ăn|chế biến|nấu ăn|đậm đà,đặm đà|hấp dẫn|an toàn|vệ sinh|' +
   'sức khỏe|khô ráo|thoáng mát|phơi khô|phơi nắng|sấy khô|rửa sạch|ngâm nước,ngấm nước,ngầm nước,ngậm nước|nước sôi|nước vo|vo gạo|chân giò|giò heo|thịt heo|bún măng|hương vị|mùi thơm|màu sắc,mầu sắc|phụ gia|' +
   'nguyên chất|nguyên liệu|gia vị|kinh nghiệm|kinh tế|thu nhập|mô hình|hiệu quả,hiểu qua|tiết kiệm|chi phí|thời điểm|thời tiết|khí hậu|tây nguyên|đồng nai|bình phước|lâm đồng,làm đồng|tây ninh|thành phố|chí minh|hà nội|đà nẵng,+đa năng|cần thơ|' +
   'vũng tàu|bà rịa|phù hợp|đặc biệt|nổi bật|dễ dàng|đơn giản|nhanh chóng|lâu dài,lâu đài|ổn định|bình thường|trung bình|bắt đầu|kết quả|chia sẻ|trải nghiệm|sẵn sàng|hỗ trợ,họ trở|sửa chữa,+sữa chua,sữa chúa|sản xuất|xuất khẩu|dành cho|đầy đủ,dây dù|' +
   'thoải mái|tỷ lệ,tỉ lệ|chất bảo|tuổi thọ,+tuổi thơ|đất đai';
  // Ba chữ liền nhau viết đúng, trong đó có hai chữ trông như cụm viết sai: "tăng vẻ sinh động" không phải "vệ sinh"
  var BA_CHU = 'vợ nên chồng|vẻ sinh động|về sinh hoạt|về sinh sống|về sinh lý|dải phân cách|chất bao quát|công tắc điện|công tắc đèn|sự dùng dằng|gió heo may|từ nhiên liệu|rất ích kỷ|mạnh tổng hợp|mạnh tổng lực|màu sặc sỡ|đặt quyền lợi|sống trung thực|sống trung thành|tế bào đảm|hai lòng đỏ|hai lòng trắng|hai lòng bàn|bàn trải một|bàn trải khăn|bàn trải tấm|bàn trải chiếu|chúng thực sự|chúng thực ra|chúng thực chất|cung cấp tốt|nâng cấp tốt|dải nhiệt độ|dễ sâu bệnh|dễ sâu răng|dễ phụ thuộc|giá đổ buôn|giá đổ sỉ|giá đổ đống|hàng củ quả|hàng củ cải|thường chú ý|thường chú trọng|thường chú tâm|để giành chiến|để giành giải|để giành lấy|để giành lại|để giành được|cây che bóng|cây che nắng|cây che phủ|con mắc bệnh|rễ chịu úng|rễ chịu ngập|rễ chịu hạn|dao cho sắc|dao cho bén|dao trong người';
  // Sai cả vần, các cách trên không bắt được
  var SAI_CUM = { __proto__: null, 'giăm cành': 'giâm cành', 'giam cành': 'giâm cành', 'thăm quan': 'tham quan', 'chuẩn đoán': 'chẩn đoán', 'đọc giả': 'độc giả', 'như dậy': 'như vậy', 'vì dậy': 'vì vậy' };

  // Các bảng tra lập từ dữ liệu trên, chỉ lập khi chấm lần đầu để không làm chậm lúc mở trang.
  // HIEM: chữ hiếm. DUNG: cặp viết đúng. LAN: khóa nghe giống -> các cặp để gợi ý. THUONG: chữ hay dùng. CUM: cụm không dấu -> các cách viết để gợi ý. BA: ba chữ viết đúng.
  var HIEM = null, DUNG, LAN, THUONG, CUM, BA;
  function lapBang() {
    HIEM = Object.create(null); DUNG = Object.create(null); LAN = Object.create(null); THUONG = Object.create(null); CUM = Object.create(null); BA = Object.create(null);
    CHU_HIEM.split('\n').forEach(function (d) {
      var x = d.split(/>|: ?/), tru = Object.create(null);
      if (x[2]) x[2].split(' ').forEach(function (c) { var k = khoa(c.replace(/_/g, '')); if (c[0] !== '_') tru['<' + k] = 1; if (c.slice(-1) !== '_') tru['>' + k] = 1; });
      HIEM[x[0].replace('=', '')] = { dung: x[1].split('/'), tru: tru, ten: x[0][0] === '=' };
    });
    function themCap(a, b, goi) {
      var ka = khoa(a), kb = khoa(b), k; DUNG[ka + ' ' + kb] = DUNG[ka + ' ' + kb] || (goi ? 1 : 2); // 2: cụm đúng nhưng không dùng để gợi ý
      if (goi) { THUONG[ka] = THUONG[kb] = 1; k = nghe(a) + ' ' + nghe(b); (LAN[k] = LAN[k] || {})[a + ' ' + b] = 1; }
    }
    [CAP, CAP_KHAC].forEach(function (ds, i) { ds.split(/\s*[|\n]\s*/).forEach(function (d) {
      var x = d.split(' > '); x[0].split(' ').forEach(function (a) { x[1].split(' ').forEach(function (b) { themCap(a, b, !i); }); });
    }); });
    CUM_HAY.split('|').forEach(function (c) {
      var goi = [], ds = c.split(',').map(function (x, i) { var y = x.replace('+', '').split(' '); if (!i || x[0] === '+') goi.push(y); themCap(y[0], y[1], !i); return y; });
      CUM[khongDau(ds[0].join(' '))] = goi;
    });
    BA_CHU.split('|').forEach(function (c) { BA[c.split(' ').map(khoa).join(' ')] = 1; });
  }

  /* ---------- gợi ý cách viết ---------- */
  var VIET_TAT = { __proto__: null, ko: 'không', hok: 'không', 'đc': 'được', dc: 'được', ntn: 'như thế nào', ib: 'nhắn tin', inb: 'nhắn tin' };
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
    [g, g.replace(/ưo/, 'ươ'), g.replace(/uơ(?=.)/, 'ươ'), g.replace(/gn$/, 'ng').replace(/hn$/, 'nh').replace(/hc$/, 'ch'), g.replace(/([^n])g$/, '$1ng'), g.replace(/^h([knctp])/, '$1h').replace(/^gn/, 'ng').replace(/^f/, 'ph'), g.replace(/(.)\1/, '$1')].forEach(function (x) {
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
   *  Trả về [{ sai, dung: [...], tu, den, ly }]: sai là đúng đoạn chữ từ tu tới den trong chuỗi NFC, dung là các cách thay.
   *  Thiếu dấu cách thì có thêm sau: chữ đứng liền sau, để hiện "gốc,tưới → gốc, tưới" cho dễ thấy. */
  function chinhTa(text, boQua) {
    if (!HIEM) lapBang();
    var s = nfc(text), ra = [], bo = Object.create(null);
    (boQua || []).forEach(function (x) { bo[nfc(x).toLowerCase()] = 1; });
    var che = s.replace(/https?:\/\/\S+|www\.\S+|\S+@\S+|#[^\s#]+|(?:\d{2,}[.\s]?){3,}/g, function (m) { return m.replace(/[^\n]/g, '\u0001'); }) + '\n'; // bỏ qua link, email, hashtag, số điện thoại
    function them(tu, den, dung, ly) { var sai = s.slice(tu, den), bao = !bo[sai.toLowerCase()]; if (bao) ra.push({ sai: sai, dung: dung, tu: tu, den: den, ly: ly }); return bao; }
    var tu = [], m, re = /[\p{L}\p{M}]+/gu;
    while ((m = re.exec(che))) tu.push({ w: m[0], l: m[0].toLowerCase(), tu: m.index, den: m.index + m[0].length, so: /\d/.test(che[m.index - 1] || '') || /\d/.test(che[m.index + m[0].length] || '') });
    function lien(a, b) { return a && b && /^[ \u00a0]+$/.test(che.slice(a.den, b.tu)); }
    function ke(i, d) { // chữ đứng cạnh, kể cả qua dấu phẩy ("rổ, rá, nong"); con số thì là '#', đầu câu '^', cuối câu '$'
      var y = tu[i + d], giua = d > 0 ? che.slice(tu[i].den, y ? y.tu : che.length) : che.slice(y ? y.den : 0, tu[i].tu);
      return /^[ \u00a0]*$/.test(giua) || /^[ \u00a0,"“”()/-]+$/.test(giua) ? y ? y.l : d > 0 ? '$' : '^' : (d > 0 ? /^[ \u00a0]*\d/ : /\d[ \u00a0]*$/).test(giua) ? '#' : d > 0 ? '$' : '^';
    }
    function hoa(x) { return x.w[0] !== x.l[0]; }
    function tenRieng(i) { // chữ viết hoa đứng giữa câu là tên riêng (nước Lào, huyện Bình Chánh), trừ khi cả dòng viết hoa đầu mỗi chữ như tiêu đề
      if (!hoa(tu[i]) || tu[i].w === tu[i].w.toUpperCase()) return false;
      while (lien(tu[i - 1], tu[i]) && hoa(tu[i - 1])) i--;
      if (/(^|[.!?:…\n•–—"“(-])\s*$/.test(che.slice(Math.max(0, tu[i].tu - 8), tu[i].tu))) return false;
      if (lien(tu[i - 1], tu[i]) && TRUOC_TEN[tu[i - 1].w]) return true;
      var dau = che.lastIndexOf('\n', tu[i].tu) + 1, cuoi = che.indexOf('\n', tu[i].tu), dong = (che.slice(dau, cuoi < 0 ? che.length : cuoi).match(/[\p{L}\p{M}]+/gu) || []);
      return dong.filter(function (w) { return w[0] !== w[0].toLowerCase(); }).length < dong.length * 0.6;
    }
    var nghi = Object.create(null); // chữ bị báo trong cụm -> { dung: chữ đúng của nó, lan: mấy lần }. Có hơn một cách sửa thì dung = ''
    function ghiNghi(w, cum, cho) {
      var d = cum[0].split(' ')[cho], n; if (d === w) return;
      n = nghi[w] = nghi[w] || { dung: d, lan: 0 }; n.lan++;
      if (n.dung !== d || cum.some(function (c) { return c.split(' ')[cho] !== d; })) n.dung = '';
    }
    tu.forEach(function (x, i) {
      if (x.xong) return;
      var y = lien(x, tu[i + 1]) ? tu[i + 1] : null, truoc = lien(tu[i - 1], x) ? tu[i - 1].l : '', z = y ? y.l : '', cum = y && xetCum(truoc, x.l, z, lien(y, tu[i + 2]) ? tu[i + 2].l : /^[ \u00a0]*[,.;:!?\n]/.test(che.slice(y.den, y.den + 3)) ? '$' : '');
      if (cum) {
        y.xong = 1;
        if (them(x.tu, y.den, cum.map(function (d) { d = d.split(' '); return hoaTheo(x.w, d[0]) + ' ' + hoaTheo(y.w, d[1]); }), 'sai cụm')) { ghiNghi(x.l, cum, 0); ghiNghi(y.l, cum, 1); } else x.nhan = y.nhan = 1; // nhan: chủ web đã nhận là đúng
        return;
      }
      if (x.so) return;
      if (x.l === 'khoản' && KHOANG.test(che.slice(x.den, x.den + 24)) && !/^(tài|điều|chuyển)$/.test(truoc)) { them(x.tu, x.den, [hoaTheo(x.w, 'khoảng')], 'sai chữ'); return; }
      var coDau = /[^\x00-\x7f]/, ten = tenRieng(i);
      var h = !ten && HIEM[x.l];
      if (h && !(h.ten && hoa(x)) && !h.tru['>' + khoa(ke(i, 1))] && !h.tru['<' + khoa(ke(i, -1))] && coDau.test(truoc + x.l + z)) { them(x.tu, x.den, h.dung.map(function (d) { return hoaTheo(x.w, d); }), 'sai chữ'); return; }
      if (VIET_TAT[x.l] && x.w === x.l) { them(x.tu, x.den, [VIET_TAT[x.l]], 'viết tắt'); return; }
      if (x.w.length < 2 || !coDau.test(x.l) || TU_MUON[x.l]) return;
      if (dungLuat(x.l)) { h = ten || coNghia(x.l) ? [] : gan(x.l); if (h.length) them(x.tu, x.den, h.map(function (d) { return hoaTheo(x.w, d); }), 'không có chữ này'); return; }
      if (x.w === x.w.toUpperCase() && !/[AEIOUY]/.test(khongDau(x.w).toUpperCase())) return; // QĐ, HĐ
      var gy = goiY(x.l), dinh = gy.length ? '' : tachDoi(x.l);
      if (!gy.length && x.w[0] !== x.l[0]) return; // tên riêng nước ngoài
      them(x.tu, x.den, dinh ? [dinh] : gy.map(function (g) { return hoaTheo(x.w, g); }), dinh ? 'viết dính nhau' : 'không đúng chính tả');
    });
    // Ai gõ lẫn thường lẫn cùng một chữ suốt bài: chữ bị báo ở hai cụm trở lên, mà cả bài hầu như không có chỗ nào viết đúng, thì báo luôn các chỗ còn lại
    Object.keys(nghi).forEach(function (w) {
      var n = nghi[w], k = khoa(w), h = HIEM[w] ? HIEM[w].tru : {}, con = [], dung = 0;
      if (!n.dung || n.lan < 2) return;
      tu.forEach(function (x, i) {
        if (x.l !== w || tenRieng(i) || ra.some(function (l) { return l.tu < x.den && l.den > x.tu; })) return;
        var a = khoa(ke(i, -1)), b = khoa(ke(i, 1)), a2 = tu[i - 2] ? khoa(tu[i - 2].l) : '', b2 = tu[i + 2] ? khoa(tu[i + 2].l) : '';
        if (x.nhan || DUNG[a + ' ' + k] || DUNG[k + ' ' + b] || h['<' + a] || h['>' + b] || BA[a2 + ' ' + a + ' ' + k] || BA[a + ' ' + k + ' ' + b] || BA[k + ' ' + b + ' ' + b2]) dung++; else con.push(x);
      });
      if (dung * 4 <= n.lan) con.forEach(function (x) { them(x.tu, x.den, [hoaTheo(x.w, n.dung)], 'lặp lại trong bài'); });
    });
    function quet(r, dung, ly) { var k; while ((k = r.exec(che))) if (them(k.index, k.index + k[0].length, [dung(k)], ly) && k.groups) ra[ra.length - 1].sau = k.groups.sau; }
    quet(new RegExp('(\\d[\\d.,]*)(' + DON_VI_CHU + ')(?![\\p{L}\\p{M}])', 'giu'), function (k) { return k[1] + ' ' + k[2]; }, 'dính chữ');
    quet(/[\p{L}\p{M}\d)]+[ \u00a0]+[,;:!?.](?=[\s]|$)/gu, function (k) { return k[0].replace(/[ \u00a0]+/, ''); }, 'thừa dấu cách');
    quet(/[\p{L}\p{M}\d)]+[ \u00a0]+[,;:!?](?=\p{L})/gu, function (k) { return k[0].replace(/[ \u00a0]+/, '') + ' '; }, 'sai dấu cách');
    quet(/(?:\p{L}*\p{Ll}[,;!?]|\p{L}{2,}\p{Ll}[.:](?=\p{Lu}))(?=(?<sau>[\p{L}\p{M}]+))/gu, function (k) { return k[0] + ' '; }, 'thiếu dấu cách');
    quet(/[!?]{2,}/g, function (k) { return k[0].indexOf('?') >= 0 ? '?' : '!'; }, 'thừa dấu câu');
    return ra.sort(theoCho);
  }
  var TRUOC_TEN = tap('ấp xã huyện tỉnh phường quận phố đường thôn làng bản xóm buôn núi sông suối hồ đảo chợ cầu nước vùng miền anh chị ông bà cô chú bác cậu em sư thầy bé nhà tên'); // "huyện Xuyên Mộc": chữ hoa đứng sau là tên riêng
  var KHOANG = new RegExp('^[ \\u00a0]*\\d[\\d.,–-]*[ \\u00a0]*(?:%|m|m2|cm|mm|km|kg|g|tạ|lít|độ|' + DON_VI_CHU + ')(?![\\p{L}\\p{M}])', 'iu'); // "khoản 4m" là "khoảng 4m", còn "khoản 2 Điều 8" thì đúng
  function dauSai(a, d) { // a gõ sai dấu so với d: 0 = đúng, 1 = thiếu dấu, 2 = nhầm một kiểu dấu, 3 = khác hẳn
    if (khoa(a) === khoa(d)) return 0;
    var x = tachThanh(a), y = tachThanh(d), sai = 0, thua = 0;
    if (x.thanh !== y.thanh) { sai++; if (x.thanh) thua = 1; }
    if ((a[0] === 'đ') !== (d[0] === 'đ')) { sai++; if (a[0] === 'đ') thua = 1; }
    var p = x.goc.replace(/^đ/, 'd'), q = y.goc.replace(/^đ/, 'd');
    if (p !== q) { sai++; for (var i = 0; i < p.length; i++) if (p[i] !== q[i] && /[ăâêôơư]/.test(p[i])) thua = 1; }
    return !thua ? 1 : sai === 1 ? 2 : 3;
  }
  function xetCum(truoc, a, b, sau) { // hai chữ a b đứng giữa truoc và sau ('$' là hết vế câu): trả về các cách viết đúng, hoặc null
    var cap = a + ' ' + b, c = CUM[khongDau(cap)], ka = khoa(a), kb = khoa(b);
    if (SAI_CUM[cap]) return [SAI_CUM[cap]];
    var ha = HIEM[a] ? HIEM[a].tru : {}, hb = HIEM[b] ? HIEM[b].tru : {};
    if (ha['>' + kb] || hb['<' + ka]) return null; // cụm có kể trong CHU_HIEM là viết đúng
    // "trời nóng nên tưới" thì đúng, còn "trời nóng nên." là "nóng lên": chữ "nên" không đứng cuối vế câu
    if (DUNG[ka + ' ' + kb] && !(DUNG[ka + ' ' + kb] > 1 && b === 'nên' && sau === '$')) return c && c[0][0] === 'tứ' && ka !== 'tư2' && /^(tre|măng|giống|khô|tươi|non|cây)$/.test(truoc) ? ['tứ quý'] : null; // "tre tư quy" là gõ sai tên giống, "thông tư quy định" thì đúng
    if (BA[khoa(truoc) + ' ' + ka + ' ' + kb] || BA[ka + ' ' + kb + ' ' + khoa(sau)]) return null;
    function oan(d) { // cụm d không phải cách sửa
      var x = khoa(d[0]) !== ka, y = khoa(d[1]) !== kb;
      return x && (DUNG[khoa(truoc) + ' ' + ka] || ha['<' + khoa(truoc)]) || y && (DUNG[kb + ' ' + khoa(sau)] || hb['>' + khoa(sau)]) || // chữ nghi sai lại thành cụm đúng với chữ ở phía bên kia
        y && /^(nên|chưa)$/.test(b) && sau !== '$' && DUNG[khoa(d[1]) + ' ' + khoa(sau)] !== 1 || // "đất nóng nên tưới", "măng chưa luộc": hai chữ này đi được với mọi chữ, chỉ báo khi hết vế câu hoặc chữ sau hợp với cách sửa
        x && a === 'nên' && sau !== '$' || // "trùn sợ sáng, nên luống phải tối"
        x && a === 'tro' && d[0] === 'cho' || y && b === 'tro' && d[1] === 'cho' || // tro bếp, tro trấu
        x && y && khacVung(a, d[0]) * khacVung(b, d[1]) < 0;
    }
    if (c) { // sai dấu: chọn cách viết phải sửa ít chữ nhất
      var tot = c.map(function (d) { var m = dauSai(a, d[0]), n = dauSai(b, d[1]); return { d: d, so: !oan(d) && (m && n ? m + n === 2 : m + n < 3) ? (m ? 1 : 0) + (n ? 1 : 0) : 9 }; }), it = Math.min.apply(null, tot.map(function (x) { return x.so; }));
      if (it < 9) return tot.filter(function (x) { return x.so === it; }).map(function (x) { return x.d.join(' '); });
    }
    var g = Object.keys(LAN[nghe(a) + ' ' + nghe(b)] || {}).filter(function (d) { d = d.split(' '); return lech(a, d[0]) < 2 && lech(b, d[1]) < 2 && !oan(d); }); // mỗi chữ chỉ lẫn một chỗ
    return g.length ? g : null;
  }
  function khacVung(a, d) { // lẫn kiểu miền Bắc (s/x, tr/ch, l/n, r/d) là 1, kiểu miền Nam (c/t, n/ng, hỏi/ngã) là -1: một người ít khi lẫn cả hai kiểu trong một cụm
    a = tachAm(a); d = tachAm(d);
    return a.am === d.am ? -1 : /^gi?$|^d$/.test(a.am) && /^gi$|^d$/.test(d.am) ? 0 : 1;
  }
  function theoCho(a, b) { return a.tu - b.tu; }
  function suaChinhTa(text, loi) { // chỉ sửa lỗi có đúng một cách sửa
    var s = nfc(text);
    loi.filter(function (l) { return l.dung.length === 1; }).slice().sort(function (a, b) { return b.tu - a.tu; }).forEach(function (l) { s = s.slice(0, l.tu) + l.dung[0] + s.slice(l.den); });
    return s;
  }

  return { nfc: nfc, khongDau: khongDau, dem: dem, tap: tap, tachThanh: tachThanh, khoa: khoa, dungLuat: dungLuat, coNghia: coNghia, goiY: goiY, theoCho: theoCho, chinhTa: chinhTa, suaChinhTa: suaChinhTa };
});
