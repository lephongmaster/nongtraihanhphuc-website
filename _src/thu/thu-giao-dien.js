// Thử giao diện bằng trình duyệt thật (Playwright + Chromium): bản xem thử trên máy tính, điện thoại,
// và tên miền thật với Google giả lập. Không gọi Google thật, không gửi đơn thật.
// Chạy: node _src/thu/thu-giao-dien.js  (đạt thì in "pc demo OK", "dt demo OK", "prod OK", "bang OK", "bai OK", "khach OK", "trang OK", "seo OK", "chu OK", "khoa OK", "video OK")
// Chỉ chạy vài bài: thêm tên, ví dụ  node _src/thu/thu-giao-dien.js trang chu.
const {chromium}=require('playwright'),A=require('assert'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os');
const D=path.resolve(__dirname,'../..')+'/',O=path.join(os.tmpdir(),'thu-giao-dien')+'/';fs.mkdirSync(O,{recursive:true});
const LOAI={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
 fs.readFile(path.join(D,path.normalize(p)),(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':LOAI[path.extname(p)]||'application/octet-stream'});r.end(b)})});
// Link máy chủ quản lý đang ghi trong cấu hình; chưa có thì dùng link giả để vẫn thử được
const CH=fs.readFileSync(D+'assets/shop-config.js','utf8'),ADMIN=(CH.match(/SHOP_ADMIN_API = "([^"]*)"/)||[])[1]||'https://script.google.com/moi';
// Sản phẩm trong bản chụp và trang riêng của chúng: số lượng, tên, giá đổi theo cửa hàng nên bài thử không viết cứng
const KHO=()=>JSON.parse(fs.readFileSync(D+'_src/sp_snapshot.json','utf8')).products,TRANG=JSON.parse(fs.readFileSync(D+'assets/sp-trang.json','utf8'));
let U0;
const errs=[],maVao=m=>m.sent.at(-1).replace(/<\/?code>/g,'').match(/quản lý: (\d+)/)[1];
async function demo(b,n,vp){
 const c=await b.newContext({viewport:vp,hasTouch:n==='dt',isMobile:n==='dt'});let google=0;
 await c.route(/script\.google|youtube|ytimg/,r=>{if(/script\.google/.test(r.request().url()))google++;r.abort()});
 const g=await c.newPage();g.on('pageerror',e=>errs.push(n+': '+e.message));
 const shot=(x,f=false)=>g.screenshot({path:O+n+'-'+x+'.jpg',type:'jpeg',quality:75,fullPage:f});
 const U=U0;
 await g.goto(U+'quan-ly.html');await g.waitForSelector('.row');await g.waitForTimeout(400);await shot('1list');
 await g.click('.row .more-b');await shot('2menu');await g.keyboard.press('Escape');
 await g.click('a[href="#moi"]');await g.waitForSelector('form.ed');await shot('3moi');
 await g.click('[data-save="1"]');A((await g.textContent('[data-e=name]')).length);await shot('4loi');
 await g.setInputFiles('.add-im input',['spare_n6_cooked','thu-hoach-mang-tre-tu-quy'].map(x=>D+'assets/img/'+x+'.webp'));
 await g.waitForFunction(()=>document.querySelectorAll('.im:not(.up)').length===2);
 await g.click('[data-im=r]');
 await g.fill('[name=name]','Măng khô thử nghiệm');await g.click('.pick[data-v="Măng"]');await g.click('.pick[data-v="kg"]');
 await g.fill('[name=desc]','Dòng giới thiệu.');await g.click('[data-a=bullet]');
 await g.fill('[name=basePrice]','120000');A.equal(await g.inputValue('[name=basePrice]'),'120.000');
 await g.click('[data-m=var]');await g.fill('[name=vname] >> nth=0','Gói nhỏ');await g.fill('[name=vname] >> nth=1','Gói lớn');
 await g.fill('[name=tprice] >> nth=0','60000');await g.fill('[name=tprice] >> nth=1','110000');await g.click('[data-a=addt] >> nth=1');
 await g.fill('[name=tmin] >> nth=2','10');await g.fill('[name=tprice] >> nth=2','100000');
 await g.fill('[name=old]','90000');await g.click('.pick[data-v="Mới"]');await g.click('[data-save="1"]');
 A(/cao hơn/.test(await g.textContent('[data-e=old]')));await g.fill('[name=old]','150000');
 // rời trang giữa chừng, bản nháp còn
 await g.goto(U+'quan-ly.html');await g.waitForSelector('.note');await g.click('.note a');await g.waitForSelector('form.ed');A.equal(await g.inputValue('[name=name]'),'Măng khô thử nghiệm');
 // đang soạn dở món mới mà mở món khác ra sửa thì còn cả hai; bỏ nhầm thì lấy lại được; nhân bản không được đè lên món đang soạn dở
 const dodang=()=>g.$$eval('#dodang b',a=>a.map(x=>x.textContent));await g.goto(U+'quan-ly.html#san-pham');await g.click('.row[data-id=TQ01] .row-t');await g.waitForSelector('form.ed');await g.fill('[name=unit]','cây giống');await g.goto(U+'quan-ly.html#san-pham');await g.waitForSelector('#dodang .note');A.equal((await dodang()).length,2);A.equal((await dodang())[1],'Măng khô thử nghiệm');
 const an=()=>g.click('.row[data-id=TQ01] .sw input').then(()=>g.waitForTimeout(250));await an();await g.click('#dodang a');await g.waitForSelector('form.ed');A.equal(await g.inputValue('[name=unit]'),'cây giống');A.equal(await g.textContent('[data-save="1"]'),'Đăng lên web','món vừa ẩn thì bản dở của nó cũng phải biết là đang ẩn');await g.goto(U+'quan-ly.html#san-pham');await g.waitForSelector('.row');await an();
 await g.click('.row[data-id=TQ01] .more-b');await g.click('.menu-pop [data-a=nhan]');A(/Còn một sản phẩm mới đang soạn dở/.test(await g.textContent('#toast')));await g.click('#dodang .note >> nth=1 >> button');A.equal((await dodang()).length,1);await g.click('#toast button');A.deepEqual((await dodang())[0],'Măng khô thử nghiệm');
 await g.click('#dodang .note >> nth=1 >> button');await g.click('#dodang a');await g.waitForSelector('form.ed');A.equal(await g.inputValue('[name=name]'),'Măng khô thử nghiệm');A.equal(await g.locator('.im').count(),2);
 await shot('5soan',true);await g.click('[data-save="1"]');A(/bấm “Đăng lên web” lần nữa/.test(await g.textContent('.seo .note')),'chưa nhắc còn mục SEO');
 await g.click('[data-save="1"]');await g.waitForSelector('.row');await g.waitForTimeout(300);await shot('6xong');
 A(/Măng khô thử/.test(await g.textContent('.row')));
 // ẩn, hoàn tác
 await g.click('.row .sw input');await g.click('#toast button:text("Hoàn tác")');await g.waitForTimeout(300);A(await g.isChecked('.row .sw input'));
 // sắp xếp bằng phím + kéo
 await g.focus('.grip');await g.keyboard.press('ArrowDown');await g.waitForTimeout(250);A(!/Măng khô thử/.test(await g.textContent('.row')));
 await g.locator('.grip').nth(1).scrollIntoViewIfNeeded();const h=await g.locator('.grip').nth(1).boundingBox(),t=await g.locator('.row').nth(0).boundingBox();
 await g.mouse.move(h.x+8,h.y+30);await g.mouse.down();await g.mouse.move(t.x+5,t.y+5,{steps:6});await g.mouse.up();await g.waitForTimeout(250);
 A(/Măng khô thử/.test(await g.textContent('.row')),'kéo');
 // cửa hàng thấy sản phẩm, đặt thử, đơn vào quản lý
 await g.goto(U+'dat-hang.html');await g.waitForSelector('.pcard');await g.waitForTimeout(300);
 // ô phân loại, ô sắp xếp: chữ nằm trọn trong ô, không bị mũi tên che
 A.deepEqual(await g.evaluate(()=>[...document.querySelectorAll('.vsel select,.sp-tools select')].filter(o=>{const c=getComputedStyle(o),x=document.createElement('canvas').getContext('2d');x.font=c.font;return c.appearance!=='none'||x.measureText(o.options[0].text).width>o.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)}).map(o=>o.options[0].text)),[],'chữ trong ô chọn bị che');
 A.equal(await g.locator('.pcard').count(),KHO().length+3);await g.fill('#sp-tools input','mang kho thu');A.equal(await g.locator('.pcard:visible').count(),1);
 await shot('7shop');
 await g.click('.pcard h3 a');await g.waitForSelector('.pd-info h1');await g.waitForTimeout(400);await shot('8sp');
 await g.click('.pd-ctl .chip >> nth=1');await g.fill('.pd-ctl .qty input >> nth=0','10');A(/1\.000\.000/.test(await g.textContent('.pd-pricebox')));
 const f=g.locator('#pd-order-form');await f.locator('[name=name]').fill('Khách Thử');await f.locator('[name=phone]').fill('0912345678');await f.locator('[name=address]').fill('Thôn 1, xã A');await f.locator('[type=submit]').click();
 await f.locator('.order-msg.ok').waitFor();
 await g.goto(U+'san-pham.html?id=MAU2');await g.waitForSelector('.pd-out');A(await g.isHidden('#dat-hang-ngay'));
 await g.goto(U+'quan-ly.html#don-hang');await g.waitForSelector('.od');A(/Khách Thử/.test(await g.textContent('.od')));await g.waitForTimeout(300);await shot('9don');
 await g.selectOption('.od select','Đã giao');await g.waitForTimeout(300);A.equal(await g.textContent('#ql-new'),'1');
 // xóa + khôi phục
 await g.click('#ql-nav a');await g.waitForSelector('.row');await g.click('.row .more-b');await g.click('.menu-pop .del');await g.waitForTimeout(250);A(!/Măng khô thử/.test(await g.textContent('.rows')));
 await g.click('#toast:has-text("Đã xóa") button');await g.waitForTimeout(700);A(await g.isChecked('.row .sw input'),'hoàn tác xóa');
 const w=await g.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);A(w[0]<=w[1],'tràn ngang '+w);
 A.equal(google,0,'không được gọi Google');console.log(n,'demo OK');await c.close();
}
async function prod(b){ // tên miền thật + máy chủ giả lập
 const m=require('./gas-gia-lap.js').make();m.ql.run('MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()');
 const c=await b.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write']});let useNew=true,calls=[],broke=false,trang=TRANG,tre=0,muon='',rot=''; // tre: máy chủ trả danh sách chậm chừng này. muon: lệnh tới máy chủ muộn hơn lệnh gửi sau nó. rot: lệnh máy chủ đã làm xong nhưng câu trả lời rớt giữa đường
 const H={'access-control-allow-origin':'*'};
 await c.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.host==='nongtraihanhphuc.com'){let f=D+(u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)));
   if(f.endsWith('sp-trang.json'))return r.fulfill({json:trang});
   if(f.endsWith('shop-config.js'))return r.fulfill({contentType:'text/javascript',body:CH.replace(/SHOP_ADMIN_API = "[^"]*"/,'SHOP_ADMIN_API = "'+(useNew?ADMIN:'')+'"')});
   return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})}
  if(u.host==='script.google.com'){const s=u.href.startsWith(ADMIN)?m.ql:m.old,q=r.request();calls.push(s===m.ql?'moi':'cu');if(broke&&s===m.ql)return r.abort();
   const d=q.method()==='POST'&&JSON.parse(q.postData()),lam=()=>JSON.stringify(d?s.post(d):s.get()),tra=body=>r.fulfill({headers:H,contentType:'application/json',body});
   if(d&&d.action===muon){muon='';return void setTimeout(()=>tra(lam()),400)}const body=lam();if(d&&d.action===rot){rot='';return r.abort()}return d&&d.action==='ds'&&tre?void setTimeout(()=>tra(body),tre):tra(body)}
  return r.abort()});
 const g=await c.newPage();g.on('pageerror',e=>errs.push('prod: '+e.message));const U='https://nongtraihanhphuc.com/';
 useNew=false;await g.goto(U+'quan-ly.html');A(/chưa được bật/.test(await g.textContent('#app')));
 await g.goto(U+'dat-hang.html');await g.waitForSelector('.pcard');await g.waitForTimeout(200);A.deepEqual(calls,['cu']);A(await g.isHidden('#sp-tools'));A.equal(await g.locator('.demo-note').count(),0);
 useNew=true;await g.goto(U+'quan-ly.html');await g.click('.login .btn');await g.waitForSelector('.code');await g.screenshot({path:O+'pc-login.jpg',type:'jpeg'});
 await g.fill('.code',maVao(m));await g.waitForSelector('.row');
 await g.click('a[href="#moi"]');await g.setInputFiles('.add-im input',D+'assets/img/spare_n6_cooked.webp');await g.waitForFunction(()=>document.querySelectorAll('.im:not(.up)').length===1);
 await g.fill('[name=name]','Măng luộc');await g.fill('[name=basePrice]','45000');await g.click('[data-save="1"]');await g.waitForSelector('.seo .note:visible');await g.click('[data-save="1"]');await g.waitForFunction(()=>document.querySelectorAll('.row').length===2);
 A.equal(m.files.length,1);A.equal(m.old.get().products.length,2);
 // chia sẻ link: máy chưa dựng trang riêng thì báo chờ, dựng xong thì chép đúng link trang riêng
 const chia=async()=>{await g.click('.row .more-b');await g.waitForTimeout(200);await g.click('.menu-pop [data-a=chia]');await g.waitForTimeout(200)},dan=()=>g.evaluate(()=>navigator.clipboard.readText()),ma=await g.getAttribute('.row','data-id');
 await chia();A(/đang được tạo/.test(await g.textContent('#toast')));await g.click('#toast button:text("Vẫn gửi")');await g.waitForTimeout(200);A.equal(await dan(),U+'sp.html?id='+ma);
 trang={...TRANG,[ma]:'mang-luoc.html'};await chia();A(/Đã chép link/.test(await g.textContent('#toast')));A.equal(await dan(),U+'mang-luoc.html');
 // trang để mở sẵn trong lúc sửa ở máy khác: quay lại là thấy giá mới; đang sửa dở thì được báo, không lưu giá cũ đè lên giá mới
 const g2=await c.newPage();g2.on('pageerror',e=>errs.push('prod mở sẵn: '+e.message));await g2.clock.install();await g2.goto(U+'quan-ly.html');await g2.waitForSelector('.row');
 const khoa=JSON.parse(await g2.evaluate(()=>localStorage.getItem('nthp_ql_phien'))),sua=(gia,x)=>A(m.ql.post({action:'luu',token:khoa,isNew:false,product:{id:ma,name:'Măng luộc',cat:'',unit:'',desc:'',images:[],basePrice:gia,variants:[],old:0,badge:'',soldOut:false,show:true,...x}}).ok),
  quay=async()=>{await g2.clock.runFor(61000);await g2.evaluate(()=>dispatchEvent(new Event('focus')))},thay=(o,chu)=>g2.waitForFunction(([o,chu])=>{const e=document.querySelector(o);return e&&(e.value||e.textContent).includes(chu)},[o,chu]),D1='.row[data-id="'+ma+'"]',GIA='[name=basePrice]',TEN='[name=name]';
 sua(52000);await g2.waitForTimeout(100);A(/45\.000/.test(await g2.textContent(D1)));await quay();await thay(D1,'52.000');const nGoi=calls.length;for(let i=0;i<3;i++)await g2.evaluate(()=>dispatchEvent(new Event('focus')));await g2.waitForTimeout(150);A.equal(calls.length,nGoi,'vừa hỏi máy chủ xong thì không hỏi lại');
 await g2.click(D1+' .row-t');await thay(GIA,'52.000');sua(53000);await quay();await thay(GIA,'53.000');A.equal(await g2.locator('#ban-moi').count(),0,'chưa gõ gì thì mở luôn bản mới');
 await g2.fill(TEN,'Măng luộc sẵn');sua(54000);await quay();await g2.waitForSelector('#ban-moi');A.equal(await g2.inputValue(GIA),'53.000');await g2.click('#ban-moi button');await thay(GIA,'54.000');A.equal(await g2.inputValue(TEN),'Măng luộc');A.equal(await g2.locator('#ban-moi').count(),0);
 await g2.click('#toast button');await thay(TEN,'Măng luộc sẵn');A.equal(await g2.inputValue(GIA),'53.000');A.equal(await g2.locator('#ban-moi').count(),1);await g2.click('#ban-moi button');await thay(GIA,'54.000');
 sua(55000);await g2.clock.runFor(61000);await g2.fill(TEN,'Măng luộc ngon');await g2.waitForSelector('#ban-moi');await g2.click('#ban-moi button');await thay(GIA,'55.000'); // nghỉ tay một lúc rồi gõ tiếp cũng được báo
 await g2.click('.back');await g2.waitForSelector(D1);A.equal(await g2.locator('#dodang .note').count(),0);tre=500;await quay();await g2.waitForTimeout(100);await g2.locator(D1+' .sw input').click();await g2.waitForTimeout(900);tre=0;A(!await g2.isChecked(D1+' .sw input'),'câu trả lời cũ không được đè lên việc vừa bấm');
 await quay();await g2.waitForTimeout(300);A(!await g2.isChecked(D1+' .sw input'));sua(45000);await quay();await thay(D1,'45.000');A(await g2.isChecked(D1+' .sw input'));
 sua(46000);await quay();await thay(D1,'46.000');sua(45000);tre=500;await quay();await g2.click(D1+' .more-b');await g2.waitForTimeout(900);tre=0;A(await g2.isVisible(D1+' .menu-pop'),'đang mở menu thì không được vẽ lại danh sách');await g2.keyboard.press('Escape');await quay();await thay(D1,'45.000');
 muon='hien';await g2.evaluate(o=>{for(let i=0;i<2;i++)document.querySelector(o).click()},D1+' .sw input');await g2.waitForTimeout(900);A(await g2.isChecked(D1+' .sw input'));A.equal(m.ql.post({action:'ds',token:khoa}).products.find(p=>p.id===ma).show,true,'bấm ẩn rồi hiện liền tay thì máy chủ phải làm đúng thứ tự');
 // việc bấm liền tay, máy chủ nhận lệnh đầu muộn hơn lệnh sau: đổi thứ tự rồi đổi lại, xóa rồi khôi phục. Kết quả cuối phải theo cú bấm cuối
 const kho=()=>m.ql.post({action:'ds',token:khoa}),thuTu=()=>g2.$$eval('.row',a=>a.map(x=>x.dataset.id)),xep0=await thuTu();muon='sapXep';await g2.focus('.row .grip');await g2.keyboard.press('ArrowDown');A.notDeepEqual(await thuTu(),xep0);await g2.keyboard.press('ArrowUp');await g2.waitForTimeout(900);A.deepEqual(kho().products.map(p=>p.id),xep0);
 muon='xoa';await g2.click(D1+' .more-b');await g2.click('.menu-pop .del');await g2.click('.cats [data-f=del]');await g2.click('[data-a=phuc]');await g2.waitForTimeout(900);A.equal(kho().products.find(p=>p.id===ma).deleted,false);await g2.click('.cats [data-f=all]');sua(45000);await quay();await g2.waitForSelector(D1+' .sw input:checked');
 sua(45000,{show:false});await quay();await g2.waitForSelector(D1+' .sw input:not(:checked)');muon='hien';await g2.locator(D1+' .sw input').click();await g2.click(D1+' .row-t');await g2.click('[data-save="0"]');await g2.waitForSelector(D1);await g2.waitForTimeout(600);A.equal(kho().products.find(p=>p.id===ma).show,false,'bấm hiện rồi mở ra lưu và ẩn ngay thì phải là ẩn');sua(45000);await quay();await g2.waitForSelector(D1+' .sw input:checked');
 rot='hien';await g2.locator(D1+' .sw input').click();await g2.waitForSelector('#toast:has-text("Không kết nối được")');await g2.waitForSelector(D1+' .sw input:not(:checked)');A.equal(kho().products.find(p=>p.id===ma).show,false,'rớt mạng thì hỏi lại máy chủ, không đoán');sua(45000);await quay();await g2.waitForSelector(D1+' .sw input:checked');
 // vào mục Đơn hàng lúc máy chủ trả lời chậm: đổi trạng thái ngay thì không bị trả về như cũ; đang lưu dở việc khác thì lưu xong mới hỏi, việc vừa lưu vẫn còn
 const dat=(ten,phone)=>{const r=m.old.post({name:ten,phone,address:'Thôn 1, xã A',items:[{id:ma,variant:'',qty:2}]});A(r.ok,r.error);return r.orderId},vao=async o=>{await g2.clock.runFor(6000);await g2.click('#ql-nav a[href="#'+o+'"]')},co=chu=>g2.waitForFunction(x=>document.querySelector('.od')&&document.querySelector('.rows').textContent.includes(x),chu);
 const don1=dat('Khách Một','0912345671');await vao('don-hang');await co('Khách Một');await vao('san-pham');tre=500;await vao('don-hang');await g2.selectOption('.od select','Đã gọi khách');await g2.waitForTimeout(900);tre=0;A.equal(await g2.inputValue('.od select'),'Đã gọi khách');A.equal(kho().orders.find(o=>o.id===don1).status,'Đã gọi khách');
 await vao('san-pham');broke=true;await vao('don-hang');await g2.waitForSelector('#toast:has-text("Không kết nối được")');A(/Khách Một/.test(await g2.textContent('.rows')));broke=false;
 await vao('san-pham');dat('Khách Hai','0912345672');muon='hien';await g2.locator(D1+' .sw input').click();await vao('don-hang');await co('Khách Hai');await g2.waitForTimeout(500);await vao('san-pham');A(!await g2.isChecked(D1+' .sw input'));A.equal(kho().products.find(p=>p.id===ma).show,false);sua(45000);await quay();await g2.waitForSelector(D1+' .sw input:checked');
 await g2.click(D1+' .row-t');await thay(GIA,'45.000');muon='luu';await g2.click('[data-save="0"]');await g2.evaluate(()=>{location.hash='sua=TQ01'});await thay(TEN,'tre Tứ Quý');await g2.waitForTimeout(900);A.equal(m.ql.post({action:'ds',token:khoa}).products.find(p=>p.id===ma).show,false);A(/^#sua=TQ01/.test(await g2.evaluate(()=>location.hash)));await g2.fill('[name=unit]','bụi');await g2.waitForTimeout(100);A(/giữ trên máy này/.test(await g2.textContent('.bar .state')),'lưu món này xong không được làm hỏng món khác đang mở');await g2.click('.back');await g2.click('#dodang button');await g2.close();sua(45000);
 delete m.cache.sp;await g.goto(U+'dat-hang.html');await g.waitForFunction(()=>document.querySelectorAll('.pcard').length===2&&!document.querySelector('.sk'));
 broke=true;calls=[];await g.reload();await g.waitForTimeout(500);A.deepEqual(calls,['moi','cu'],'dự phòng');
 console.log('prod OK');await c.close();
}
async function bang(b){ // bảng Chuẩn SEO: chấm ngay khi gõ, nút sửa sửa đúng ô, hoàn tác được, không gọi ra ngoài
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),la=[];await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith(U0)||/^data:/.test(u))return r.continue();la.push(u);r.abort()});
 const g=await c.newPage();g.on('pageerror',e=>errs.push('bang: '+e.message));
 const o=n=>g.inputValue('[name='+n+']'),loi=()=>g.$$eval('.seo-l>li>b',a=>a.map(x=>x.textContent)),nut=t=>g.locator('.seo button',{hasText:t}).first().click(),noi=async()=>g.textContent('#toast span'),cho=()=>g.waitForTimeout(350);
 await g.goto(U0+'quan-ly.html#moi');await g.waitForSelector('form.ed');A(await g.isHidden('.seo-nut'));A.equal((await loi()).length,0,'chưa gõ gì thì chưa chê');
 const mo='- Xuât xứ: trồng tại vườn\n- Túi 500g, luộc 15phút rồi xào\n- Bảo quản nơi khô ráo, ngon nhất miền Nam\n#mangkho #nongsan';
 await g.fill('[name=name]','MĂNG TỨ QUÝ PHƠI KHÔ');await g.click('.pick[data-v="Măng"]');await g.fill('[name=desc]',mo);await cho();
 A.equal(await g.textContent('.gg-t'),'MĂNG TỨ QUÝ PHƠI KHÔ – Nông Trại Hạnh Phúc');A.equal(await g.getAttribute('[name=cum]','placeholder'),'măng Tứ Quý');const dau=(await loi()).length;A(dau>=7,'mới báo '+dau);
 await nut('Đổi thành “Măng Tứ Quý phơi khô”');A.equal(await o('name'),'Măng Tứ Quý phơi khô');A.equal(await g.textContent('#pv h3'),'Măng Tứ Quý phơi khô');await g.click('#toast button');A.equal(await o('name'),'MĂNG TỨ QUÝ PHƠI KHÔ','hoàn tác');await nut('Đổi thành');
 await nut('Sửa hết 2 chỗ');A(/Xuất xứ.*15 phút/s.test(await o('desc')));await nut('Bỏ hết hashtag');A(!/#/.test(await o('desc')));
 // chữ đỏ đưa tới đúng chỗ; bỏ qua thì hết báo, hoàn tác thì báo lại
 await nut('ngon nhất');A.equal(await g.evaluate(()=>{const t=document.activeElement;return t.value.slice(t.selectionStart,t.selectionEnd)}),'ngon nhất');
 const phap=async()=>(await loi()).some(x=>/Luật Quảng cáo/.test(x));A(await phap());await g.locator('.seo-c li',{hasText:'ngon nhất'}).getByText('Bỏ qua').click();A(!await phap());await g.click('#toast button');A(await phap(),'hoàn tác bỏ qua');
 // mô tả dài hơn màn hình: vẫn phải cuộn tới đúng dòng có chữ sai
 const giu=await o('desc'),ngan=giu.split('\n')[0];await g.fill('[name=desc]',ngan+'\n'+'Dòng bình thường.\n'.repeat(60)+'Xuât xứ rõ ràng.\n'+'Dòng bình thường.\n'.repeat(60));await cho();await nut('Xuât xứ');await g.waitForTimeout(900);
 const cao=await g.evaluate(()=>{const t=document.activeElement,v=t.value,s=t.selectionStart;t.value=v.slice(0,s);const h=t.offsetHeight;t.value=v;return[t.getBoundingClientRect().top+h,innerHeight,v.slice(s,s+7)]});A.equal(cao[2],'Xuât xứ');A(cao[0]>90&&cao[0]<cao[1]-90,'chữ sai nằm ngoài màn hình '+cao);await g.fill('[name=desc]',giu);await cho();
 // mẫu câu: đưa tới chỗ cần điền, chưa điền thì không cho đăng
 await nut('Thêm mẫu câu để điền');A.equal(await g.evaluate(()=>{const t=document.activeElement;return t.value.slice(t.selectionStart,t.selectionEnd)}),'[làm từ gì, có gì đáng mua]');
 await g.setInputFiles('.add-im input',D+'assets/img/spare_n6_cooked.webp');await g.waitForFunction(()=>document.querySelectorAll('.im:not(.up)').length===1);await g.fill('[name=basePrice]','175000');
 await g.click('[data-save="1"]');A(/làm từ gì/.test(await g.textContent('[data-e=desc]')));
 // viết lại cho đủ thì 100%, bấm đăng một lần là xong
 await g.fill('[name=name]','Măng khô Tứ Quý phơi nắng, túi 500g');await g.fill('[name=desc]','Măng khô làm từ búp măng tre Tứ Quý non của nông trại, phơi nắng tự nhiên, đóng túi 500g, giao toàn quốc.\n- Xuất xứ: trồng tại vườn\n- Cách dùng: ngâm nước rồi luộc nhiều lần, mở nắp, thay nước\n- Bảo quản: nơi khô ráo, dùng trong 12 tháng');
 await g.click('[name=cum]');await g.keyboard.type('măng khô tứ quý');await g.keyboard.press('Enter');A(await g.isVisible('form.ed'),'Enter ở ô cụm từ không được đăng bài');A.deepEqual(await loi(),[]);A.equal(await g.textContent('.seo-h b'),'100%');A(/175\.000/.test(await g.textContent('.gg-g')));
 await g.screenshot({path:O+'dt-seo100.jpg',type:'jpeg',fullPage:true});
 // bề ngang tiêu đề tính sẵn phải khớp với phông Arial thật
 const lech=await g.evaluate(ds=>{const x=document.createElement('canvas').getContext('2d');x.font='20px Arial';return ds.map(t=>Math.abs(SEO.beRong(t)/x.measureText(t).width-1))},['Cách chọn măng làm cây tre mẹ cho măng bội thu','CÂY GIỐNG TRE TỨ QUÝ (ĐÃ ƯƠM 45 NGÀY)','Phân bò ủ hoai, bao 25kg – Nông Trại Hạnh Phúc']);A(Math.max(...lech)<.03,'bề ngang chữ lệch '+lech);
 await g.click('[data-save="1"]');await g.waitForSelector('.row');A(/phơi nắng, túi 500g/.test(await g.textContent('.row')));
 // mở lại: cụm từ đã gõ còn nguyên; sửa món cũ thì không nhắc
 await g.click('.row .row-t');await g.waitForSelector('form.ed');A.equal(await o('cum'),'măng khô tứ quý');await g.fill('[name=name]','Măng khô');await g.click('[data-save="1"]');await g.waitForSelector('.row');
 // sản phẩm chính có trang soạn riêng: không vẽ kết quả Google sai với trang thật
 await g.goto(U0+'quan-ly.html#sua=TQ01');await g.waitForSelector('form.ed');A(await g.isHidden('.gg'));A(/viết riêng cho Google/.test(await g.textContent('.seo-x')));
 for(const x of['MAU1','TQ01']){await g.goto(U0+'quan-ly.html#sua='+x);await cho();const w=await g.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);A(w[0]<=w[1],'tràn ngang '+w)}
 A.deepEqual(la.filter(u=>!/ytimg/.test(u)),[],'bảng chấm không được gửi gì ra ngoài');console.log('bang OK');await c.close();
}
// Dán vào một ô như người dùng bấm Ctrl+V: html là bản có kiểu chữ, chu là bản chữ thường
const dan=(g,o,html,chu)=>g.evaluate(([o,html,chu])=>{const d=new DataTransfer(),e=document.querySelector(o);if(html)d.setData('text/html',html);d.setData('text/plain',chu||'');e.focus();e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))},[o,html,chu]);
const WORD='<html><body><p class=MsoNormal><span style="font-size:13pt;font-family:Times New Roman">Măng khô để lâu ngày cứng và khó mềm nếu ngâm vội. Nông trại hay làm theo cách dưới đây khi nấu măng khô Tứ Quý cho cả nhà.<o:p></o:p></span></p><h2>Chuẩn bị</h2><p class=MsoNormal>Mỗi bữa cho bốn người ăn cần khoảng 200 gam măng khô, một cái nồi lớn có nắp và nước sạch.</p><h2>Cách ngâm từng bước</h2>'+
 ['Rửa măng dưới vòi nước cho sạch bụi.','Ngâm nước qua đêm, thay nước hai lần.','Luộc sôi 30 phút, mở nắp nồi rồi đổ nước đi.','Luộc lại tới khi bấm tay thấy mềm, mỗi lần luộc đều đổ nước cũ.'].map((x,i)=>'<p class=MsoListParagraph style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">'+(i+1)+'.&nbsp;</span>'+x+'</p>').join('')+
 '<h2>Lỗi hay gặp</h2><p class=MsoNormal>Đậy kín nắp khi luộc làm mùi hăng quanh lại trong măng. Luộc một lần rồi nấu luôn thì măng còn đắng và dai.</p><p class=MsoNormal>Măng đã mềm thì vớt ra, để ráo, xé sợi. Phần chưa nấu bỏ vào hộp, cất ngăn mát và dùng trong vài ngày.</p></body></html>';
