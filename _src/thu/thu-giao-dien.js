// Thử giao diện bằng trình duyệt thật (Playwright + Chromium): bản xem thử trên máy tính, điện thoại,
// và tên miền thật với Google giả lập. Không gọi Google thật, không gửi đơn thật.
// Chạy: node _src/thu/thu-giao-dien.js  (đạt thì in "pc demo OK", "dt demo OK", "prod OK", "khach OK")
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
 await shot('5soan',true);await g.click('[data-save="1"]');await g.waitForSelector('.row');await g.waitForTimeout(300);await shot('6xong');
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
 await g.fill('[name=name]','Măng luộc');await g.fill('[name=basePrice]','45000');await g.click('[data-save="1"]');await g.waitForFunction(()=>document.querySelectorAll('.row').length===2);
 A.equal(m.files.length,1);A.equal(m.old.get().products.length,2);
 delete m.cache.sp;await g.goto(U+'dat-hang.html');await g.waitForFunction(()=>document.querySelectorAll('.pcard').length===2&&!document.querySelector('.sk'));
 broke=true;calls=[];await g.reload();await g.waitForTimeout(500);A.deepEqual(calls,['moi','cu'],'dự phòng');
 console.log('prod OK');await c.close();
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
 const moSP=async(id,h)=>{hong=!!h;doi=cho();await g.goto(U+'san-pham.html?id='+id);await g.waitForTimeout(300);const t=await chu();A(!/Không tìm thấy|Chưa tải được/.test(t),'báo mất sản phẩm khi đang tải');A(/Đang tải/.test(t));A(await g.evaluate(()=>document.querySelector('.pd-crumb').getBoundingClientRect().bottom<innerHeight),'chữ Đang tải nằm ngoài màn hình');mo()};
 await g.setViewportSize({width:390,height:844});await moSP('SP01');await g.waitForSelector('.pd-info h1');A.equal(await g.textContent('.pd-info h1'),'Phân SP01');await g.setViewportSize({width:1366,height:800});
 await g.waitForFunction(()=>/\/AAAAAAAAAAA\/oar2/.test(document.querySelector('.pg-play img').src));
 await g.evaluate(()=>localStorage.clear());await moSP('SP02');await g.waitForSelector('.pd-info h1');A.equal(await g.locator('.pg-slide').count(),1,'không chèn ảnh tre vào sản phẩm chỉ có video');
 await g.waitForFunction(()=>/BBBBBBBBBBB\/maxresdefault/.test(document.querySelector('.pg-play img').src));
 await g.evaluate(()=>localStorage.clear());await moSP('KHONGCO');await g.waitForSelector('.pd-missing');A(/Không tìm thấy/.test(await chu()));
 await g.evaluate(()=>localStorage.clear());await moSP('SP01',true);await g.waitForSelector('.pd-missing');A(/Chưa tải được/.test(await chu()));
 hong=false;await g.goto(U+'dat-hang.html');await g.waitForFunction(()=>/BBBBBBBBBBB\/maxresdefault/.test((document.querySelector('.pcard[data-id=SP02] img')||{}).src));
 // ảnh nhỏ bị che một phần ở mép dải: bấm vào phải ra đúng ảnh đó
 await g.goto(U+'san-pham.html?id=TQ01');await g.waitForSelector('.pd-thumbs button');await g.waitForTimeout(300);
 const mep=await g.evaluate(()=>{const P=document.querySelector('.pd-thumbs').getBoundingClientRect(),b=[...document.querySelectorAll('.pd-thumbs button')].find(x=>x.getBoundingClientRect().right>P.right+4),r=b.getBoundingClientRect();return{i:+b.dataset.i+1,x:(r.left+P.right)/2,y:r.top+r.height/2}});
 await g.mouse.move(mep.x-3,mep.y);await g.waitForTimeout(500);await g.mouse.click(mep.x,mep.y);await g.waitForTimeout(1200);A.equal(+await g.textContent('.pg-count b'),mep.i,'bấm ảnh ở mép dải');
 A(await g.evaluate(i=>{const P=document.querySelector('.pd-thumbs').getBoundingClientRect(),r=document.querySelectorAll('.pd-thumbs button')[i].getBoundingClientRect();return r.right<=P.right+1},mep.i),'dải ảnh cuộn cho thấy ảnh kế tiếp');
 console.log('khach OK');await c.close();
}
(async()=>{await new Promise(k=>srv.listen(0,k));U0='http://localhost:'+srv.address().port+'/';const b=await chromium.launch();
 const r=await Promise.allSettled([demo(b,'pc',{width:1360,height:860}),demo(b,'dt',{width:390,height:844}),prod(b),khach(b)]);
 r.forEach(x=>x.reason&&console.log(x.reason.stack.slice(0,900)));console.log('Lỗi trên trang:',[...new Set(errs)]);await b.close();srv.close();process.exitCode=r.some(x=>x.reason)?1:0})();
