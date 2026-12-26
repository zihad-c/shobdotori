import base64,gzip,os,shutil,json,hashlib,zipfile
from playwright.sync_api import sync_playwright
h=open('app/index.html').read(); j=open('app/app.js').read(); f=open('app/fonts.css').read()
D={k:open(f'data/{k}.json','rb').read() for k in('en','bn','desi')}
# single file
s=h.replace('<link rel="stylesheet" href="fonts.css">','<style>'+f+'</style>').replace('<!--PWA-->\n','')
s=s.replace('<!--DATA-->',''.join(f'<script type="application/octet-stream" id="gz-{k}">{base64.b64encode(gzip.compress(v,9)).decode()}</script>\n' for k,v in D.items())).replace('<script src="app.js"></script>','<script>\n'+j+'</script>')
os.makedirs('out',exist_ok=True); open('out/Shobdotori-offline.html','w').write(s)
# PWA
W='out/pwa'; shutil.rmtree(W,ignore_errors=True); os.makedirs(W+'/data')
icon='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#08646b"/><circle cx="350" cy="170" r="84" fill="#ffc928"/><rect y="352" width="512" height="160" fill="#12a0a6"/><path d="M256 370V96" stroke="#5a2410" stroke-width="13"/><path d="M246 116Q150 190 142 330Q196 314 246 326Z" fill="#d11a58"/><path d="M268 106Q368 176 386 330Q322 312 268 326Z" fill="#fff"/><path d="M102 344Q160 384 256 384T410 338Q388 424 316 428H190Q122 420 102 344Z" fill="#7a2f12"/><path d="M116 364Q170 400 256 400T398 360" fill="none" stroke="#ffc928" stroke-width="11"/></svg>'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n in(192,512):
        g=b.new_page(viewport={'width':n,'height':n}); g.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{n}px}}</style>'+icon); g.screenshot(path=f'{W}/icon-{n}.png')
json.dump({"name":"শব্দতরী ডিকশনারি","short_name":"শব্দতরী","lang":"bn","start_url":"./","scope":"./","display":"standalone","background_color":"#08646b","theme_color":"#08646b","icons":[{"src":f"icon-{n}.png","sizes":f"{n}x{n}","type":"image/png","purpose":"any maskable"} for n in(192,512)]},open(W+'/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
open(W+'/index.html','w').write(h.replace('<!--PWA-->','<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">').replace('<!--DATA-->','<script>window.PWA=1</script>'))
open(W+'/app.js','w').write(j); open(W+'/fonts.css','w').write(f)
for k,v in D.items(): open(f'{W}/data/{k}.json','wb').write(v)
v=hashlib.sha1((h+j+f).encode()+b''.join(D.values())).hexdigest()[:10]
open(W+'/sw.js','w').write('''const V = 'shobdotori-%s';
const FILES = ['./', 'index.html', 'app.js', 'fonts.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'data/en.json', 'data/bn.json', 'data/desi.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('shobdotori-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request))); });
'''%v)
open(W+'/.htaccess','w').write('AddType application/manifest+json .webmanifest\n<IfModule mod_deflate.c>\nAddOutputFilterByType DEFLATE application/json application/javascript text/javascript text/css text/html\n</IfModule>\n<Files "sw.js">\n<IfModule mod_headers.c>\nHeader set Cache-Control "no-cache"\n</IfModule>\n</Files>\n')
z=zipfile.ZipFile('out/Shobdotori-website.zip','w',zipfile.ZIP_DEFLATED)
for r,_,fs in os.walk(W):
    for x in fs: z.write(r+'/'+x,os.path.relpath(r+'/'+x,W))
z.close()
