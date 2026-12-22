# So các yếu tố Google đọc (tiêu đề, mô tả, canonical, JSON-LD, H1, link, chữ, sitemap...) giữa web đang chạy và bản mới.
# Lấy bản đang chạy:  git worktree add ../web-cu origin/main
# Chạy:               python3 _src/thu/so-seo.py ../web-cu
# Chỉ in ra chỗ khác nhau. Dòng "từ" (chữ trên trang) khác nhau là bình thường khi đổi giao diện.
import re,glob,os,sys
A=sys.argv[1].rstrip('/')+'/';B=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'
fs=[os.path.relpath(f,A) for f in glob.glob(A+'**/*.html',recursive=True)]
def g(t):
    hd=t.split('</head>')[0]
    b=re.sub(r'<script.*?</script>|<style.*?</style>|<svg.*?</svg>','',t.split('</head>')[-1],flags=re.S)
    d={'title':re.findall(r'<title>.*?</title>',hd),'meta':sorted(m for m in re.findall(r'<meta [^>]*>',hd)),'canon':re.findall(r'<link rel="canonical"[^>]*>',hd),'ld':re.findall(r'<script type="application/ld\+json">.*?</script>',hd,re.S)}
    d['h1']=[re.sub(r'<[^>]+>',' ',x).split() for x in re.findall(r'<h1.*?</h1>',b,re.S)]
    d['links']=sorted(set(re.findall(r'href="([^"#]+)',b)));d['alts']=sorted(set(re.findall(r'alt="([^"]+)"',b)))
    d['words']=set(re.sub(r'<[^>]+>',' ',b).split());d['n']=len(re.sub(r'<[^>]+>',' ',b).split());return d
for f in sorted(fs):
    a,b=g(open(A+f).read()),g(open(B+f).read())
    for k in('title','meta','canon','ld','h1','links','alts'):
        if a[k]!=b[k]:print(f,k,'mất',[x for x in a[k] if x not in b[k]][:4],'thêm',[x for x in b[k] if x not in a[k]][:4])
    if a['words']-b['words'] and '/' not in f:print(f,'từ',a['n'],b['n'],'mất',sorted(a['words']-b['words'])[:40])
for f in('sitemap.xml','robots.txt','google4769ac88a9b1f3d8.html','CNAME'):print(f,open(A+f).read()==open(B+f).read())
print(len(fs))
