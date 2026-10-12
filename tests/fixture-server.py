"""Local-only GitHub Contents simulator. Never contacts GitHub or edits products.js.
Run from the repo: python3 tests/fixture-server.py
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, unquote
import json,base64,hashlib,argparse
parser=argparse.ArgumentParser()
parser.add_argument("--port",type=int,default=8766)
parser.add_argument('--seed',type=str)
args=parser.parse_args()
PORT=args.port
ROOT=Path(__file__).resolve().parent.parent
image=next((ROOT/'images/products').glob('*')).relative_to(ROOT).as_posix()
products=[dict(id=1,cat='new',name='QA baseline phone',brand='King',price='60000',originalPrice='65000',color='Black',colorHex='#111111',stock=3,sku='BLACK',imgs=[image],img=image,variants=[])]
source=('window.ELKING_PRODUCTS = '+json.dumps(products)+';\nwindow.ELKING_COLLECTIONS = [];\nwindow.ELKING_BRAND = {"whatsapp":"201017955559"};\n').encode()
files={'products.js':source,'smart-list-data.json':(ROOT/'smart-list-data.json').read_bytes()}
if args.seed:
 seed=json.loads(Path(args.seed).read_text())
 files['products.js']=seed['catalog'].encode()
 files['smart-list-data.json']=json.dumps(seed['smartList']).encode()
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def send(self,data,status=200,ctype='application/json'):
  self.send_response(status);self.send_header('Content-Type',ctype);self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data)
 def end_headers(self):
  self.send_header("Content-Security-Policy", "connect-src 'self'")
  super().end_headers()
 def do_GET(self):
  url=urlparse(self.path).path
  if '/contents/' in url:
   file=unquote(url.split('/contents/',1)[1]);data=files.get(file)
   if data is None:return self.send(b'{"message":"Not Found"}',404)
   return self.send(json.dumps({'sha':hashlib.sha1(data).hexdigest(),'content':base64.b64encode(data).decode()}).encode())
  if url in ['/admin.js','/smart-list-core.js']:return self.send((ROOT/url.lstrip('/')).read_bytes().replace(b'https://api.github.com',f'http://127.0.0.1:{PORT}/mock-github'.encode()),ctype='text/javascript')
  if url.lstrip('/') in files:return self.send(files[url.lstrip('/')],ctype='text/javascript' if url.endswith('.js') else 'image/jpeg')
  if url=='/fixture-status':return self.send(json.dumps({'files':list(files),'catalog':files['products.js'].decode(),'smartList':json.loads(files['smart-list-data.json'])}).encode())
  return super().do_GET()
 def do_PUT(self):
  if not self.path.startswith('/mock-github/repos/test/king/contents/'):return self.send(b'{}',403)
  file=unquote(urlparse(self.path).path.split('/contents/',1)[1]);body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  previous=files.get(file)
  if previous is not None and body.get('sha')!=hashlib.sha1(previous).hexdigest():return self.send(b'{"message":"conflict"}',409)
  files[file]=base64.b64decode(body['content']);return self.send(b'{"commit":{"sha":"local-test-only"}}')
print(f'Isolated test dashboard: http://127.0.0.1:{PORT}/admin.html',flush=True)
ThreadingHTTPServer(('127.0.0.1',PORT),Handler).serve_forever()
