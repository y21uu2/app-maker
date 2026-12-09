/* ZALAT App Maker — service worker */
var CACHE = 'zalat-appmaker-v1';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL) }).then(function () { return self.skipWaiting() })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE }).map(function (k) { return caches.delete(k) }));
    }).then(function () { return self.clients.claim() })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  // App shell for every navigation, including /share?... from the share sheet
  // (GitHub Pages has no /share file, so a 404 also falls back to the shell).
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) return res;
        return caches.match('./index.html').then(function (r) { return r || res });
      }).catch(function () {
        return caches.match('./index.html');
      })
    );
    return;
  }

  var url = new URL(req.url);
  if (url.origin !== location.origin) return; // favicons etc. go straight to the network

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy) }).catch(function () {});
        return res;
      }).catch(function () { return caches.match('./index.html') });
    })
  );
});
