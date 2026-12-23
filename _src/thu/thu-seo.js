// Thử bộ chấm SEO của trang quản lý (_src/quan-ly/seo.js): không báo nhầm trên bài thật, bắt được lỗi gõ sai, bấm nút sửa thì mục đó hết báo.
// Chạy: node _src/thu/thu-seo.js  (đạt thì in "SEO CHẤM OK"). Không cần mạng, không cần trình duyệt.
const S=require('../quan-ly/seo.js'),A=require('assert'),fs=require('fs'),path=require('path'),D=path.resolve(__dirname,'../..')+'/kien-thuc/';
const muc=(r,ma)=>r.muc.find(m=>m.ma===ma),chua=r=>r.muc.filter(m=>!m.dat).map(m=>m.ma);

// 15 bài đang chạy trên web, lấy thẳng từ HTML
const g=(t,r)=>(r.exec(t)||[])[1]||'',bo=t=>t.replace(/<span class="nb">([^<]*)<\/span>/g,'$1');
const TAY=JSON.parse(fs.readFileSync(D+'../assets/bai-viet.json','utf8')).filter(x=>!x.id).map(x=>x.diaChi+'.html'); // không tính bài chủ web tự đăng
const BAI=fs.readdirSync(D).filter(f=>TAY.includes(f)).map(f=>{const t=bo(fs.readFileSync(D+f,'utf8')),than=g(t,/post-body">([\s\S]*?)<div class="src">/).replace(/<div class="yt"[\s\S]*?<\/div>/g,'').replace(/<\/b><span>/g,'</b> <span>').replace(/<\/div>(?=<div)/g,'</div> ');
 return{tieuDe:S.docBai('<p>'+g(t,/<h1>(.*?)<\/h1>/)+'</p>').chu,tomTat:S.docBai('<p>'+g(t,/<p class="lead">(.*?)<\/p>/)+'</p>').chu,diaChi:f.slice(0,-5),html:than,video:true}});
A(BAI.length>=15);

// 1. Bài thật: chính tả, câu quảng cáo không bị báo nhầm chỗ nào
for(const b of BAI){const r=S.baiViet({...b,khac:BAI.filter(x=>x!==b)});for(const ma of['chinh-ta','noi-qua'])A.deepEqual(muc(r,ma).chu.map(l=>l.sai+' → '+l.dung),[],b.diaChi+' '+ma);
 A(chua(r).every(ma=>ma==='link'),b.diaChi+' chưa đạt '+chua(r))}

// 2. Cố ý gõ sai từng kiểu trong bài thật: phải bắt được, và cách viết đúng phải nằm trong gợi ý
const CHU=S.nfc(BAI.map(b=>[b.tieuDe,b.tomTat,S.docBai(b.html).chu].join('\n')).join('\n')),boThanh=w=>w.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g,'').normalize('NFC'),doiDau=(a,b)=>w=>w.normalize('NFD').replace(a,b).normalize('NFC');
const KIEU={
 'thiếu dấu thanh (nước → nươc)':[/(?<![\p{L}\d])\p{L}*[^\x00-\x7f](?:p|t|c|ch)(?!\p{L})/gu,x=>/[^\x00-\x7f]/.test(boThanh(x))?boThanh(x):x,.97],
 'dính số với đơn vị (15 phút → 15phút)':[/\d (?:phút|giờ|ngày|tháng|năm|tiếng|cây|lần|người|búp|mét|tấn)(?!\p{L})/gu,x=>x.replace(' ',''),1],
 'thiếu dấu cách sau dấu phẩy':[/\p{Ll}{2,}, \p{L}+/gu,x=>x.replace(', ',','),1],
 'thừa dấu cách trước dấu câu':[/\p{L}{2,}[,.](?=\s)/gu,x=>x.replace(/([,.])/,' $1'),1],
 'sai phụ âm đầu (nghiệp → ngiệp)':[/(?<!\p{L})(?:ngh|gh)\p{L}*[^\x00-\x7f]\p{L}*/gu,x=>x.replace(/^(n?g)h/i,'$1'),1],
 'sai tên giống (Tứ Quý → Tư Quý)':[/tre Tứ Quý/g,()=>'tre Tư Quý',1],
 'hỏi thành ngã, mọi chữ (khoảng → khoãng)':[/(?<![\p{L}\d])\p{L}+(?!\p{L})/gu,doiDau('\u0309','\u0303'),.9],
 'ngã thành hỏi, mọi chữ (chữ → chử)':[/(?<![\p{L}\d])\p{L}+(?!\p{L})/gu,doiDau('\u0303','\u0309'),.9]
};
for(const[ten,[tim,sai,it]]of Object.entries(KIEU)){let n=0,bat=0,dung=0;
 for(const m of CHU.matchAll(tim)){const x=sai(m[0]);if(x===m[0])continue;n++;
  const dau=CHU.lastIndexOf('\n',m.index)+1,cau=CHU.slice(dau,(CHU+'\n').indexOf('\n',m.index)),vt=m.index-dau,loi=cau.slice(0,vt)+x+cau.slice(vt+m[0].length); // cả câu, để chữ trước và sau vẫn như thật
  const l=S.chinhTa(loi).filter(l=>l.tu<vt+x.length&&l.den>vt);if(l.length)bat++;if(l.some(k=>k.dung.some(d=>loi.slice(0,k.tu)+d+loi.slice(k.den)===cau)))dung++}
 console.log(' '+ten+': bắt '+bat+'/'+n+', gợi ý đúng '+dung);A(n>5,ten+' ít mẫu');A(bat>=n*it,ten);A(dung>=bat*.95,ten+' gợi ý sai')}