const tuLen=v=>Object.defineProperty(window,'BAI_TU_LEN',{get:()=>v,set(){},configurable:true}); // chạy trong trang: coi như chủ web đã cho (true) hay chưa cho (false) bài viết tự lên web theo lịch
async function bai(b){ // mục Bài viết: viết một bài từ trống tới lúc đạt đủ các mục rồi đăng, nháp, sửa, ẩn, xóa ở bản xem thử; đường đi từ khung soạn qua máy chủ tới máy dựng trang ở tên miền thật
 const soan=async(g,cau)=>{ // viết trọn một bài, chỉ dùng nút và ô trên trang. cau: câu trong bài nhắc tới tên một bài khác
  const loi=()=>g.$$eval('.seo-l>li>b',a=>a.map(x=>x.textContent)),nut=t=>g.click('.seo-l button:has-text("'+t+'")');
  await g.waitForSelector('.so-b');A.equal((await loi()).length,0,'chưa gõ gì thì chưa chê');await g.click('[data-save="1"]');
  A.deepEqual(await g.$$eval('[data-e]',a=>a.filter(x=>x.textContent).map(x=>x.dataset.e)),['tieuDe','html','bia','tomTat','nhom']);
  await g.fill('[name=tieuDe]','Cách ngâm măng khô Tứ Quý nhanh mềm');A.equal(await g.inputValue('[name=diaChi]'),'cach-ngam-mang-kho-tu-quy-nhanh-mem');
  await g.press('[name=tieuDe]','Enter');A(await g.evaluate(()=>document.activeElement.classList.contains('so-b')),'Enter ở tiêu đề thì xuống phần nội dung');await dan(g,'.so-b',WORD.replace('</body>','<p>'+(cau||'')+'</p></body>'),'x');
  A.deepEqual(await g.$$eval('.so-b>*',a=>a.map(x=>x.nodeName+(x.nodeName==='OL'?x.children.length:''))),['P','H2','P','H2','OL4','H2','P','P',...cau?['P']:[]]);A(!/style|class|mso|span/i.test(await g.innerHTML('.so-b')));
  await g.click('.so-b h2 >> nth=1');await g.setInputFiles('#soan input[type=file]',D+'assets/img/spare_n6_cooked.webp');await g.waitForSelector('.so-b figure input');await g.waitForTimeout(200);await g.keyboard.type('Măng đã luộc mềm, xếp trong rổ');
  await g.setInputFiles('.bia input',D+'assets/img/spare_dUtX.webp');await g.waitForSelector('.bia .im img');await g.click('.pick[data-v="Chế biến măng"]');await g.waitForTimeout(400);
  await nut('Lấy câu mở bài');A(/^Măng khô để lâu ngày/.test(await g.inputValue('[name=tomTat]')));A.equal(await g.textContent('[data-e=tomTat]'),'','điền giúp rồi thì hết báo thiếu');await nut(cau?'Gắn link vào “cách phân biệt tre Tứ Quý”':'Thêm dòng “Xem thêm');await g.waitForTimeout(400);
  A.deepEqual(await loi(),[]);A.equal(await g.textContent('.seo-h b'),'100%');A(/^Cách ngâm măng khô Tứ Quý nhanh mềm – Nông Trại/.test(await g.textContent('.gg-t')));
  A.equal(await g.locator('.so-b a[href^="https://nongtraihanhphuc.com/"]').count(),1);
 };
 const CU='#bv .row[data-id^=CU]',GOC=require('./bai-goc.js'),CO_SAN=GOC.web.map(x=>[x.tieuDe,'Đang hiện trên web']); // CU: bài viết sẵn trong mã của web
 const mot=async(n,vp)=>{
  const c=await b.newContext({viewport:vp,hasTouch:n==='dt',isMobile:n==='dt'}),la=[];await c.route('**/*',r=>{const u=r.request().url(),b=/assets\/bai-(viet|cu)\.json/.exec(u);if(b)return r.fulfill({json:b[1]==='cu'?GOC.bai:GOC.web});if(u.startsWith(U0)||/^data:/.test(u))return r.continue();la.push(u);r.abort()});
  const g=await c.newPage();g.on('pageerror',e=>errs.push('bai '+n+': '+e.message));const shot=x=>g.screenshot({path:O+n+'-bai'+x+'.jpg',type:'jpeg',fullPage:true}),hang=()=>g.$$eval('#bv>li',a=>a.map(x=>[x.querySelector('b,h2').textContent,(x.querySelector('.row-t span')||{}).textContent])),lui=()=>g.click('#toast button');
  const tran=async()=>{const w=await g.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);A(w[0]<=w[1],n+' bài viết tràn ngang '+w)};
  await g.goto(U0+'quan-ly.html');await g.waitForSelector('.row');await g.click('#ql-nav a:text("Bài viết")');await g.waitForSelector(CU);await tran();await shot(1);
  A.deepEqual(await hang(),[['Cách ngâm măng khô (bài mẫu)','Chưa đăng'],...CO_SAN]);A.equal(await g.textContent('#sum'),CO_SAN.length+' bài đang hiện, 1 bài chưa hiện');
  await g.click('.row .sw input');await g.waitForTimeout(250);A(/chưa viết đủ/.test(await g.textContent('#toast')));A(!await g.isChecked('.row .sw input'),'bài chưa đủ thì không cho hiện');
  await g.click('a.btn[href="#viet-bai"]');await soan(g,'Muốn có măng ngon thì trồng đúng giống, xem cách phân biệt tre Tứ Quý.');await tran();await shot(2);
  // bỏ đi giữa chừng rồi viết tiếp: còn nguyên bài
  const than=async()=>(await g.innerHTML('.so-b')).replace(/ style=""/g,''),truoc=await than();await g.waitForTimeout(450);await g.goto(U0+'quan-ly.html#bai-viet');await g.reload();await g.click('.note a');await g.waitForSelector('.so-b figure');A(await than()===truoc,'mở lại bài viết dở bị khác');A.equal(await g.textContent('.seo-h b'),'100%');
  // đang viết dở mà mở bài khác ra sửa: còn cả hai bản; bản dở lưu theo kiểu cũ (chỉ một bản) vẫn đọc được
  const dodang=()=>g.$$eval('#dodang b',a=>a.map(x=>x.textContent)),ds=async()=>{await g.goto(U0+'quan-ly.html#bai-viet');await g.waitForSelector(CU)};await ds();await g.evaluate(()=>{const k='nthp_ql_nhap_bai',a=JSON.parse(localStorage.getItem(k));if(a.length!==1)throw Error('phải có một bản');localStorage.setItem(k,JSON.stringify(a[0]))});
  await g.click(CU+' .row-t');await g.waitForSelector('.so-b p');await g.click('.so-b p');await g.keyboard.type('Thêm ');await g.waitForTimeout(450);await ds();A.deepEqual(await dodang(),[CO_SAN[0][0],'Cách ngâm măng khô Tứ Quý nhanh mềm']);await shot(5);
  await g.click('#dodang .note >> nth=0 >> button');A.deepEqual(await dodang(),['Cách ngâm măng khô Tứ Quý nhanh mềm']);await lui();A.deepEqual(await dodang(),[CO_SAN[0][0],'Cách ngâm măng khô Tứ Quý nhanh mềm']);
  await g.click(CU+' .sw input');await g.waitForTimeout(250);await g.click('#dodang a');await g.waitForSelector('.so-b p');A(/Thêm /.test(await g.innerText('.so-b')));A.equal(await g.textContent('[data-save="1"]'),'Đăng lên web','bài vừa ẩn thì bản dở của nó cũng phải biết là đang ẩn');await ds();await g.click(CU+' .sw input');await g.waitForTimeout(250);await g.click('#dodang .note >> nth=0 >> button');await g.click('#dodang a');await g.waitForSelector('.so-b figure');A(await than()===truoc,'sửa bài khác làm hỏng bài đang viết dở');
  await g.click('[data-save="1"]');await g.waitForSelector(CU);A.deepEqual((await hang())[0],['Cách ngâm măng khô Tứ Quý nhanh mềm','Đang hiện trên web']);A(/^Đã đăng\. Đây là bản xem thử/.test(await g.textContent('#toast')));A.equal(await g.locator('.note').count(),0,'đăng xong thì hết nháp');
  // sửa bài đã đăng: địa chỉ khóa lại, trùng tiêu đề thì không cho
  await g.click('.row .row-t');await g.waitForSelector('.so-b figure');A(await g.evaluate(()=>document.querySelector('[name=diaChi]').readOnly));await g.fill('[name=tieuDe]','Cách phân biệt tre Tứ Quý chuẩn giống');await g.click('[data-save="1"]');A(/Đã có bài khác/.test(await g.textContent('[data-e=tieuDe]')));
  await g.fill('[name=tieuDe]','Ngâm măng khô nhanh mềm');A.equal(await g.inputValue('[name=diaChi]'),'cach-ngam-mang-kho-tu-quy-nhanh-mem');await g.click('[data-save="1"]');await g.waitForSelector(CU);A.equal((await hang())[0][0],'Ngâm măng khô nhanh mềm');
  // ẩn, hoàn tác; xóa, hoàn tác; tìm không dấu
  await g.click('.row .sw input');await g.waitForTimeout(250);A.equal((await hang())[0][1],'Đang ẩn');await lui();await g.waitForTimeout(250);A.equal((await hang())[0][1],'Đang hiện trên web');
  await g.click('.row .more-b');await tran();await g.click('.menu-pop .del');await g.waitForTimeout(250);A.equal((await hang()).length,1+CO_SAN.length);await lui();await g.waitForTimeout(700);A.equal((await hang())[0][1],'Đang hiện trên web');
  await g.fill('input[type=search]','khong co chu nay');A(/Không tìm thấy/.test((await hang())[0][0]));await g.fill('input[type=search]','ngam nhanh');A.equal((await hang()).length,1);
  // bài viết sẵn trong mã của web: ẩn, hoàn tác, mở ra sửa như bài tự đăng, địa chỉ khóa, sửa xong vẫn đứng chỗ cũ
  const DAO='Cách đào hố trồng tre: trồng 1 lần, thu 10–15 năm',cho=(chu)=>g.waitForFunction(x=>{const s=document.querySelector('#bv .row-t span');return s&&s.textContent===x},chu);
  await g.fill('input[type=search]','dao ho');A.deepEqual(await hang(),[[DAO,'Đang hiện trên web']]);await g.click('#bv .sw input');await cho('Đang ẩn');await g.waitForFunction(()=>/^Đã ẩn\. Đây là bản xem thử/.test(document.querySelector('#toast').textContent));await lui();await cho('Đang hiện trên web');
  await g.click('#bv .row-t');await g.waitForSelector('.so-b li');A.equal(await g.inputValue('[name=tieuDe]'),DAO);A(await g.evaluate(()=>document.querySelector('[name=diaChi]').readOnly));A.deepEqual(await g.$$eval('[data-save]',a=>a.map(x=>x.textContent)),['Lưu và ẩn','Lưu thay đổi']);
  A((await g.innerText('.so-b')).replace(/\s+/g,' ').includes('50–60 cm: độ sâu hố 60–70 cm: độ rộng hố 3 m × 3 m: hàng cách hàng, cây cách cây'));await tran();await shot(3);
  await g.fill('[name=tieuDe]','Đào hố trồng tre đúng cách');await g.click('[data-save="1"]');await g.waitForSelector(CU);A.deepEqual((await hang()).map(x=>x[0]).slice(1),['Cách ngâm măng khô (bài mẫu)',...CO_SAN.map(x=>x[0]===DAO?'Đào hố trồng tre đúng cách':x[0])]);await shot(4);
  A.deepEqual(la.filter(u=>!/ytimg/.test(u)),[],'mục Bài viết không được gửi gì ra ngoài');await c.close();
 };
 await Promise.all([mot('pc',{width:1360,height:860}),mot('dt',{width:360,height:740})]);
 // tên miền thật, máy chủ giả lập
 const m=require('./gas-gia-lap.js').make(),c=await b.newContext({viewport:{width:1280,height:900}}),U='https://nongtraihanhphuc.com/';let web=GOC.web,cu=true,may=null,rot='',muon=''; // may: GitHub đang trả lời gì về máy tự cập nhật. rot: việc bị rớt mạng. muon: lệnh tới máy chủ muộn hơn lệnh gửi sau nó
 m.ql.run('MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()');
 await c.route('**/*',r=>{const u=new URL(r.request().url()),q=r.request(),f=D+decodeURIComponent(u.pathname.slice(1));
  if(u.host==='script.google.com'){const d=JSON.parse(q.postData());if(d.action===rot)return r.abort();const tra=()=>{const t=m.ql.post(d);if(cu)delete t.posts;return r.fulfill({headers:{'access-control-allow-origin':'*'},json:t})};if(d.action===muon){muon='';return void setTimeout(tra,400)}return tra()}
  if(u.host==='api.github.com'){A.equal(q.method(),'GET');return may?r.fulfill({headers:{'access-control-allow-origin':'*'},json:/\/issues\?/.test(u.href)?may.thu:{workflow_runs:may.luot}}):r.fulfill({status:403})}
  if(u.host!=='nongtraihanhphuc.com')return r.abort();
  if(f.endsWith('bai-viet.json'))return r.fulfill({json:web});if(f.endsWith('bai-cu.json'))return r.fulfill({json:GOC.bai});if(f.endsWith('shop-config.js'))return r.fulfill({contentType:'text/javascript',body:CH.replace(/SHOP_ADMIN_API = "[^"]*"/,'SHOP_ADMIN_API = "'+ADMIN+'"')});
  return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
 await c.addInitScript(tuLen,false);const g=await c.newPage();g.on('pageerror',e=>errs.push('bai that: '+e.message));const muc=g.locator('#ql-nav a[href="#bai-viet"]'),tt=()=>g.textContent('.rows .row-t span');
 await g.goto(U+'quan-ly.html');await g.click('.login .btn');await g.waitForSelector('.code');await g.fill('.code',maVao(m));await g.waitForSelector('.row');A(await muc.isHidden(),'máy chủ bản cũ chưa có phần bài viết thì không hiện mục này');
 cu=false;await g.reload();await g.waitForSelector('.row');await muc.click();await g.click('a.btn[href="#viet-bai"]');await soan(g);await g.click('[data-save="1"]');await g.waitForSelector(CU);A.equal(await tt(),'Đang chờ lên web');A(/^1 bài đang chờ\. Nhắn Claude/.test(await g.textContent('#cho')));A(/^Đã lưu\. Nhắn Claude/.test(await g.textContent('#toast')));
 const d=m.ql.get({bai:'1'}).posts[0];A.equal(m.files.length,2);A(d.html.includes(d.bia.slice(0,-1).replace(/\d+(&|$).*/,''))&&!/demo:/.test(d.html+d.bia),d.html);
 // máy dựng trang đọc lại đúng từng chữ cái khung soạn đã lưu (chỉ đổi link ảnh thành tên ảnh trên web)
 const py=require('child_process').spawnSync('python3',['-B','-c','import sys;sys.path.insert(0,sys.argv[1]);import bai_viet as B;h=sys.stdin.read();print(B.viet(B.Doc(h).ks,{B.khoa(k["src"]):k["src"].replace("&","&amp;") for k in B.Doc(h).ks if k["the"]=="figure"}),end="")',D+'_src/nguon'],{input:d.html,encoding:'utf8'});A.equal(py.stdout,d.html,py.stderr);
 // trang quản lý biết bài đã lên web chưa
 web=[{diaChi:d.diaChi,tieuDe:d.tieuDe,tomTat:d.tomTat,nhom:d.nhom,anh:'x',id:d.id,luc:d.capNhat},...web];await c.addInitScript(tuLen,true);await g.reload();await g.waitForSelector(CU);A.equal(await tt(),'Đang hiện trên web');
 await g.click('.row .row-t');await g.waitForSelector('.so-b figure');await g.click('.so-b p');await g.keyboard.type('Thêm. ');await g.click('[data-save="1"]');await g.waitForSelector(CU);A.equal(await tt(),'Đang hiện, bản sửa đang chờ lên');A(/^Đã lưu\. Web sẽ đổi theo, thường trong khoảng 1 giờ\./.test(await g.textContent('#toast')));A.equal(await g.textContent('#cho'),'');
 // phần chấm SEO có hỏng thì bài vẫn mở và lưu được
 await g.evaluate(()=>{window.chamCu=SEO.baiViet;SEO.baiViet=()=>{throw new Error('thử hỏng phần chấm')}});await g.click('.row .row-t');await g.waitForSelector('.so-b figure');A(await g.isHidden('.seo')&&await g.isHidden('.seo-nut'));await g.click('.so-b p');await g.keyboard.type('Nữa. ');await g.click('[data-save="1"]');await g.waitForSelector(CU);A(/Nữa\. /.test(m.ql.get({bai:'1'}).posts[0].html));await g.evaluate(()=>{SEO.baiViet=chamCu});
 await g.click('.row .sw input');await g.waitForFunction(()=>/đang chờ gỡ/.test(document.querySelector('.rows .row-t span').textContent));A.equal(m.ql.get({bai:'1'}).posts.length,0);
 // dòng tình trạng máy: GitHub không trả lời thì không hiện gì; máy chạy bình thường; máy báo có bài chưa lên được (chữ trong thư không được chạy thành mã); máy nghỉ lâu
 A.equal(await g.locator('.tt').count(),0);const luc=p=>new Date(Date.now()-p*6e4).toISOString(),luot=(p,x)=>({status:'completed',conclusion:'success',updated_at:luc(p),...x}),mo=async(x,muc='bai-viet')=>{may=x;await g.goto(U+'quan-ly.html#'+muc);await g.reload();await g.waitForSelector('.tt');return g.locator('.tt')};
 let t=await mo({thu:[],luot:[luot(20),luot(65)]});A(/^Máy đưa bài và trang sản phẩm lên web: chạy lần cuối lúc \d\d:\d\d( ngày \d+\/\d+)?, không có lỗi\.$/.test(await t.textContent()),await t.textContent());A(/hint/.test(await t.getAttribute('class')));
 t=await mo({thu:[],luot:[luot(0,{status:'in_progress',conclusion:null}),luot(65)]},'san-pham');A(/đang chạy\.$/.test(await t.textContent()));A.equal(await t.count(),1);
 const thu={title:'Máy tự cập nhật web cần xem lại',body:'Thưa Ngài, từ lúc 02:00 máy chưa đưa được lên web:\n\n- Bài “Một <img src=x onerror=alert(1)>”: có link tới trang không còn trên web.\n- Sản phẩm “Hai”: có ảnh không mở được.\n\nNgài vào [trang quản lý](https://nongtraihanhphuc.com/quan-ly.html) sửa, **rồi** lưu lại.\n\n<details><summary>Chi tiết cho người sửa</summary>\n\nLỖI\n</details>\n\n<!-- muc x -->'};
 t=await mo({thu:[{title:'Chuyện khác',body:'không hiện'},thu],luot:[luot(20)]});A.deepEqual(await t.locator('p,li').allTextContents(),['Thưa Ngài, từ lúc 02:00 máy chưa đưa được lên web:','Bài “Một <img src=x onerror=alert(1)>”: có link tới trang không còn trên web.','Sản phẩm “Hai”: có ảnh không mở được.','Ngài vào trang quản lý sửa, rồi lưu lại.']);A.equal(await t.locator('img').count(),0);A(/note/.test(await t.getAttribute('class')));
 await g.screenshot({path:O+'pc-tinh-trang.jpg',type:'jpeg'});t=await mo({thu:[],luot:[luot(5,{conclusion:'failure'}),luot(400)]});A(/đang nghỉ từ/.test(await t.textContent()));A.equal(await t.locator('a').getAttribute('href'),'https://github.com/lephongmaster/nongtraihanhphuc-website/actions/workflows/tu-dong.yml');
 // bài đang chờ: máy đưa lên xong thì danh sách tự đổi, không phải tải lại trang
 const g2=await c.newPage();g2.on('pageerror',e=>errs.push('bai cho: '+e.message));await g2.clock.install();web=web.filter(x=>!x.id);m.ql.post({action:'hienBai',id:d.id,value:true,token:JSON.parse(await g.evaluate(()=>localStorage.getItem('nthp_ql_phien')))});
 await g2.goto(U+'quan-ly.html#bai-viet');await g2.waitForSelector(CU);const t2=()=>g2.textContent('.rows .row-t span');A.equal(await t2(),'Đang chờ lên web');await g2.clock.runFor(95000);A.equal(await t2(),'Đang chờ lên web');
 const s=m.ql.get({bai:'1'}).posts[0];web=[{diaChi:s.diaChi,tieuDe:s.tieuDe,tomTat:s.tomTat,nhom:s.nhom,anh:'x',id:s.id,luc:s.capNhat},...web];await g2.clock.runFor(95000);await g2.waitForFunction(()=>/Đang hiện trên web/.test(document.querySelector('.rows .row-t span').textContent));A(/đã lên web\.$/.test(await g2.textContent('#toast')));await g2.close();
 // bài viết sẵn trong mã của web: ẩn, xóa được khi chưa từng mở ra; bấm liền hai lần, rớt mạng giữa chừng đều không lạc
 const dong=x=>g.locator('#bv .row[data-id="CU-'+x+'"]'),tr=(x,chu)=>g.waitForFunction(([x,chu])=>{const s=document.querySelector('#bv .row[data-id="CU-'+x+'"] .row-t span');return s&&s.textContent===chu},[x,chu]),so=()=>m.ql.get({bai:'1'});
 const loi=console.error;console.error=()=>{};may=null;await g.goto(U+'quan-ly.html#bai-viet');await g.reload();await g.waitForSelector(CU);A.equal(so().posts.length,1); // máy chủ ghi lại mỗi lần được hỏi bài chưa có trong Google Sheets
 const [X1,X2,X3,X4]=['cach-thay-lua-tre','cach-chon-cay-tre-me','vi-sao-tre-khong-ra-mang','lap-he-thong-tuoi-cho-tre'];
 await dong(X1).locator('.sw input').click();await tr(X1,'Đang ẩn, trang đang chờ gỡ');await g.waitForFunction(()=>/^Đã ẩn\. Web sẽ đổi theo/.test(document.querySelector('#toast').textContent));A.deepEqual(so().an,['CU-'+X1]);
 await dong(X2).locator('.more-b').click();await g.click('.menu-pop .del');await g.waitForFunction(()=>/^Đã xóa/.test(document.querySelector('#toast').textContent));A.deepEqual(so().an,['CU-'+X1,'CU-'+X2]);A.equal(await dong(X2).count(),0);
 await g.click('.cats [data-f=xoa]');await dong(X2).locator('[data-a=phuc]').click();await g.waitForFunction(()=>/^Đã khôi phục/.test(document.querySelector('#toast').textContent));await g.click('.cats [data-f=all]');await tr(X2,'Đang ẩn, trang đang chờ gỡ');
 await dong(X3).evaluate(r=>{r.querySelector('.sw input').click();document.querySelector('#bv .row[data-id="'+r.dataset.id+'"] .sw input').click()});await tr(X3,'Đang hiện, bản sửa đang chờ lên');await g.waitForTimeout(400);A.deepEqual(so().an,['CU-'+X1,'CU-'+X2]);A.equal(so().posts.filter(p=>p.id==='CU-'+X3).length,1);
 rot='luuBai';await dong(X4).locator('.sw input').click();await g.waitForFunction(()=>/mạng/.test(document.querySelector('#toast').textContent));await tr(X4,'Đang hiện trên web');rot='';A(!JSON.stringify(so()).includes(X4));
 // lưu và ẩn bài chưa từng sửa: vẫn là bài đã lên web nên địa chỉ khóa, không gọi là "Chưa đăng"
 await dong(X4).locator('.row-t').click();await g.waitForSelector('.so-b ol');await g.click('[data-save="0"]');await tr(X4,'Đang ẩn, trang đang chờ gỡ');A(/^Đã lưu và ẩn\. Web sẽ đổi theo/.test(await g.textContent('#toast')));web=web.filter(w=>![X1,X2,X4].includes(w.diaChi));await g.reload();await tr(X4,'Đang ẩn');await tr(X1,'Đang ẩn');
 await dong(X4).locator('.row-t').click();await g.waitForSelector('.so-b ol');A(await g.evaluate(()=>document.querySelector('[name=diaChi]').readOnly));
 await g.click('.back');muon='hienBai';await dong(X4).locator('.sw input').click();await dong(X4).locator('.row-t').click();await g.click('[data-save="0"]');await tr(X4,'Đang ẩn');await g.waitForTimeout(600);A(so().an.includes('CU-'+X4),'bấm hiện rồi mở ra lưu và ẩn ngay thì phải là ẩn');
 // mở cả 15 bài rồi lưu lại, không sửa gì: máy dựng trang nhận ra bản lưu vẫn y như bản gốc, nên trang của khách không đổi chữ nào
 for(const x of GOC.bai){await g.evaluate(i=>{location.hash='sua-bai='+i},x.id);await g.waitForFunction(t=>{const o=document.querySelector('[name=tieuDe]');return o&&o.value===t&&document.querySelector('.so-b p')},x.tieuDe);await g.click('[data-save="1"]');await g.waitForSelector(CU)}
 const py2=require('child_process').spawnSync('python3',['-B','-c','import sys,json;sys.path.insert(0,sys.argv[1]);import bai_viet as B;print([B.nhu_goc(B.mot_bai(p,{},lambda *a:False,{},set()),B.CU[p["id"]]) for p in json.load(sys.stdin)["posts"] if p["id"] in B.CU])',D+'_src/nguon'],{input:JSON.stringify(so()),encoding:'utf8'});A.equal(py2.stdout.trim(),'['+GOC.bai.map(()=>'True').join(', ')+']',py2.stderr);A.deepEqual(so().an,[]);
 // trang mở sẵn từ trước, bài đã được sửa ở máy khác: mở ra phải thấy bản mới, bấm ẩn không được đè bản cũ lên
 const [Y1,Y2]=GOC.bai.map(x=>x.id),khoa=JSON.parse(await g.evaluate(()=>localStorage.getItem('nthp_ql_phien')));m.sheets.BaiViet.d.length=2;await g.reload();await g.waitForSelector(CU);
 for(const id of[Y1,Y2])A(m.ql.post({action:'luuBai',token:khoa,post:{...GOC.bai.find(x=>x.id===id),show:true,html:'<p>Sửa ở điện thoại.</p>'}}).ok);
 await g.locator('#bv .row[data-id="'+Y1+'"] .sw input').click();await g.waitForFunction(()=>/^Đã ẩn/.test(document.querySelector('#toast').textContent));A.equal(m.ql.post({action:'docBai',token:khoa,id:Y1}).post.html,'<p>Sửa ở điện thoại.</p>');A.deepEqual(so().an,[Y1]);
 await g.locator('#bv .row[data-id="'+Y2+'"] .row-t').click();await g.waitForSelector('.so-b p');A.equal((await g.innerText('.so-b')).trim(),'Sửa ở điện thoại.');
 // khung soạn để mở sẵn, bài được sửa tiếp ở máy khác: chưa gõ gì thì thấy luôn bản mới, gõ rồi thì được báo, lấy lại được bản đang viết
 const g3=await c.newPage();g3.on('pageerror',e=>errs.push('bai mở sẵn: '+e.message));await g3.clock.install();await g3.goto(U+'quan-ly.html#sua-bai='+Y2);const thay=chu=>g3.waitForFunction(x=>{const o=document.querySelector('.so-b');return o&&o.innerText.includes(x)},chu),
  sua=async chu=>{await new Promise(r=>setTimeout(r,5));A(m.ql.post({action:'luuBai',token:khoa,post:{...GOC.bai.find(x=>x.id===Y2),show:true,html:'<p>'+chu+'</p>'}}).ok)},quay=async()=>{await g3.clock.runFor(61000);await g3.evaluate(()=>dispatchEvent(new Event('focus')))};
 await thay('Sửa ở điện thoại.');await sua('Sửa lần hai.');await quay();await thay('Sửa lần hai.');A.equal(await g3.locator('#ban-moi').count(),0);
 await g3.click('.so-b p');await g3.keyboard.type('Đang viết. ');await g3.clock.runFor(1000);await sua('Sửa lần ba.');await quay();await g3.waitForSelector('#ban-moi');A(/Đang viết/.test(await g3.innerText('.so-b')));await g3.screenshot({path:O+'pc-ban-moi.jpg',type:'jpeg'});
 A(await g3.isHidden('#toast'));await g3.click('#ban-moi button');await thay('Sửa lần ba.');A(!/Đang viết/.test(await g3.innerText('.so-b')));await g3.click('#toast button');await thay('Đang viết');A.equal(await g3.locator('#ban-moi').count(),1);
 await g3.click('#ban-moi button');await thay('Sửa lần ba.');await g3.click('[name=tomTat]');await g3.keyboard.type('x');await g3.clock.runFor(1000);await sua('Sửa lần bốn.');await quay();await g3.waitForFunction(()=>/đã được sửa ở nơi khác/.test(document.querySelector('#toast').textContent));await g3.click('#toast button');await g3.waitForTimeout(700);A(await g3.evaluate(()=>{const r=document.querySelector('#ban-moi').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}),'bấm Xem thì thấy dòng báo');
 // hoàn tác một việc bấm từ trước khi trang lấy lại dữ liệu thì danh sách vẫn đúng
 await g3.click('.back');await g3.waitForSelector(CU);const O2='#bv .row[data-id="'+Y2+'"]';await g3.locator(O2+' .sw input').click();await g3.waitForFunction(()=>/^Đã ẩn/.test(document.querySelector('#toast').textContent));A.deepEqual(so().an,[Y1,Y2]);
 await g3.evaluate(()=>{window.nut=document.querySelector('#toast button')});await quay();await g3.waitForTimeout(300);await g3.evaluate(()=>nut.click());await g3.waitForFunction(()=>/^Đã hoàn tác/.test(document.querySelector('#toast').textContent));A(await g3.isChecked(O2+' .sw input'));A.deepEqual(so().an,[Y1]);await g3.close();console.error=loi;
 console.log('bai OK');await c.close();
}
async function khach(b){ // khách mở link sản phẩm mới đăng, Google trả lời chậm; ảnh bìa video YouTube; dải ảnh nhỏ
 const c=await b.newContext({viewport:{width:1366,height:800}}),svg=(w,h)=>({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"/>`});
 const sp=(id,image)=>({id,name:'Phân '+id,price:1000,priceMax:1000,variants:[],unit:'bao',desc:'',image,cat:'',old:0,soldOut:false,badge:''});
 const list=[...KHO(),sp('SP01','https://youtube.com/shorts/AAAAAAAAAAA spare_n6_cooked'),sp('SP02','https://youtu.be/BBBBBBBBBBB'),{...sp('SP03','spare_n6_cooked'),name:'Măng khô Tứ Quý phơi nắng tự nhiên',price:1250000,priceMax:1250000,variants:['Túi 500g','Hộp 1kg'].map(name=>({name,tiers:[{min:1,price:1250000}]}))}];
 let hong=false,mo;const cho=()=>new Promise(k=>mo=k);let doi=cho();
 await c.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='nongtraihanhphuc.com'){const f=D+decodeURIComponent(u.pathname.slice(1));return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})}
  if(u.host==='script.google.com'){await doi;return hong?r.abort():r.fulfill({headers:{'access-control-allow-origin':'*'},json:{ok:true,products:list}})}
  // Shorts AAA không có oardefault, chỉ có oar2; video thường BBB chỉ có ảnh ngang. Thiếu ảnh thì YouTube trả 404 kèm ảnh xám 120x90
  if(u.host==='i.ytimg.com')return /A\/oar2/.test(u.pathname)?r.fulfill(svg(1080,1920)):/maxresdefault/.test(u.pathname)?r.fulfill(svg(1280,720)):r.fulfill({status:404,...svg(120,90)});
  return r.abort()});
 const g=await c.newPage();g.on('pageerror',e=>errs.push('khach: '+e.message));const U='https://nongtraihanhphuc.com/',chu=()=>g.textContent('#pd-main');
 const moSP=async(id,h)=>{hong=!!h;doi=cho();await g.goto(U+'sp.html?id='+id);await g.waitForTimeout(300);const t=await chu();A(!/Không tìm thấy|Chưa tải được/.test(t),'báo mất sản phẩm khi đang tải');A(/Đang tải/.test(t));A(await g.evaluate(()=>document.querySelector('.pd-crumb').getBoundingClientRect().bottom<innerHeight),'chữ Đang tải nằm ngoài màn hình');mo()};
 await g.setViewportSize({width:390,height:844});await moSP('SP01');await g.waitForSelector('.pd-info h1');A.equal(await g.textContent('.pd-info h1'),'Phân SP01');
 // sp.html dùng chung: tiêu đề, địa chỉ chính, dữ liệu có cấu trúc phải là của đúng sản phẩm đang xem
 const dau=()=>g.evaluate(()=>({t:document.title,c:[...document.querySelectorAll('link[rel=canonical]')].map(x=>x.getAttribute('href')),m:document.querySelector('meta[name=description]').content,ld:[...document.querySelectorAll('script[type="application/ld+json"]')].map(x=>JSON.parse(x.textContent)),r:[...document.querySelectorAll('meta[name=robots]')].map(x=>x.content).join()}));
 const d1=await dau();A.equal(d1.t,'Phân SP01 – Nông Trại Hạnh Phúc');A.deepEqual(d1.c,[U+'sp.html?id=SP01']);A(/Phân SP01.*1\.000/.test(d1.m),d1.m);A.equal(d1.ld.length,1);A.equal(d1.ld[0].offers.price,1000);A(!/noindex/.test(d1.r));await g.setViewportSize({width:1366,height:800});
 await g.waitForFunction(()=>/\/AAAAAAAAAAA\/oar2/.test(document.querySelector('.pg-play img').src));
 await g.evaluate(()=>localStorage.clear());await moSP('SP02');await g.waitForSelector('.pd-info h1');A.equal(await g.locator('.pg-slide').count(),1,'không chèn ảnh tre vào sản phẩm chỉ có video');
 await g.waitForFunction(()=>/BBBBBBBBBBB\/maxresdefault/.test(document.querySelector('.pg-play img').src));
 await g.evaluate(()=>localStorage.clear());await moSP('KHONGCO');await g.waitForSelector('.pd-missing');A(/Không tìm thấy/.test(await chu()));A(/noindex/.test((await dau()).r));
 await g.evaluate(()=>localStorage.clear());await moSP('SP01',true);await g.waitForSelector('.pd-missing');A(/Chưa tải được/.test(await chu()));
 hong=false;await g.goto(U+'dat-hang.html');await g.waitForFunction(()=>/BBBBBBBBBBB\/maxresdefault/.test((document.querySelector('.pcard[data-id=SP02] img')||{}).src));
 // giỏ hàng ở điện thoại nhỏ và ở cột bên trên máy tính: tên và số tiền có đủ chỗ, không bị ngắt giữa chừng
 for(const w of[320,360,1366]){await g.setViewportSize({width:w,height:800});await g.evaluate(()=>localStorage.removeItem('nthp_cart_v1'));await g.goto(U+'dat-hang.html');const t=g.locator('.pcard[data-id=SP03]');
  for(const v of['Túi 500g','Hộp 1kg']){await t.locator('select').selectOption(v);await t.locator('.qty input').fill('20');await t.locator('.add').click()}
  const o=await g.evaluate(()=>[...document.querySelectorAll('.ci')].map(x=>{const chu=x.children[1],r=document.createRange(),w=document.createTreeWalker(chu,NodeFilter.SHOW_TEXT),ngat=[];
   for(let n;n=w.nextNode();)for(const m of n.textContent.matchAll(/[^ ]+/g)){r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);if(new Set([...r.getClientRects()].map(q=>Math.round(q.top))).size>1)ngat.push(m[0])}
   return[chu.clientWidth>=170,ngat]}));
  A.deepEqual(o,[[true,[]],[true,[]]],w+': tên hoặc giá trong giỏ hàng bị ép hẹp')}
 // khung gợi ý địa chỉ: danh sách về trễ khi khách đã sang ô khác, hay máy tự điền giúp, thì không bung ra che nút đặt hàng; vừa bung đã trúng tay thì không đổi địa chỉ; gõ đủ tới tỉnh, vừa chọn xong hay bấm Đóng thì thôi
 for(const [tr,ph] of[['dat-hang.html','#order-form'],['san-pham.html','#pd-order-form']]){let tha;const tre=new Promise(k=>tha=k);await g.setViewportSize({width:390,height:844});
  await c.route('**/vn-dia-chi.json',async r=>{await tre;await r.fallback()},{times:1});await g.goto(U+tr);const i=n=>g.locator(ph+' [name='+n+']'),khung=g.locator('.addr-sug'),goi=khung.locator('button[data-i]'),ap='Ấp 3, xã Phú Hòa',co=async x=>{await g.waitForTimeout(60);A.equal(await khung.isVisible(),x)};
  await i('address').click();await g.keyboard.type(ap);await i('note').click();tha();await g.evaluate(()=>VNAddress._load());await co(false);
  await i('name').click();await i('address').evaluate((t,v)=>{t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}))},ap+' ');await co(false);
  await i('address').fill('');await i('address').click();await g.keyboard.type(ap);await goi.first().evaluate(x=>x.click());A.equal(await i('address').inputValue(),ap,'khung vừa bung đã đổi địa chỉ');await co(true);await khung.locator('.addr-x').click();await co(false);
  await i('address').press('End');await g.keyboard.type(' ');await co(true);await g.waitForTimeout(450);await goi.first().click();A(/^Ấp 3, Xã Phú Hòa, Tỉnh /.test(await i('address').inputValue()));await co(false);await i('address').click();await co(false);
  await i('address').fill('');await g.keyboard.type(ap+', Đồng Na');await co(true);await g.keyboard.type('i');await co(false);
  const cham=n=>g.evaluate(x=>document.body.dispatchEvent(new PointerEvent(x,{bubbles:true})),n);await g.keyboard.press('Backspace');await co(true);await cham('pointerdown');await cham('pointercancel');await co(true);await cham('pointerup');await co(false); // vuốt trang thì khung còn, chạm ra ngoài thì đóng
  await i('address').fill('');await g.keyboard.type('Đồng Nai, xã Phú Hòa');await g.waitForTimeout(450);await goi.first().click();A.equal(await i('address').inputValue(),'Đồng Nai, Xã Phú Hòa');await i('address').click();await co(false)}
 // khung xem video: cỡ màn hình nào cũng nằm trọn và ở giữa, tên dài nhất YouTube cho phép vẫn đủ chỗ, dấu X đủ lớn, bấm trúng, không đè lên video; bấm ra ngoài cũng đóng
 await g.goto(U+'thu-vien.html');for(const [w,h] of[[320,568],[360,640],[390,844],[844,390],[768,1024],[1366,625],[1920,1080]]){await g.setViewportSize({width:w,height:h});for(const s of['1','0']){
  await g.locator(`.g-item[data-short="${s}"]`).first().evaluate(e=>{e.dataset.title='Gửi cây giống tre Tứ Quý đi Úc '.repeat(4).slice(0,100);e.click()});
  A.deepEqual(await g.evaluate(()=>{const k=q=>document.querySelector(q).getBoundingClientRect(),f=k('#lbf'),x=k('.lb-x'),t=k('#lbt'),trong=r=>r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
   return[trong(f),Math.abs(f.left+f.right-innerWidth)<3,Math.abs(f.width/f.height-(document.querySelector('#lbf.v')?9/16:16/9))<.02,trong(t),trong(x)&&x.width>=44&&x.height>=44,x.bottom<=f.top||x.left>=f.right,!!(document.elementFromPoint(x.left+x.width/2,x.top+x.height/2)||document.body).closest('.lb-x')]}),Array(7).fill(true),`khung xem video ${w}x${h} ${s==='1'?'dọc':'ngang'}`);
  await(s==='1'?g.click('.lb-x'):g.mouse.click(w>1000?200:5,h/2));A(await g.isHidden('#lb'))}}
 await g.setViewportSize({width:1366,height:800});await g.evaluate(()=>localStorage.clear());
 // ảnh nhỏ bị che một phần ở mép dải: bấm vào phải ra đúng ảnh đó
 await g.goto(U+'sp.html?id=TQ01');await g.waitForURL(U+'san-pham.html');await g.goto(U+'san-pham.html?id=SP02');await g.waitForURL(U+'sp.html?id=SP02');await g.goto(U+'sp.html');await g.waitForURL(U+'dat-hang.html');
 A.equal(await g.getAttribute('.pcard[data-id=TQ01] h3 a','href'),'san-pham.html');A.equal(await g.getAttribute('.pcard[data-id=SP02] h3 a','href'),'sp.html?id=SP02');
 // chủ web ẩn sản phẩm chính: trang của nó báo ngừng bán, không hiện sản phẩm khác, không cho đặt
 const goc=list.shift();await g.evaluate(()=>localStorage.clear());await g.goto(U+'san-pham.html');await g.waitForSelector('.pd-missing');A(await g.isHidden('#dat-hang-ngay'));list.unshift(goc);
 await g.goto(U+'san-pham.html?id=TQ01');await g.waitForSelector('.pd-thumbs button');await g.waitForTimeout(300);
 const mep=await g.evaluate(()=>{const P=document.querySelector('.pd-thumbs').getBoundingClientRect(),b=[...document.querySelectorAll('.pd-thumbs button')].find(x=>x.getBoundingClientRect().right>P.right+4),r=b.getBoundingClientRect();return{i:+b.dataset.i+1,x:(r.left+P.right)/2,y:r.top+r.height/2}});
 await g.mouse.move(mep.x-3,mep.y);await g.waitForTimeout(500);await g.mouse.click(mep.x,mep.y);await g.waitForTimeout(1200);A.equal(+await g.textContent('.pg-count b'),mep.i,'bấm ảnh ở mép dải');
 A(await g.evaluate(i=>{const P=document.querySelector('.pd-thumbs').getBoundingClientRect(),r=document.querySelectorAll('.pd-thumbs button')[i].getBoundingClientRect();return r.right<=P.right+1},mep.i),'dải ảnh cuộn cho thấy ảnh kế tiếp');
 console.log('khach OK');await c.close();
}
// Trang mở ở tên miền thật với tệp trong thư mục này; Google trả danh sách sản phẩm sau 0,4 giây. js=false: cái Google và Zalo đọc được khi chưa chạy mã
async function moTrang(b,js,ds,ten,rong=390){
 const c=await b.newContext({viewport:{width:rong,height:844},javaScriptEnabled:js});
 await c.route('**/*',r=>{const u=new URL(r.request().url()),f=D+decodeURIComponent(u.pathname.slice(1));
  if(u.host==='script.google.com'){moTrang.goi++;const tra=()=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{ok:true,products:ds().map(p=>({badge:'',soldOut:false,old:0,cat:'',...p}))}}).catch(()=>{});return moTrang.giu?moTrang.giu.then(tra):setTimeout(tra,400)} // giu: bài thử tự định lúc nào máy chủ trả lời
  if(u.host==='nongtraihanhphuc.com')return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404});
  return r.request().resourceType()==='image'?r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"/>'}):r.abort()}); // ảnh máy chưa kịp chép về web
 const g=await c.newPage();g.on('pageerror',e=>errs.push(ten+': '+e.message));return g;
}
moTrang.goi=0;
const nghin=n=>n.toLocaleString('vi-VN');
// Chữ, ảnh, link trong một phần của trang. Ảnh không có trên web thì shop.js thay bằng ảnh khác tùy lúc, chỉ ghi là ảnh ngoài
async function lay(g,s){const v=await g.locator(s).evaluate(e=>({chu:e.textContent.replace(/\s+/g,' ').trim(),anh:[...e.querySelectorAll('img')].map(i=>[i.getAttribute('src'),i.alt,+i.dataset.f>0]),link:[...e.querySelectorAll('a')].map(a=>a.getAttribute('href'))}));
 v.anh=v.anh.map(([x,alt,thay])=>(!thay&&fs.existsSync(D+x)?x:'ảnh ngoài')+'|'+alt);return v}
