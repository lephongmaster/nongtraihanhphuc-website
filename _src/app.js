(function(){
  // Bản xem thử (không phải tên miền thật): máy chủ xem thử không tự mở index.html của thư mục, nên nối thêm vào link
  if(!/(^|\.)nongtraihanhphuc\.com$/.test(location.hostname)){
    document.querySelectorAll('a[href]').forEach(function(a){ var h=a.getAttribute('href'); if(!/^(https?:|tel:|#)/.test(h)) a.setAttribute('href',h.replace(/(^|\/)(?=$|#)/,'$1index.html')); });
    var note=document.createElement('p'); note.className='demo-note'; note.textContent='Bản xem thử. Đơn đặt ở đây không gửi đi.'; document.body.appendChild(note);
  }
  // số món trong giỏ hàng trên menu
  try{ var c=JSON.parse(localStorage.getItem('nthp_cart_v1'))||{}, n=Object.keys(c).reduce(function(t,k){return t+c[k]},0);
    document.querySelectorAll('[data-cart-n]').forEach(function(e){e.textContent=n;e.hidden=!n}); }catch(e){}

  // reveal on scroll
  var io=(!matchMedia('(prefers-reduced-motion:reduce)').matches && 'IntersectionObserver' in window)? new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12}) : null;
  document.querySelectorAll('.reveal').forEach(function(el,i){ el.style.transitionDelay=((i%4)*80)+'ms'; if(io) io.observe(el); else el.classList.add('in'); });

  // inline youtube
  document.querySelectorAll('.yt[data-vid]').forEach(function(el){
    el.addEventListener('click',function(){ el.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+el.dataset.vid+'?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Video"></iframe>'; });
  });

  // lightbox gallery
  var lb=document.getElementById('lb'), lbf=document.getElementById('lbf'), lbt=document.getElementById('lbt');
  function open(el){
    var v=el.dataset.vid, s=el.dataset.short==='1';
    lbf.className='lb-frame'+(s?' v':'');
    lbf.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+v+'?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Video"></iframe>';
    lbt.textContent=el.dataset.title+' · ';
    lbt.insertAdjacentHTML('beforeend','<a style="color:#9be15d" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+v+'">Mở trên YouTube</a>');
    lb.classList.add('on'); document.body.style.overflow='hidden';
  }
  function dong(){ lb.classList.remove('on'); lbf.innerHTML=''; document.body.style.overflow=''; }
  lb.addEventListener('click',function(e){ if(!e.target.closest('#lbf,#lbt')) dong(); }); // bấm dấu X hay bấm ra ngoài video đều đóng
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && lb.classList.contains('on')) dong(); });
  document.querySelectorAll('.g-item').forEach(function(el){
    el.addEventListener('click',function(){open(el)});
    el.addEventListener('keydown',function(e){ if(e.key==='Enter') open(el); });
  });

  // link tới một nhóm bài, ví dụ kien-thuc/#cham-soc
  function pick(){ var h=location.hash.slice(1), b=h&&document.querySelector('.filters [data-slug="'+(window.CSS?CSS.escape(h):h)+'"]'); if(b){ b.click(); scrollTo(0,0); } }
  window.addEventListener('hashchange',pick); setTimeout(pick,0);

  // lọc ô video theo nhóm. Lưới video mới (.gmoi) mỗi lần hiện 12 ô lưới (video ngang chiếm hai ô), bấm "Xem thêm video" thì hiện tiếp
  function locVideo(khung,v,them){
    khung.querySelectorAll('.gmoi,.gallery').forEach(function(o){
      var con=o.con=o.classList.contains('gmoi')?(them?o.con||12:0)+12:1e9, thieu=false, nut=o.nextElementSibling&&o.nextElementSibling.querySelector('[data-them]');
      o.querySelectorAll('.g-item').forEach(function(g){
        var dung=v==='all'||g.dataset.type.split(' ').indexOf(v)>-1, r=g.dataset.short==='1'?1:2, hien=dung&&r<=con;
        if(hien) con-=r; else if(dung) thieu=true;
        g.classList.toggle('hide',!hien);
      });
      if(nut) nut.hidden=!thieu;
    });
  }
  document.querySelectorAll('[data-them]').forEach(function(b){ b.addEventListener('click',function(){
    var k=b.closest('.wrap'), on=k.querySelector('.filters .on'); locVideo(k,on?on.dataset.f:'all',1); }); });

  // filters (gallery)
  document.querySelectorAll('.filters').forEach(function(f){
    f.addEventListener('click',function(e){
      var b=e.target.closest('button'); if(!b) return;
      f.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b)});
      if(b.dataset.f) locVideo(f.parentNode,b.dataset.f);
      if(b.dataset.c){ var c=b.dataset.c; document.querySelectorAll('#alist .acard').forEach(function(a){ a.style.display=(c==='all'||a.dataset.c===c)?'':'none'; });
        // trang Kỹ thuật: phần video bên dưới theo cùng nhóm, nhóm chưa có video thì ẩn
        var vd=document.getElementById('video'), nv=vd&&vd.querySelector('[data-f="'+(b.dataset.slug||'all')+'"]'); if(vd){ vd.hidden=!nv; if(nv) nv.click(); } }
    });
  });
})();
