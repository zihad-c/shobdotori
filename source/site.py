"""Puts the app files at the site root and stamps sw.js. Run from source/ after any change."""
import hashlib,glob,re
h=open('app/index.html').read()
R='../'
def rd(p): return open(R+p,'rb').read()
open(R+'index.html','w').write(h.replace('<!--PWA-->','<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">').replace('<!--DATA-->','<script>window.PWA=1</script>'))
for f in('app.js','learn.js','fonts.css'): open(R+f,'wb').write(open('app/'+f,'rb').read())
DICT=['data/en.json','data/bn.json','data/desi.json']; LEARN=['data/fr.json','data/de.json','data/ar.json','data/ja.json']
APP=['index.html','app.js','learn.js','fonts.css','manifest.webmanifest','icon-192.png','icon-512.png']+LEARN
hs=lambda fs:hashlib.sha1(b''.join(rd(f) for f in fs)).hexdigest()[:10]
open(R+'sw.js','w').write('''// APP changes with every release. DICT (the 16 MB word lists) is downloaded again only when the lists change.
// AUDIO is filled as lessons are played; raise its number only if recordings are replaced.
const APP = 'shobdotori-%s', DICT = 'shobdotori-dict-%s', AUDIO = 'shobdotori-audio-2';
const APP_FILES = %s;
const DICT_FILES = %s;
const FIRST = 'shobdotori-4a16108a9a'; // first release kept the same word lists in its only cache
const get = f => new Request(f, {cache: 'reload'});
self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(APP)).addAll(APP_FILES.map(get));
  const d = await caches.open(DICT), old = await caches.has(FIRST) ? await caches.open(FIRST) : null;
  for (const f of DICT_FILES) if (!await d.match(f)) { const r = old && await old.match(f); r ? await d.put(f, r) : await d.add(get(f)); }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('shobdotori-') && ![APP, DICT, AUDIO].includes(x)).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(e.request, {ignoreSearch: true}); if (hit) return hit;
    const r = await fetch(e.request);
    if (u.pathname.includes('/audio/') && r.status === 200) (await caches.open(AUDIO)).put(e.request, r.clone());
    return r;
  })());
});
'''%(hs(APP),hs(DICT),str(['./']+APP),str(DICT)))