// 3. Một bài đăng bán hàng viết theo kiểu hay gặp trên Facebook
const FB={name:'MĂNG TỨ QUÝ PHƠI KHÔ!!!',cat:'Măng',unit:'túi',gia:0,anh:[],khac:[{id:'TQ01',name:'Cây giống tre Tứ Quý',desc:'Cây giống ươm sẵn 45 ngày.'}],
 desc:'1. THÔNG TIN SẢN PHẨM:\n- Xuât xứ: trồng tại vườn\n- Khối lượng: túi 500g\n- Măng giòn ngọt hơn các loại măng khác hiện nay, ngon nhất Việt Nam\n- Luộc 15phút rồi xào.Để nơi khô ráo\n#mangkho #nongsan'};
let r=S.sanPham(FB);A.deepEqual(chua(r),['ten-gon','cau-dau','nhoi','de-doc','chinh-ta','noi-qua','anh','gia']);
A.deepEqual(muc(r,'chinh-ta').chu.map(l=>[l.sai,...l.dung]),[['!!!','!'],['Xuât xứ','Xuất xứ'],['15phút','15 phút'],['xào.','xào. ']]);A.deepEqual(muc(r,'noi-qua').chu.map(l=>l.sai),['hơn các loại măng khác','ngon nhất']);
A.deepEqual(muc(r,'noi-qua').chu.map(l=>FB.desc.slice(l.tu,l.den)),['hơn các loại măng khác','ngon nhất']);

// 4. Bấm nút sửa nào thì mục đó phải hết báo (mẫu câu có chỗ trống thì chuyển thành mục "điền đủ chỗ")
const O={name:'name',desc:'desc',tieuDe:'tieuDe',tomTat:'tomTat',diaChi:'diaChi'};
function bam(cham,d){let n=0;for(const m of cham(d).muc)if(!m.dat){
  for(const x of m.nut||[]){n++;const d2={...d,[O[x.o]||x.o]:typeof x.gia==='function'?x.gia(S.docBai(d.html).chu).split('\n').map(k=>'<p>'+k+'</p>').join(''):x.gia},r2=cham(d2);A(muc(r2,m.ma).dat||muc(r2,'cho-trong'),m.ma+': bấm “'+x.nhan+'” mà vẫn báo: '+muc(r2,m.ma).loi)}
  if(m.ma==='chinh-ta'){n++;const d2={...d};for(const o of new Set(m.chu.map(l=>l.o)))if(o!=='html')d2[o]=S.suaChinhTa(d[o].trim(),m.chu.filter(l=>l.o===o));A.equal(muc(cham(d2),'chinh-ta').chu.filter(l=>l.o!=='html'&&l.dung.length===1).length,0,'sửa hết mà còn lỗi chính tả')}}
 return n}
const DAI='Cây giống tre Tứ Quý lấy măng ươm sẵn 45 ngày trong bầu, giao toàn quốc, hướng dẫn trồng tận tình cho bà con';
let nut=0;for(const d of[FB,{...FB,name:DAI},{...FB,name:'Măng tre (bản sao)',cum:'măng khô tứ quý'},{...FB,name:'Phân bò 🐄 0979.978.394 #phan',cat:'Phân bón',desc:'Phân bò ủ hoai của nông trại, bón cho tre và cây ăn trái, đóng bao gọn gàng, dễ chở về vườn. Bón quanh gốc mỗi năm hai lần. Bao 25kg.\nCòn hàng.'},{name:'',desc:'',anh:[],gia:0},
 {...FB,name:'𝗠𝗮̆𝗻𝗴 𝗸𝗵𝗼̂ Tứ Quý',desc:'𝗠𝗮̆𝗻𝗴 sạch'}])nut+=bam(S.sanPham,d);
for(const d of[{tieuDe:'CÁCH NGÂM MĂNG KHÔ NHANH MỀM',tomTat:'',diaChi:'Bai Viet 1',html:'<p>Măng khô ngâm nước vo gạo qua đêm rồi luộc hai lần, mở nắp cho bay mùi hăng. #mangkho #mang</p><p>CÁCH NGÂM MĂNG KHÔ ĐÚNG là thay nước.</p>'},{tieuDe:'5 lỗi hay gặp khi ngâm măng khô',tomTat:'x',diaChi:'123',html:''}])nut+=bam(S.baiViet,d);
A(nut>=18,'chỉ bấm được '+nut+' nút');

