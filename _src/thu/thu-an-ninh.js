// Diễn tập phá máy chủ trên Google giả lập, không đụng web thật. Chạy: node _src/thu/thu-an-ninh.js  (đạt thì in "AN NINH OK")
const A=require('assert'),crypto=require('crypto'),{make}=require('./gas-gia-lap.js'),P=6e4,H=36e5,N=24*H;
console.error=()=>{};
const yc=()=>crypto.randomBytes(16).toString('hex'),ma=t=>t.replace(/<\/?code>/g,'').match(/quản lý: (\d+)/)[1];
function xin(m,may){const y=yc(),r=m.ql.post({action:'xinMa',yc:y,may});if(!r.ok)return r;const code=ma(m.sent.at(-1));return{...r,y,code,vao:(c=code)=>m.ql.post({action:'dangNhap',yc:y,code:c,may})}}
const vao=(m,may)=>{const t=xin(m,may).vao().token;A(t);return t},ds=(m,t)=>m.ql.post({action:'ds',token:t}).ok===true;

{// đăng nhập thường: mã 8 số, dùng một lần, hết hạn sau 10 phút kể cả khi có người gõ sai, chỉ đúng trình duyệt vừa xin mới dùng được
 const m=make();let r=xin(m);A.equal(r.so,8);A(/^\d{8}$/.test(r.code));A.deepEqual(r.via,['Telegram','email']);A(m.sent[0].includes('<code>'+r.code+'</code>'));A(m.mail[0].body.includes(': '+r.code)&&!/<code>/.test(m.mail[0].body));
 A(/hết hạn/.test(m.ql.post({action:'dangNhap',yc:yc(),code:r.code}).error),'trình duyệt khác cầm đúng mã cũng không vào được');A(/hết hạn/.test(m.ql.post({action:'dangNhap',code:r.code}).error));
 A(/còn 4 lần/.test(r.vao('1').error));m.tua(9*P);A(/còn 3 lần/.test(r.vao('1').error));m.tua(2*P);A(/hết hạn/.test(r.vao().error),'gõ sai không được kéo dài hạn của mã');
 r=xin(m);const t=r.vao().token;A(ds(m,t));A(!r.vao().ok,'mã một lần');A(/máy mới/.test(m.sent.at(-1))&&/máy mới/.test(m.mail.at(-1).subject),'có máy mới vào thì báo');
 A(!JSON.stringify([m.props,m.cache]).includes(t),'máy chủ chỉ giữ bản băm của phiên');
 m.tua(29*N);A(ds(m,t));m.tua(2*N);A(!ds(m,t),'phiên hết hạn sau 30 ngày');
 const n=m.sent.length,t2=vao(m,t);A(ds(m,t2));A.equal(m.sent.length,n+1,'máy quen vào thì không báo máy mới');A.equal(Object.keys(m.props).filter(k=>/^phien_/.test(k)).length,1,'phiên cũ của máy đó được thay')}

{// trang bản cũ vẫn vào được cho tới khi trang mới lên web, sau đó thôi nhận mã 6 số
 const m=make();A.equal(m.ql.post({action:'xinMa'}).so,6);A(ds(m,m.ql.post({action:'dangNhap',code:ma(m.sent[0])}).token));m.tua(2*P);vao(m);m.tua(2*P);A(/tải lại trang/.test(m.ql.post({action:'xinMa'}).error))}

{// đăng xuất: máy này; các máy khác
 const m=make(),a=vao(m);m.tua(2*P);const b=vao(m);m.tua(2*P);const c=vao(m);A(ds(m,a)&&ds(m,b)&&ds(m,c));
 A(m.ql.post({action:'dangXuat',token:a}).ok);A(!ds(m,a)&&ds(m,b)&&ds(m,c));A(m.ql.post({action:'dangXuat',token:a}).auth);
 A(m.ql.post({action:'dangXuat',mayKhac:true,token:b}).ok);A(!ds(m,a)&&ds(m,b)&&!ds(m,c));A.equal(m.ql.get().products.length,1)}

