(function(){
  var nav=document.querySelector('.nav');
  var hasHero=!!document.querySelector('.hero');
  function onScroll(){ if(!hasHero || window.scrollY>40) nav.classList.add('solid'); else nav.classList.remove('solid'); }
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();
  document.querySelectorAll('.menu a').forEach(function(a){a.addEventListener('click',function(){document.body.classList.remove('open')})});

  // reveal on scroll
  var io=('IntersectionObserver' in window)? new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12}) : null;
  document.querySelectorAll('.reveal').forEach(function(el,i){ el.style.transitionDelay=((i%4)*80)+'ms'; if(io) io.observe(el); else el.classList.add('in'); });

  // count up
  document.querySelectorAll('[data-count]').forEach(function(el){
    var n=+el.dataset.count, done=false;
    var ob=new IntersectionObserver(function(es){ if(es[0].isIntersecting && !done){ done=true; var t0=performance.now(); (function step(t){ var p=Math.min(1,(t-t0)/1200); el.textContent=Math.round(n*p); if(p<1) requestAnimationFrame(step); })(t0); } });
    ob.observe(el);
  });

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
    lbt.innerHTML=el.dataset.title+' · <a style="color:#9be15d" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+v+'">Mở trên YouTube</a>';
    lb.classList.add('on'); document.body.style.overflow='hidden';
  }
  window.closeLb=function(e,force){ if(force || e.target===lb){ lb.classList.remove('on'); lbf.innerHTML=''; document.body.style.overflow=''; } };
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && lb.classList.contains('on')) window.closeLb(e,1); });
  document.querySelectorAll('.g-item').forEach(function(el){
    el.addEventListener('click',function(){open(el)});
    el.addEventListener('keydown',function(e){ if(e.key==='Enter') open(el); });
  });

  // filters (gallery)
  document.querySelectorAll('.filters').forEach(function(f){
    f.addEventListener('click',function(e){
      var b=e.target.closest('button'); if(!b) return;
      f.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b)});
      if(b.dataset.f){ var v=b.dataset.f; f.parentNode.querySelectorAll('.g-item').forEach(function(g){ g.classList.toggle('hide', v!=='all' && g.dataset.type!==v); }); }
      if(b.dataset.c){ var c=b.dataset.c; document.querySelectorAll('#alist .acard').forEach(function(a){ a.style.display=(c==='all'||a.dataset.c===c)?'':'none'; }); }
    });
  });
})();
