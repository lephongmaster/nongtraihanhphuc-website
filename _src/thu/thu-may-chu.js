// Thử máy chủ quản lý sản phẩm (QuanLy.gs) cùng máy chủ nhận đơn (Code.gs) trên Google giả lập.
// Chạy: node _src/thu/thu-may-chu.js  (đạt thì in "GAS OK"; các dòng Error: ... ở giữa là lỗi cố ý gây ra để thử)
const A=require('assert'),m=require('./gas-gia-lap.js').make(),{ql,old,sheets}=m;
const before=JSON.stringify(old.get());
ql.run('caiDatQuanLy=caiDatQuanLy;MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()');
A.equal(JSON.stringify(old.get()),before,'cài xong web cũ không đổi');
A(ql.post({action:'ds'}).auth);A(ql.post({action:'luu',token:'x'.repeat(64)}).auth);
A.deepEqual(ql.post({action:'xinMa'}).via,['Telegram','email']);A(!ql.post({action:'xinMa'}).ok);
const code=m.sent[0].match(/\d{6}/)[0];
A(!ql.post({action:'dangNhap',code:code==='000000'?'1':'000000'}).ok);
const t=ql.post({action:'dangNhap',code}).token;A(t);A(!ql.post({action:'dangNhap',code}).ok,'mã 1 lần');
const p=(a,o)=>ql.post({action:a,token:t,...o});
let ds=p('ds');A.equal(ds.products.length,1);A.equal(ds.orders[0].status,'Mới');A.equal(ds.products[0].price,35000);
// sửa TQ01 không đổi gì -> web cũ y nguyên
const q=ds.products[0];A(p('luu',{product:{...q,images:q.image.split(' ')}}).ok);
A.equal(JSON.stringify(old.get()),before,'lưu lại nguyên trạng không đổi web cũ');
let r=p('luu',{isNew:true,product:{id:'SP01',name:'=HYPERLINK("x")',basePrice:0,unit:'kg',desc:'- a\n- b',images:['https://drive.google.com/thumbnail?id=abc&sz=w1200','javascript:alert(1)','x y'],show:true,cat:'Măng',old:90000,badge:'Mới',
 variants:[{name:'1-2',tiers:[{min:1,price:50000},{min:10,price:40000}]},{name:'Lớn',tiers:[{min:1,price:70000}]}]}});
