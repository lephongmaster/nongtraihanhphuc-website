// Thử phần soi chính tả của trang quản lý (_src/quan-ly/chinh-ta.js): chữ viết đúng không bị báo, lỗi hay gặp phải bắt được.
// Chạy: node _src/thu/thu-chinh-ta.js  (đạt thì in "CHÍNH TẢ OK"). Thêm tên một tệp chữ thì chỉ soi tệp đó và in ra các chỗ bị báo.
const C=require('../quan-ly/chinh-ta.js'),A=require('assert'),fs=require('fs'),path=require('path'),G=path.resolve(__dirname,'../..')+'/';
const doc=f=>fs.readFileSync(f,'utf8').normalize('NFC'),bao=t=>C.chinhTa(t).map(l=>`[${l.sai} → ${l.dung.join(', ')||'?'}] (${l.ly}) …${t.slice(Math.max(0,l.tu-30),l.den+30).replace(/\n/g,' ')}…`);
if(process.argv[2]){const b=bao(doc(process.argv[2]));console.log(b.join('\n')||'Không thấy lỗi nào');process.exit()}

// 1. Chữ viết đúng: các câu, bài tự soạn để thử và mọi bài đang có trên web
const DUNG=doc(__dirname+'/chinh-ta-dung.txt').replace(/^#.*$/gm,''),the=t=>t.replace(/<\/b><span>/g,' ').replace(/<\/?(?:b|strong|em|i|a|span)\b[^>]*>/g,'').replace(/<[^>]+>/g,'\n').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&[lg]t;/g,' ');
const BAI=JSON.parse(doc(G+'assets/bai-viet.json')).filter(x=>!x.id).map(x=>the((/<article[\s\S]*?<\/article>/.exec(doc(`${G}kien-thuc/${x.diaChi}.html`))||[''])[0].split('<div class="src">')[0])).join('\n');
A(BAI.length>15000);A.deepEqual(bao(DUNG),[]);A.deepEqual(bao(BAI),[]);

// 2. Lỗi hay gặp: "viết sai > chữ đúng phải có trong gợi ý"
const SAI=`Rửa xạch măng > sạch|phơi cho xạch > sạch|xạch sẽ > sạch|sử lý đất > xử lý|xắp xếp > sắp|sản suất > xuất|suất sứ > xuất xứ|xuất sứ > xuất xứ|bổ xung > sung|xinh sôi > sinh|xinh sản > sinh|xâu bệnh > sâu|cây xinh trưởng > sinh
chồng tre > trồng|chồng cây > trồng|trăm sóc > chăm|châm sóc > chăm|chăm xóc > sóc|trở hàng > chở|dao hàng > giao|da rễ > ra|dễ tre > rễ|làm dàu > giàu|dữ ẩm > giữ|giử ẩm > giữ|tưới lước > nước|bón nân > lân|phân nân > lân
trồng lấm > nấm|thu hoặch > hoạch|cắt măn > măng|bán buông > buôn|năng xuất > suất|khoản cách > khoảng|chánh nắng > tránh|chánh xa > tránh|triết cành > chiết|dâm cành > giâm|giâm mát > râm|chòi non > chồi|trồi non > chồi|đâm trồi > chồi|mọc trồi > chồi
kinh ngiệm > nghiệm|nghành > ngành|ngề nông > nghề|gép cành > ghép|măng lon > non|lấu canh > nấu|nước lóng > nóng|nước nạnh > lạnh|phơi lắng > nắng|xương sớm > sương|suất khẩu > xuất|sâu xát > sát|xa mạc > sa|tre chúc > trúc|che trúc > tre
trất lượng > chất|chất lượn > lượng|trữ được nâu > lâu|bảo quản nâu > lâu|dảm giá > giảm|rảm giá > giảm|giá dẻ > rẻ|giá giẻ > rẻ|dao tận nơi > giao|xố lượng > số|số nượng > lượng|trọng nượng > lượng|món ngôn > ngon|rau xạch > sạch|thơm ngôn > ngon
dòn ngọt > giòn|ròn ngọt > giòn|giòn dụm > rụm|xấy khô > sấy|phơi xương > sương|dau củ > rau|chái cây > trái|gốc che > tre|bụi che > tre|cây che > tre|lá che > tre|bón fân > phân|đất xét > sét|đất xỏi > sỏi|tơi sốp > xốp|đào hố xâu > sâu
xâu 50cm > sâu|cách nhao > nhau|nứa tre > lứa|nứa măng > lứa|chước khi > trước|chồng vào > trồng|chong vườn > trong|bên chong > trong|chung bình > trung|tập chung > trung|chung tâm > trung|trương trình > chương|trồng chọt > trọt|chồng trọt > trồng|trăn nuôi > chăn
bàn dao cho khách > giao|cửa hang bán lẻ > hàng|Trời bắt đầu nóng nên. > lên|Hạt đã nên mầm. > lên|nguyên niệu > liệu|vệ xinh vườn > sinh|hướng dẩn trồng > dẫn|bão quản nơi khô > bảo|sửa chua > sữa|dinh dưởng > dưỡng|rể con > rễ|fơi nắng > phơi`.split(/[|\n]/).map(x=>x.split(' > '));
const sot=SAI.filter(([s,d])=>!C.chinhTa(s).some(l=>l.dung.some(x=>x.toLowerCase().includes(d))));A.deepEqual(sot,[]);

// 3. Lẫn cùng một chữ suốt bài thì chỗ nào cũng báo; bài có dùng chữ đó đúng nghĩa, hoặc chủ web đã bấm "Bỏ qua", thì chỉ báo các cụm chắc sai
const LAP='Kỹ thuật chồng tre Tứ Quý. Muốn có măng sớm thì phải chồng đúng cách. Bà con nhận cây thì chồng trong hai ngày.',lap=(t,bo)=>C.chinhTa(t,bo).map(l=>l.sai);
A.deepEqual(lap(LAP),['thuật chồng','phải chồng','chồng']);A.equal(C.suaChinhTa(LAP,C.chinhTa(LAP)),LAP.replace(/chồng/g,'trồng'));
A.deepEqual(lap(LAP+' Vợ chồng tôi làm vậy.'),['thuật chồng','phải chồng']);A.deepEqual(lap(LAP,['phải chồng']),['thuật chồng']);A.deepEqual(lap(LAP,['chồng']),['thuật chồng','phải chồng']);

// Chữ trùng tên có sẵn của máy (constructor) từng làm bài không mở được
A.deepEqual(C.chinhTa('Hàm constructor này ko phải toString.').map(l=>[l.sai,...l.dung]),[['ko','không']]);

// 4. Cố ý gõ lẫn từng chữ một trong các bài đúng ở trên, chữ nào thành một chữ khác có nghĩa cũng tính: xem bắt được bao nhiêu phần trăm
const doi=(a,b)=>w=>w.replace(a,b),dau=(a,b)=>w=>w.normalize('NFD').replace(a,b).normalize('NFC'),NG='[aăâeêoôơuư]',goc=w=>w.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g,'').normalize('NFC');
const KIEU={'s thành x':doi(/^s/,'x'),'x thành s':doi(/^x/,'s'),'tr thành ch':doi(/^tr/,'ch'),'ch thành tr':doi(/^ch/,'tr'),'l thành n':doi(/^l/,'n'),'n thành l':doi(/^n(?![gh])/,'l'),'r thành d':doi(/^r/,'d'),'d thành r':doi(/^d/,'r'),
 'gi thành d':w=>new RegExp('^gi'+NG).test(goc(w))?w.replace(/^gi/,'d'):w,'d thành gi':w=>new RegExp('^d'+NG).test(goc(w))?w.replace(/^d/,'gi'):w,'ng thành n':doi(/ng$/,'n'),'n thành ng':w=>/[^iêy]n$/.test(goc(w))?w+'g':w,
 'c thành t':doi(/c$/,'t'),'t thành c':w=>/[^iêy]t$/.test(goc(w))?w.replace(/t$/,'c'):w,'hỏi thành ngã':dau('\u0309','\u0303'),'ngã thành hỏi':dau('\u0303','\u0309')};
const T=DUNG+'\n'+BAI,tu=[...T.matchAll(/[\p{L}\p{M}]+/gu)].map(m=>[m[0],m.index]);let tb=0,tn=0;
for(const k in KIEU){let b=0,n=0;tu.forEach(([w,i],j)=>{const l=w.toLowerCase();if(w!==l&&w.slice(1)!==l.slice(1))return;let x=KIEU[k](l);if(x===l)return;if(w!==l)x=x[0].toUpperCase()+x.slice(1);
  const a=tu[Math.max(0,j-2)][1],z=tu[Math.min(tu.length-1,j+2)],p=i-a;n++;if(C.chinhTa(T.slice(a,i)+x+T.slice(i+w.length,z[1]+z[0].length)).some(l=>l.tu<p+x.length&&l.den>p))b++});
 tb+=b;tn+=n;console.log(` ${k}: bắt ${b}/${n} (${Math.round(100*b/n)}%)`);A(b/n>.6,k)}
console.log(` tất cả: ${tb}/${tn} (${Math.round(100*tb/tn)}%)`);A(tb/tn>.84);
console.log('CHÍNH TẢ OK');
