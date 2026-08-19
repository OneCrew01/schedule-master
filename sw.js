const CACHE = 'sm-v1';
const SHELL = ['.', 'index.html', 'styles.css', 'app.js', 'ui.js', 'demo.js',
  'lib/dates.js', 'lib/months.js', 'lib/weekshape.js', 'lib/adherence.js',
  'views/month.js', 'views/week.js', 'views/goals.js', 'views/weekeditor.js',
  'fixtures.json', 'manifest.webmanifest', 'icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // never intercept the backend
  const isCode = /\.(js|css)$/.test(url.pathname) || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  e.respondWith(
    isCode
      ? fetch(e.request).then(r => {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
          return r;
        }).catch(() => caches.match(e.request, { ignoreSearch: true }))
      : caches.match(e.request).then(hit => hit || fetch(e.request))
  );
});
