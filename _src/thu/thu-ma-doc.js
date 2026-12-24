// Thử tấn công phần bài viết: nhét mã độc vào mọi ô của bài (dán vào khung soạn, dữ liệu máy chủ trả về, trang dựng ra cho khách),
// không đoạn nào được chạy, không gọi ra ngoài, không để lại thẻ hay thuộc tính lạ. Không gọi Google thật, không đụng kho mã thật.
// Chạy: node _src/thu/thu-ma-doc.js   Đạt thì in "khung soạn OK", "trang quản lý OK", "trang cho khách OK".
const {chromium}=require('playwright'),A=require('assert'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const D=path.resolve(__dirname,'../..')+'/',U='https://nongtraihanhphuc.com/',ANH='https://drive.google.com/thumbnail?id=AAAAAAAAAAAAAAAAAAAAAAAA&sz=w1200';
const X='<img src=x onerror=__doc()>';
const DOC=['<script>__doc()</script>',X,'<svg onload=__doc()>','<svg><script>__doc()</script></svg>','<svg><a xlink:href="javascript:__doc()"><text>x</text></a></svg>','<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=__doc()&gt;">',
 '<iframe srcdoc="<script>parent.__doc()</script>"></iframe>','<iframe src="javascript:parent.__doc()"></iframe>','<a href="javascript:__doc()">x</a>','<a href=" java\tscript:__doc()">x</a>','<a href="JaVaScRiPt&colon;__doc()">x</a>','<a href="data:text/html,<script>__doc()</script>">x</a>',
 '<a href="vbscript:__doc()">x</a>','<a href="https://x.test/&quot; onmouseover=&quot;__doc()">x</a>','<a href="//x.test/a">x</a>','<a href="\\\\x.test\\a">x</a>','<a href="https://x.test/a" onclick="__doc()" target="_top" ping="https://x.test/p">x</a>','<p style="background:url(https://x.test/a)">x</p>',
 '<p onclick=__doc() onmouseover=__doc() id=app class="ql-top note">x</p>','<form action=https://x.test><input name=tieuDe autofocus onfocus=__doc()><button>Gửi</button></form>','<details open ontoggle=__doc()>x</details>','<video src=x onerror=__doc()></video>','<audio src onerror=__doc()></audio>',
 '<object data="javascript:__doc()"></object>','<embed src="javascript:__doc()">','<base href="https://x.test/">','<meta http-equiv="refresh" content="0;url=https://x.test/">','<link rel=stylesheet href=https://x.test/a.css>','<style>@import "https://x.test/a.css"; *{display:none}</style>',
 '<template>'+X+'</template>','<noscript><p title="</noscript>'+X+'">','<textarea></textarea>'+X,'<textarea>'+X+'</textarea>','<title>'+X+'</title>','<select><option>'+X+'</select>','<xmp>'+X+'</xmp>','<!-->'+X+'-->','<![CDATA['+X+']]>','&lt;img src=x onerror=__doc()&gt;','&amp;lt;script&amp;gt;__doc()',
 '<img src="'+ANH+'" onload=__doc() alt=\'">'+X+'\'>','<img src="'+ANH+'&quot; onerror=&quot;__doc()">','<img src="'+ANH+'" srcset="https://x.test/a.jpg 1x">','<figure>'+X+'<figcaption>'+X+'</figcaption></figure>','<x-y onclick=__doc() tabindex=1 autofocus onfocus=__doc()>x</x-y>','<marquee onstart=__doc()>x</marquee>',
 '">'+X,"'-__doc()-'","' onmouseover='__doc()",'" autofocus onfocus="__doc()','${__doc()}','{{constructor.constructor("__doc()")()}}','</script><script>__doc()</script>','<!--<script>__doc()</script>','</div></main></body>'+X,']]>'+X,'</title>'+X,'\u2028__doc()//','<plaintext>'+X];
const canh=()=>{window.__bi=0;window.__doc=()=>{window.__bi++}};
// Nhìn trong trang: có gì lạ không. goc: chỉ soi trong khung này
const soi=(g,goc)=>g.evaluate(goc=>{const r=document.querySelector(goc),la=[];if(window.__bi)la.push('mã đã chạy '+window.__bi+' lần');
 for(const e of r.querySelectorAll('*')){if(goc!=='body'&&/^(SCRIPT|IFRAME|OBJECT|EMBED|BASE|META|LINK|STYLE|FORM|TEMPLATE|MATH|VIDEO|AUDIO|TEXTAREA|SELECT)$/.test(e.tagName.toUpperCase()))la.push('thẻ '+e.tagName);
  for(const a of e.attributes){if(/^on/i.test(a.name)&&!/closeLb/.test(a.value))la.push(e.tagName+' '+a.name);if(/^(href|src|action|formaction|data|srcdoc|xlink:href|ping|srcset)$/i.test(a.name)&&(/^\s*(javascript|vbscript|data:(?!image\/))/i.test(a.value.replace(/[\s\u0000-\u001f]/g,''))||e.tagName==='IMG'&&new URL(a.value.split(' ')[0],location.href).host==='x.test'))la.push(e.tagName+' '+a.name+'='+a.value.slice(0,60))}}
 return la},goc);
(async()=>{const b=await chromium.launch();let T;
try{
 const m=require('./gas-gia-lap.js').make(),CH=fs.readFileSync(D+'assets/shop-config.js','utf8'),ADMIN=(CH.match(/SHOP_ADMIN_API = "([^"]*)"/)||[])[1];m.ql.run('MailApp.getRemainingDailyQuota=()=>1;UrlFetchApp.getRequest=()=>1;caiDatQuanLy()');
 let posts=null,ra=[],goc=D;
 const mo=async()=>{const c=await b.newContext({viewport:{width:1280,height:900}});await c.addInitScript(canh);
  await c.route('**/*',r=>{const u=new URL(r.request().url()),q=r.request(),f=goc+decodeURIComponent(u.pathname.slice(1));
   if(u.host==='script.google.com'&&q.method()==='POST'){const d=JSON.parse(q.postData()),t=posts&&/^(docBai|xoaBai)$/.test(d.action)?{ok:true,post:posts.find(p=>p.id===d.id)}:m.ql.post(d);if(posts&&d.action==='ds')t.posts=posts.map(({html,...p})=>p);return r.fulfill({headers:{'access-control-allow-origin':'*'},json:t})}
   if(u.host!=='nongtraihanhphuc.com'){if(/x\.test/.test(u.href))ra.push(u.href);return r.abort()}
   if(f.endsWith('shop-config.js'))return r.fulfill({contentType:'text/javascript',body:CH.replace(/SHOP_ADMIN_API = "[^"]*"/,'SHOP_ADMIN_API = "'+ADMIN+'"')});
   return fs.existsSync(f)&&!f.endsWith('/')?r.fulfill({path:f}):r.fulfill({status:404,body:''})});
  const g=await c.newPage();g.on('dialog',d=>{ra.push('hộp thoại '+d.message());d.dismiss()});g.on('pageerror',e=>ra.push('lỗi trang '+e.message));g.on('popup',p=>ra.push('mở cửa sổ '+p.url()));return g};
 // 1. Dán vào khung soạn
 let g=await mo();await g.goto(U+'quan-ly.html');await g.click('.login .btn');await g.waitForSelector('.code');await g.fill('.code',m.sent.at(-1).match(/\d+/)[0]);await g.waitForSelector('.row');await g.evaluate(()=>{location.hash='viet-bai'});await g.waitForSelector('.so-b');
 const phien=await g.evaluate(()=>localStorage.getItem('nthp_ql_phien'));
 for(const d of DOC){
  for(const kieu of['text/html','text/plain']){await g.evaluate(([d,kieu])=>{const o=document.querySelector('.so-b'),t=new DataTransfer();o.focus();getSelection().selectAllChildren(o);t.setData(kieu,'<p>Đầu bài</p>'+d+'<p>Cuối bài</p>');o.dispatchEvent(new ClipboardEvent('paste',{clipboardData:t,bubbles:true,cancelable:true}))},[d,kieu]);
   await g.waitForTimeout(15);const la=await soi(g,'.so-b');A.deepEqual(la,[],kieu+' '+d)}
  const the=await g.$$eval('.so-b *',a=>[...new Set(a.map(e=>e.tagName))].filter(t=>!/^(P|H2|H3|UL|OL|LI|STRONG|A|BR|FIGURE|IMG|DIV|INPUT|BUTTON|B)$/.test(t)));A.deepEqual(the,[],d)}
 A.deepEqual(ra,[]);await g.context().close();console.log('khung soạn OK',DOC.length,'kiểu');
 // 2. Máy chủ trả về bài đã bị cài mã (coi như có người sửa thẳng bảng tính): danh sách, khung soạn, xem trước, bảng Chuẩn SEO, hộp chọn link
 g=await mo();await g.addInitScript(p=>localStorage.setItem('nthp_ql_phien',p),phien);const nay=Date.now();
 posts=DOC.map((d,i)=>({id:'BV'+i,tieuDe:d+' tiêu đề '+i,nhom:d,tomTat:d,diaChi:d,html:'<p>Đầu</p>'+d+'<figure><img src="'+ANH+'" alt=\''+d.replace(/'/g,'&#39;')+'\'></figure>',bia:i%3?ANH:d,video:i%2?'https://youtu.be/AAAAAAAAAAA?'+d:d,show:i%2===0,dang:nay-i,capNhat:nay,deleted:i%7===6}));
 posts.push({...posts[0],id:'"><img src=x onerror=__doc()>'});
 await g.goto(U+'quan-ly.html#bai-viet');await g.waitForSelector('.rows .row[data-id^=CU]');await g.waitForTimeout(300);A.deepEqual(await soi(g,'body'),[]);A((await g.locator('.rows .row[data-id^=BV]').count())>40);
 for(const k of await g.$$eval('.cats button',a=>a.map(x=>x.dataset.f))){await g.click('.cats button[data-f="'+k+'"]');A.deepEqual(await soi(g,'body'),[])}
 for(let i=0;i<DOC.length;i++){if(posts[i].deleted)continue;await g.evaluate(i=>{location.hash='sua-bai=BV'+i},i);await g.waitForFunction(i=>{const o=document.querySelector('[name=tieuDe]');return o&&o.value.endsWith('tiêu đề '+i)},i);await g.waitForTimeout(20);A.deepEqual(await soi(g,'body'),[],'mở bài '+DOC[i])}
 await g.click('[data-k=a]');await g.waitForSelector('dialog[open] li');A.deepEqual(await soi(g,'body'),[]);
 await g.goto(U+'quan-ly.html#bai-viet');await g.reload();await g.waitForSelector('.rows .row[data-id^=CU]');for(let i=0;i<DOC.length;i++){if(posts[i].deleted)continue;await g.evaluate(i=>{const r=document.querySelector('[data-id=BV'+i+']');r.querySelector('.more-b').click();r.querySelector('.del').click()},i);await g.waitForFunction(i=>document.querySelector('#toast').textContent.includes('tiêu đề '+i+'”'),i);A.deepEqual(await soi(g,'body'),[],'xóa bài '+DOC[i])}
 A.deepEqual(ra,[]);await g.context().close();console.log('trang quản lý OK');
 // 3. Trang dựng ra cho khách: mỗi kiểu mã là một bài, nằm ở cả nội dung, tiêu đề, tóm tắt, nhóm, lời mô tả ảnh
 T=fs.mkdtempSync(path.join(os.tmpdir(),'thu-ma-doc-'));for(const f of cp.execFileSync('git',['ls-files','-co','--exclude-standard','-z'],{cwd:D,encoding:'utf8'}).split('\0'))if(f&&fs.existsSync(D+f)){fs.mkdirSync(path.dirname(T+'/'+f),{recursive:true});fs.copyFileSync(D+f,T+'/'+f)}
 cp.execFileSync('python3',['-B','-c',`import sys,json
sys.path[:0]=[sys.argv[1]+'/_src/nguon',sys.argv[1]+'/_src']
import bai_viet as B
B.tai_json=lambda *a:json.load(sys.stdin)
import anh
anh.co_san=lambda t:True
B.ghi=lambda t,c:open(sys.argv[1]+'/_src/'+t,'w',encoding='utf-8').write(c)
B.main()`,T],{input:JSON.stringify({ok:true,tong:DOC.length,posts:DOC.map((d,i)=>({...posts[i],diaChi:'thu-'+i,show:true,bia:'',nhom:('Nhóm '+d).slice(0,40),tomTat:(d+' '+'tóm tắt cho đủ năm mươi ký tự để máy nhận bài này').slice(0,300),html:posts[i].html.replace(/<figure>[^]*$/,''),capNhat:nay-9e6}))}),encoding:'utf8',env:{...process.env,DUA_BAI_VIET:'true'}});
 cp.execFileSync('python3',['-B',T+'/_src/build.py',T+'/_web'],{cwd:T,encoding:'utf8'});goc=T+'/_web/';fs.cpSync(D+'assets/img',goc+'assets/img',{recursive:true});
 const ds=JSON.parse(fs.readFileSync(T+'/_src/bai_viet.json','utf8')).bai.map(x=>'kien-thuc/'+x.slug+'.html');A(ds.length>=DOC.length-2,'chỉ dựng được '+ds.length+' bài');const THE=/^(P|H2|H3|UL|OL|LI|STRONG|A|BR|FIGURE|IMG|FIGCAPTION|SPAN|DIV|B|TIME)$/;
 const viec=['index.html','kien-thuc/index.html',...ds];await Promise.all([1,2,3,4].map(async()=>{const g=await mo();let p;while(p=viec.shift()){await g.goto(U+p);A.deepEqual(await soi(g,'body'),[],p);
  if(!/index/.test(p)){A.deepEqual(await g.$$eval('.post-body *',a=>[...new Set(a.map(e=>e.tagName))]).then(x=>x.filter(t=>!THE.test(t))),[],p);A.equal(await g.locator('footer').count(),1,p+' vỡ khung trang')}
  for(const x of await g.$$eval('script[type="application/ld+json"]',a=>a.map(x=>x.textContent)))JSON.parse(x);
  A.deepEqual(await g.evaluate(()=>[...document.querySelectorAll('head meta[http-equiv],base')].filter(e=>!/content-security-policy/i.test(e.httpEquiv||'')).map(e=>e.outerHTML)),[],p)}await g.context().close()}));
 A.deepEqual(ra,[]);console.log('trang cho khách OK',ds.length,'bài');
}catch(e){console.log('KHÔNG ĐẠT',e.message.slice(0,1500),(e.stack.match(/thu-ma-doc\.js:\d+/)||[])[0]);process.exitCode=1}
finally{await b.close();if(T)fs.rmSync(T,{recursive:true,force:true})}})();
