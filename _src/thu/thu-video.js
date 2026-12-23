// Thử hai phần của video YouTube tự cập nhật, không gọi Google thật:
//  1. nguon/youtube/DocKenh.gs với một YouTube giả lập, kết quả đưa cho nguon/video.py kiểm tra dạng
//  2. ô video trên trang chủ, trang Kỹ thuật, trang Vườn bà con bằng trình duyệt thật (máy tính và điện thoại), trên bản web đang ở thư mục gốc
// Chạy: node _src/thu/thu-video.js [kenh | web]  (đạt thì in "KENH OK", "O VIDEO pc OK", "O VIDEO dt OK")
const A=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib'),http=require('http'),{spawnSync}=require('child_process');
const chon=process.argv[2],S=path.resolve(__dirname,'..'),D=path.resolve(S,'..')+'/';

// ---------- 1. DocKenh.gs ----------
const K='UC8WLS9vGTtBq3DSKpabc6RA',UU='UU'+K.slice(2),MO='UUMO'+K.slice(2),ma=i=>'thu'+String(i).padStart(8,'0');
function may(){
 const m={ds:[],an:[],muc:{},video:{},goi:0,hong:0,nho:{},giay:0,luu:{},ban:false,gio:Date.parse('2027-01-10T08:00:00Z')};
 const goi=f=>{m.goi++;if(m.hong>0){m.hong--;throw new Error('Service invoked too many times or empty response')}return f()};
 const trang=(x,o)=>{const a=Number(o.pageToken||0),n=o.maxResults;return {items:x.slice(a,a+n),nextPageToken:a+n<x.length?String(a+n):undefined}};
 const c={console,YouTube:{
   Playlists:{list:(p,o)=>goi(()=>{const x=d=>({id:d[0],snippet:{title:d[1]}});if(o.id)return {items:[...m.ds,...m.an].filter(d=>o.id.split(',').includes(d[0])).map(x)};A.equal(o.channelId,K);return trang(m.ds.map(x),o)})},
   PlaylistItems:{list:(p,o)=>goi(()=>{if(!m.muc[o.playlistId])throw new Error("API call to youtube.playlistItems.list failed with error: The playlist identified with the request's playlistId parameter cannot be found.");return trang(m.muc[o.playlistId].map(v=>({contentDetails:{videoId:v}})),o)})},
   Videos:{list:(p,o)=>goi(()=>{const x=o.id.split(',');A(x.length<=50);return {items:x.filter(i=>m.video[i]).map(i=>({id:i,...m.video[i]}))}})}},
  CacheService:{getScriptCache:()=>({get:k=>m.nho[k]||null,put:(k,v,g)=>{A(typeof v==='string'&&v.length<1e5,'quá cỡ bộ nhớ tạm');m.nho[k]=v;m.giay=g}})},
  LockService:{getScriptLock:()=>({tryLock:()=>!m.ban,releaseLock(){}})},Date:Object.assign(function(...a){return a.length?new Date(...a):new Date(m.gio)},{now:()=>m.gio}),
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>m.luu[k]||null,setProperty:(k,v)=>{m.luu[k]=v}})},
  ContentService:{MimeType:{JSON:1},createTextOutput:s=>({setMimeType:()=>s})},Utilities:{sleep(){},newBlob:(x,k)=>({b:Buffer.from(x),k,getBytes(){return this.b},getDataAsString(){return this.b.toString('utf8')}}),
   gzip(b){return this.newBlob(zlib.gzipSync(b.b))},ungzip(b){A.equal(b.k,'application/x-gzip');return this.newBlob(zlib.gunzipSync(b.b))},base64Encode:b=>b.toString('base64'),base64Decode:s=>Buffer.from(s,'base64')}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(S+'/nguon/youtube/DocKenh.gs','utf8'),c);
 m.get=()=>JSON.parse(vm.runInContext('doGet()',c));m.thu=()=>vm.runInContext('thu()',c);return m}
