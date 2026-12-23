// Thử giao diện bằng trình duyệt thật (Playwright + Chromium): bản xem thử trên máy tính, điện thoại,
// và tên miền thật với Google giả lập. Không gọi Google thật, không gửi đơn thật.
// Chạy: node _src/thu/thu-giao-dien.js  (đạt thì in "pc demo OK", "dt demo OK", "prod OK", "bang OK", "khach OK", "seo OK", "chu OK")
const {chromium}=require('playwright'),A=require('assert'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os');
const D=path.resolve(__dirname,'../..')+'/',O=path.join(os.tmpdir(),'thu-giao-dien')+'/';fs.mkdirSync(O,{recursive:true});
const LOAI={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
 fs.readFile(path.join(D,path.normalize(p)),(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':LOAI[path.extname(p)]||'application/octet-stream'});r.end(b)})});
// Link máy chủ quản lý đang ghi trong cấu hình; chưa có thì dùng link giả để vẫn thử được
const CH=fs.readFileSync(D+'assets/shop-config.js','utf8'),ADMIN=(CH.match(/SHOP_ADMIN_API = "([^"]*)"/)||[])[1]||'https://script.google.com/moi';
let U0;
const errs=[];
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
 await shot('5soan',true);await g.click('[data-save="1"]');A(/bấm “Đăng lên web” lần nữa/.test(await g.textContent('.seo .note')),'chưa nhắc còn mục SEO');
 await g.click('[data-save="1"]');await g.waitForSelector('.row');await g.waitForTimeout(300);await shot('6xong');
 A(/Măng khô thử/.test(await g.textContent('.row')));
 // ẩn, hoàn tác
 await g.click('.row .sw input');await g.click('#toast button:text("Hoàn tác")');await g.waitForTimeout(300);A(await g.isChecked('.row .sw input'));
 // sắp xếp bằng phím + kéo
 await g.focus('.grip');await g.keyboard.press('ArrowDown');await g.waitForTimeout(250);A(!/Măng khô thử/.test(await g.textContent('.row')));
 const h=await g.locator('.grip').nth(1).boundingBox(),t=await g.locator('.row').nth(0).boundingBox();
 await g.mouse.move(h.x+8,h.y+30);await g.mouse.down();await g.mouse.move(t.x+5,t.y+5,{steps:6});await g.mouse.up();await g.waitForTimeout(250);
 A(/Măng khô thử/.test(await g.textContent('.row')),'kéo');
 // cửa hàng thấy sản phẩm, đặt thử, đơn vào quản lý
 await g.goto(U+'dat-hang.html');await g.waitForSelector('.pcard');await g.waitForTimeout(300);
 A.equal(await g.locator('.pcard').count(),4);await g.fill('#sp-tools input','mang kho');A.equal(await g.locator('.pcard:visible').count(),1);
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
 const c=await b.newContext({viewport:{width:1280,height:900}});let useNew=true,calls=[],broke=false;
 const H={'access-control-allow-origin':'*'};
 await c.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.host==='nongtraihanhphuc.com'){let f=D+(u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)));
   if(f.endsWith('shop-config.js'))return r.fulfill({contentType:'text/javascript',body:CH.replace(/SHOP_ADMIN_API = "[^"]*"/,'SHOP_ADMIN_API = "'+(useNew?ADMIN:'')+'"')});
   return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})}
  if(u.host==='script.google.com'){const s=u.href.startsWith(ADMIN)?m.ql:m.old,q=r.request();calls.push(s===m.ql?'moi':'cu');if(broke&&s===m.ql)return r.abort();
   return r.fulfill({headers:H,contentType:'application/json',body:JSON.stringify(q.method()==='POST'?s.post(JSON.parse(q.postData())):s.get())})}
  return r.abort()});
 const g=await c.newPage();g.on('pageerror',e=>errs.push('prod: '+e.message));const U='https://nongtraihanhphuc.com/';
 useNew=false;await g.goto(U+'quan-ly.html');A(/chưa được bật/.test(await g.textContent('#app')));
 await g.goto(U+'dat-hang.html');await g.waitForSelector('.pcard');await g.waitForTimeout(200);A.deepEqual(calls,['cu']);A(await g.isHidden('#sp-tools'));A.equal(await g.locator('.demo-note').count(),0);
 useNew=true;await g.goto(U+'quan-ly.html');await g.click('.login .btn');await g.waitForSelector('.code');await g.screenshot({path:O+'pc-login.jpg',type:'jpeg'});
 await g.fill('.code',m.sent.at(-1).match(/\d{6}/)[0]);await g.waitForSelector('.row');
 await g.click('a[href="#moi"]');await g.setInputFiles('.add-im input',D+'assets/img/spare_n6_cooked.webp');await g.waitForFunction(()=>document.querySelectorAll('.im:not(.up)').length===1);
 await g.fill('[name=name]','Măng luộc');await g.fill('[name=basePrice]','45000');await g.click('[data-save="1"]');await g.waitForSelector('.seo .note:visible');await g.click('[data-save="1"]');await g.waitForFunction(()=>document.querySelectorAll('.row').length===2);
 A.equal(m.files.length,1);A.equal(m.old.get().products.length,2);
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
async function khach(b){ // khách mở link sản phẩm mới đăng, Google trả lời chậm; ảnh bìa video YouTube; dải ảnh nhỏ
 const c=await b.newContext({viewport:{width:1366,height:800}}),svg=(w,h)=>({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"/>`});
 const sp=(id,image)=>({id,name:'Phân '+id,price:1000,priceMax:1000,variants:[],unit:'bao',desc:'',image,cat:'',old:0,soldOut:false,badge:''});
 const list=[...JSON.parse(fs.readFileSync(D+'_src/sp_snapshot.json','utf8')).products,sp('SP01','https://youtube.com/shorts/AAAAAAAAAAA spare_n6_cooked'),sp('SP02','https://youtu.be/BBBBBBBBBBB')];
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
async function seo(b){ // cái Google đọc được khi chưa chạy mã, và lúc chạy mã không được vẽ ra thứ khác; câu nhắc ở biểu mẫu
 const SP=JSON.parse(fs.readFileSync(D+'_src/sp_snapshot.json','utf8')).products[0],U='https://nongtraihanhphuc.com/',nghin=n=>n.toLocaleString('vi-VN');let gianh=0;
 const mo=async js=>{const c=await b.newContext({viewport:{width:390,height:844},javaScriptEnabled:js});
  await c.route('**/*',r=>{const u=new URL(r.request().url()),f=D+decodeURIComponent(u.pathname.slice(1));if(u.host==='script.google.com'){gianh++;return setTimeout(()=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{ok:true,products:[{badge:'',soldOut:false,old:0,cat:'',...SP}]}}).catch(()=>{}),400)}return u.host==='nongtraihanhphuc.com'&&fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
  const g=await c.newPage();g.on('pageerror',e=>errs.push('seo: '+e.message));return g};
 const g0=await mo(false),g1=await mo(true),lay=(g,s)=>g.locator(s).evaluate(e=>({chu:e.textContent.replace(/\s+/g,' ').trim(),anh:[...e.querySelectorAll('img')].map(i=>i.getAttribute('src')+'|'+i.alt),link:[...e.querySelectorAll('a')].map(a=>a.getAttribute('href'))}));
 for(const[trang,khoi]of[['san-pham.html',['#pd-main','#pd-desc','.od-prod']],['dat-hang.html',['#sp-grid']]]){
  await g0.goto(U+trang);await g1.evaluate(()=>localStorage.clear()).catch(()=>{});await g1.goto(U+trang);
  // máy chủ quản lý trả thêm trường trống: vẫn là danh sách cũ, trang không được vẽ lại lúc khách đang xem
  await g1.evaluate(()=>{document.querySelector('.pd-tierbox,.pcard-body').firstElementChild.dau=1});await g1.waitForTimeout(900);A(await g1.evaluate(()=>document.querySelector('.pd-tierbox,.pcard-body').firstElementChild.dau),trang+' bị vẽ lại dù sản phẩm không đổi');
  for(const k of khoi)A.deepEqual(await lay(g0,k),await lay(g1,k),trang+' '+k+': bản vẽ sẵn khác bản shop.js vẽ, dựng lại web');
  if(trang==='dat-hang.html'){A.deepEqual([...new Set((await lay(g0,'#sp-grid')).link)],['san-pham.html'])}
  else{A.equal(await g0.locator('h1').count(),1);const t=(await lay(g0,'#pd-main')).chu;SP.variants[0].tiers.forEach(x=>A(t.includes(nghin(x.price)),'thiếu giá '+x.price));
   A((await g0.textContent('.pd-extra')).includes('tối thiểu '+nghin(SP.variants[0].tiers[0].min)+' '),'số lượng tối thiểu');A(await g0.locator('.pg-slide img').first().isVisible())}}
 A(gianh>=2);
 // mọi trang bán hàng phải có link thường (không cần chạy mã) tới trang sản phẩm
 for(const p of['index.html','dat-hang.html',...fs.readdirSync(D+'kien-thuc').filter(x=>x!=='index.html').map(x=>'kien-thuc/'+x)])A(/href="(\.\.\/)?san-pham\.html"/.test(fs.readFileSync(D+p,'utf8')),p+' thiếu link tới san-pham.html');
 // chủ web đổi giá mà web chưa dựng lại: chữ và dữ liệu cho Google phải theo giá mới, không còn sót giá cũ ở đâu
 const cu=SP.variants[0].tiers;SP.variants[0].tiers=[{min:10,price:81000},{min:200,price:43000}];SP.price=43000;
 await g1.evaluate(()=>localStorage.clear());await g1.goto(U+'san-pham.html');await g1.waitForFunction(()=>document.querySelector('.tier-list').textContent.includes('81.000'));
 A(/tối thiểu 10 cây/.test(await g1.textContent('.pd-extra')));const sau=await g1.evaluate(()=>[document.querySelector('meta[name=description]').content,document.querySelector('meta[property="og:description"]').content,document.querySelector('script[type="application/ld+json"]').textContent]);
 sau.forEach(x=>A(x.includes('43.000–81.000đ')&&!x.includes('35.000'),x));const o=JSON.parse(sau[2]).offers;A.deepEqual([o.lowPrice,o.highPrice,o.offerCount],[43000,81000,2]);
 A(!/35\.000|72\.000/.test(await g1.evaluate(()=>document.body.innerText)),'còn sót giá cũ');SP.variants[0].tiers=cu;
 // hết hàng đúng lúc khách đang mở trang: nút mua và thanh mua biến mất, trang không báo lỗi
 const con=SP.soldOut,quen=()=>g1.evaluate(()=>localStorage.clear());SP.soldOut=true;await quen();await g1.goto(U+'san-pham.html');await g1.locator('.pd-now').scrollIntoViewIfNeeded();
 await g1.waitForSelector('.pd-out');await g1.waitForTimeout(250);A.equal(await g1.locator('.pd-now,.pd-bar.on').count(),0);SP.soldOut=con;await quen();
 // biểu mẫu nói rõ thiếu gì, sai gì
 await g1.goto(U+'san-pham.html');const F=g1.locator('#pd-order-form'),h=()=>F.locator('.form-hint').textContent(),i=n=>F.locator('[name='+n+']');
 A.equal(await h(),'Còn thiếu họ tên, số điện thoại và địa chỉ nhận hàng.');await i('name').fill('Khách Thử');await i('address').fill('Thôn 1, xã A');A.equal(await h(),'Còn thiếu số điện thoại.');
 await i('phone').fill('091234567');A(/đúng 10 chữ số \(bạn đang nhập 9 số\)/.test(await h()));await i('name').focus();A(await F.locator('.form-hint.loi').count());await i('phone').fill('0912345678');A.equal(await h(),'');A(await F.locator('[type=submit]').isEnabled());
 console.log('seo OK');await g0.context().close();await g1.context().close();
}
async function chu(b){ // khoảng số ("6–8 tháng") nằm trong thẻ .nb để không bị tách dòng: cỡ, màu, kiểu chữ phải giống hệt chữ quanh nó, ở mọi trang
 const c=await b.newContext({viewport:{width:390,height:844}});let n=0;
 await c.route('**/*',r=>{const u=new URL(r.request().url()),f=D+decodeURIComponent(u.pathname.slice(1));return u.host==='nongtraihanhphuc.com'&&fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
 const g=await c.newPage();
 for(const p of[...fs.readdirSync(D),...fs.readdirSync(D+'kien-thuc').map(x=>'kien-thuc/'+x)].filter(x=>x.endsWith('.html')&&!/^(google|quan-ly)/.test(x))){
  await g.goto('https://nongtraihanhphuc.com/'+p);const r=await g.evaluate(()=>{const K=['color','fontSize','fontWeight','lineHeight','letterSpacing','fontFamily','textTransform'];
   return [...document.querySelectorAll('.nb')].map(x=>{const a=getComputedStyle(x),b=getComputedStyle(x.parentElement);return a.display==='inline'&&a.margin==='0px'&&a.padding==='0px'&&K.every(k=>a[k]===b[k])?'':x.textContent})});
  n+=r.length;A.deepEqual(r.filter(Boolean),[],p+': khoảng số khác kiểu chữ quanh nó')}
 A(n>200);console.log('chu OK');await c.close();
}
(async()=>{await new Promise(k=>srv.listen(0,k));U0='http://localhost:'+srv.address().port+'/';const b=await chromium.launch();
 const r=await Promise.allSettled([demo(b,'pc',{width:1360,height:860}),demo(b,'dt',{width:390,height:844}),prod(b),bang(b),khach(b),seo(b),chu(b)]);
 r.forEach(x=>x.reason&&console.log(x.reason.stack.slice(0,900)));console.log('Lỗi trên trang:',[...new Set(errs)]);await b.close();srv.close();process.exitCode=errs.length||r.some(x=>x.reason)?1:0})();
