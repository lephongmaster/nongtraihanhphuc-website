// Giả lập Google Apps Script + Google Sheets để thử máy chủ mà không đụng dữ liệu thật.
// Trang SanPham giống bảng thật: cột G có ô tích (FALSE) tới tận dòng 1000.
const vm=require('vm'),fs=require('fs'),crypto=require('crypto');
const R=require('path').resolve(__dirname,'..')+'/';
class Sheet{constructor(n,rows,cols=26,max=1000){this.n=n;this.d=rows;this.c=cols;this.m=max}
 getName(){return this.n}getLastRow(){let n=this.d.length;while(n&&this.d[n-1].every(x=>x===''||x===undefined))n--;return n}
 getMaxColumns(){return this.c}getMaxRows(){return this.m}insertRowsAfter(a,k){this.m+=k}insertColumnsAfter(a,k){this.c+=k}
 appendRow(r){const k=this.getLastRow();if(k+1>this.m)this.m=k+1;this.d[k]=r.map(cv)}
 setFrozenRows(){}
 getDataRange(){return this.getRange(1,1,this.getLastRow(),2)}
 getRange(r,c,h=1,w=1){const s=this;if(c+w-1>s.c)throw Error('ngoài cột');if(h<1)throw Error('h<1');if(r+h-1>s.m)throw Error('ngoài dòng '+(r+h-1)+'>'+s.m);const o={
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
 const cache={},props={SHEET_ID:'X'},sent=[],files=[],folders=[],perms=[],trash={};
 const ss={getSheetByName:n=>sheets[n]||null,getUrl:()=>'u',getNumSheets:()=>Object.keys(sheets).length,insertSheet:(n,i)=>{if(sheets[n])throw Error('trùng tên trang tính');if(i!==Object.keys(sheets).length)throw Error('phải nằm sau cùng');return sheets[n]=new Sheet(n,[])}};
 const g={console,SpreadsheetApp:{openById:()=>ss,getActive:()=>ss,flush(){}},
  CacheService:{getScriptCache:()=>({get:k=>k in cache?cache[k]:null,put:(k,v)=>{if(Buffer.byteLength(v)>102400)throw Error('Argument too large: value');cache[k]=v},remove:k=>{delete cache[k]},removeAll:a=>a.forEach(k=>delete cache[k])})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>k in props?props[k]:null,setProperty:(k,v)=>{props[k]=v},deleteProperty:k=>{delete props[k]},getProperties:()=>({...props})})},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  ContentService:{MimeType:{JSON:1},createTextOutput:t=>({t,setMimeType(){return this}})},
  Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()].map(b=>b>127?b-256:b),
   formatDate:()=>'20261221',base64Decode:s=>[...Buffer.from(s,'base64')].map(b=>b>127?b-256:b),newBlob:(b,t,n)=>({b,t,n})},
  UrlFetchApp:{fetch:(u,o)=>{sent.push(o.payload.text);return{getResponseCode:()=>200,getContentText:()=>''}}},
  MailApp:{sendEmail:()=>{}},Drive:{Files:{create:(r,b,o)=>{if(!o||!o.fields)throw Error('thiếu fields');if(/folder/.test(r.mimeType||'')){folders.push(r);return{id:'F'+folders.length}}if(!/^F\d+$/.test(r.parents[0]))throw Error('thư mục');files.push({...r,b});return{id:'FILEID0123456789012345'+files.length}},get:id=>({trashed:!!trash[id]})},Permissions:{create:(r,id)=>{if(r.type!=='anyone'||r.role!=='reader'||!id)throw Error('quyền');perms.push(id);return{}}}}};
 const load=f=>{const c=vm.createContext({...g});vm.runInContext(fs.readFileSync(R+f,'utf8'),c);return{post:o=>JSON.parse(vm.runInContext('doPost',c)({postData:{contents:JSON.stringify(o)}}).t),get:x=>JSON.parse(vm.runInContext('doGet',c)(x?{parameter:x}:{}).t),run:x=>vm.runInContext(x,c)}};
 return{ql:load('quan-ly/QuanLy.gs'),old:load('apps-script/Code.gs'),sheets,cache,props,sent,files,folders,perms,trash}};