const v=(ten,k={})=>({snippet:{title:ten,publishedAt:'2027-01-10T07:00:00Z',channelId:K,liveBroadcastContent:'none'},status:{privacyStatus:'public',uploadStatus:'processed',embeddable:true,...k},contentDetails:{duration:'PT1M'},player:{embedWidth:'405',embedHeight:'720'}});
if(chon!=='web'){
 const m=may(),tat=Array.from({length:120},(_,i)=>ma(i));tat.forEach(i=>m.video[i]=v('Video '+i));
 m.video[ma(200)]=v('Tên video hẹn giờ',{privacyStatus:'private'});m.video[ma(201)]=v('Tên video có link mới xem được',{privacyStatus:'unlisted'});m.video[ma(202)]=v('Video hội viên');
 m.ds=[['PLde','Nuôi dê'],['PLchon','Tre Tứ Quý:  Chọn giống'],['PLcham','TRE TỨ QUÝ: Chăm sóc'.normalize('NFD')]];
 m.muc={[UU]:tat,PLde:[ma(5)],PLchon:[...tat.slice(0,70),ma(200),ma(201),ma(999)],PLcham:[ma(3),ma(202)]};
 let k=m.get();A(k.ok,k.loi);A.deepEqual(k.nhom.map(n=>n.id),['PLchon','PLcham']);A.equal(k.tong,120);A.equal(k.nhom[0].video.length,70);A.equal(k.hoiVien,0);A.equal(k.kin,2);A.equal(Object.keys(k.video).length,121,'phải kể đủ mọi video công khai');
 A.equal(k.video[ma(0)].cao,720);A(k.video[ma(0)].congKhai&&!k.video[ma(202)].congKhai);
 for(const x of ['hẹn giờ','có link',ma(200),ma(201),ma(999)])A(!JSON.stringify(k).includes(x),'lộ video chưa công khai: '+x);
 let n=m.goi;A.deepEqual(m.get(),k);A.equal(m.goi,n,'trong 9 phút phải dùng kết quả đã nhớ');A.equal(m.giay,540);A(n<=12,'một lần đọc tốn '+n+' lượt');
 m.nho={};m.ds[1][1]='Chọn cây giống tre';m.muc[MO]=[ma(202)];k=m.get();A(k.ok&&k.nhom[0].id==='PLchon'&&k.hoiVien===1&&k.video[ma(202)].hoiVien,'đổi tên danh sách phát vẫn phải nhận ra');
 m.nho={};m.hong=2;A(m.get().ok,'trục trặc hai lần thì phải tự thử lại');m.nho={};m.hong=3;A.equal(m.get().ok,false);A.equal(m.giay,60,'kết quả lỗi chỉ được nhớ một phút');
 m.nho={};m.muc[UU]=[];A.equal(m.get().ok,false);m.muc[UU]=tat;
 m.nho={};m.ban=true;n=m.goi;A.equal(m.get().ok,false);A.equal(m.goi,n,'đang có lượt đọc khác thì không đọc thêm');m.ban=false;
 // danh sách "Không lên web" để không công khai: YouTube không kể ra thì vẫn hỏi được theo mã
 m.ds.push(['PLkhong','Tre Tứ Quý: Không lên web']);m.muc.PLkhong=[ma(7)];m.nho={};A(m.get().ok);m.an=[m.ds.pop()];m.nho={};k=m.get();A.deepEqual(k.nhom.find(x=>x.id==='PLkhong').video,[ma(7)]);
 // danh sách hội viên bỗng trống: một ngày sau mới tin
 delete m.muc[MO];m.nho={};A(m.get().video[ma(202)].hoiVien);m.gio+=25*36e5;m.nho={};A(!m.get().video[ma(202)].hoiVien);m.muc[MO]=[ma(202)];
 // kênh lớn gấp năm vẫn vừa bộ nhớ tạm, vẫn trong mức miễn phí (160 lần đọc một ngày, 10.000 đơn vị)
 for(let i=300;i<1500;i++)m.video[ma(i)]=v('Cách trồng tre Tứ Quý trên vùng đất phèn, đất ruộng, video thử số '+i);m.muc[UU]=[...tat,...Array.from({length:1200},(_,i)=>ma(i+300))];m.nho={};n=m.goi;k=m.get();A(k.ok&&k.tong===1320);A((m.goi-n)*160<1e4,'tốn '+(m.goi-n)+' lượt');
 m.muc[UU]=tat;m.nho={};k=m.get();m.thu();
 // đúng dạng video.py cần
 const py=`import sys, json; sys.dont_write_bytecode = True; sys.path[:0] = [${JSON.stringify(S)}, ${JSON.stringify(S+'/nguon')}]
import video, datetime
n = [('chon-giong','','kien-thuc','Chọn giống','PLchon'), ('cham-soc','','kien-thuc','Chăm sóc','PLcham')]
d, nay = json.load(sys.stdin), datetime.datetime.now(datetime.timezone.utc)
web, ql, bao = video.tinh(d, n, {}, {}, nay, bo='PLkhong')
co = video.tinh(d, n, {}, {v['id']: {'co': True, 'nhom': []} for v in ql['cho']}, nay, bo='PLkhong')[0]
print(len(web), len(ql['cho']), len(co), [v['nhom'] for v in co if v['id'] == '${ma(3)}'][0], any('hội viên' in b for b in bao))`;
 const r=spawnSync('python3',['-c',py],{input:JSON.stringify(k),encoding:'utf8'});A.equal(r.stdout.trim(),"0 69 69 ['chon-giong', 'cham-soc'] True",r.stderr); // chưa trả lời thì không video nào lên web
 console.log('KENH OK')}

