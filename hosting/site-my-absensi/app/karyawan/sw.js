// My Absensi PWA service worker — network-first HTML, JANGAN cache data.
// Hanya shell statis (ikon/manifest) yang di-cache; data absensi selalu dari jaringan.
var CACHE = 'absensi-karyawan-v201';
var SHELL = ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest'];
self.addEventListener('install', function(e) {
  e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(SHELL); }).then(function() { return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e) {
  e.waitUntil(caches.keys().then(function(keys) {
    return Promise.all(keys.filter(function(k) { return k !== CACHE; }).map(function(k) { return caches.delete(k); }));
  }).then(function() { return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return; // Firebase/API: jaringan langsung
  var isShell = SHELL.some(function(f) { return url.pathname.endsWith('/' + f); });
  if (isShell) {
    e.respondWith(caches.match(e.request).then(function(hit) { return hit || fetch(e.request); }));
    return;
  }
  // HTML & lainnya: network-first, fallback cache hanya bila offline total.
  e.respondWith(fetch(e.request).then(function(res) {
    if (e.request.mode === 'navigate' && res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function(c) { c.put('index.html', copy); });
    }
    return res;
  }).catch(function() { return caches.match('index.html'); }));
});
