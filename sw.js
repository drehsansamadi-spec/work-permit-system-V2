// Service worker for سامانه مجوز کار بسپار
// وظایف: نصب به‌عنوان اپ (PWA)، کش کردن پوسته‌ی برنامه برای آفلاین، و نمایش نوتیفیکیشن سیستمی
const CACHE = 'baspar-permit-v1';
const APP_SHELL = ['./index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(APP_SHELL)).catch(() => {})
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

// فقط درخواست‌های همین سایت را کش می‌کنیم؛ درخواست‌های سرور ابری (JSONBin) همیشه مستقیم به شبکه می‌روند
// تا داده‌ها همیشه تازه باشند و سینک بین دستگاه‌ها خراب نشود.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

// کلیک روی نوتیفیکیشن: باز کردن/فوکوس کردن اپ و رفتن به تب نوتیفیکیشن‌ها
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const data = e.notification.data || {};
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          client.postMessage({ type: 'notif-click', ...data });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        const q = data.permitId ? `?tab=notif&pid=${encodeURIComponent(data.permitId)}` : '?tab=notif';
        return self.clients.openWindow('./index.html' + q);
      }
    })
  );
});