A(r.ok,r.error);A.equal(r.product.variants[0].name,'1-2');A.equal(r.product.name,'=HYPERLINK("x")');A.equal(r.product.image.split(' ').length,1);A.equal(r.product.desc,'- a\n- b');
A.equal(sheets.SanPham.d[2][0],'SP01','dòng mới nằm ngay dưới sản phẩm cuối');A.equal(sheets.SanPham.d[3][6],false);A.equal(sheets.SanPham.d.length,1000);A(!p('luu',{isNew:true,product:{id:'SP01',name:'zz'}}).ok);A(!p('luu',{isNew:true,product:{id:'01',name:'zz'}}).ok);
let o=old.get().products;A.equal(o.length,2);A.equal(o[1].priceMax,70000);A.equal(JSON.stringify(o[0]),JSON.stringify(JSON.parse(before).products[0]));
A.deepEqual(ql.get().products.map(x=>x.id),['SP01','TQ01'].sort((a,b)=>0));
A.equal(sheets.BangGia.d[1][0],'VIDU');
let od=old.post({name:'Ban',phone:'0912345679',address:'abcdef',items:[{id:'SP01',variant:'1-2',qty:10}]});A(od.ok);
A.equal(p('ds').orders[0].total,400000);A(p('don',{id:od.orderId,status:'Đã giao'}).ok);A.equal(p('ds').orders[0].status,'Đã giao');A(!p('don',{id:od.orderId,status:'x'}).ok);
A(p('sapXep',{ids:['TQ01','SP01']}).ok);A.deepEqual(p('ds').products.map(x=>x.id),['TQ01','SP01']);
A(p('hien',{id:'SP01',value:false}).ok);A.equal(ql.get().products.length,1);A.equal(old.get().products.length,1);
A(p('luu',{product:{...r.product,name:'Đổi giá',basePrice:12000,variants:[],images:[],show:true}}).ok);A.equal(old.get().products[1].price,12000);
A(p('xoa',{id:'SP01',value:true}).ok);A.equal(old.get().products.length,1);A(p('ds').products[1].deleted);
A(p('anh',{type:'image/jpeg',data:Buffer.concat([Buffer.from('ffd8ffe0','hex'),Buffer.alloc(200)]).toString('base64')}).url.includes('thumbnail'));
A(!p('anh',{type:'image/jpeg',data:Buffer.alloc(300,65).toString('base64')}).ok);A(!p('anh',{type:'text/html',data:'aaaa'}).ok);
A.equal(m.folders.length,1);A.equal(m.perms.length,1);A.equal(m.files[0].parents[0],'F1');m.trash.F1=true;p('anh',{type:'image/jpeg',data:Buffer.concat([Buffer.from('ffd8ffe0','hex'),Buffer.alloc(200)]).toString('base64')});A.equal(m.files[1].parents[0],'F2','thư mục mới khi thư mục cũ ở thùng rác');A(p('dangXuat').ok);A(p('ds').auth);
m.tua(61e3);ql.post({action:'xinMa'});const c2=m.sent.at(-1).match(/\d{6}/)[0];for(let i=0;i<5;i++)ql.post({action:'dangNhap',code:'999'});A(!ql.post({action:'dangNhap',code:c2}).ok,'khóa sau 5 lần');
{const m2=require('./gas-gia-lap.js').make(),S=m2.sheets.SanPham;S.d.length=2;S.m=2;m2.ql.run("MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()");const r2=m2.ql.run("luu_({id:'AB1',name:'Hàng cuối',show:true},true)");A.equal(r2.id,'AB1');A.equal(S.d[2][0],'AB1');A.equal(S.m,3)}
{// bài viết: trang tính tự tạo khi cần, ghi đè theo mã, giữ địa chỉ và ngày đăng, chỉ bài đủ mới lên web, không đụng sản phẩm và đơn hàng
 const w=require('./gas-gia-lap.js').make(),S=w.sheets,loi=console.error;console.error=()=>{};w.ql.run("MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()");
 A(w.ql.post({action:'luuBai',post:{id:'BV1',tieuDe:'x'}}).auth);w.ql.post({action:'xinMa'});const tk=w.ql.post({action:'dangNhap',code:w.sent.at(-1).match(/\d{6}/)[0]}).token,p=(a,o)=>w.ql.post({action:a,token:tk,...o}),web=()=>w.ql.get({bai:'1'}),khac=()=>JSON.stringify([S.SanPham.d,S.BangGia.d,S.DonHang.d,S.CaiDat.d]),cu=khac(),cuaHang=JSON.stringify(w.old.get());
 A.deepEqual(p('ds').posts,[]);A.deepEqual(web(),{ok:true,tong:0,an:[],posts:[]});A(!S.BaiViet,'chỉ đọc thì không tạo trang tính');
 let r=p('luuBai',{post:{id:'BV1',tieuDe:'Bài nháp',html:'<p>a</p>',show:false}});A(r.ok,r.error);A(!('html' in r.post));A.deepEqual([r.post.show,r.post.dang,r.post.deleted],[false,0,false]);A(r.post.capNhat>0);
 A.deepEqual(S.BaiViet.d[0],['Mã','Tiêu đề','Nhóm','Tóm tắt','Địa chỉ trang','Nội dung','Ảnh bìa','Video','Hiện trên web','Đăng lúc','Cập nhật lúc','Đã xóa']);A.deepEqual(web(),{ok:true,tong:1,an:[],posts:[]});
 r=p('hienBai',{id:'BV1',value:true});A(/còn thiếu nhóm bài, tóm tắt từ 50 ký tự, ảnh bìa hoặc video, địa chỉ trang/.test(r.error),r.error);
 const html='<h2>=1+1 &amp; “ngoặc”</h2><p>Dòng một<br>dòng hai</p>\n<ol start="2"><li>Rửa</li></ol>',day={id:'BV2',tieuDe:'=Cách ngâm măng khô',nhom:'Chế biến măng',tomTat:'Ngâm rồi luộc nhiều lần, mở nắp nồi và đổ nước sau mỗi lần luộc.',diaChi:'2026-12',html,bia:'https://drive.google.com/thumbnail?id='+'a'.repeat(33)+'&sz=w1200',video:'',show:true};
 r=p('luuBai',{post:day});A(r.ok,r.error);const b1=web().posts[0];A.equal(b1.html,html);A.equal(b1.tieuDe,day.tieuDe);A.equal(b1.diaChi,'2026-12');A.equal(b1.bia,day.bia);A(b1.dang>0&&b1.capNhat>=b1.dang);A.equal(web().tong,2);A(!('show' in b1));
 r=p('luuBai',{post:{...day,tieuDe:'Cách ngâm măng khô Tứ Quý',diaChi:'dia-chi-khac'}});A(r.ok,r.error);A.equal(S.BaiViet.getLastRow(),3,'lưu lại không sinh dòng mới');const b2=web().posts[0];A.deepEqual([b2.diaChi,b2.dang,b2.tieuDe],['2026-12',b1.dang,'Cách ngâm măng khô Tứ Quý']);
 A(/đã có bài khác dùng/.test(p('luuBai',{post:{...day,id:'BV3'}}).error));A(/dài quá/.test(p('luuBai',{post:{...day,html:'a'.repeat(45001)}}).error));A(/ảnh bìa hoặc video/.test(p('luuBai',{post:{...day,id:'BV4',diaChi:'x-y',bia:'https://x.vn/a.jpg'}}).error));A(!p('luuBai',{post:{...day,id:'1"'}}).ok);A.equal(S.BaiViet.getLastRow(),3);
 A.equal(p('docBai',{id:'BV2'}).post.html,html);A(!p('docBai',{id:'KHONGCO'}).ok);
 A(p('hienBai',{id:'BV2',value:false}).ok);A.deepEqual([web().tong,web().posts.length],[2,0]);r=p('hienBai',{id:'BV2',value:true});A.equal(r.post.dang,b1.dang,'ngày đăng giữ nguyên');A.equal(r.post.capNhat,b2.capNhat,'ẩn rồi hiện không tính là sửa bài');
 r=p('xoaBai',{id:'BV2',value:true});A.deepEqual([r.post.deleted,r.post.show],[true,false]);A.equal(web().posts.length,0);r=p('xoaBai',{id:'BV2',value:false});A.deepEqual([r.post.deleted,r.post.show],[false,false]);
 for(let i=5;i<9;i++)A(p('luuBai',{post:{...day,id:'BV'+i,diaChi:'bai-'+i,html:'<p>'+'ă'.repeat(44000)+'</p>'}}).ok);A.equal(web().posts.length,4,'dài hơn mức nhớ tạm vẫn đọc được');
 S.BaiViet.m=S.BaiViet.getLastRow();A(p('luuBai',{post:{...day,id:'BVCUOI',diaChi:'bai-cuoi'}}).ok,'hết dòng thì thêm dòng');
 // bài viết sẵn trong mã nguồn mang mã CU-<địa chỉ>: đang hiện thì nằm trong posts, ẩn hoặc xóa thì mã nằm trong an; bài thường bị ẩn thì không kể ra
 const CU='5-sai-lam-khi-trong-tre-qua-thua',an=()=>web().an;A.deepEqual(an(),[]);A(p('luuBai',{post:{...day,id:'CU-'+CU,diaChi:CU}}).ok);A.deepEqual(an(),[]);A(p('hienBai',{id:'CU-'+CU,value:false}).ok);A(p('hienBai',{id:'BV5',value:false}).ok);A.deepEqual(an(),['CU-'+CU]);A(p('hienBai',{id:'CU-'+CU,value:true}).ok);A.deepEqual(an(),[]);A(p('xoaBai',{id:'CU-'+CU,value:true}).ok);A.deepEqual(an(),['CU-'+CU]);A(!web().posts.some(b=>b.id==='CU-'+CU));
 A.equal(khac(),cu);A.equal(JSON.stringify(w.old.get()),cuaHang);A.equal(w.ql.get().products.length,1);console.error=loi;
}
{// video mới: hỏi trước, chủ web bấm Có mới cho lên web; chỉ người đã đăng nhập trả lời được; người lạ gọi bao nhiêu cũng không làm gửi thêm tin
 const w=require('./gas-gia-lap.js').make(),S=w.sheets,loi=console.error;console.error=()=>{};w.ql.run("MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()");
 const V1='aaaaaaaaaa1',V2='=bbbbbbbbb2'.replace('=','-'),V3='12345678901',V4='1e234567890',ten='=HYPERLINK("https://x.vn","<b>Măng & tre</b>")',tep=(...a)=>{w.web.tep=JSON.stringify({web:{},cho:a.map(([id,t])=>({id,t,d:'2026-12-24',n:'trong-tre'})),bo_qua:[]})},tin=()=>[w.sent.length,w.mail.length];
 A(w.ql.post({action:'video',id:V1,co:true,nhom:'trong-tre'}).auth,'chưa đăng nhập thì không trả lời được');A(w.ql.post({action:'video',id:V1,co:true,nhom:'trong-tre',token:'x'.repeat(64)}).auth);A(!S.DuyetVideo);
 w.ql.post({action:'xinMa'});const tk=w.ql.post({action:'dangNhap',code:w.sent.at(-1).match(/\d{6}/)[0]}).token,p=(a,o)=>w.ql.post({action:a,token:tk,...o}),web=()=>w.ql.get({video:'1'}),khac=()=>JSON.stringify([S.SanPham.d,S.BangGia.d,S.DonHang.d,S.CaiDat.d]),cu=khac(),cuaHang=JSON.stringify(w.old.get()),hang=JSON.stringify(w.ql.get());
 A.deepEqual(p('ds').videos,[]);A.deepEqual(web(),{ok:true,video:[]});A(!S.DuyetVideo,'chỉ đọc thì không tạo trang tính');
 for(const [o,l] of [[{id:'ngan',co:true,nhom:'trong-tre'},/Mã video/],[{id:V1+'x',co:true,nhom:'trong-tre'},/Mã video/],[{id:'aaaa"onload=',co:true,nhom:'trong-tre'},/Mã video/],[{id:[V1],co:'yes',nhom:'trong-tre'},/Câu trả lời/],[{id:V1,nhom:'trong-tre'},/Câu trả lời/],[{id:V1,co:1,nhom:'trong-tre'},/Câu trả lời/],
  [{id:V1,co:true},/Chọn nhóm/],[{id:V1,co:true,nhom:'../x'},/Nhóm/],[{id:V1,co:true,nhom:'=1+1'},/Nhóm/],[{id:V1,co:true,nhom:'Trồng tre'},/Nhóm/],[{id:V1,co:false,nhom:'a,,b'},/Nhóm/],[{id:V1,co:true,nhom:Array(9).fill('a').join(',')},/Nhóm/]]){const r=p('video',o);A(!r.ok&&l.test(r.error),JSON.stringify([o,r]))}
 A(!S.DuyetVideo,'câu trả lời sai thì không ghi gì');
 let r=p('video',{id:V1,ten,co:true,nhom:'trong-tre,cham-soc'});A(r.ok,r.error);A.deepEqual([r.video.id,r.video.ten,r.video.co,r.video.nhom,r.video.luc>0],[V1,ten,true,'trong-tre,cham-soc',true]);A.deepEqual(S.DuyetVideo.d[0],['Mã video','Tên video','Đưa lên web','Nhóm','Trả lời lúc','Đã nhắn lúc']);A.equal(S.DuyetVideo.d[1][2],'Có');
 A.deepEqual(web(),{ok:true,video:[{id:V1,co:true,nhom:'trong-tre,cham-soc'}]},'không đưa tên video ra ngoài');
 for(const id of [V2,V3,V4])A(p('video',{id,ten:'1/2',co:false}).ok,id);A.deepEqual(web().video.map(v=>[v.id,v.co]),[[V1,true],[V2,false],[V3,false],[V4,false]],'mã trông như con số vẫn là chữ');A.equal(p('ds').videos[1].ten,'1/2');
 A(p('video',{id:V1,ten,co:false}).ok);A.deepEqual(web().video[0],{id:V1,co:false,nhom:''});r=p('video',{id:V1,ten,co:null});A.deepEqual([r.video.co,r.video.luc],[null,0]);A.deepEqual(web().video.map(v=>v.id),[V2,V3,V4],'rút câu trả lời thì coi như chưa trả lời');A.equal(S.DuyetVideo.getLastRow(),5,'đổi ý không sinh dòng mới');
 // chủ web sửa thẳng trong bảng tính
 S.DuyetVideo.d[1][2]='có ';S.DuyetVideo.d[1][3]='<script>';S.DuyetVideo.d[2][2]=true;S.DuyetVideo.d[3][2]='ko';S.DuyetVideo.d[4][0]='rác';S.DuyetVideo.d.push([V1,'trùng','Không','','','']);w.tua(61e3);A.deepEqual(web().video,[{id:V1,co:true,nhom:''},{id:V2,co:true,nhom:''},{id:V3,co:false,nhom:''}],'dòng rác bị bỏ, trùng mã thì dòng trên được tính');
 // nhắn chủ web
 const nhac=()=>{w.tua(301e3);return w.ql.get({nhac:'1'})};let n0=tin();A.equal(nhac().ok,false,'web chưa có tệp');w.web.tep='{hỏng';A.equal(nhac().ok,false);w.web.tep='{"cho":5}';A.equal(nhac().ok,false);w.web.tep='{"cho":[null,5,{},{"id":"x"},{"id":["'+V1+'"]},{"id":{"a":1}}]}';A.deepEqual(nhac(),{ok:true,nhan:0});tep([V1,'đã trả lời']);A.deepEqual(nhac(),{ok:true,nhan:0});A.deepEqual(tin(),n0);
 const M1='mmmmmmmmmm1',M2='mmmmmmmmmm2',M3='mmmmmmmmmm3';tep([M1,'Măng <b>khô</b> & tre\n\n🔐 Mã'],[M2,'=1+1']);A.deepEqual(nhac(),{ok:true,nhan:2});A.deepEqual(tin(),[n0[0]+1,n0[1]+1],'gộp vào một tin');A(w.sent.at(-1).includes('• Măng &lt;b&gt;khô&lt;/b&gt; &amp; tre 🔐 Mã\n• =1+1\n')&&/bấm Có hoặc Không/.test(w.sent.at(-1)));A(w.mail.at(-1).body.includes('• Măng <b>khô</b> & tre 🔐 Mã\n'));A.equal(w.mail.at(-1).subject,'Có video mới, đưa lên web không?');
 A.deepEqual(p('ds').videos.slice(-2).map(v=>[v.id,v.co]),[[M1,null],[M2,null]]);A.equal(p('ds').videos.at(-1).ten,'=1+1');A.deepEqual(web().video.map(v=>v.id),[V1,V2,V3],'mới nhắn, chưa trả lời: không báo là được lên web');
 n0=tin();const g0=w.web.goi.length;for(let i=0;i<2000;i++){w.ql.get({nhac:'1',video:'1',cho:'[{"id":"xxxxxxxxxxx"}]'});w.tua(3e3)}A.deepEqual(tin(),n0,'gọi liên tục không gửi thêm tin');A(w.web.goi.length-g0<=21,'và 5 phút mới tải web một lần');
 const dong=S.DuyetVideo.getLastRow();A(p('video',{id:M1,ten:'x',co:true,nhom:'trong-tre'}).ok);A.equal(S.DuyetVideo.getLastRow(),dong);A(S.DuyetVideo.d[dong-2][5]>0,'còn dấu đã nhắn');A(p('video',{id:M1,ten:'x',co:null}).ok);A.deepEqual(nhac(),{ok:true,nhan:0});A.deepEqual(tin(),n0,'rút câu trả lời thì không nhắn lại');
 // không gửi được thì lượt sau nhắn lại; video chủ web vừa trả lời trong lúc gửi thì giữ nguyên câu trả lời
 tep([M1,'a'],[M3,'Video ba'],['mmmmmmmmmm4','Video bốn']);w.web.telegram=w.web.email=false;w.ql.run("var gui_=nhanTin_;nhanTin_=function(a,b){luuVideo_({id:'mmmmmmmmmm4',ten:'Video bốn',co:true,nhom:'trong-tre'});return gui_(a,b)}");A.equal(nhac().ok,false);A.deepEqual(p('ds').videos.slice(-2).map(v=>[v.id,v.co]),[[M2,null],['mmmmmmmmmm4',true]]);w.ql.run('nhanTin_=gui_');
 w.web.email=true;A.deepEqual(nhac(),{ok:true,nhan:1},'một kênh gửi được là đủ');A.deepEqual(tin(),[n0[0],n0[1]+1]);A(/• Video ba\n/.test(w.mail.at(-1).body));w.web.telegram=true;A.deepEqual(nhac(),{ok:true,nhan:0});
 tep(...Array.from({length:7},(_,i)=>['nnnnnnnnnn'+i,'Tên '+i]));S.DuyetVideo.m=S.DuyetVideo.getLastRow();A.deepEqual(nhac(),{ok:true,nhan:7},'hết dòng thì thêm dòng');A(/có 7 video mới/.test(w.sent.at(-1))&&/• Tên 4\nvà 2 video nữa/.test(w.sent.at(-1))&&!/Tên 5/.test(w.sent.at(-1)));
 A(w.web.goi.every(u=>/^https:\/\/(api\.telegram\.org\/botT\/sendMessage$|nongtraihanhphuc\.com\/assets\/video\.json\?\d+$)/.test(u)),'chỉ gọi đúng hai địa chỉ');
 A.equal(khac(),cu,'sản phẩm, giá, đơn hàng không đổi');A.equal(JSON.stringify(w.old.get()),cuaHang);A.equal(JSON.stringify(w.ql.get()),hang);A.deepEqual(w.ql.get({bai:'1'}),{ok:true,tong:0,an:[],posts:[]});A(p('dangXuat').ok);A(p('video',{id:V1,co:true,nhom:'trong-tre'}).auth);console.error=loi;
}
console.log('GAS OK');
