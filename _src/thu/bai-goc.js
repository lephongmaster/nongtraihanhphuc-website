// 15 bài viết sẵn trong _src/content.py. Bài thử lấy ở đây để không phụ thuộc chuyện chủ web đã sửa hay ẩn bài nào trên web thật.
// bai: như assets/bai-cu.json, web: như assets/bai-viet.json, lúc chủ web chưa sửa bài nào.
const S=require('path').resolve(__dirname,'..');
module.exports=JSON.parse(require('child_process').execFileSync('python3',['-B','-c',`import sys,json
sys.path[:0]=sys.argv[1:]
from content import ARTICLES
from bai_viet import bai_goc
print(json.dumps({"bai":[bai_goc(a) for a in ARTICLES],"web":[{"diaChi":a["slug"],"tieuDe":a["title"],"tomTat":a["summary"],"nhom":a["cat"],"anh":a["videos"][0],"ma":bai_goc(a)["id"]} for a in ARTICLES]}))`,S,S+'/nguon'],{encoding:'utf8'}));