const SOT=/\{gia|\{toi_thieu|\bundefined\b|\bNaN\b/; // chỗ chưa điền, lỗi mã lộ ra chữ (bỏ qua nếu chính chủ web gõ chữ đó)
async function trang(b){ // mọi trang có sản phẩm, danh sách nào cũng phải đạt (máy tự cập nhật chạy bài này trước khi đưa lên web): HTML vẽ sẵn giống hệt bản shop.js vẽ, không lỗi, không tràn ngang, ảnh nào cũng hiện
 const U='https://nongtraihanhphuc.com/',list=KHO(),hien=list.filter(p=>!p.an),viec=[['dat-hang.html'],...list.filter(p=>TRANG[p.id]).map(p=>[TRANG[p.id],p])],link=p=>TRANG[p.id]||'sp.html?id='+encodeURIComponent(p.id);
 const tran=async(g,ten)=>{const w=await g.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);A(w[0]<=w[1],ten+' tràn ngang '+w)};
 const mot=async()=>{const g0=await moTrang(b,false,()=>hien,'trang'),g1=await moTrang(b,true,()=>hien,'trang');let v;
  while(v=viec.shift()){const[trang,p]=v;
   await g0.goto(U+trang);await g1.evaluate(()=>localStorage.clear()).catch(()=>{});await g1.setViewportSize({width:390,height:844});await g1.goto(U+trang);
   // máy chủ quản lý trả thêm trường trống: vẫn là danh sách cũ, trang không được vẽ lại lúc khách đang xem
   const D1=p?'.pd-pricebox':'.pcard-body h3';await g1.evaluate(s=>{document.querySelector(s).dau=1},D1);await g1.waitForTimeout(900);A(await g1.evaluate(s=>document.querySelector(s).dau,D1),trang+' bị vẽ lại dù sản phẩm không đổi');
   for(const k of p?['#pd-main','#pd-desc','.od-prod','#pd-related .pgrid']:['#sp-grid','#sp-tools .cats'])A.deepEqual(await lay(g0,k),await lay(g1,k),trang+' '+k+': bản vẽ sẵn khác bản shop.js vẽ, dựng lại web');
   for(const g of[g0,g1])await tran(g,trang);await g1.setViewportSize({width:1366,height:800});await tran(g1,trang);
   if(!p){A.deepEqual([...new Set((await lay(g0,'#sp-grid')).link)],hien.map(link));continue}
   A.equal(await g0.locator('h1').count(),1);const t=(await lay(g0,'#pd-main')).chu;A(t.includes(p.name.replace(/\s+/g,' ').trim()),trang+' thiếu tên');
   // một phân loại: hiện cả bảng giá; nhiều phân loại: mỗi nút phân loại ghi giá thấp nhất và cao nhất của loại đó
   if(!p.soldOut)p.variants.forEach(v=>{const g=v.tiers.map(x=>x.price);(p.variants.length>1?[Math.min(...g),Math.max(...g)]:g).forEach(x=>A(t.includes(nghin(x)),trang+' thiếu giá '+x))});A(await g0.locator('.pg-slide img').first().isVisible());
   for(const x of await g0.locator('[data-toi-thieu]').allTextContents())A.equal(x,nghin(p.variants[0].tiers[0].min),trang+' số lượng tối thiểu');
   A.equal(await g0.locator('#pd-related').isVisible(),hien.some(x=>x.id!==p.id));A.equal(await g0.locator('#dat-hang-ngay').isVisible(),!p.soldOut);
   A(SOT.test(JSON.stringify(list))||!SOT.test(await g0.evaluate(()=>document.documentElement.outerHTML.replace(/<script(?! type="application)[\s\S]*?<\/script>/g,''))),trang+' còn chỗ chưa điền');
   // ô ảnh nào trong thư viện cũng phải có ảnh thật (ảnh xám của YouTube rộng 120)
   const hong=await g1.evaluate(async()=>{const ds=[...document.querySelectorAll('.pg-slide img')];document.querySelectorAll('.pg-slide').forEach(x=>x.classList.add('nap'));ds.forEach(x=>x.loading='eager');
    for(let i=0;i<60&&ds.some(x=>!x.complete||x.naturalWidth<=120);i++)await new Promise(k=>setTimeout(k,100));return ds.filter(x=>x.naturalWidth<=120).map(x=>x.src)});
   A(!hong.length,trang+' có ô ảnh hỏng: '+hong)}
  await g0.context().close();await g1.context().close()};
 await Promise.all([mot(),mot(),mot()]);console.log('trang OK');
}
async function seo(b){ // địa chỉ Google đọc; giá đổi thì mọi chỗ đổi theo; phân loại; câu nhắc ở biểu mẫu. Dùng hai sản phẩm có bài viết tay (TQ01, MK01)
 const U='https://nongtraihanhphuc.com/';let list=KHO();
 const g1=await moTrang(b,true,()=>list,'seo'),quen=async()=>{await g1.goto(U+'robots.txt');await g1.evaluate(()=>localStorage.clear())},rieng=list.filter(p=>TRANG[p.id]); // quen: rời trang rồi mới xóa, kẻo câu trả lời tới trễ của trang trước lại ghi vào
 // mọi trang bán hàng phải có link thường (không cần chạy mã) tới trang sản phẩm
 for(const p of['index.html','dat-hang.html',...fs.readdirSync(D+'kien-thuc').filter(x=>x!=='index.html').map(x=>'kien-thuc/'+x)])A(/href="(\.\.\/)?san-pham\.html"/.test(fs.readFileSync(D+p,'utf8')),p+' thiếu link tới san-pham.html');
 // chủ web đổi giá mà web chưa dựng lại: chữ và dữ liệu cho Google phải theo giá mới, không còn sót giá cũ ở đâu
 const dau=()=>g1.evaluate(()=>[document.querySelector('meta[name=description]').content,document.querySelector('meta[property="og:description"]').content,(document.querySelector('script[type="application/ld+json"]')||{}).textContent]);
 const chinh=list.find(p=>p.id==='TQ01');chinh.variants[0].tiers=[{min:10,price:81000},{min:200,price:43000}];chinh.price=43000;chinh.priceMax=81000;
 await quen();await g1.goto(U+'san-pham.html');await g1.waitForFunction(()=>document.querySelector('.tier-list').textContent.includes('81.000'));
 A(/tối thiểu 10 cây/.test(await g1.textContent('.pd-extra')));const sau=await dau();
 sau.forEach(x=>A(x.includes('43.000–81.000đ')&&!x.includes('35.000'),x));const o=JSON.parse(sau[2]).offers;A.deepEqual([o.lowPrice,o.highPrice,o.offerCount],[43000,81000,2]);
 A(!/35\.000|72\.000/.test(await g1.evaluate(()=>document.body.innerText)),'còn sót giá cũ');
 // sản phẩm nhiều phân loại: địa chỉ ?loai= mở đúng loại, đúng giá, đúng ảnh; đổi giá một loại thì chữ và dữ liệu cho Google đổi theo
 const nhieu=rieng.find(p=>p.id==='MK01');
 if(nhieu){const tr=TRANG[nhieu.id],ld=()=>g1.evaluate(()=>{const s=[...document.querySelectorAll('script[type="application/ld+json"]')].map(x=>JSON.parse(x.textContent)).find(x=>x.hasVariant);return s&&s.hasVariant.map(v=>[v.size,v.offers.price,v.offers.url,v.image])});
  await quen();await g1.goto(U+tr);const goc=await ld();A.deepEqual(goc.map(x=>x.slice(0,2)),nhieu.variants.map(v=>[v.name,v.tiers[0].price]));
  for(const[ten,gia,url,anh]of goc){await g1.goto(url);await g1.waitForSelector('.pd-info h1');await g1.waitForTimeout(300);
   A.deepEqual([...new Set(await g1.locator('.chip.on').evaluateAll(e=>e.map(x=>x.dataset.v)))],[ten]);A((await g1.textContent('.pd-pricebox')).includes(nghin(gia)));A.equal(await g1.getAttribute('link[rel=canonical]','href'),U+tr);
   const dang=await g1.evaluate(()=>{const t=document.querySelector('.pg-track');return new URL(t.children[Math.round(t.scrollLeft/t.clientWidth)].querySelector('img').src).pathname});A(anh.endsWith(dang)||!((await g1.evaluate(i=>((window.SP_MEDIA[i]||{}).loai||{}),nhieu.id))[ten]),'mở '+url+' phải thấy ảnh '+anh+', đang thấy '+dang)}
  const v=nhieu.variants[1],cu=v.tiers;v.tiers=[{min:1,price:987000}];nhieu.priceMax=987000;await quen();await g1.goto(U+tr);await g1.waitForFunction(()=>document.querySelector('.pd-var').textContent.includes('987.000'));
  A.equal((await ld())[1][1],987000);const chuMoi=await g1.evaluate(()=>document.body.textContent.replace(/window\.SP_MEDIA[\s\S]*?\n/,'')+[...document.querySelectorAll('meta')].map(m=>m.content).join());A(chuMoi.includes('987.000')&&!chuMoi.includes(nghin(cu[0].price)),'còn sót giá cũ của '+v.name);
  // chủ web bỏ một phân loại: dữ liệu cũ cho Google phải biến mất, không khai loại không còn bán
  const bo=nhieu.variants.pop();await quen();await g1.goto(U+tr);await g1.waitForFunction(()=>!/"hasVariant"/.test(document.head.textContent));A(!/undefined|NaN/.test(await g1.evaluate(()=>document.body.innerText)));nhieu.variants.push(bo);v.tiers=cu;
  // địa chỉ chung và địa chỉ cũ chuyển về trang riêng; chưa chọn phân loại thì biểu mẫu nhắc chọn
  await quen();for(const x of['sp.html?id=','san-pham.html?id=']){await g1.goto(U+x+nhieu.id);await g1.waitForURL(U+tr)}
  A.equal(await g1.locator('.pd-ctl .chip.on').count(),0);const F=g1.locator('#pd-order-form');A(/Chọn phân loại/.test(await F.locator('.form-hint').textContent()));await g1.click('.pd-ctl .chip >> nth=0');A(/Còn thiếu họ tên/.test(await F.locator('.form-hint').textContent()))}
 list=KHO();const SP=list.find(p=>p.id==='TQ01');
 // hết hàng đúng lúc khách đang mở trang: nút mua và thanh mua biến mất, trang không báo lỗi
 SP.soldOut=true;await quen();let traLoi;moTrang.giu=new Promise(k=>traLoi=k);await g1.goto(U+'san-pham.html');await g1.evaluate(()=>document.querySelector('.pd-now').scrollIntoView());traLoi();moTrang.giu=null;
 await g1.waitForSelector('.pd-out');await g1.waitForTimeout(250);A.equal(await g1.locator('.pd-now,.pd-bar.on').count(),0);SP.soldOut=false;await quen();
 // biểu mẫu nói rõ thiếu gì, sai gì
 await g1.goto(U+'san-pham.html');const F=g1.locator('#pd-order-form'),h=()=>F.locator('.form-hint').textContent(),i=n=>F.locator('[name='+n+']');
 A.equal(await h(),'Còn thiếu họ tên, số điện thoại và địa chỉ nhận hàng.');await i('name').fill('Khách Thử');await i('address').fill('Thôn 1, xã A');A.equal(await h(),'Còn thiếu số điện thoại.');
 await i('phone').fill('091234567');A(/đúng 10 chữ số \(bạn đang nhập 9 số\)/.test(await h()));await i('name').focus();A(await F.locator('.form-hint.loi').count());await i('phone').fill('0912345678');A.equal(await h(),'');A(await F.locator('[type=submit]').isEnabled());
 console.log('seo OK');await g1.context().close();
}
async function chu(b){ // khoảng số ("6–8 tháng") nằm trong thẻ .nb để không bị tách dòng: cỡ, màu, kiểu chữ phải giống hệt chữ quanh nó, ở mọi trang; không trang nào tràn ngang trên điện thoại
 const c=await b.newContext({viewport:{width:390,height:844}});let n=0;
 await c.route('**/*',r=>{const u=new URL(r.request().url()),f=D+decodeURIComponent(u.pathname.slice(1));return u.host==='nongtraihanhphuc.com'&&fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
 const g=await c.newPage();
 for(const p of[...fs.readdirSync(D),...fs.readdirSync(D+'kien-thuc').map(x=>'kien-thuc/'+x)].filter(x=>x.endsWith('.html')&&!/^(google|quan-ly)/.test(x))){
  await g.goto('https://nongtraihanhphuc.com/'+p);const r=await g.evaluate(()=>{const K=['color','fontSize','fontWeight','lineHeight','letterSpacing','fontFamily','textTransform'];
   return [...document.querySelectorAll('.nb')].map(x=>{const a=getComputedStyle(x),b=getComputedStyle(x.parentElement);return a.display==='inline'&&a.margin==='0px'&&a.padding==='0px'&&K.every(k=>a[k]===b[k])?'':x.textContent})});
  n+=r.length;A.deepEqual(r.filter(Boolean),[],p+': khoảng số khác kiểu chữ quanh nó');const w=await g.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);A(w[0]<=w[1],p+' tràn ngang '+w)}
 A(n>20);console.log('chu OK');await c.close();
}
async function khoa(b){ // đăng nhập, đăng xuất, chữ độc trong mọi ô, trang bị nhúng vào khung, và luật "chỉ chạy mã của web" ở mọi trang
 const m=require('./gas-gia-lap.js').make(),U='https://nongtraihanhphuc.com/',LA='https://trang-la.example/',H={'access-control-allow-origin':'*'},ra=[];
 m.ql.run('MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()');
 const may=async()=>{const c=await b.newContext({viewport:{width:1280,height:900}});await c.route('**/*',r=>{const q=r.request(),u=new URL(q.url()),f=D+(u.pathname.endsWith('/')?decodeURIComponent(u.pathname.slice(1))+'index.html':decodeURIComponent(u.pathname.slice(1)));
   if(u.origin+'/'===U)return f.endsWith('shop-config.js')?r.fulfill({contentType:'text/javascript',body:CH.replace(/SHOP_ADMIN_API = "[^"]*"/,'SHOP_ADMIN_API = "'+ADMIN+'"')}):fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404,body:''});
   if(u.host==='script.google.com'){const s=u.href.startsWith(ADMIN)?m.ql:m.old;return r.fulfill({headers:H,json:q.method()==='POST'?s.post(JSON.parse(q.postData())):s.get(Object.fromEntries(u.searchParams))})}
   if(u.origin+'/'===LA)return r.fulfill({contentType:'text/html',body:'<iframe src="'+U+'quan-ly.html" width="900" height="700"></iframe>'});
   ra.push(u.href);return /ytimg|googleusercontent|drive\.google/.test(u.host)?r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"/>'}):r.fulfill({contentType:'text/html',body:''})});
  const g=await c.newPage();g.on('pageerror',e=>errs.push('khoa: '+e.message));g.on('console',x=>{if(/Content Security Policy/i.test(x.text())&&!g.thu)errs.push('khoa '+g.url()+': '+x.text().slice(0,200))});return g};
 const xin=async g=>{await g.click('.login .btn');await g.waitForSelector('.code')},vao=async g=>{await g.goto(U+'quan-ly.html');await xin(g);await g.fill('.code',maVao(m));await g.waitForSelector('.row')};
 // gõ sai thì báo, dán cả tin nhắn thì tự nhận ra mã; đăng xuất rồi vào lại vẫn là máy quen
 const g=await may();await g.goto(U+'quan-ly.html');A(await g.isHidden('#ql-out'));await xin(g);A(/Nhập mã 8 số/.test(await g.textContent('.login h1')));await g.screenshot({path:O+'pc-login.jpg',type:'jpeg'});
 await g.fill('.code','1234');await g.click('.login .btn');A(/Mã có 8 chữ số/.test(await g.textContent('.err')));await g.fill('.code',maVao(m)==='11111111'?'22222222':'1111 1111');await g.waitForFunction(()=>/còn 4 lần/.test(document.querySelector('.err').textContent));
 await g.fill('.code',m.mail.at(-1).body);await g.waitForSelector('.row');A(/máy mới/.test(m.sent.at(-1)));
 await g.locator('#ql-out').scrollIntoViewIfNeeded();await g.screenshot({path:O+'pc-dang-xuat.jpg',type:'jpeg'});await g.click('#ql-out button >> nth=0');await g.waitForSelector('.login');A.equal(await g.evaluate(()=>localStorage.getItem('nthp_ql_phien')),null);A(await g.isHidden('#ql-nav'));
 m.tua(61e3);const n=m.sent.length;await xin(g);await g.fill('.code',maVao(m));await g.waitForSelector('.row');A.equal(m.sent.length,n+1,'máy quen vào lại thì không báo có máy mới');
 // đăng xuất các máy khác
 m.tua(61e3);const g2=await may();await vao(g2);await g.click('#ql-out [data-a=khac]');await g.waitForSelector('#toast:has-text("Đã đăng xuất các máy khác")');await g2.reload();await g2.waitForSelector('.login');await g.reload();await g.waitForSelector('.row');
 // chữ độc trong đơn hàng, sản phẩm, bài viết: chỉ hiện thành chữ
 const DOC='"><img src=x onerror=window.__hack=1><svg onload=window.__hack=1>\'';
 for(const [i,x] of [DOC,"<script>window.__hack=1</script>",'javascript:window.__hack=1'].entries())A(m.old.post({name:x,phone:'091234567'+i,address:x+' địa chỉ',note:x,items:[{id:'TQ01',variant:'Cây giống',qty:5}]}).ok);
 const S=m.sheets,k=await g.evaluate(()=>JSON.parse(localStorage.getItem('nthp_ql_phien'))),p=(a,o)=>m.ql.post({action:a,token:k,...o});
 A(p('luu',{isNew:true,product:{id:'DOC1',name:DOC,unit:DOC,desc:DOC+'\n- '+DOC,cat:DOC,badge:DOC,show:true,images:['https://x.example/a.jpg?"onerror=1'],variants:[{name:DOC,tiers:[{min:1,price:1000}]}]}}).ok);A(p('luuBai',{post:{id:'BV1',tieuDe:DOC,nhom:DOC,tomTat:DOC,html:DOC,diaChi:DOC,video:'https://youtu.be/'+DOC}}).ok);
 S.SanPham.d[2][5]='"><img src=x onerror=window.__hack=1>';S.DonHang.d[1][8]=DOC;m.tua(61e3);
 const sach=async(t,o=g)=>{A.equal(await o.evaluate(()=>window.__hack),undefined,'mã độc chạy được ở '+t);A.equal(await o.locator('img[src="x"],svg[onload]').count(),0,'chữ độc thành thẻ ở '+t)};
 await g.goto(U+'quan-ly.html');await g.reload();await g.waitForSelector('.row >> nth=1');await sach('danh sách');A(/onerror/.test(await g.textContent('.rows')));await g.click('.row:has-text("onerror") .more-b');await sach('menu');await g.keyboard.press('Escape');
 await g.click('.row:has-text("onerror") .row-t');await g.waitForSelector('form.ed');await g.waitForTimeout(400);await sach('sửa sản phẩm');await g.goto(U+'quan-ly.html#don-hang');await g.waitForSelector('.od');await g.waitForTimeout(300);await sach('đơn hàng');A(/onerror/.test(await g.textContent('#app')));
 await g.goto(U+'quan-ly.html#bai-viet');await g.waitForSelector('.row');await sach('danh sách bài');await g.goto(U+'quan-ly.html#sua-bai=BV1');await g.waitForTimeout(700);await sach('sửa bài');
 const kh=await may();await kh.goto(U+'dat-hang.html');await kh.waitForFunction(()=>/onerror/.test(document.querySelector('#sp-grid').textContent));await sach('đặt mua',kh);await kh.goto(U+'sp.html?id=DOC1');await kh.waitForSelector('.pd-info h1');await kh.waitForTimeout(400);await sach('trang sản phẩm',kh);
 // mọi trang: mở được, xem được video, và mã lạ chen vào trang thì không chạy, không gửi được gì ra ngoài
 for(const x of[...fs.readdirSync(D),...fs.readdirSync(D+'kien-thuc').map(x=>'kien-thuc/'+x)].filter(x=>x.endsWith('.html')&&!/^google/.test(x))){
  await kh.goto(U+x);await kh.waitForTimeout(60);const o=kh.locator('.g-item:visible').first();
  if(await o.count()){await o.click();await kh.waitForSelector('#lb.on iframe');A(ra.some(u=>/youtube-nocookie/.test(u)));await kh.click('.lb-x');A.equal(await kh.locator('#lb.on').count(),0);await o.click();await kh.mouse.click(5,5);A.equal(await kh.locator('#lb.on,#lbf iframe').count(),0,'bấm ra ngoài thì đóng video')}
  kh.thu=true;const r=await kh.evaluate(async()=>{document.body.insertAdjacentHTML('beforeend','<img src="x" onerror="window.__hack=1"><a id="jl" href="javascript:window.__hack=1">x</a>');document.getElementById('jl').click();
   for(const [k,v] of [['textContent','window.__hack=1'],['src','https://ke-xau.example/a.js']]){const s=document.createElement('script');s[k]=v;document.body.append(s)}
   let gui=0;await fetch('https://ke-xau.example/gui?x=1').then(()=>{gui=1},()=>{});await new Promise(k=>setTimeout(k,120));return[window.__hack,gui]});
  A.deepEqual(r,[undefined,0],x+' chưa chặn mã lạ');await kh.goto('about:blank');kh.thu=false}
 A(!ra.some(u=>/ke-xau/.test(u)));
 // trang quản lý bị trang khác nhúng vào khung: không hiện gì để bấm nhầm
 const kx=await may();await kx.goto(LA);const f=kx.frameLocator('iframe');await f.locator('h2').waitFor();A(/cửa sổ riêng/.test(await f.locator('#app').textContent()));A.equal(await f.locator('.login,.row').count(),0);
 console.log('khoa OK');for(const x of[g,g2,kh,kx])await x.context().close();
}
async function video(b){ // mục Video: hỏi có đưa video mới lên web không; Có, Không, hoàn tác, chọn nhóm, đổi nhóm, tắt, video máy không hỏi; mất mạng, hết phiên, máy chủ bản cũ, tên video chứa mã độc
 const the=g=>g.$$eval('#hoi .hoi',a=>a.map(x=>x.dataset.id)),dong=(g,id)=>g.locator('#vd .row[data-id="'+id+'"]'),tt=(g,id)=>dong(g,id).locator('.row-t span').textContent(),bao=g=>g.textContent('#toast span'),nut=async(g,id,a)=>{await g.waitForTimeout(520);await g.click('#hoi .hoi[data-id="'+id+'"] [data-a='+a+']')},so=async g=>await g.isHidden('#ql-video')?0:+await g.textContent('#ql-video');
 const tran=async(g,n)=>{const w=await g.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);A(w[0]<=w[1],n+' mục Video tràn ngang '+w)};
 const mot=async(n,vp)=>{ // bản xem thử
  const c=await b.newContext({viewport:vp,hasTouch:n==='dt',isMobile:n==='dt'}),la=[];await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith(U0)||/^data:/.test(u))return r.continue();la.push(u);r.abort()});
  const g=await c.newPage();g.on('pageerror',e=>errs.push('video '+n+': '+e.message));const M1='rY_yhNt1w0I',M2='wiHeYPH8TF0',M3='rIlSxRzvY7k';
  await g.goto(U0+'quan-ly.html');await g.waitForSelector('#hoi .hoi');A.deepEqual(await the(g),[M1],'trang đầu chỉ hỏi video mới nhất');A.equal(await so(g),2);A(/^Kênh có 2 video mới$/.test(await g.textContent('#hoi h2')));A.equal(await g.locator('.rows .row').count(),KHO().length+3);await tran(g,n);
  await g.click('#hoi a[href="#video"]');await g.waitForSelector('#vd .row');A.deepEqual(await the(g),[M1,M2]);await tran(g,n);A.equal(await g.locator('#vd .row').count(),30);const con=async()=>(await g.locator('#vd-them button').count())?await g.click('#vd-them button')||true:false;while(await con());
  const tong=await g.locator('#vd .row').count();A.equal(tong,JSON.parse(fs.readFileSync(D+'assets/video.json','utf8')).web.length-3);
  await nut(g,M1,'co');await g.waitForSelector('#toast button');A(/^Đã nhận\. Đây là bản xem thử/.test(await bao(g)));A.deepEqual(await the(g),[M2]);A.equal(await so(g),1);A.equal(await tt(g,M1),'Đang chờ lên web');await g.click('#toast button');await g.waitForFunction(()=>document.querySelectorAll('#hoi .hoi').length===2);A.equal(await dong(g,M1).count(),0);
  await nut(g,M2,'co');A(/Chọn nhóm/.test(await g.textContent('.hoi[data-id='+M2+'] .err')));A.deepEqual(await the(g),[M1,M2]);await g.selectOption('.hoi[data-id='+M2+'] select','cham-soc');A.equal(await g.textContent('.hoi[data-id='+M2+'] .err'),'');await nut(g,M2,'co');await g.waitForFunction(()=>document.querySelectorAll('#hoi .hoi').length===1);A(/Chăm sóc/.test(await dong(g,M2).locator('small').textContent()));
  await nut(g,M1,'khong');await g.waitForFunction(()=>!document.querySelector('#hoi .hoi'));A.equal(await so(g),0);A.equal(await tt(g,M1),'Không đưa lên web');A(!await dong(g,M1).locator('input').isChecked());
  // đổi ý: bật lại, đổi nhóm, tắt một video đang có rồi hoàn tác
  await dong(g,M1).locator('.sw input').click();await g.waitForFunction(i=>/chờ lên/.test(document.querySelector('#vd .row[data-id="'+i+'"] span').textContent),M1);const C=await g.locator('#vd .row:has(span:text-is("Đang hiện trên web"))').first().getAttribute('data-id');
  await dong(g,C).locator('.more-b').click();await tran(g,n);const nh=await dong(g,C).locator('select').evaluate(o=>[...o.options].map(x=>x.value).find(x=>x&&x!==o.value&&!o.value.includes(x)));await dong(g,C).locator('select').selectOption(nh);await g.waitForFunction(i=>/chờ đổi nhóm/.test(document.querySelector('#vd .row[data-id="'+i+'"] span').textContent),C);await g.waitForTimeout(300);await g.click('#toast button');await g.waitForFunction(i=>/^Đang hiện trên web$/.test(document.querySelector('#vd .row[data-id="'+i+'"] span').textContent),C);
  await dong(g,C).locator('.sw input').click();await g.waitForFunction(i=>/chờ gỡ/.test(document.querySelector('#vd .row[data-id="'+i+'"] span').textContent),C);
  // video máy không hỏi: bấm Đưa lên thì hỏi, có chọn nhóm
  await g.click('#vd-bo summary');await tran(g,n);await g.click('#vd-bo .row[data-id='+M3+'] button');A.deepEqual(await the(g),[M3]);await nut(g,M3,'co');if(await g.locator('.hoi').count()){await g.selectOption('.hoi select','trong-tre').catch(()=>g.selectOption('.hoi select',{index:1}));await nut(g,M3,'co')}await g.waitForFunction(()=>!document.querySelector('#hoi .hoi'));A.equal(await tt(g,M3),'Đang chờ lên web');A.equal(await g.locator('#vd-bo details').count(),0);
  // video cũ (danh sách thật trên kênh, hết thì thôi): hỏi từng cái, trả lời xong thì sang cái sau
  const CU=(JSON.parse(fs.readFileSync(D+'assets/video.json','utf8')).cu||[]).filter(x=>!x.ly_do);if(CU.length){await g.click('#vd-cu button');const x=await g.$$eval('#vd .hoi',a=>a.map(x=>x.dataset.id));A.deepEqual(x,CU.slice(0,12).map(x=>x.id));await tran(g,n);await g.waitForTimeout(520);await g.click('#vd .hoi [data-a=khong]');await g.waitForFunction(i=>!document.querySelector('#vd .hoi[data-id="'+i+'"]'),x[0]);await g.waitForSelector('#toast button');await g.waitForTimeout(100);await g.click('#toast button');await g.waitForFunction(i=>document.querySelector('#vd .hoi').dataset.id===i,x[0])}
  // lọc, tìm không dấu, mở lại trang vẫn nhớ
  await g.click('.cats [data-f=cho]');A.deepEqual((await g.$$eval('#vd .row',a=>a.map(x=>x.dataset.id))).sort(),[C,M1,M2,M3].sort());await g.click('.cats [data-f=all]');await g.fill('input[type=search]','cham soc');A(await g.locator('#vd .row').count()>0);await g.fill('input[type=search]','khongcotennay');A(/Không tìm thấy/.test(await g.textContent('#vd')));
  await g.reload();await g.waitForSelector('#vd .row');A.equal(await g.locator('#hoi .hoi').count(),0);await g.click('.cats [data-f=cho]');A.equal(await tt(g,M2),'Đang chờ lên web');await tran(g,n);A.deepEqual(la.filter(u=>!/ytimg/.test(u)),[],'bản xem thử không được gửi gì ra ngoài');await c.close();
 };
 await Promise.all([mot('pc',{width:1360,height:860}),mot('dt',{width:360,height:740})]);
 // tên miền thật, máy chủ giả lập
 const m=require('./gas-gia-lap.js').make(),c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),U='https://nongtraihanhphuc.com/',DOC='"><img src=x onerror=window.__hack=1><svg onload=window.__hack=1>\'',V=i=>'video'+String(i).padStart(6,'0'),v=(id,t,k)=>({id,t,d:'2026-12-2'+(id.charCodeAt(10)%10)+'T01:00:00Z',nhom:['trong-tre'],...k});
 const N=JSON.parse(fs.readFileSync(D+'assets/video.json','utf8')).web[0].nhom[0],kho={web:[v(V(1),'Video đang có',{nhom:[N]})],cho:[v(V(2),'Cách trồng tre',{nhom:[N]}),v(V(3),DOC,{nhom:[]})],bo_qua:[v(V(4),'Nuôi dê '+DOC,{nhom:[],ly_do:DOC})],vuong:{[V(5)]:DOC}};let cuCu=true,mang=true,tep=true,gui=[],cham=0,dang=0,dongThoi=0;
 m.ql.run('MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()');
 await c.route('**/*',async r=>{const u=new URL(r.request().url()),q=r.request(),f=D+decodeURIComponent(u.pathname.slice(1));
  if(u.host==='script.google.com'){const o=JSON.parse(q.postData());if(!mang&&o.action==='video')return r.abort();if(o.action==='video'){gui.push(o);dongThoi=Math.max(dongThoi,++dang);await new Promise(k=>setTimeout(k,cham));dang--}const t=m.ql.post(o);if(cuCu)delete t.videos;return r.fulfill({headers:{'access-control-allow-origin':'*'},json:t})}
  if(u.host!=='nongtraihanhphuc.com')return r.abort();
  if(f.endsWith('assets/video.json'))return tep?r.fulfill({json:kho}):r.fulfill({status:503,body:'bận'});if(f.endsWith('shop-config.js'))return r.fulfill({contentType:'text/javascript',body:CH.replace(/SHOP_ADMIN_API = "[^"]*"/,'SHOP_ADMIN_API = "'+ADMIN+'"')});
  return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
 const g=await c.newPage();g.on('pageerror',e=>errs.push('video that: '+e.message));const muc=g.locator('#ql-nav a[href="#video"]'),vao=async()=>{await g.click('.login .btn');await g.waitForSelector('.code');await g.fill('.code',maVao(m))},bang=()=>m.ql.post({action:'ds',token:tk}).videos.map(x=>[x.id,x.co,x.nhom]);
 await g.goto(U+'quan-ly.html');await vao();await g.waitForSelector('.row');A(await muc.isHidden(),'máy chủ bản cũ chưa có phần video thì không hiện mục này');A.equal(await g.locator('#hoi .hoi').count(),0);await g.goto(U+'quan-ly.html#video');await g.reload();await g.waitForSelector('.row');A(/Sản phẩm/.test(await g.textContent('h1')));
 cuCu=false;tep=false;await g.reload();await g.waitForSelector('#vd .empty');A(/Chưa tải được danh sách video/.test(await g.textContent('#vd')));tep=true;await g.click('#vd [data-a=tai]');await g.waitForSelector('#hoi .hoi');const tk=await g.evaluate(()=>JSON.parse(localStorage.getItem('nthp_ql_phien')));
 const sach=async n=>{A.equal(await g.evaluate(()=>window.__hack),undefined,'mã độc chạy được: '+n);A.equal(await g.locator('img[src="x"],svg[onload]').count(),0,n);await tran(g,n)};await g.click('#vd-bo summary');await sach('câu hỏi');A((await g.textContent('.hoi[data-id='+V(3)+'] h3'))===DOC);await g.screenshot({path:O+'dt-video.jpg',type:'jpeg',fullPage:true});
 mang=false;await nut(g,V(2),'co');await g.waitForFunction(()=>/Không kết nối được/.test(document.querySelector('#toast').textContent));A.deepEqual((await the(g)).sort(),[V(2),V(3)],'mất mạng thì câu hỏi còn nguyên');A.deepEqual(bang(),[]);mang=true;
 await nut(g,V(2),'co');await g.waitForSelector('#toast:has-text("thường trong khoảng 1 giờ")');A.deepEqual(gui.at(-1),{action:'video',token:tk,id:V(2),ten:'Cách trồng tre',co:true,nhom:N});A.deepEqual(m.ql.get({video:'1'}).video,[{id:V(2),co:true,nhom:N}]);A.equal(await tt(g,V(2)),'Đang chờ lên web');
 await g.click('#toast button');await g.waitForFunction(i=>document.querySelector('.hoi[data-id="'+i+'"]'),V(2));await g.waitForSelector('#toast:has-text("Đã hoàn tác")');A.deepEqual(bang(),[[V(2),null,'']]);m.tua(61e3);A.deepEqual(m.ql.get({video:'1'}).video,[]);
 await nut(g,V(3),'khong');await g.waitForSelector('#toast:has-text("không lên web")');await nut(g,V(2),'co');await g.waitForFunction(()=>!document.querySelector('.hoi'));await g.waitForSelector('#toast:has-text("khoảng 1 giờ")');A.deepEqual(bang(),[[V(2),true,N],[V(3),false,'']]);await sach('danh sách');
 // lượt sau máy đưa lên: trang quản lý biết video đã ở trên web; video Ngài đồng ý mà khách chưa xem được thì nói rõ
 A(m.ql.post({action:'video',token:tk,id:V(5),ten:DOC,co:true,nhom:N}).ok);kho.web.unshift(kho.cho.shift());kho.cho=[];await g.reload();await g.waitForSelector('#vd .row');A.equal(await tt(g,V(2)),'Đang hiện trên web');A.equal(await tt(g,V(5)),'Chưa lên được: '+DOC);A.equal(await so(g),0);await sach('sau khi lên web');
 // video cũ: không tính vào số đang chờ, mở ra mới hỏi, mỗi lần 12 cái, có nhóm chọn sẵn; bấm đúp chỉ tính một câu; bấm liền nhiều câu thì gửi lần lượt; mất mạng thì câu hỏi trở lại đúng chỗ
 kho.cu=[...Array(14)].map((_,i)=>v(V(20+i),'Cách chăm sóc tre số '+i,{d:'2024-05-01T03:00:00Z',nhom:i?[N]:[],...(i===1?{ngang:true}:{})})).concat(v(V(40),'Dê con '+DOC,{nhom:[],ly_do:DOC}),v(V(41),'Vườn đẹp để xem',{nhom:[],ly_do:'nói chuyện khác'}));
 const cu=()=>g.$$eval('#vd .hoi',a=>a.map(x=>x.dataset.id)),bam=async(i,a)=>{await g.waitForTimeout(520);await g.click('#vd .hoi[data-id="'+V(i)+'"] [data-a='+a+']')},cuaGui=i=>gui.filter(o=>o.id===V(i)).length,day=(a,n)=>Array.from({length:n},(_,i)=>V(a+i));
 await g.reload();await g.waitForSelector('#vd .row');A.equal(await so(g),0,'video cũ không tính là đang chờ');A.deepEqual(await cu(),[]);A(/Kênh còn 14 video cũ/.test(await g.textContent('#vd-cu')));await sach('nhắc video cũ');await g.click('#vd-cu button');A.deepEqual(await cu(),day(20,12));A.deepEqual(await the(g),[]);await tran(g,'video cũ');
 A.equal(await g.locator('#vd .hoi[data-id='+V(21)+'] select').inputValue(),N);A.equal(await g.locator('#vd .hoi[data-id='+V(21)+'] .ng').count(),1);await bam(20,'co');A(/Chọn nhóm/.test(await g.textContent('#vd .hoi[data-id='+V(20)+'] .err')));A.equal(cuaGui(20),0);
 await g.selectOption('#vd .hoi[data-id='+V(22)+'] select','cham-soc');const w21=await g.$('#vd .hoi[data-id='+V(22)+']');await g.waitForTimeout(520);await g.dblclick('#vd .hoi[data-id='+V(21)+'] [data-a=khong]');await g.waitForTimeout(150);A.deepEqual(await cu(),[V(20),...day(22,11)],'bấm đúp chỉ trả lời một video');
 A(await w21.evaluate(o=>o.isConnected)&&await g.locator('#vd .hoi[data-id='+V(22)+'] select').inputValue()==='cham-soc','trả lời một video thì video khác giữ nguyên nhóm đang chọn dở');
 mang=false;await bam(23,'co');await g.waitForFunction(()=>/Không kết nối được/.test(document.querySelector('#toast').textContent));A.deepEqual((await cu()).slice(0,4),[V(20),V(22),V(23),V(24)]);mang=true;
 cham=700;for(const i of [23,24,25])await bam(i,i===24?'khong':'co');A(/Đang lưu \d câu trả lời, khoan đóng trang/.test(await bao(g)),await bao(g));await g.waitForFunction(()=>/^Đã nhận\. “Cách chăm sóc tre số 5” sẽ lên web, thường trong khoảng 1 giờ\.$/.test(document.querySelector('#toast span').textContent));cham=0;
 A.deepEqual(m.ql.get({video:'1'}).video.filter(x=>+x.id.slice(-6)>19).map(x=>[+x.id.slice(-6),x.co,x.co?x.nhom:'']).sort(),[[21,false,''],[23,true,N],[24,false,''],[25,true,N]]);A.equal(dongThoi,1,'câu trả lời video phải gửi lần lượt');A.deepEqual(await cu(),[V(20),V(22),...day(26,8)]);
 await g.fill('input[type=search]','dê');A(/Không tìm thấy/.test(await g.textContent('#vd')));await g.click('#vd-them [data-f=khac]');A.deepEqual(await cu(),[V(40)]);await sach('video cũ khác');await g.fill('input[type=search]','de');A.deepEqual((await cu()).sort(),[V(40),V(41)]);await bam(40,'khong');await g.waitForSelector('#toast:has-text("không lên web")');await sach('trả lời video cũ');
 await g.fill('input[type=search]','');await g.click('.cats [data-f=cho]');A.deepEqual((await g.$$eval('#vd .row',a=>a.map(x=>x.dataset.id))).filter(x=>x>V(19)).sort(),[V(23),V(25)]);await g.goto(U+'quan-ly.html#video-cu');await g.reload();await g.waitForSelector('#vd .hoi');A.deepEqual(await cu(),[V(20),V(22),...day(26,8)],'mở lại không hỏi câu đã trả lời');A.equal(await g.locator('#ql-nav [aria-current]').getAttribute('href'),'#video');
 // máy đưa lên rồi thì rời phần video cũ
 kho.web.unshift({...kho.cu[3]});kho.cu=kho.cu.filter(x=>![21,23,24,40].includes(+x.id.slice(-6)));await g.goto(U+'quan-ly.html#video');await g.reload();await g.waitForSelector('#vd .row');A.equal(await tt(g,V(23)),'Đang hiện trên web');A.equal(await tt(g,V(25)),'Đang chờ lên web');A(/Kênh còn 10 video cũ/.test(await g.textContent('#vd-cu')));
 // trang để mở sẵn: đã trả lời ở máy khác, máy vừa đưa lên thì tự thấy; đang mở ô chọn nhóm thì không vẽ lại
 kho.cho=[v(V(7),'Video thứ bảy',{nhom:[]}),v(V(8),'Video thứ tám',{nhom:[N]})];const g2=await c.newPage();g2.on('pageerror',e=>errs.push('video mở sẵn: '+e.message));await g2.clock.install();await g2.goto(U+'quan-ly.html#video');await g2.waitForSelector('.hoi');
 const quay=async()=>{await g2.clock.runFor(61000);await g2.evaluate(()=>dispatchEvent(new Event('focus')))};await g2.focus('.hoi[data-id='+V(7)+'] select');A(m.ql.post({action:'video',token:tk,id:V(8),ten:'Video thứ tám',co:true,nhom:N}).ok);await quay();await g2.waitForTimeout(300);A.equal((await the(g2)).length,2);
 await g2.evaluate(()=>document.activeElement.blur());await quay();await g2.waitForFunction(()=>document.querySelectorAll('.hoi').length===1);A.equal(await tt(g2,V(8)),'Đang chờ lên web');kho.web.unshift(kho.cho.pop());await quay();await g2.waitForFunction(i=>/^Đang hiện/.test(document.querySelector('#vd .row[data-id="'+i+'"] span').textContent),V(8));await g2.close();
 // hết phiên đúng lúc bấm: về màn hình đăng nhập, vào lại thì câu hỏi còn nguyên
 kho.cho=[v(V(6),'Video mới nữa',{nhom:[N]})];await g.reload();await g.waitForSelector('.hoi');m.tua(31*864e5);await nut(g,V(6),'co');await g.waitForSelector('.login');await vao();await g.waitForSelector('.hoi');A.deepEqual(await the(g),[V(6)]);
 console.log('video OK');await c.close();
}
(async()=>{await new Promise(k=>srv.listen(0,k));U0='http://localhost:'+srv.address().port+'/';const b=await chromium.launch();
 const BAI={pc:()=>demo(b,'pc',{width:1360,height:860}),dt:()=>demo(b,'dt',{width:390,height:844}),prod:()=>prod(b),bang:()=>bang(b),bai:()=>bai(b),khach:()=>khach(b),trang:()=>trang(b),seo:()=>seo(b),chu:()=>chu(b),khoa:()=>khoa(b),video:()=>video(b)},chon=process.argv.slice(2);
 const r=await Promise.allSettled((chon.length?chon:Object.keys(BAI)).map(x=>BAI[x]()));
 r.forEach(x=>x.reason&&console.log(x.reason.stack.slice(0,900)));console.log('Lỗi trên trang:',[...new Set(errs)]);await b.close();srv.close();process.exitCode=errs.length||r.some(x=>x.reason)?1:0})();
