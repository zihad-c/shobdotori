// APP changes with every release. DICT (the 16 MB word lists) is downloaded again only when the lists change.
// AUDIO is filled as lessons are played; raise its number only if recordings are replaced.
const APP = 'shobdotori-a93957b23b', DICT = 'shobdotori-dict-4629bb7654', AUDIO = 'shobdotori-audio-2';
const APP_FILES = ['./', 'index.html', 'app.js', 'learn.js', 'fonts.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'data/fr.json', 'data/de.json', 'data/ar.json', 'data/ja.json'];
const DICT_FILES = ['data/en.json', 'data/bn.json', 'data/desi.json'];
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