// ---------- 2. Ô video trên web ----------
const LOAI={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
 fs.readFile(path.join(D,path.normalize(p)),(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':LOAI[path.extname(p)]||'application/octet-stream'});r.end(b)})});
async function web(b,U,ten,vp){
 const c=await b.newContext({viewport:vp,deviceScaleFactor:ten==='dt'?2.75:2,isMobile:ten==='dt',hasTouch:ten==='dt',reducedMotion:'reduce'}),loi=[];await c.route(/youtube|ytimg|script\.google/,r=>r.abort());
 const g=await c.newPage();g.on('pageerror',e=>loi.push(e.message));
 const o=(s)=>g.evaluate(s=>[...document.querySelectorAll(s+' .g-item')].filter(e=>e.offsetParent).map(e=>({n:e.dataset.type.split(' '),o:e.dataset.short==='1'?1:2,x:e.offsetLeft,y:e.offsetTop,w:e.offsetWidth,h:e.offsetHeight})),s);
 const cot=ten==='pc'?4:2;
 const kin=(x,noi)=>{const h={};x.forEach(e=>h[e.y]=(h[e.y]||0)+e.o);const y=Object.keys(h).map(Number).sort((a,b)=>a-b);y.slice(0,-1).forEach(i=>A.equal(h[i],cot,noi+': hàng bị hở'));
  x.forEach(e=>A(x.filter(f=>f.y===e.y).every(f=>Math.abs(f.h-e.h)<=1),noi+': ô cao thấp không đều'))};
 const anh=async noi=>{ // cuộn cho ảnh tải hết, ảnh nào cũng phải có, và trình duyệt phải chọn bản đủ nét (ảnh gốc nhỏ thì phải là chính ảnh gốc)
  await g.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}});await g.waitForTimeout(300);
  const x=await g.evaluate(()=>Promise.all([...document.querySelectorAll('.gmoi .g-item:not(.hide) img')].filter(i=>i.offsetParent).map(async i=>{const f=new Image();f.src=i.currentSrc;await f.decode().catch(()=>0);
   return {anh:i.currentSrc.replace(/.*img/,''),co:f.naturalWidth,goc:Number(i.getAttribute('width')),o:i.offsetWidth}})));A(x.length||!await g.locator('.gmoi .g-item').count(),noi);
  x.forEach(i=>A(i.co>=Math.min(1.7*i.o,i.goc),noi+': ảnh hỏng hoặc mờ '+JSON.stringify(i)));if(process.env.KE)console.log(ten,noi,x.map(i=>(i.co/i.o).toFixed(1)).join(' '))};
 const tran=async noi=>{const w=await g.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);A(w[0]<=w[1],noi+' tràn ngang '+w)};
 // trang Kỹ thuật
 await g.goto(U+'kien-thuc/');const coKT=await g.locator('#video').count();
 if(coKT){
  let x=await o('#video');A(x.reduce((t,e)=>t+e.o,0)<=12);if(await g.locator('#video [data-them]').count())kin(x,'kỹ thuật');await anh('kỹ thuật');await tran('kỹ thuật');
  const tong=await g.locator('#video .g-item').count();for(let i=0;i<40&&await g.locator('#video [data-them]:visible').count();i++)await g.click('#video [data-them]');
  A.equal((await o('#video')).length,tong,'"Xem thêm video" phải hiện hết');A.equal(Number((await g.textContent('.page-hero a[href="#video"]')).match(/\d+/)[0]),tong);
  for(const n of await g.locator('#video [data-f]').evaluateAll(b=>b.map(e=>e.dataset.f))){await g.click(`#video [data-f="${n}"]`);x=await o('#video');A(x.length>0,n);A(n==='all'||x.every(e=>e.n.includes(n)),n+' lẫn nhóm khác')}
  for(const s of await g.locator('#catf [data-slug]').evaluateAll(b=>b.map(e=>e.dataset.slug))){await g.click(`#catf [data-slug="${s}"]`);
   const co=await g.locator(`#video [data-f="${s}"]`).count();A.equal(await g.isVisible('#video'),!!co);if(co)A((await o('#video')).every(e=>e.n.includes(s)))}
  await g.click('#catf [data-c="all"]');A(await g.isVisible('#video'));
  const s1=await g.locator('#video [data-f]').nth(1).getAttribute('data-f');await g.goto(U+'thu-vien.html');await g.goto(U+'kien-thuc/#'+s1);await g.waitForTimeout(150);A((await o('#video')).every(e=>e.n.includes(s1)),'mở link theo nhóm')}
 // trang Vườn bà con
 await g.goto(U+'thu-vien.html');await anh('vườn bà con');await tran('vườn bà con');
 for(const n of ['visit','delivery','harvest']){await g.click(`[data-f="${n}"]`);const x=[...await o('.gmoi'),...await o('.gallery')];A(x.length&&x.every(e=>e.n.includes(n)),n)}
 await g.click('[data-f="all"]');const ds=await g.locator('.g-item').evaluateAll(x=>x.map(e=>e.dataset.vid));A.equal(new Set(ds).size,ds.length,'video bị lặp');
 // trang chủ
 await g.goto(U);const n=Number((await g.textContent('#vuon-ba-con .center a')).match(/\d+/)[0]);A.equal(n,ds.length,'số video ghi ở nút phải đúng');
 if(await g.locator('#video-moi').count()){const x=await o('#video-moi');A.equal(x.reduce((t,e)=>t+e.o,0),8);kin(x,'trang chủ');await anh('trang chủ')}await tran('trang chủ');
 // mở video: tên lạ có dấu < > & phải hiện nguyên chữ, không thành mã
 const t=g.locator('.g-item').first(),la='Tre <img src=x onerror="document.title=1"> & "măng"';await t.evaluate((e,s)=>{e.dataset.title=s},la);await t.click();
 A((await g.textContent('#lbt')).startsWith(la));A.equal(await g.locator('#lbt img').count(),0);A((await g.getAttribute('#lbf iframe','src')).includes('/embed/'+await t.getAttribute('data-vid')));
 A.equal(await g.getAttribute('#lbt a','href'),'https://www.youtube.com/watch?v='+await t.getAttribute('data-vid'));await g.keyboard.press('Escape');A(!await g.isVisible('#lb'));
 A.deepEqual(loi,[]);console.log('O VIDEO',ten,'OK'+(coKT?'':' (chưa có video mới nào)'));await c.close()}
if(chon!=='kenh')srv.listen(0,'127.0.0.1',async()=>{let b;try{b=await require('playwright').chromium.launch();const U='http://127.0.0.1:'+srv.address().port+'/';
 await web(b,U,'pc',{width:1280,height:800});await web(b,U,'dt',{width:390,height:844})}catch(e){console.error(e);process.exitCode=1}finally{if(b)await b.close();srv.close()}});