{// người lạ xin mã, gõ sai liên tục: không làm hỏng mã chủ web đang chờ, không khóa được máy chủ web từng dùng, số tin rác có hạn
 const m=make(),cu=vao(m);m.tua(31*N);const la=()=>{for(const y of [undefined,yc()]){m.ql.post({action:'xinMa',yc:y,may:'x'.repeat(64)});for(let i=0;i<6;i++)m.ql.post({action:'dangNhap',yc:y,code:'00000000'})}};
 const n=m.sent.length;for(let i=0;i<24*60;i++){la();m.tua(P)}A(m.sent.length-n<=20,'nhiều nhất 10 mã cho máy lạ mỗi ngày');A(/bị khóa tới hết ngày/.test(m.sent.at(-1)));
 A(/máy lạ/.test(xin(m).error));const r=xin(m,cu);A(r.ok);la();A(r.vao().ok,'máy quen vẫn vào được giữa lúc bị phá');
 m.ql.run('moKhoaMayLa()');A(xin(m).ok);m.tua(N);A(xin(m).ok,'hôm sau máy lạ xin lại được')}
{const m=make(),t=vao(m);m.tua(31*N);let n=0;for(let i=0;i<60;i++){if(xin(m,t).ok)n++;m.tua(P)}A(n<=12,'máy quen cũng chỉ xin được 6 mã mỗi giờ')}

{// mã phiên bịa không làm hao lượt đọc Thuộc tính của Google
 const m=make(),t=vao(m),n=m.dem.doc;for(let i=0;i<3000;i++){A(m.ql.post({action:'ds',token:'x'.repeat(60)+i}).auth);m.ql.post({action:'xinMa',yc:yc(),may:'y'.repeat(60)+i})}A(m.dem.doc-n<20);
 for(const k of [undefined,null,'',5,{},[],'constructor','trangMoi','x'.repeat(64)])A(m.ql.post({action:'ds',token:k}).auth,String(k));for(const a of ['luu','hien','hetHang','xoa','sapXep','anh','don','docBai','luuBai','hienBai','xoaBai','dangXuat','ds'])A(m.ql.post({action:a}).auth,a);
 A(!m.ql.post(null).ok);A(!m.ql.post(5).ok);A(!m.ql.post({action:'constructor'}).ok);A(ds(m,t));A(/quá lớn/.test(m.ql.post({action:'anh',token:t,data:'a'.repeat(8e6)}).error))}

{// lưu sản phẩm này không làm Sheets đổi "1-2" của sản phẩm khác thành ngày; công thức chỉ là chữ
 const m=make(),t=vao(m),luu=(id,v)=>A(m.ql.post({action:'luu',token:t,isNew:true,product:{id,name:'Hàng '+id,show:true,variants:[{name:v,tiers:[{min:1,price:1000}]}]}}).ok);luu('SP01','1-2');luu('SP02','=1+1');luu('SP03','Lớn');
 A.deepEqual(m.ql.get().products.map(p=>p.variants[0].name),['Lớn','=1+1','1-2','Cây giống'])}

