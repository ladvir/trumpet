const prefix = 'trumpet-app-';
const files = __FILES__;
const version = prefix + '__VERSION__';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(
    files.map(([url, integrity]) => new Request(url, { cache: 'reload', integrity }))
  )));
});

// Wait for the last open tuner to close before replacing its complete offline set.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== version)
    .map(key => caches.delete(key)))));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return;
  const path = url.pathname === '/app/' ? '/app/index.html' : url.pathname;
  if (!files.some(([file]) => file === path)) return;
  event.respondWith(caches.open(version).then(async cache => (await cache.match(path)) || fetch(event.request)));
});
