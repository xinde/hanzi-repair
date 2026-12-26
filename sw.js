const prefix = 'hanzi-repair-';
const version = prefix + '2';
const files = ['./','./index.html','./style.css','./land.svg','./app.js','./puzzles.js','./192.png','./512.png','./apple.png','./manifest.webmanifest'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version)
    .then(cache => cache.addAll(files.map(path => new Request(path, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(n => n.startsWith(prefix) && n !== version).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(version).then(async cache => {
    return await cache.match(event.request, { ignoreSearch: true }) || fetch(event.request);
  }));
});