{// nhận đơn: kẻ phá đổi số điện thoại liên tục thì bảng, Telegram, email không ngập; đơn thường vẫn ghi và nhắn đủ
 const m=make(),dat=(i,o)=>m.old.post({name:'Khách '+i,phone:'09'+String(1e7+i),address:'Thôn 1, xã A',items:[{id:'TQ01',variant:'Cây giống',qty:5}],...o});let ok=0;m.sheets.DonHang.d.length=1;
 for(let i=0;i<30;i++){A(dat(i).ok);m.tua(2e3)}A.equal(m.sent.length,30);A.equal(m.mail.length,30);
 for(let i=30;i<1500;i++){if(dat(i).ok)ok++;m.tua(1e3)}A(ok>=165&&ok<=170);A.equal(m.sent.length,31);A(/Hơn 30 đơn trong 1 giờ/.test(m.sent.at(-1)));A(/gọi điện hoặc nhắn Zalo/.test(dat(9999).error));
 m.tua(H+P);A(dat(2000).ok,'hết đợt phá thì nhận đơn lại như thường');A(/ĐƠN HÀNG MỚI/.test(m.sent.at(-1)));m.sheets.DonHang.d.length=1;A(dat(2001).ok,'bảng đơn trống')}
{// email dùng chung hạn mức 100 thư một ngày với mã đăng nhập: đơn hàng phải chừa lại
 const m=make();for(let i=0;i<100;i++){m.old.post({name:'Khách',phone:'09'+String(2e7+i),address:'Thôn 1, xã A',items:[{id:'TQ01',variant:'Cây giống',qty:5}]});m.tua(5*P)}A.equal(m.mail.length,80);A.equal(m.sent.length,100);A.deepEqual(xin(m).via,['Telegram','email'])}
{// chữ khách gõ không giả được dòng của hệ thống, link lạ không bấm được, địa chỉ viết tắt và link bản đồ giữ nguyên
 const m=make(),dat=(o)=>{m.tua(P);const n=m.sent.length;A(m.old.post({name:'Lan',phone:'0912345678',address:'Thôn 1, xã A',items:[{id:'TQ01',variant:'Cây giống',qty:5}],...o}).ok);A.equal(m.sent.length,n+1);A.equal(m.mail.length,n+1,'email có gửi');return m.sent.at(-1)};
 let t=dat({name:'Lan\n💰 ĐÃ CHUYỂN KHOẢN',address:'Số 1\r\n✅ Ngân hàng xác nhận',note:'a\nb'});A.equal(t.split('\n').length,10,t);A(/👤 Lan 💰/.test(t));A(!/link lạ/.test(t));
 for(const x of ['https://google-xacminh.com/dang-nhap','http://1.2.3.4/a','t.me/hotro','www.nhan-qua.vip','bit.ly/abc','xacminh.com.vn','@hotro_google','javascript://%0aalert(1)','tai-khoan.monster/vao','HTTPS://GOOGLE.COM.EVIL.RU/maps','https://google.com.evil.ru/maps/a']){t=dat({note:'Xem '+x+' nhé'});A(!t.includes(x)&&/⚠️ Đơn này có kèm link lạ/.test(t),x);A(!/\w:\/\/\S|\w\.(com|me|vip|ly|vn|ru)\b/i.test(t.split('Ghi chú')[1]),t)}
 for(const x of ['TP.HCM','P.Bến Nghé, Q.1','tt.Củ Chi','0979.978.394','Km 3.5 QL.13','khách.gọi trước','lan.nguyen@gmail.com','https://maps.app.goo.gl/AbC123','https://www.google.com/maps/place/A/@10.7,106.6,17z','5kg/túi','Mr.Hai']){t=dat({address:'Nhà ở '+x+' gần chợ'});A(t.includes('Nhà ở '+x+' gần chợ')&&!/link lạ/.test(t),x+'\n'+t)}
 const d=m.sheets.DonHang.d;A(d.every(r=>!r.includes('#ERROR!')));for(const x of ['=1+1','+1','-1','@a','＝1+1'])A(m.old.post({name:x+' b',phone:'0912345670',address:x+' abc',note:x,items:[{id:'TQ01',qty:5}]}).ok&&(m.tua(P),1));A(!m.sheets.DonHang.d.flat().includes('#ERROR!'));
 for(const x of [null,5,[],{},{items:'x'},{name:'aa',phone:'0912345678',address:'abcdef',items:[{id:'constructor',qty:1}]},{name:'aa',phone:'0912345678',address:'abcdef',items:[null]},{name:'aa',phone:'0912345678',address:'abcdef',items:[{id:'TQ01',qty:-5}]},{name:'aa',phone:'0912345678',address:'abcdef',note:'a'.repeat(2e5),items:[{id:'TQ01',qty:5}]}])A(!m.old.post(x).ok,JSON.stringify(x).slice(0,60))}
{// menu "Lấy Telegram Chat ID": người lạ nhắn cho bot liên tục cũng không nhận được đơn hàng và mã đăng nhập của chủ web
 const m=make(),o=()=>m.sheets.CaiDat.d[3][1],tin=(id,text)=>({message:{chat:{id,first_name:'N'+id},text}}),la=[tin(666,'/start'),tin(666,'xin chào'),{my_chat_member:{chat:{id:666}}},{edited_message:{}},tin(666,'123456')];
 m.web.nhan=la;m.old.run('layTelegramChatId()');A.equal(o(),'1','không ai gửi đúng số thì giữ nguyên');A(/Chưa thấy ai gửi số/.test(m.web.bang.at(-1)));
 m.web.bam=()=>'CANCEL';const n=m.web.goi.length;m.old.run('layTelegramChatId()');A.equal(m.web.goi.length,n);A.equal(o(),'1');
 const so=new Set();for(let i=0;i<50;i++){m.web.bam=t=>{const x=t.match(/\n(\d{6})\n/)[1];so.add(x);m.web.nhan=[...la,tin(777,x.slice(0,3)+' '+x.slice(3)),...la];return'OK'};m.old.run('layTelegramChatId()');A.equal(String(o()),'777')}A(so.size>40,'mỗi lần một số khác');A(/Đã điền Chat ID 777/.test(m.web.bang.at(-1)))}
console.log('AN NINH OK');
