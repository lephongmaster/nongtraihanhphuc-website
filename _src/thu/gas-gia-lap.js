// Giả lập Google Apps Script + Google Sheets để thử máy chủ mà không đụng dữ liệu thật.
// Trang SanPham giống bảng thật: cột G có ô tích (FALSE) tới tận dòng 1000.
// Có đồng hồ tua được (tua), bộ nhớ tạm hết hạn đúng giờ, giới hạn email mỗi ngày, và đếm lượt đọc Thuộc tính tập lệnh (dem) để thử chống phá.
// web: tep là nội dung assets/video.json của web (null: chưa có), telegram và email: còn gửi được không, goi: các địa chỉ máy chủ đã gọi ra ngoài.
// nhan: tin người ta nhắn cho bot Telegram, bang: các bảng thông báo hiện trong bảng tính, bam: chủ web bấm nút nào ở bảng đó.
const vm=require('vm'),fs=require('fs'),crypto=require('crypto');
const R=require('path').resolve(__dirname,'..')+'/';
const gioVN=(d,f)=>{const t=new Date(+d+7*36e5).toISOString(),m={yyyy:t.slice(0,4),yy:t.slice(2,4),MM:t.slice(5,7),dd:t.slice(8,10),HH:t.slice(11,13),mm:t.slice(14,16),ss:t.slice(17,19)};return f.replace(/yyyy|yy|MM|dd|HH|mm|ss/g,x=>m[x])};
class Sheet{constructor(n,rows,cols=26,max=1000){this.n=n;this.d=rows;this.c=cols;this.m=max}
 getName(){return this.n}getLastRow(){let n=this.d.length;while(n&&this.d[n-1].every(x=>x===''||x===undefined))n--;return n}
 getMaxColumns(){return this.c}getMaxRows(){return this.m}insertRowsAfter(a,k){this.m+=k}insertColumnsAfter(a,k){this.c+=k}
 appendRow(r){const k=this.getLastRow();if(k+1>this.m)this.m=k+1;this.d[k]=r.map(cv)}
 setFrozenRows(){}
 deleteRow(r){if(!(r>1&&r<=this.m))throw Error('ngoài dòng '+r);this.d.splice(r-1,1);this.m--}
 getDataRange(){return this.getRange(1,1,this.getLastRow(),2)}
 getRange(r,c,h=1,w=1){const s=this;if(typeof r==='string'){c=r.charCodeAt(0)-64;r=+r.slice(1)}if(c+w-1>s.c)throw Error('ngoài cột');if(h<1)throw Error('h<1');if(r+h-1>s.m)throw Error('ngoài dòng '+(r+h-1)+'>'+s.m);const o={
  getValues:()=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>{const x=(s.d[r-1+i]||[])[c-1+j];return x===undefined?'':x})),
  getValue:()=>o.getValues()[0][0],
  setValues:v=>{if(v.length!==h||v.some(x=>x.length!==w))throw Error('sai kích thước '+v.length+'x'+v[0].length+' '+h+'x'+w);v.forEach((row,i)=>{while(s.d.length<r+i)s.d.push([]);row.forEach((x,j)=>s.d[r-1+i][c-1+j]=cv(x))});return o},
  setValue:v=>o.setValues([[v]]),setFontWeight:()=>o,setBackground:()=>o,setNumberFormat:()=>o};return o}}