// Chữ gõ lẫn lặp lại thì đếm chung tiêu đề, tóm tắt, bài; lỗi nào cũng chỉ đúng chỗ trong ô của nó
{const b={tieuDe:'Kỹ thuật chồng tre Tứ Quý',tomTat:'Cách làm của nông trại,từng bước một cho bà con mới bắt đầu làm vườn.',diaChi:'x',html:'<p>Muốn có măng sớm thì phải chồng đúng cách.</p><p>Nhận cây thì chồng trong hai ngày.</p>'},chu={...b,html:S.docBai(b.html).chu},l=muc(S.baiViet(b),'chinh-ta').chu;
 A.deepEqual(l.map(x=>[x.o,x.sai]),[['tieuDe','thuật chồng'],['tomTat','trại,'],['html','phải chồng'],['html','chồng']]);for(const x of l)A.equal(chu[x.o].slice(x.tu,x.den),x.sai)}

// 5. Hàng tốt thì phải đạt đủ, không bắt bẻ thêm
r=S.sanPham({name:'Măng khô Tứ Quý phơi nắng, túi 500g',cat:'Măng',unit:'túi',gia:175000,anh:[{w:1200,h:1200}],khac:FB.khac,
 desc:'Măng khô làm từ búp măng tre Tứ Quý non của nông trại, phơi nắng tự nhiên, đóng túi 500g, giao toàn quốc.\n- Xuất xứ: trồng tại vườn\n- Cách dùng: ngâm nước rồi luộc nhiều lần, mở nắp, thay nước\n- Bảo quản: nơi khô ráo, dùng trong 12 tháng'});A.deepEqual(chua(r),[]);
// tên riêng nước ngoài, tiếng địa phương, địa chỉ, giờ giấc, kích thước: không phải lỗi
for(const c of['Giao tới Đắk Lắk, Krông Pắk, Buôn Ma Thuột.','Bón NPK 16-16-8, 0,5 kg mỗi gốc.','Hẹn 7h30, gọi 0979.978.394 hoặc xem https://nongtraihanhphuc.com/dat-hang.html','Quý bà con hoà nước tưới, thuỷ lợi, hòa, thủy, khoẻ, khỏe, kĩ, kỹ.','Củng cố bờ, đả kích, rỏ giọt, đon đả.','Bầu 12x20 cm, cao 50–60cm.','Xã Hồ Tràm, TP.HCM (cũ: Bà Rịa - Vũng Tàu)'])A.deepEqual(S.chinhTa(c).map(l=>l.sai),[],c);
A.deepEqual(S.chinhTa('Măng của bà Nguyễn Thị Xuât',['Xuât']),[],'chữ đã bỏ qua vẫn bị báo');

// 6. Căn cứ: Google nói thì phải dẫn tới trang của Google
for(const x of[...S.sanPham(FB).muc,...S.baiViet(BAI[0]).muc]){A(['google','uoc','luat'].includes(x.can),x.ma);if(x.can==='google')A(x.nguon.startsWith('https://developers.google.com/search/'),x.ma+' thiếu nguồn');if(!x.dat)A(x.loi&&x.sua&&(x.o||x.chu),x.ma+' thiếu lời hướng dẫn')}
A.equal(S.diaChi('Cách ngâm măng khô: 5 bước, không đắng!'),'cach-ngam-mang-kho-5-buoc-khong-dang');
// 7. Cụm chữ trong bài để gợi ý gắn link: dài trước ngắn sau, không cắt đôi tên riêng
A.deepEqual(S.cacCum('Cây giống tre Tứ Quý (đã ươm khoảng 45 ngày)'),['cây giống tre Tứ Quý','cây giống tre','cây giống']);
for(const x of BAI)for(const c of S.cacCum(x.tieuDe,true))A(x.tieuDe.replace(/\([^)]*\) /,'').toLowerCase().includes(c.toLowerCase())&&c.split(' ').length>2&&!/ Tứ$/.test(c),x.tieuDe+': '+c);
// kỹ thuật, kỷ niệm; dấu phẩy đứng sai chỗ
const KY='Kỷ thuật ngâm: rửa sạch măng ,ngâm nước';A.equal(S.suaChinhTa(KY,S.chinhTa(KY)),'Kỹ thuật ngâm: rửa sạch măng, ngâm nước');A.deepEqual(S.chinhTa('Kỷ niệm ba thập kỷ trồng tre, thế kỷ 21.'),[]);

const lau=process.hrtime.bigint();for(let i=0;i<20;i++)S.baiViet(BAI[0]);const ms=Number(process.hrtime.bigint()-lau)/2e7;A(ms<60,'chấm một bài mất '+ms+'ms');
console.log('SEO CHẤM OK');
