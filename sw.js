// Smile Constructions : mémoire du site sur l'appareil (publication mx9b7yf4).
var CACHE = 'smile-mx9b7yf4';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (noms) {
    return Promise.all(noms.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  var url = new URL(req.url);
  if (/\.(mp4|webm|mov)$/i.test(url.pathname)) return;
  var ici = url.origin === location.origin;
  var autorise = ici || url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'cdn.jsdelivr.net';
  if (!autorise) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) {
      if (r.ok) { var c = r.clone(); caches.open(CACHE).then(function (ca) { ca.put(req, c); }); }
      return r;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('./'); });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (ca) {
    return ca.match(req).then(function (copie) {
      var reseau = fetch(req).then(function (r) {
        if (r.ok || r.type === 'opaque') ca.put(req, r.clone());
        return r;
      });
      if (copie) { e.waitUntil(reseau.catch(function () {})); return copie; }
      return reseau;
    });
  }));
});
