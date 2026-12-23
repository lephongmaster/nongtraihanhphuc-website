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
delete m.cache.ma_cho;ql.post({action:'xinMa'});const c2=m.sent.at(-1).match(/\d{6}/)[0];for(let i=0;i<5;i++)ql.post({action:'dangNhap',code:'999'});A(!ql.post({action:'dangNhap',code:c2}).ok,'khóa sau 5 lần');
{const m2=require('./gas-gia-lap.js').make(),S=m2.sheets.SanPham;S.d.length=2;S.m=2;m2.ql.run("MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()");const r2=m2.ql.run("luu_({id:'AB1',name:'Hàng cuối',show:true},true)");A.equal(r2.id,'AB1');A.equal(S.d[2][0],'AB1');A.equal(S.m,3)}
{// bài viết: trang tính tự tạo khi cần, ghi đè theo mã, giữ địa chỉ và ngày đăng, chỉ bài đủ mới lên web, không đụng sản phẩm và đơn hàng
 const w=require('./gas-gia-lap.js').make(),S=w.sheets,loi=console.error;console.error=()=>{};w.ql.run("MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()");
 A(w.ql.post({action:'luuBai',post:{id:'BV1',tieuDe:'x'}}).auth);w.ql.post({action:'xinMa'});const tk=w.ql.post({action:'dangNhap',code:w.sent.at(-1).match(/\d{6}/)[0]}).token,p=(a,o)=>w.ql.post({action:a,token:tk,...o}),web=()=>w.ql.get({bai:'1'}),khac=()=>JSON.stringify([S.SanPham.d,S.BangGia.d,S.DonHang.d,S.CaiDat.d]),cu=khac(),cuaHang=JSON.stringify(w.old.get());
 A.deepEqual(p('ds').posts,[]);A.deepEqual(web(),{ok:true,tong:0,posts:[]});A(!S.BaiViet,'chỉ đọc thì không tạo trang tính');
 let r=p('luuBai',{post:{id:'BV1',tieuDe:'Bài nháp',html:'<p>a</p>',show:false}});A(r.ok,r.error);A(!('html' in r.post));A.deepEqual([r.post.show,r.post.dang,r.post.deleted],[false,0,false]);A(r.post.capNhat>0);
 A.deepEqual(S.BaiViet.d[0],['Mã','Tiêu đề','Nhóm','Tóm tắt','Địa chỉ trang','Nội dung','Ảnh bìa','Video','Hiện trên web','Đăng lúc','Cập nhật lúc','Đã xóa']);A.deepEqual(web(),{ok:true,tong:1,posts:[]});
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
 A.equal(khac(),cu);A.equal(JSON.stringify(w.old.get()),cuaHang);A.equal(w.ql.get().products.length,1);console.error=loi;
}
console.log('GAS OK');