function cv(x){if(typeof x!=='string')return x;if(x.length>50000)throw Error('Your input contains more than the maximum of 50000 characters in a single cell.');if(x[0]==="'")return x.slice(1);if(/^\d+$/.test(x))return +x;if(/^\d+[-\/]\d+$/.test(x))return new Date();if(/^[=+]/.test(x))return '#ERROR!';return x}
exports.make=()=>{
 const snap=JSON.parse(fs.readFileSync(R+'sp_snapshot.json')).products[0];
 const sheets={SanPham:new Sheet('SanPham',[['Mã SP','Tên sản phẩm','Giá bán (đồng)','Đơn vị','Mô tả','Link ảnh','Hiện trên web'],[snap.id,snap.name,'',snap.unit,snap.desc,snap.image,true],...Array.from({length:998},()=>['','','','','','',false])],7),
  BangGia:new Sheet('BangGia',[['Mã SP','Phân loại','Mua từ','Đơn giá'],['VIDU','x',1,5],...snap.variants[0].tiers.map(t=>['TQ01','Cây giống',t.min,t.price])]),
  DonHang:new Sheet('DonHang',[Array(9).fill('h'),[new Date(),'DH1','A','0912345678','đc','• x',1000,'','Mới']]),
  CaiDat:new Sheet('CaiDat',[['Cài đặt','Giá trị'],['Email nhận thông báo','a@b.c'],['Telegram Bot Token','T'],['Telegram Chat ID','1'],['Tên cửa hàng','x']])};
 const cache={},props={SHEET_ID:'X'},sent=[],mail=[],web={tep:null,telegram:true,email:true,goi:[],nhan:[],bang:[],bam:()=>'OK'},files=[],folders=[],perms=[],trash={},dem={doc:0};let lech=0,khoa=0;
 class Gio extends Date{constructor(...a){a.length?super(...a):super(Date.now()+lech)}static now(){return Date.now()+lech}static[Symbol.hasInstance](x){return Object.prototype.toString.call(x)==='[object Date]'}}
 const ss={getSheetByName:n=>sheets[n]||null,getUrl:()=>'u',getNumSheets:()=>Object.keys(sheets).length,insertSheet:(n,i)=>{if(sheets[n])throw Error('trùng tên trang tính');if(i!==Object.keys(sheets).length)throw Error('phải nằm sau cùng');return sheets[n]=new Sheet(n,[])}};
 const g={console,Date:Gio,SpreadsheetApp:{openById:()=>ss,getActive:()=>ss,flush(){},getUi:()=>({alert:(...a)=>{web.bang.push(a[a.length>1?1:0]);return a.length>1?web.bam(a[1]):undefined},Button:{OK:'OK',CANCEL:'CANCEL'},ButtonSet:{OK_CANCEL:1}})},
  CacheService:{getScriptCache:()=>({get:k=>k in cache&&cache[k].het>Gio.now()?cache[k].v:null,put:(k,v,s=600)=>{if(Buffer.byteLength(v)>102400||k.length>250)throw Error('Argument too large');if(!(s>=1&&s<=21600))throw Error('hạn nhớ '+s);cache[k]={v:String(v),het:Gio.now()+s*1000}},remove:k=>{delete cache[k]},removeAll:a=>a.forEach(k=>delete cache[k])})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>{dem.doc++;return k in props?props[k]:null},setProperty:(k,v)=>{props[k]=String(v)},deleteProperty:k=>{delete props[k]},getProperties:()=>{dem.doc++;return{...props}}})},
  LockService:{getScriptLock:()=>({waitLock(){if(khoa)throw Error('khóa lồng nhau');khoa=1},releaseLock(){khoa=0}})},
  ContentService:{MimeType:{JSON:1},createTextOutput:t=>({t,setMimeType(){return this}})},
  Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()].map(b=>b>127?b-256:b),
   formatDate:(d,z,f)=>gioVN(d,f),base64Decode:s=>[...Buffer.from(s,'base64')].map(b=>b>127?b-256:b),newBlob:(b,t,n)=>({b,t,n})},
  UrlFetchApp:{fetch:(u,o)=>{web.goi.push(u);if(/\/getUpdates\?offset=-100$/.test(u))return{getResponseCode:()=>200,getContentText:()=>JSON.stringify({ok:true,result:web.nhan})};if(/^https:\/\/api\.telegram\.org\/bot/.test(u)){if(web.telegram)sent.push(o.payload.text);return{getResponseCode:()=>web.telegram?200:401,getContentText:()=>''}}
   if(khoa)throw Error('đang giữ khóa mà đi tải '+u);return{getResponseCode:()=>web.tep===null?404:200,getContentText:()=>web.tep===null?'<html>':web.tep}}},
  MailApp:{getRemainingDailyQuota:()=>100-mail.length,sendEmail:(a,b,c)=>{const e=a.to?a:{to:a,subject:b,body:c};if(/[\r\n]/.test(e.subject))throw Error('Invalid argument: subject');if(!web.email||mail.length>=100)throw Error('Service invoked too many times for one day: email.');mail.push(e)}},Drive:{Files:{create:(r,b,o)=>{if(!o||!o.fields)throw Error('thiếu fields');if(/folder/.test(r.mimeType||'')){folders.push(r);return{id:'F'+folders.length}}if(!/^F\d+$/.test(r.parents[0]))throw Error('thư mục');files.push({...r,b});return{id:'FILEID0123456789012345'+files.length}},get:id=>({trashed:!!trash[id]})},Permissions:{create:(r,id)=>{if(r.type!=='anyone'||r.role!=='reader'||!id)throw Error('quyền');perms.push(id);return{}}}}};
 const load=f=>{const c=vm.createContext({...g});vm.runInContext(fs.readFileSync(R+f,'utf8'),c);return{post:o=>{const s=JSON.stringify(o);return JSON.parse(vm.runInContext('doPost',c)({contentLength:Buffer.byteLength(s),postData:{contents:s}}).t)},get:x=>JSON.parse(vm.runInContext('doGet',c)(x?{parameter:x}:{}).t),run:x=>vm.runInContext(x,c)}};
 return{ql:load('quan-ly/QuanLy.gs'),old:load('apps-script/Code.gs'),sheets,cache,props,sent,mail,web,files,folders,perms,trash,dem,tua:ms=>{lech+=ms},gio:()=>Gio.now()}};
