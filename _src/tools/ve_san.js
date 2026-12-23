/* Vẽ sẵn phần sản phẩm vào HTML đã dựng. build.py tự gọi: node _src/tools/ve_san.js <thư mục web vừa dựng>
 *
 * Sản phẩm trên web do shop.js vẽ bằng mã trong trình duyệt. File này mở từng trang bằng Chromium, chép đúng những gì shop.js vẽ
 * từ bản chụp sp_snapshot.json rồi đặt vào chỗ đánh dấu <!--ve:tên-->...<!--/ve--> trong HTML. Nhờ vậy Google, Facebook, Zalo đọc được
 * ngay tên, giá, ảnh, link sản phẩm; khách mở trang thấy sản phẩm ngay cả khi mã chưa tải xong.
 * Không gọi Google thật: mọi địa chỉ ngoài thư mục web đều bị chặn. Ảnh ở ngoài hoặc còn thiếu thì đưa tạm một ảnh trắng: để ảnh báo lỗi là
 * shop.js đổi sang ảnh thay thế, HTML vẽ sẵn sẽ mang nhầm ảnh đó. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const RA = path.resolve(process.argv[2]), GOC = path.resolve(__dirname, '../..'), WEB = 'https://nongtraihanhphuc.com/';

// mỗi trang: phần tử chờ hiện + {tên chỗ đánh dấu: phần tử lấy nội dung}
const TRANG = { 'dat-hang.html': ['.pcard[data-id]', { grid: '#sp-grid', cats: '#sp-tools .cats' }] };
for (const t of Object.values(JSON.parse(fs.readFileSync(path.join(RA, 'assets/sp-trang.json'), 'utf8'))))
  TRANG[t] = ['.pd-info h1', { main: '#pd-main', desc: '#pd-desc', od: '.od-prod', rel: '#pd-related .pgrid' }];
const DUOC_TRONG = ['desc', 'rel', 'cats']; // sản phẩm không có mô tả, web chỉ có một sản phẩm hay một danh mục

(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await c.route('**/*', r => {
    const u = new URL(r.request().url()), p = decodeURIComponent(u.pathname.slice(1));
    const f = u.origin + '/' === WEB && [path.join(RA, p), path.join(GOC, p)].find(x => fs.existsSync(x) && fs.statSync(x).isFile());
    if (f) return r.fulfill({ path: f });
    return r.request().resourceType() === 'image' ? r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"/>' }) : r.abort();
  });
  // Chặn sự kiện "trang tải xong": lúc đó shop.js bắt đầu tải các ảnh sau của thư viện, trạng thái ấy không được nằm trong HTML vẽ sẵn
  await c.addInitScript(() => addEventListener('load', e => e.stopImmediatePropagation(), true));
  for (const [ten, [cho, lay]] of Object.entries(TRANG)) {
    const g = await c.newPage(), loi = [];
    g.on('pageerror', e => loi.push(e.message));
    await g.goto(WEB + ten); await g.waitForSelector(cho);
    const hien = await g.evaluate(() => ['dat-hang-ngay', 'pd-related'].filter(i => (document.getElementById(i) || {}).hidden === false));
    const ve = await g.evaluate(o => Object.fromEntries(Object.entries(o).map(([k, s]) => {
      const e = document.querySelector(s).cloneNode(true);
      e.querySelectorAll('[data-f]').forEach(x => x.removeAttribute('data-f')); // dấu "đã gắn sự kiện" của lần chạy này
      return [k, e.innerHTML.trim()];
    })), lay);
    if (/class="pg-slide[^"]*\bnap\b|loading="eager"/.test(Object.values(ve).join())) loi.push('ảnh sau của thư viện bị bật tải ngay');
    if (loi.length) throw new Error(ten + ': ' + loi.join(' | '));
    const f = path.join(RA, ten);
    let t = fs.readFileSync(f, 'utf8');
    for (const [k, v] of Object.entries(ve)) {
      const moi = t.replace(new RegExp('<!--ve:' + k + '-->[\\s\\S]*?<!--/ve-->'), () => v);
      if (moi === t || (!v && !DUOC_TRONG.includes(k))) throw new Error(ten + ': không vẽ sẵn được phần ' + k);
      t = moi;
    }
    for (const i of hien) t = t.replace(`id="${i}" hidden>`, `id="${i}">`);
    fs.writeFileSync(f, t);
    await g.close();
  }
  // sp.html giữ khung chờ, chỉ bỏ dấu
  const sp = path.join(RA, 'sp.html');
  fs.writeFileSync(sp, fs.readFileSync(sp, 'utf8').replace(/<!--\/?ve(:\w+)?-->/g, ''));
  await b.close();
})().catch(e => { console.error('ve_san.js:', e.message); process.exit(1); });
