/* مزاد الهرم — يعمل بدون إنترنت بعد أول فتح. غيّر رقم الإصدار عند رفع نسخة جديدة. */
const VERSION = 'mazad-alharam-v2';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './icon-180.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && FONT_HOSTS.indexOf(url.hostname) === -1) return; // طلبات الذكاء الاصطناعي تمر مباشرة بدون تخزين
  const isPage = req.mode === 'navigate' || (sameOrigin && /(\/|\.html)$/.test(url.pathname));
  if (isPage) {
    // الصفحة: الشبكة أولًا لتصل التحديثات، والنسخة المخزنة عند انقطاع الإنترنت
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(function (c) { c.put('./index.html', copy); }); }
      return res;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  // باقي الملفات والخطوط: من المخزن أولًا ثم الشبكة
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
